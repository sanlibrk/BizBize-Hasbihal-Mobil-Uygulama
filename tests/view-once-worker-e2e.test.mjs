import test from 'node:test';
import assert from 'node:assert/strict';
import {viewOnceIngress} from '../services/view-once/worker-ingress.mjs';
import {makeViewOnceWorkerRoute} from '../services/view-once/pilot/worker-route.mjs';
import {makeViewOnce} from '../services/view-once/pilot/contract.mjs';
const PAIR='ABCDEF123456';
const JPG=Uint8Array.of(255,216,255,217);
test('ingress and one-open contract deliver only after commit, once to the recipient, and never at expiry', async()=>{
  const messages=new Map(),payloads=new Map();
  let now=1000, tail=Promise.resolve(), denyCommit=false;
  const repository={write(work){
    const commit=tail.then(async()=>{
      const m=new Map(messages), p=new Map(payloads);
      const value=await work({
        pair:()=>({status:'active',members:['sender','receiver']}),
        profile:()=>({pair_id:PAIR}),blocked:()=>false,
        message:(_,id)=>m.get(id),payload:(_,id)=>p.get(id),
        createPayload:(_,id,data)=>p.set(id,data),createMessage:(_,id,data)=>m.set(id,data),
        deletePayload:(_,id)=>p.delete(id),patchMessage:(_,id,fields)=>m.set(id,{...m.get(id),...fields}),
      });
      if(denyCommit){denyCommit=false;throw Error('No commit acknowledgement');}
      messages.clear();payloads.clear();
      for(const [k,v] of m)messages.set(k,v);
      for(const [k,v] of p)payloads.set(k,v);
      return value;
    });
    tail=commit.catch(()=>{});
    return commit;
  }};
  const service=makeViewOnce({repository,now:()=>now,validatePhoto:bytes=>Buffer.from(bytes).equals(Buffer.from(JPG))?{bytes}:null});
  const route=makeViewOnceWorkerRoute({enabled:true,pairId:PAIR,service,async verifyIdentity(token){
    const uid={s:'sender',r:'receiver',x:'outsider'}[token[0]];
    return uid?{uid,emailVerified:true}:null;
  }});
  const env={BIZ_VIEW_ONCE_ENABLED:'true',BIZ_VIEW_ONCE_PUBLIC_ORIGIN:'https://pilot.invalid',VIEW_ONCE_HANDLER:{fetch:route}};
  const call=(action,who,id,extra={})=>viewOnceIngress(new Request(env.BIZ_VIEW_ONCE_PUBLIC_ORIGIN+'/v1/view-once/'+action,{
    method:'POST',headers:{authorization:'Bearer '+who.repeat(40),'content-type':'application/json'},
    body:JSON.stringify({pairId:PAIR,messageId:id,...extra}),
  }),env);
  const photo={jpeg:Buffer.from(JPG).toString('base64'),seconds:15};
  assert.equal((await call('send','s','wrong-pair',{...photo,pairId:'FEDCBA654321'})).status,404);
  assert.equal(messages.size,0);assert.equal(payloads.size,0);
  assert.equal((await call('send','s','photo',photo)).status,200);
  assert.equal((await call('open','r','photo',{pairId:'FEDCBA654321'})).status,404);
  assert.equal((await call('open','x','photo')).status,404);
  assert.equal((await call('open','s','photo')).status,404);
  denyCommit=true;
  const failed=await call('open','r','photo');
  assert.equal(failed.status,503);assert.notEqual(failed.headers.get('content-type'),'image/jpeg');
  assert.equal(payloads.has('photo'),true);
  const both=await Promise.all([call('open','r','photo'),call('open','r','photo')]);
  assert.deepEqual(both.map(r=>r.status).sort(),[200,404]);
  assert.deepEqual(new Uint8Array(await both.find(r=>r.ok).arrayBuffer()),JPG);
  assert.equal(payloads.has('photo'),false);
  assert.equal((await call('send','s','expires',photo)).status,200);
  now+=15000;
  const expiry=await call('open','r','expires');
  assert.equal(expiry.status,404);assert.equal(payloads.has('expires'),false);
  assert.equal(messages.get('expires').view_once_expired,true);
});
