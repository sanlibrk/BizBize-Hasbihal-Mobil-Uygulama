import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteField, doc, FieldPath, getDoc, setDoc, updateDoc } from 'firebase/firestore';

test('only each current paired user can change their own reaction', {
  skip:!process.env.FIRESTORE_EMULATOR_HOST, timeout:30000,
},async()=>{
  const env=await initializeTestEnvironment({projectId:'demo-biz-reactions',
    firestore:{rules:await readFile('firebase/firestore.spark.rules','utf8')}});
  try{
    const pair='ABCDEF123456', base={couple_id:pair,author_id:'alice',kind:'text',body:'Merhaba',created_at:'2026-12-19T17:00:00.000Z',completed_at:null,memory_id:null};
    const a=env.authenticatedContext('alice',{email_verified:true}).firestore();
    const b=env.authenticatedContext('bob',{email_verified:true}).firestore();
    const c=env.authenticatedContext('other',{email_verified:true}).firestore();
    const u=env.authenticatedContext('bob',{email_verified:false}).firestore();
    const message=(db:typeof a,id='msg')=>doc(db,'sparkPairs',pair,'messages',id);
    await env.withSecurityRulesDisabled(async context=>{
      const db=context.firestore();
      await setDoc(doc(db,'sparkPairs',pair),{members:['alice','bob'],status:'active'});
      await setDoc(doc(db,'sparkUsers','alice'),{pair_id:pair});
      await setDoc(doc(db,'sparkUsers','bob'),{pair_id:pair});
      await setDoc(message(db),{...base,id:'msg'});
      await setDoc(message(db,'once'),{...base,id:'once',view_once:true});
      await setDoc(message(db,'gone'),{...base,id:'gone',deleted_at:true});
      await setDoc(message(db,'task'),{...base,id:'task',kind:'task'});
    });
    const own=(db:typeof a,uid:string,emoji:unknown,id='msg')=>updateDoc(message(db,id),new FieldPath('reactions',uid),emoji);
    await assertSucceeds(own(b,'bob','❤️'));
    assert.deepEqual((await getDoc(message(a))).data()?.reactions,{bob:'❤️'});
    await assertSucceeds(own(a,'alice','❤️'));
    await assertSucceeds(own(b,'bob','😂'));
    assert.deepEqual((await getDoc(message(a))).data()?.reactions,{alice:'❤️',bob:'😂'});
    await assertFails(own(b,'alice','😢'));
    await assertFails(own(c,'other','❤️'));
    await assertFails(own(u,'bob','❤️'));
    await assertFails(getDoc(message(c)));
    await assertFails(own(b,'bob','not emoji'));
    await assertFails(updateDoc(message(b),{body:'changed','reactions.bob':'❤️'}));
    await assertFails(updateDoc(message(b),{reactions:deleteField()}));
    for (const id of ['once','gone','task']) await assertFails(own(b,'bob','❤️',id));
    await assertFails(setDoc(message(a,'injected'),{...base,id:'injected',reactions:{bob:'❤️'}}));
    await assertSucceeds(own(b,'bob',deleteField()));
    assert.deepEqual((await getDoc(message(a))).data()?.reactions,{alice:'❤️'});
    await env.withSecurityRulesDisabled(async context=>{
      const db=context.firestore();
      await setDoc(doc(db,'sparkBlocks','alice','accounts','bob'),{blocked:true});
    });
    await assertFails(own(b,'bob','❤️'));
    await assertFails(own(a,'alice','😢'));
  } finally {await env.cleanup();}
});
