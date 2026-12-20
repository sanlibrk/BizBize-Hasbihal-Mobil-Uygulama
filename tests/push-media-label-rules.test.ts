import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { Bytes, doc, getDoc, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore';

test('queue author may declare only the actual media type; relay sees metadata, not media', {
  skip:!process.env.FIRESTORE_EMULATOR_HOST, timeout:40000,
},async()=>{
  const env=await initializeTestEnvironment({projectId:'demo-media-labels',firestore:{
    rules:await readFile('firebase/rules-candidates/ios-push-media-labels.rules','utf8'),
  }});
  try {
    const pair='ABCDEF012345', sender='fixtureAlice', recipient='fixtureBob', relay='fixtureRelay';
    await env.withSecurityRulesDisabled(async c=>{
      const db=c.firestore();
      await setDoc(doc(db,'pushReleaseControl','relay'),{uid:relay,enabled:true,pilotPair:pair, mediaLabelsEnabled: true, mediaLabelsPilotPair: pair});
      await setDoc(doc(db,'sparkPairs',pair),{members:[sender,recipient],status:'active'});
      for(const uid of [sender,recipient])await setDoc(doc(db,'sparkUsers',uid),{pair_id:pair});
    });
    const db=env.authenticatedContext(sender,{email_verified:true}).firestore();
    const rd=env.authenticatedContext(relay).firestore();
    const bytes=Bytes.fromUint8Array(new Uint8Array(32)), photo={photo_bytes:bytes,photo_width:16,photo_height:16};
    let seq=0;
    const submit=async(fields:Record<string,unknown>,media?:string,valid=true)=>{
      const mid='12345678-1234-4321-8234-'+String(++seq).padStart(12,'0');
      const batch=writeBatch(db);
      batch.set(doc(db,'sparkPairs',pair,'messages',mid),{id:mid,couple_id:pair,author_id:sender,
        kind:'text',body:'Fotoğraf',created_at:new Date().toISOString(),memory_id:null,completed_at:null,
        push_queued_at:serverTimestamp(),...fields});
      batch.set(doc(db,'pushReleaseQueue',mid),{pair_id:pair,sender,recipient,queued_at:serverTimestamp(),
        ...(media===undefined?{}:{media_kind:media})});
      if (!valid) { await assertFails(batch.commit()); return; }
      await assertSucceeds(batch.commit());
      const queued=(await assertSucceeds(getDoc(doc(rd,'pushReleaseQueue',mid)))).data();
      assert.equal(queued?.media_kind,media);
      assert.ok(!queued?.body && !queued?.photo_bytes && !queued?.voice_bytes && !queued?.sticker_id);
      await assertFails(getDoc(doc(rd,'sparkPairs',pair,'messages',mid)));
    };
    await submit(photo,'photo');
    await submit({body:'Sesli mesaj',voice_bytes:bytes,voice_seconds:1},'voice');
    await submit({sticker_id:'rex-love'},'sticker');
    await submit({...photo,photo_sticker:true},'sticker');
    await submit(photo); // Existing app installs can still queue normally.
    await submit(photo,'voice',false);
    await submit({...photo,photo_sticker:true},'photo',false);
    await submit({...photo,view_once:true},'photo',false);
    await submit({body:'Synthetic text'},'photo',false);
    for (const config of [
      {mediaLabelsEnabled:false,mediaLabelsPilotPair:pair},
      {mediaLabelsEnabled:true,mediaLabelsPilotPair:'AABBCCDDEEFF'},
      {mediaLabelsEnabled:true,mediaLabelsAllPairs:true,mediaLabelsStartAt:new Date(Date.now()+60000)},
    ]) {
      await env.withSecurityRulesDisabled(async c=>{
        await setDoc(doc(c.firestore(),'pushReleaseControl','relay'),{uid:relay, enabled:true, pilotPair:pair,...config});
      });
      await submit(photo,'photo',false);
      await submit(photo);
    }
  } finally { await env.cleanup(); }
});
