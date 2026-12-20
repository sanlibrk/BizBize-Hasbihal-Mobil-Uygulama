import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeClosedPairCheck, makeRevocationIngress } from './revocation-ingress.mjs';
const token='synthetic'.repeat(6), now=1_000_000, id='ABCDEF123456';
const call=(body={},bearer=token)=>new Request('https://photo.test/staging',{
 method:'POST',headers:{authorization:'Bearer '+bearer,'content-type':'application/json'},body:JSON.stringify(body)
});
function setup({closed=true,age=0,failOnce=false}={}) {
 const inserted=new Map();
 const run=makeRevocationIngress({
   db:{prepare:()=>({bind:(kind,target,t)=>({run:async()=>{
     if(failOnce){failOnce=false;throw Error('transient');}
     inserted.set(kind+':'+target,t);
   }})})},
   verify:async(raw)=>raw===token?{uid:'alice',emailVerified:true,authTimeMs:now-age}:null,
   closedPair:async(c)=>closed&&c.uid==='alice'&&c.pairId===id,
   now:()=>now
 });
 return {run,inserted};
}
test('account deletion only queues the authenticated and recently verified account',async()=>{
 const s=setup();
 assert.equal((await s.run(call({uid:'bob'}),'account')).status,403);
 assert.equal((await s.run(call({},'wrong'),'account')).status,401);
 assert.equal((await setup({age:241000}).run(call(),'account')).status,403);
 assert.equal(s.inserted.size,0);
 assert.equal((await s.run(call(),'account')).status,204);
 assert.deepEqual([...s.inserted.keys()],['account:alice']);
});
test('closed pair only, durable acknowledgement and safe retry',async()=>{
 const active=setup({closed:false});
 assert.equal((await active.run(call({pairId:id}),'pair')).status,404);
 assert.equal(active.inserted.size,0);
 const s=setup({failOnce:true});
 assert.equal((await s.run(call({pairId:id}),'pair')).status,503);
 assert.equal(s.inserted.size,0);
 for(let i=0;i<2;i++)assert.equal((await s.run(call({pairId:id}),'pair')).status,204);
 assert.deepEqual([...s.inserted.keys()],['pair:'+id]);
 assert.equal((await s.run(call({pairId:'x'.repeat(400)}),'pair')).status,413);
});
test('closed pair is confirmed from Firestore, not the submitted flags',async()=>{
 let current='active';
 const check=makeClosedPairCheck('demo-photo',async (u,opts)=>{
   assert.equal(u.origin,'https://firestore.googleapis.com');
   assert.deepEqual(u.searchParams.getAll('mask.fieldPaths'),['members','status']);
   assert.equal(opts.headers.authorization,'Bearer '+token);
   return Response.json({fields:{status:{stringValue:current},members:{arrayValue:{values:['alice','bob'].map(stringValue=>({stringValue}))}}}});
 });
 const scope={uid:'alice',token,pairId:id};
 assert.equal(await check(scope),false);
 current='closed';
 assert.equal(await check(scope),true);
 assert.equal(await check({...scope,uid:'unrelated'}),false);
});
