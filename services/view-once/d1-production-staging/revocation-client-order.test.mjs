import assert from 'node:assert/strict';
import { test } from 'node:test';
import { closeWithPhotoRevocation, deleteWithPhotoRevocation } from './revocation-client-order.mjs';
test('pair notification retries after a successful close without requiring a reopened pair',async()=>{
 const calls=[];
 let closed=false, tries=0;
 const run=()=>closeWithPhotoRevocation({pairId:'ABCDEF123456',wasTwoPerson:true,
   close:async()=>{if(!closed){ closed=true;calls.push('close'); }},
   notify:async(kind,body)=>{assert.equal(kind,'pair');assert.equal(body.pairId,'ABCDEF123456');assert.equal(closed,true);calls.push('notify');if(++tries===1)throw Error('unavailable');}
 });
 await assert.rejects(run(),/unavailable/);
 await run();
 assert.deepEqual(calls,['close','notify','notify']);
});
test('cannot delete the cloud identity until durable acknowledgement; retries are ordered',async()=>{
 const calls=[];
 let tries=0;
 const run=()=>deleteWithPhotoRevocation({verified:true,dropPair:async()=>calls.push('pair'),
   notify:async(kind,body)=>{assert.equal(kind,'account');assert.deepEqual(body,{});calls.push('notify');if(++tries===1)throw Error('unavailable');},
   eraseProfile:async()=>calls.push('profile'),deleteIdentity:async()=>calls.push('identity')});
 await assert.rejects(run(),/unavailable/);
 assert.deepEqual(calls,['pair','notify']);
 await run();
 assert.deepEqual(calls,['pair','notify','pair','notify','profile','identity']);
});
