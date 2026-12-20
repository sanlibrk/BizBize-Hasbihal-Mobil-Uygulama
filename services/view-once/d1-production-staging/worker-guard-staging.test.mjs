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

test('staging revocation endpoint closes an exact pair in D1 after Firebase checks', async t=>{
 const {db,fixture,store}=await setup(t);
 const {stagingRevocationFromEnv}=await import('./worker-guard-staging.mjs');
 await store.send(fixture('alice','existing'),bytes,120);
 let stamp=now, status='active', uid='alice', age=0;
 const origin='https://isolated-staging.example', project='test-photos-1';
 const env={
   STAGING_REVOCATION_ENABLED:'1', STAGING_REVOCATION_D1:db,
   STAGING_REVOCATION_ORIGIN:origin, STAGING_REVOCATION_PAIR:pairId,
   STAGING_REVOCATION_USER_A:'alice', STAGING_REVOCATION_USER_B:'bob',
   STAGING_REVOCATION_UNTIL:now+60_000, STAGING_FIREBASE_PROJECT:project,
   STAGING_FIREBASE_KEY:'a'.repeat(36)
 };
 const fetcher=async (url,opts)=>{
   if(url.hostname==='identitytoolkit.googleapis.com')
      return Response.json({users:[{localId:uid,emailVerified:true,validSince:'1'}]});
   assert.equal(url.hostname,'firestore.googleapis.com');
   assert.equal(url.pathname.endsWith(pairId),true);
   assert.match(opts.headers.authorization,/^Bearer /);
   return Response.json({fields:{status:{stringValue:status},
     members:{arrayValue:{values:['alice','bob'].map(stringValue=>({stringValue}))}}}});
 };
 const stage=(conf=env)=>stagingRevocationFromEnv(conf,{fetcher,now:()=>stamp});
 const req=(scope='pair',data={pairId},host=origin)=>{
   const time=Math.floor(stamp/1000), auth_time=time-age;
   const claims={aud:project,iss:'https://securetoken.google.com/'+project,sub:uid,email_verified:true,auth_time,iat:time,exp:time+3600};
   const synthetic='e30.'+Buffer.from(JSON.stringify(claims)).toString('base64url')+'.synthetic';
   return new Request(host+'/v1/view-once/revocation/'+scope,{
     method:'POST',headers:{authorization:'Bearer '+synthetic,'content-type':'application/json'},body:JSON.stringify(data)
   });
 };
 assert.equal((await stage({...env,STAGING_REVOCATION_ENABLED:'0'})(req())).status,404);
 assert.equal((await stage({...env,STAGING_FIREBASE_PROJECT:'biz-bize-65c02'})(req())).status,404);
 assert.equal((await stage()(req('pair',{pairId},'https://different.example'))).status,404);
 assert.equal((await stage()(req('pair',{pairId:other}))).status,404);
 assert.equal((await stage()(req())).status,404);
 uid='unrelated';
 assert.equal((await stage()(req('account',{}))).status,401);
 uid='alice'; age=241;
 assert.equal((await stage()(req('account',{}))).status,403);
 age=0; status='closed';
 const result=await stage()(req());
 assert.equal(result.status,204);
 assert.equal(result.headers.get('cache-control'),'no-store');
 await assert.rejects(store.open(fixture('bob','existing')),/unavailable/);
 stamp=env.STAGING_REVOCATION_UNTIL;
 assert.equal((await stage()(req('account',{}))).status,404);
});
