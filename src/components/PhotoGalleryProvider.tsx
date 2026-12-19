import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { useApp } from '../store';
import { galleryPermission, gallerySupported, saveGalleryPhoto } from '../lib/photoGallery';
import { galleryConsent, incomingGalleryPhotos, markGalleryPhotoHandled, type GalleryConsent } from '../lib/photoGalleryPolicy';

const Gallery = createContext({ enabled:false, ready:false, setEnabled:async (_enabled:boolean) => false });
export const usePhotoGallery = () => useContext(Gallery);

export function PhotoGalleryProvider({children}:{children:ReactNode}) {
  const app = useApp();
  const { preview, userId, coupleId } = app;
  const usable = gallerySupported && !preview && !!userId && !!coupleId && app.data.members.length === 2;
  const scope = usable ? 'bizbize.photoGallery.v1:' + JSON.stringify([userId, coupleId]) : '';
  return <PhotoGalleryScope scope={scope} pair={coupleId ?? ''} viewer={userId} messages={app.data.messages}>
    {children}
  </PhotoGalleryScope>;
}

function PhotoGalleryScope({ scope, viewer, pair, messages, children }:{
  scope:string; viewer:string; pair:string; messages:ReturnType<typeof useApp>['data']['messages']; children:ReactNode;
}) {
  const [loaded,setLoaded]=useState<{scope:string; enabled:boolean}>();
  const ready=!!scope && loaded?.scope===scope;
  const enabled=ready && loaded.enabled;
  const setEnabledState=(enabled:boolean)=>setLoaded({scope,enabled});
  const [foreground,setForeground]=useState(AppState.currentState === 'active');
  const current = useRef<GalleryConsent | undefined>(undefined);
  const active = useRef(false), busy = useRef(false), switching = useRef(false), revision = useRef(0);
  const writes = useRef(Promise.resolve());
  const persist = (consent?:GalleryConsent) => {
    const write = writes.current.then(() => consent
      ? AsyncStorage.setItem(scope,JSON.stringify(consent)) : AsyncStorage.removeItem(scope));
    writes.current=write.catch(()=>{});
    return write;
  };
  const photoSnapshot=useRef(messages);
  const latestScope=useRef(scope);
  useLayoutEffect(()=>{ photoSnapshot.current=messages; },[messages]);
  useLayoutEffect(()=>{
    latestScope.current=scope;
    let live=true;
    active.current=true;
    revision.current++;
    current.current=undefined;
    if (scope) void AsyncStorage.getItem(scope).then(raw=>{
      if (!live) return;
      current.current=galleryConsent(raw);
      setLoaded({scope,enabled:!!current.current});
    }).catch(()=>{});
    const listener=AppState.addEventListener('change',state=>setForeground(state === 'active'));
    return ()=>{live=false;active.current=false;listener.remove();};
  },[scope]);
  const setEnabled = async (next:boolean) => {
    if (!scope || latestScope.current!==scope || !ready || switching.current) return false;
    switching.current=true;
    const ticket=++revision.current;
    const previous=current.current;
    try {
      if (next && (!await galleryPermission(true) || !active.current || ticket!==revision.current)) return false;
      const consent=next ? { since:Date.now(), handled:{} } : undefined;
      // Revoke immediately, even if storage is slow.
      if (!next) current.current=undefined;
      await persist(consent);
      if (!active.current || ticket!==revision.current) return false;
      current.current=consent;
      setEnabledState(next);
      return true;
    } catch {
      if (!next) setEnabledState(false);
      else current.current=previous;
      return false;
    } finally { switching.current=false; }
  };

  const check = useEffectEvent(async () => {
    if (busy.current || !current.current || !foreground || !enabled) return;
    const ticket=revision.current;
    const allowed=()=>active.current && !!current.current && revision.current===ticket && AppState.currentState==='active';
    busy.current=true;
    try {
      if (!await galleryPermission(false)) return;
      const checked=new Set<string>();
      while (allowed() && current.current) {
        const message=incomingGalleryPhotos(photoSnapshot.current,viewer,pair,current.current).find(item=>!checked.has(item.id));
        if (!message) break;
        checked.add(message.id);
        const saved = await saveGalleryPhoto(message, () => allowed() && photoSnapshot.current.some(item=>item.id===message.id && !item.deleted_at && !item.view_once));
        if (!allowed() || !current.current) break;
        // Invalid attachments are skipped; failed OS writes throw and aren't recorded.
        if (!saved && !allowed()) break;
        const updated=markGalleryPhotoHandled(current.current,message);
        current.current=updated;
        await persist(updated);
      }
    } catch { /* No surprise prompts or retries in the background. Manual save remains available. */ }
    finally { busy.current=false; }
  });
  useEffect(()=>{ if (scope && ready && enabled && foreground) void check(); },[scope, ready, enabled, foreground, messages]);
  return <Gallery.Provider value={{enabled, ready, setEnabled}}>{children}</Gallery.Provider>;
}
