import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Miniflare } from 'miniflare';
import { makeStorage } from './worker-guard-staging.mjs';
import { enqueueRevocation, runMaintenance } from './maintenance.mjs';
const now=100000000, pairId='ABCDEF123456', other='ABCDEF123457', bytes=Uint8Array.of(1,2,3);
async function setup(t) {
 const mf = new Miniflare({modules:true,script:'export default { fetch(){return new Response(null,{status:404})} }',d1Databases:['PHOTOS']});
 t.after(()=>mf.dispose());
 const db=await mf.getD1Database('PHOTOS');
 for (const path of ['0001_photo_schema.sql','0002_photo_maintenance.sql']) {
   const sql=(await readFile(new URL(path,import.meta.url),'utf8')).split(';').filter(x=>x.trim());
   for (const stmt of sql) await db.prepare(stmt).run();
 }
 const fixture=(uid,messageId,pair=pairId)=>({uid,messageId,pairId:pair,emailVerified:true});
 const options={db,eligible:async({uid})=>uid==='alice'?'bob':'alice',validatePhoto:(data)=>({bytes:data}),now:()=>now};
 return {db,fixture,store:makeStorage(options),options};
}
test('revocation blocks new writes and existing reads before scheduled cleanup', async t=>{
 const {db,fixture,store}=await setup(t);
 await store.send(fixture('alice','existing'),bytes,15);
 await enqueueRevocation(db,{kind:'pair',id:pairId,now});
 await assert.rejects(store.send(fixture('alice','new'),bytes,15),/unavailable/);
 await assert.rejects(store.open(fixture('bob','existing')),/unavailable/);
 await store.send(fixture('alice','other',other),bytes,15);
 assert.deepEqual(await store.open(fixture('bob','other',other)),bytes);
 assert.equal((await runMaintenance(db,{now})).revoked,1);
 await assert.rejects(store.send(fixture('alice','after-cleanup'),bytes,15),/unavailable/);
});
test('revocation during the final eligibility check cannot return bytes', async t=>{
 const {db,fixture,store,options}=await setup(t);
 await store.send(fixture('alice','existing'),bytes,15);
 let checks=0;
 const racing=makeStorage({...options,eligible:async()=>{
   if(++checks===2) await enqueueRevocation(db,{kind:'account',id:'bob',now});
   return 'alice';
 }});
 await assert.rejects(racing.open(fixture('bob','existing')),/unavailable/);
 assert.equal(checks,2);
 await assert.rejects(store.send(fixture('alice','send-after',other),bytes,15),/unavailable/);
});
test('exactly one simultaneous valid opening is still delivered', async t=>{
 const {store,fixture}=await setup(t);
 await store.send(fixture('alice','existing'),bytes,15);
 const out=await Promise.allSettled([store.open(fixture('bob','existing')),store.open(fixture('bob','existing'))]);
 assert.equal(out.filter(x=>x.status==='fulfilled').length,1);
 assert.deepEqual(out.find(x=>x.status==='fulfilled').value,bytes);
});
