// Real Firebase client SDK smoke against the already-seeded, local emulator only.
import assert from 'node:assert/strict';
import {initializeApp,deleteApp} from 'firebase/app';
import {initializeAuth,connectAuthEmulator,signInWithEmailAndPassword,inMemoryPersistence} from 'firebase/auth';
import {getFirestore,connectFirestoreEmulator,doc,getDocFromServer,setDoc,collection,getDocsFromServer} from 'firebase/firestore';
import {randomUUID} from 'node:crypto';
const pair='ABCDEF123456', pass='ClassroomDemo2026!';
async function client(email){
  const app=initializeApp({apiKey:'demo-key-not-a-secret',projectId:'demo-yanyana'},randomUUID());
  const auth=initializeAuth(app,{persistence:inMemoryPersistence});
  connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});
  const db=getFirestore(app);connectFirestoreEmulator(db,'127.0.0.1',8185);
  const {user}=await signInWithEmailAndPassword(auth,email,pass);
  assert.equal(user.emailVerified,true);
  assert.equal((await getDocFromServer(doc(db,'sparkUsers',user.uid))).data().pair_id,pair);
  return {app,db,user};
}
const a=await client('deniz@example.invalid'),b=await client('duru@example.invalid');
try{
  assert.deepEqual((await getDocFromServer(doc(a.db,'sparkPairs',pair))).data().members,[a.user.uid,b.user.uid]);
  assert.ok((await getDocsFromServer(collection(a.db,'sparkPairs',pair,'messages'))).size>=3);
  const id=randomUUID(),now=new Date().toISOString(),msg={id,couple_id:pair,author_id:a.user.uid,kind:'text',body:'Android local SDK smoke',created_at:now,completed_at:null,memory_id:null};
  await setDoc(doc(a.db,'sparkPairs',pair,'messages',id),msg);
  assert.equal((await getDocFromServer(doc(b.db,'sparkPairs',pair,'messages',id))).data().body,msg.body);
  await assert.rejects(setDoc(doc(b.db,'sparkPairs',pair,'messages',randomUUID()),msg));
  assert.ok((await getDocsFromServer(collection(b.db,'sparkPairs',pair,'notes'))).size>=1);
  console.log('PASS: two verified local accounts, active pair, SDK chat write/peer read, forged author rejected, memory read');
} finally {await deleteApp(a.app);await deleteApp(b.app);}
