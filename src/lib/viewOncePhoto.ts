import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo-modules-core';
import { encode } from 'base64-arraybuffer';
import { services } from './firebase';
import { VIEW_ONCE_SECONDS, type ViewOnceSeconds } from './viewOncePresentation';
import { validPrivatePhoto, type PrivatePhoto } from './privatePhoto';

type OnceNative={
  supportsOncePhoto(origin:string):boolean;
  sendTimedOncePhoto(origin:string,token:string,pairId:string,messageId:string,jpeg:string,seconds:ViewOnceSeconds):Promise<void>;
  openOncePhoto(origin:string,token:string,pairId:string,messageId:string,attempt:string):Promise<void>;
  retractOncePhoto(origin:string,token:string,pairId:string,messageId:string):Promise<void>;
  supportsOncePhotoRevocation(origin:string): boolean;
  revokeOncePhotoAccess(origin:string,token:string,scope:'pair'|'account',pairId:string|null):Promise<void>;
  cancelOncePhoto(attempt:string):void;
};
const native=requireOptionalNativeModule<OnceNative>('BizPhotoEditor');
const origin=process.env.EXPO_PUBLIC_BIZBIZE_VIEW_ONCE_ORIGIN??'';
const revocationOrigin=process.env.EXPO_PUBLIC_BIZBIZE_PHOTO_REVOCATION_ORIGIN??'';
const revocationEnabled=process.env.EXPO_PUBLIC_BIZBIZE_PHOTO_REVOCATION==='1';
const revocationAvailable=()=>revocationEnabled && /^https:\/\/[a-z0-9.-]+$/.test(revocationOrigin) &&
  native?.supportsOncePhotoRevocation?.(revocationOrigin)===true && typeof native.revokeOncePhotoAccess==='function';
export function oncePhotoAvailable(){
  return Platform.OS==='ios' && process.env.EXPO_PUBLIC_BIZBIZE_VIEW_ONCE==='1' && revocationAvailable() &&
    /^https:\/\/[a-z0-9.-]+$/.test(origin) && typeof native?.sendTimedOncePhoto==='function' && native?.supportsOncePhoto?.(origin)===true;
}
async function access(viewer:string,pairId:string,messageId:string){
  if(!oncePhotoAvailable()||!/^[A-F0-9]{12}$/.test(pairId)||!/^[-_a-zA-Z0-9]{1,100}$/.test(messageId))throw Error('Unavailable');
  const auth=services().auth, user=auth.currentUser;
  if(!user||user.uid!==viewer||!user.emailVerified)throw Error('Unavailable');
  const token=await user.getIdToken();
  if(auth.currentUser?.uid!==viewer)throw Error('Unavailable');
  return token;
}
export async function sendOncePhoto(viewer:string,pairId:string,messageId:string,photo:PrivatePhoto,seconds:ViewOnceSeconds){
  if(!VIEW_ONCE_SECONDS.includes(seconds)||!validPrivatePhoto(photo))throw Error('Invalid photo');
  const token=await access(viewer,pairId,messageId);
  await native!.sendTimedOncePhoto(origin,token,pairId,messageId,encode(Uint8Array.from(photo.bytes).buffer),seconds);
}
export async function openOncePhoto(viewer:string,pairId:string,messageId:string,attempt:string,stillOpen:()=>boolean) {
  const token=await access(viewer,pairId,messageId);
  if(!stillOpen())throw Error('Unavailable');
  await native!.openOncePhoto(origin,token,pairId,messageId,attempt);
}
export function oncePhotoRetractionAvailable(){
  return oncePhotoAvailable() && typeof native?.retractOncePhoto === 'function';
}
export async function retractOncePhoto(viewer:string,pairId:string,messageId:string){
  if(!oncePhotoRetractionAvailable())throw Error('Unavailable');
  const token=await access(viewer,pairId,messageId);
  await native!.retractOncePhoto(origin,token,pairId,messageId);
}
export function cancelOncePhoto(attempt:string) { native?.cancelOncePhoto?.(attempt); }

// Off in existing builds; a configured build must receive a durable acknowledgement.
export async function acknowledgePhotoRevocation(viewer:string, scope:'pair'|'account', pairId:string|null=null){
  if(Platform.OS!=='ios'||!revocationEnabled)return;
  if(!revocationAvailable() ||
    (scope==='pair' ? !/^[A-F0-9]{12}$/.test(pairId??'') : pairId!==null)) throw Error('Fotoğraf erişimi kapatılamadı. Tekrar dene.');
  const auth=services().auth, user=auth.currentUser;
  if(!user||user.uid!==viewer||!user.emailVerified)throw Error('Oturum değişti.');
  const token=await user.getIdToken();
  if(auth.currentUser!==user)throw Error('Oturum değişti.');
  try { await native!.revokeOncePhotoAccess(revocationOrigin,token,scope,pairId); }
  catch { throw Error('Fotoğraf erişimi kapatılamadı. Tekrar dene.'); }
  if(auth.currentUser!==user)throw Error('Oturum değişti.');
}
