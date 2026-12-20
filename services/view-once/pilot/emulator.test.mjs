import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeViewOnceRestRepository} from './firestore-rest.mjs';
import {makeViewOnce} from './contract.mjs';
const projectId='demo-bizbize';
const base='http://127.0.0.1:8935/v1/projects/'+projectId+'/databases/(default)/documents';
const token='emulator-only-token-12345';
const fetcher=(url,query)=>fetch(url.replace('https://firestore.googleapis.com','http://127.0.0.1:8935'),{
  ...query,headers:{...query.headers,authorization:'Bearer owner'}
});
const getAccessToken=async()=>token;
const p='BD1234567890', photo=Uint8Array.of(1,2,3);
const who=(who,messageId)=>({uid:who,emailVerified:true,pairId:p,messageId});
const author=m=>who('author',m), peer=m=>who('peer',m);
const str=stringValue=>({stringValue});
async function seed(path,fields){
  const r=await fetch(base+'/'+path,{method:'PATCH',headers:{authorization:'Bearer owner','content-type':'application/json'},body:JSON.stringify({fields})});
  assert.equal(r.status,200,await r.text());
}
const build=(f=fetcher)=>makeViewOnce({repository:makeViewOnceRestRepository({projectId,getAccessToken,fetcher:f}),validatePhoto:bytes=>({bytes})});
test('real Firestore emulator REST: intended recipient receives once, retraction and rejected commit',async()=>{
  await seed('sparkPairs/'+p,{members:{arrayValue:{values:[str('author'),str('peer')]}},status:str('active')});
  for(const u of ['author','peer'])await seed('sparkUsers/'+u,{pair_id:str(p)});
  const s=build();
  await s.send(author('once'),photo,120);
  await assert.rejects(s.open(author('once')),/unavailable/);
  await assert.rejects(s.open(who('outsider','once')),/unavailable/);
  const both=await Promise.allSettled([s.open(peer('once')),s.open(peer('once'))]);
  const successful=both.filter(r=>r.status==='fulfilled');
  assert.equal(successful.length,1,JSON.stringify(both));
  assert.deepEqual(successful[0].value,photo);
  await assert.rejects(s.open(peer('once')),/unavailable/);
  await s.send(author('retracted'),photo,120);
  await s.retract(author('retracted'));
  await assert.rejects(s.open(peer('retracted')),/unavailable/);
  await s.send(author('lostAck'),photo,120);
  const unreliable=build(async(url,query)=>{
    const result=await fetcher(url,query);
    return url.endsWith(':commit')&&result.ok?new Response('{}',{status:200}):result;
  });
  await assert.rejects(unreliable.open(peer('lostAck')),/Missing Firestore commit acknowledgment/);
  await assert.rejects(s.open(peer('lostAck')),/unavailable/);
});

test('expired photo and blocked pair never return photo bytes',async()=>{
  let now=Date.now();
  const s=makeViewOnce({repository:makeViewOnceRestRepository({projectId,getAccessToken,fetcher}),validatePhoto:bytes=>({bytes}),now:()=>now});
  await s.send(author('expired'),photo,15);
  now+=15_001;
  await assert.rejects(s.open(peer('expired')),/unavailable/);
  await s.send(author('blocked'),photo,120);
  await seed('sparkBlocks/peer/accounts/author',{created_at:str('test')});
  await assert.rejects(s.open(peer('blocked')),/unavailable/);
});

test('per-pair cleanup scans metadata only and deletes only expired photos',async()=>{
  const {makeViewOnceRestExpiry}=await import('./expiry.mjs');
  const alt='FE1234567890';
  await seed('sparkPairs/'+alt,{members:{arrayValue:{values:[str('c'),str('d')]}},status:str('active')});
  for(const u of ['c','d'])await seed('sparkUsers/'+u,{pair_id:str(alt)});
  let now=Date.now();
  let checkedQuery=false;
  const proof=(url,options)=>{
    if(url.endsWith(':runQuery')) {
      assert.deepEqual(JSON.parse(options.body).structuredQuery.select,{fields:[{fieldPath:'__name__'}]});
      checkedQuery=true;
    }
    return fetcher(url,options);
  };
  const s=makeViewOnce({repository:makeViewOnceRestRepository({projectId,getAccessToken,fetcher}),validatePhoto:bytes=>({bytes}),now:()=>now});
  const w=(uid,messageId)=>({uid,messageId,emailVerified:true,pairId:alt});
  await s.send(w('c','old'),photo,15);
  await s.send(w('c','fresh'),photo,120);
  now+=15_001;
  const expiry=makeViewOnceRestExpiry({projectId,pairId:alt,getAccessToken,service:s,now:()=>now,fetcher:proof});
  assert.equal(await expiry(),1);
  assert.equal(checkedQuery,true);
  await assert.rejects(s.open(w('d','old')),/unavailable/);
  assert.deepEqual(await s.open(w('d','fresh')),photo);
});
