import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing';
import firebase from 'firebase/compat/app';
import 'firebase/compat/firestore';
const projectId='demo-biz-photo-rules', pid='AB1234567890', photoUid='view-once-synthetic-actor';
const original=readFileSync('firebase/firestore.spark.rules','utf8');
const frag=readFileSync(new URL('./restricted-rules.fragment',import.meta.url),'utf8');
const rules=original.replace('match /databases/{database}/documents {','match /databases/{database}/documents {\n'+frag
.replaceAll('__VIEW_ONCE_UID_UNSET__',photoUid).replaceAll('__VIEW_ONCE_PAIR_UNSET__',pid)
.replaceAll('__VIEW_ONCE_SENDER_UNSET__','sender').replaceAll('__VIEW_ONCE_RECIPIENT_UNSET__','recipient'));
test('dedicated photo account cannot touch other pairs, chat, memories or notification queues',async()=>{
 const t=await initializeTestEnvironment({projectId,firestore:{host:'127.0.0.1',port:8936,rules}});
 try {
  await t.withSecurityRulesDisabled(async ctx=>{
   const db=ctx.firestore();
   await db.doc('sparkPairs/'+pid).set({status:'active',members:['sender','recipient']});
   await db.doc('sparkPairs/AB1234567891').set({status:'active',members:['outsider','other']});
   await db.doc('sparkUsers/sender').set({pair_id:pid});
   await db.doc('sparkUsers/recipient').set({pair_id:pid});
   await db.doc('sparkUsers/outsider').set({pair_id:'AB1234567891'});
   await db.doc('sparkPairs/'+pid+'/messages/plain').set({body:'synthetic',author_id:'sender'});
   await db.doc('sparkPairs/'+pid+'/viewOncePayloads/existing').set({bytes:'synthetic'});
  });
  const actor=t.authenticatedContext(photoUid,{firebase:{sign_in_provider:'password'}}).firestore();
  const sender=t.authenticatedContext('sender',{email_verified:true}).firestore();
  for(const path of ['sparkPairs/AB1234567891','sparkUsers/outsider','sparkPairs/'+pid+'/messages/plain',
    'sparkPairs/'+pid+'/notes/secret','sparkPushDevices/sender'])
    await assertFails(actor.doc(path).get());
  await assertSucceeds(actor.doc('sparkUsers/sender').get());
  await assertSucceeds(actor.doc('sparkPairs/'+pid+'/messages/pending').get());
  await assertSucceeds(actor.doc('sparkPairs/'+pid+'/viewOncePayloads/existing').get());
  await assertFails(sender.doc('sparkPairs/'+pid+'/viewOncePayloads/existing').get());
  await assertFails(actor.doc('sparkPairs/'+pid+'/messages/plain').update({body:'changed'}));
  await assertFails(actor.doc('sparkPushDevices/sender').set({token:'unauthorized'}));
  const item=actor.doc('sparkPairs/'+pid+'/messages/scoped-photo');
  const protectedPhoto=actor.doc('sparkPairs/'+pid+'/viewOncePayloads/scoped-photo');
  const expiresAt=Date.now()+60_000;
  const metadata={id:'scoped-photo',couple_id:pid,author_id:'sender',kind:'text',body:'Tek seferlik fotoğraf',
    view_once:true,view_once_expires_at:new Date(expiresAt).toISOString(),created_at:new Date().toISOString(),
    completed_at:null,memory_id:null,server_created_at:firebase.firestore.FieldValue.serverTimestamp()};
  const payloadData={author:'sender',recipient:'recipient',bytes:firebase.firestore.Blob.fromUint8Array(new Uint8Array(30)),expiresAt};
  await assertFails(item.set(metadata));
  await assertFails(protectedPhoto.set(payloadData));
  const send=actor.batch();
  send.set(item,metadata);
  send.set(protectedPhoto,payloadData);
  await assertSucceeds(send.commit());
  await assertFails(item.update({view_once_opened_at:new Date().toISOString()}));
  const open=actor.batch();
  open.delete(protectedPhoto);
  open.update(item,{view_once_opened_at:new Date().toISOString()});
  await assertSucceeds(open.commit());
  await assertFails(item.update({view_once_opened_at:new Date().toISOString()}));
 } finally {await t.cleanup();}
});
