import test from 'node:test';
import assert from 'node:assert/strict';
import {viewOnceIngress} from '../services/view-once/worker-ingress.mjs';
import {makeViewOnceWorkerRoute} from '../services/view-once/worker-route.mjs';
const origin='https://pilot.invalid';
const path='/v1/view-once/open';
const token='a'.repeat(40);
const request=(url=origin+path,options={})=>new Request(url,{
  method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json',
    'x-user-id':'spoofed',cookie:'private=do-not-forward'},body:JSON.stringify({pairId:'ABCDEF123456',messageId:'one'}),...options
});
const env=fetch=>({BIZ_VIEW_ONCE_ENABLED:'true',BIZ_VIEW_ONCE_PUBLIC_ORIGIN:origin,VIEW_ONCE_HANDLER:{fetch}});
test('gateway fails closed when disabled, wrong origin, wrong path, or missing authenticated binding',async()=>{
  const live=env(()=>assert.fail('no forwarding'));
  for(const config of [{...live,BIZ_VIEW_ONCE_ENABLED:'false'},{...live,VIEW_ONCE_HANDLER:undefined}]) {
    assert.equal((await viewOnceIngress(request(),config)).status,404);
  }
  for(const url of ['http://pilot.invalid'+path,'https://other.invalid'+path,origin+path+'?cache=1',origin+'/unrelated']) {
    assert.equal((await viewOnceIngress(request(url),live)).status,404);
  }
  assert.equal((await viewOnceIngress(request(undefined,{headers:{'content-type':'application/json'}}),live)).status,401);
  assert.equal((await viewOnceIngress(new Request(origin+path),live)).status,405);
});
test('gateway forwards only authentication and streams the trusted route response without cache or cookies',async()=>{
  const receive=makeViewOnceWorkerRoute({enabled:true,verifyIdentity:async v=>v===token?{uid:'receiver',emailVerified:true}:null,
    service:{open(scope){assert.equal(scope.uid,'receiver');return Uint8Array.of(255,216,255,217);}}});
  const response=await viewOnceIngress(request(),env(async req=>{
    assert.equal(req.url,'https://view-once.internal'+path);
    assert.equal(req.headers.get('cookie'),null);
    assert.equal(req.headers.get('x-user-id'),null);
    const actual=await receive(req);
    actual.headers.set('set-cookie','local=hidden');
    return actual;
  }));
  assert.equal(response.status,200);
  assert.equal(response.headers.get('content-type'),'image/jpeg');
  assert.match(response.headers.get('cache-control'),/no-store/);
  assert.equal(response.headers.get('set-cookie'),null);
  assert.deepEqual([...new Uint8Array(await response.arrayBuffer())],[255,216,255,217]);
});
test('gateway does not expose upstream redirects, wrong content types, or failures',async()=>{
  for(const fetch of [()=>Response.redirect('https://other.invalid',302),()=>new Response('wrong')]) {
    const response=await viewOnceIngress(request(),env(fetch));
    assert.equal(response.status,502);
    assert.equal(response.headers.get('location'),null);
  }
  assert.equal((await viewOnceIngress(request(),env(()=>{throw Error('not online');}))).status,503);
});
