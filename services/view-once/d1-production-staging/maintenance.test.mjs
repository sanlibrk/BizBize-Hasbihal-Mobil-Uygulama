import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Miniflare } from 'miniflare';
import { enqueueRevocation, runMaintenance } from './maintenance.mjs';
const a='ABCDEF123456',b='FEDCBA654321',c='123456789ABC';
const now=100000000;
async function setup(t) {
 const mf = new Miniflare({modules:true,script:'export default { fetch(){return new Response(null,{status:404})} }',d1Databases:['PHOTOS']});
 t.after(()=>mf.dispose());
 const db=await mf.getD1Database('PHOTOS');
 await db.prepare('CREATE TABLE view_once(pair TEXT,message TEXT,sender TEXT,recipient TEXT,born INTEGER,expires INTEGER,jpeg TEXT,PRIMARY KEY(pair,message)) WITHOUT ROWID').run();
 for (const sql of (await readFile(new URL('./0002_photo_maintenance.sql',import.meta.url),'utf8')).split(';').filter(x=>x.trim())) await db.prepare(sql).run();
 const add=(pair,message,sender,recipient,expires)=>db.prepare('INSERT INTO view_once VALUES(?,?,?,?,?,?,?)').bind(pair,message,sender,recipient,now-600,expires,'fixture');
 const live=async()=> (await db.prepare('SELECT message FROM view_once WHERE jpeg IS NOT NULL ORDER BY message').all()).results.map(x=>x.message);
 return {db,add,live};
}
test('bounded expiry, scoped deletion, retries and idempotence',async t=>{
 const {db,add,live}=await setup(t);
 await db.batch([add(a,'r1','one','two',now+500),add(a,'r2','one','two',now+500),add(a,'r3','one','two',now+500),add(b,'p1','four','two',now+500),add(b,'p2','two','four',now+500),add(b,'x1','five','six',now-1),add(c,'x2','five','six',now-2),add(c,'keep','five','six',now+500)]);
 await enqueueRevocation(db,{kind:'pair',id:a,now});
 await enqueueRevocation(db,{kind:'account',id:'four',now});
 let calls=0;
 const flaky={prepare:db.prepare.bind(db),batch:async statements=>{if(++calls===1)throw new Error('synthetic transient');return db.batch(statements)}};
 await assert.rejects(runMaintenance(flaky,{now,batchSize:2}),/synthetic transient/);
 assert.equal((await db.prepare('SELECT count(*) n FROM photo_revocations WHERE finished_at IS NULL').first()).n,2);
 assert.deepEqual(await live(),['keep','p1','p2','r1','r2','r3']);
 assert.deepEqual(await runMaintenance(db,{now:now+1,batchSize:2}),{expired:0,revoked:4,jobs:2});
 assert.deepEqual(await live(),['keep','r3']);
 assert.deepEqual(await runMaintenance(db,{now:now+2,batchSize:2}),{expired:0,revoked:1,jobs:1});
 await enqueueRevocation(db,{kind:'pair',id:a,now:now+3});
 assert.deepEqual(await runMaintenance(db,{now:now+3,batchSize:2}),{expired:0,revoked:0,jobs:0});
 assert.deepEqual(await live(),['keep']);
});
test('batch cap preserves untouched expiry rows for the next sweep',async t=>{
 const {db,add,live}=await setup(t);
 await db.batch([add(a,'a','one','two',now-3),add(a,'b','one','two',now-2),add(a,'c','one','two',now-1),add(a,'future','one','two',now+20)]);
 assert.equal((await runMaintenance(db,{now,batchSize:2})).expired,2);
 assert.deepEqual(await live(),['c','future']);
 assert.equal((await runMaintenance(db,{now,batchSize:2})).expired,1);
 assert.deepEqual(await live(),['future']);
 await assert.rejects(runMaintenance(db,{now,batchSize:101}),TypeError);
 assert.throws(()=>enqueueRevocation(db,{kind:'pair',id:'*',now}),TypeError);
});
