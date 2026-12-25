// Synthetic accounts only, with known classroom-only passwords. Exact fixed loopback destinations;
// no environment credentials, production URLs, arbitrary CLI args or destructive emulator clear.
const project='demo-yanyana', auth='http://127.0.0.1:9099', firestore='http://127.0.0.1:8185';
const a='android-demo-deniz',b='android-demo-duru',pair='ABCDEF123456';
const pass='ClassroomDemo2026!';
async function call(url,method='GET',body,missing=false) {
  const r=await fetch(url,{method,headers:{Authorization:'Bearer owner','Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
  if(missing&&r.status===404)return null;
  if(!r.ok)throw new Error('Local emulator '+r.status+' at '+new URL(url).pathname);
  return r.json();
}
const value=v=>typeof v==='string'?{stringValue:v}:v===null?{nullValue:null}:typeof v==='boolean'?{booleanValue:v}:typeof v==='number'?{doubleValue:v}:v instanceof Date?{timestampValue:v.toISOString()}:Array.isArray(v)?{arrayValue:{values:v.map(value)}}:{mapValue:{fields:fields(v)}};
const fields=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,value(v)]));
const db=firestore+'/v1/projects/'+project+'/databases/(default)/documents/';
const accounts=auth+'/identitytoolkit.googleapis.com/v1/projects/'+project+'/accounts';
for(const [uid,email] of [[a,'deniz@example.invalid'],[b,'duru@example.invalid']]){
  const listing=await call(accounts+':lookup','POST',{localId:[uid]});
  if(!listing.users?.some(u=>u.localId===uid))
    await call(accounts,'POST',{localId:uid,email,password:pass,emailVerified:true});
}
const now=new Date(), day=now.toISOString().slice(0,10);
async function seed(path,data){
  if(!await call(db+path,'GET',undefined,true))await call(db+path,'PATCH',{fields:fields(data)});
}
await seed('sparkPairs/'+pair,{members:[a,b],status:'active',created_at:now,expires_at:new Date(now.valueOf()+3600000)});
await seed('sparkUsers/'+a,{pair_id:pair});
await seed('sparkUsers/'+b,{pair_id:pair});
for(const [id,author,body,kind] of [['demo-message-1',b,'Kahvemiz için güzel bir anı bıraktım.','text'],['demo-message-2',a,'Bu hafta birlikte yürüyüşe çıkalım!','text'],['demo-task-1',b,'Birlikte bir film seçelim.','task']]){
  await seed('sparkPairs/'+pair+'/messages/'+id,{id,couple_id:pair,author_id:author,body,kind,created_at:now.toISOString(),completed_at:null,memory_id:null});
}
await seed('sparkPairs/'+pair+'/notes/demo-note-1',{id:'demo-note-1',author_id:b,day,body:'Bugün birlikte küçük bir keşif yaptık.',created_at:now.toISOString(),updated_at:now.toISOString()});
console.log('Local classroom fixtures available: deniz@example.invalid / duru@example.invalid; password: '+pass);
