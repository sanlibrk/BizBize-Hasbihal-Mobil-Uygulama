import { ChangedSessionError, createSessionState } from '../src/lib/native-session-state';
import test from 'node:test';
import assert from 'node:assert/strict';
const origin = 'https://backend.example.test';
const tokenA = 'A'.repeat(43), tokenB = 'B'.repeat(43);
const alice = { user: { id:'a',email:'a@example.test',emailVerified:true }, token:tokenA };
const bob = { user: { id:'b',email:'b@example.test',emailVerified:false }, token:tokenB };
function fixture(initial: string | null = null) {
 let saved = initial, time = 10000000;
 const slot = { read: async () => saved, write: async (value: string) => { saved=value; }, clear: async () => { saved=null; } };
 const make = (audience=origin, secure=true) => createSessionState({audience,slot:secure?slot:undefined,publish:()=>{},now:()=>time});
 return { make, value:()=>saved, advance:(ms:number)=>{time+=ms;}, clock:()=>time };
}
test('cold restore on a secure matching snapshot and no restore on another backend', async () => {
 const f=fixture(), writer=f.make();
 await writer.accept(alice,f.clock());
 const boot=f.make(), stamp=await boot.capture();
 boot.restore(stamp);
 assert.deepEqual(boot.current()?.user,alice.user);
 const different=f.make('https://other.example.test'), isolated=await different.capture();
 different.restore(isolated);
 assert.equal(different.current(),null);
 assert.equal(isolated.token,undefined);
});
test('legacy tokens stay online-only and expiry does not slide', async () => {
 const legacy=fixture(tokenA), cold=legacy.make(), old=await cold.capture();
 cold.restore(old);
 assert.equal(cold.current(),null);
 assert.equal(old.token,tokenA);
 const f=fixture(), s=f.make();
 await s.accept(alice,f.clock());
 const raw=f.value();
 f.advance(6*86400000);
 await s.confirm(await s.capture(),{user:{...alice.user,emailVerified:false}});
 assert.equal(JSON.parse(f.value()!).expiresAt,JSON.parse(raw!).expiresAt);
 f.advance(86400000);
 const expired=f.make(), after=await expired.capture();
 expired.restore(after);
 assert.equal(expired.current(),null);
 assert.equal(after.token,tokenA);
});
test('authoritative matching invalidation clears disk and UI', async () => {
 const f=fixture(), s=f.make();
 await s.accept(alice,f.clock());
 const stamp=await s.capture();
 assert.equal(await s.forgetMatching(stamp),true);
 assert.equal(f.value(),null);
 assert.equal(s.current(),null);
});
test('stale success and 401 cannot restore or delete another account', async () => {
 const f=fixture(), s=f.make();
 await s.accept(alice,f.clock());
 const stamp=await s.capture();
 await s.forget();
 await s.accept(bob,f.clock());
 assert.equal(await s.forgetMatching(stamp),false);
 await assert.rejects(s.confirm(stamp,alice),ChangedSessionError);
 const restarted=f.make();
 restarted.restore(await restarted.capture());
 assert.deepEqual(restarted.current()?.user,bob.user);
});
test('web cookie session uses no SecureStore', async () => {
 const f=fixture(tokenA), web=f.make(origin,false);
 await web.accept(bob,f.clock());
 const stamp=await web.capture();
 assert.equal(stamp.token,undefined);
 assert.equal(f.value(),tokenA);
 assert.equal(await web.forgetMatching(stamp),true);
 assert.equal(web.current(),null);
 assert.equal(f.value(),tokenA);
});
