// Server only. The caller supplies a dedicated, project-bound service credential.
// Production base URL is fixed; an alternate transport is injectable for tests.
const projectPattern = /^[a-z][a-z0-9-]{4,29}$/;
const id = /^[a-zA-Z0-9_-]{1,128}$/;
const originalTimestamp = Symbol('firestore-timestamp');
const stamp = {setToServerValue:'REQUEST_TIME'};
const own = (v,k) => Object.prototype.hasOwnProperty.call(v,k);
function encode(v) {
  if (v === null) return {nullValue:null};
  if (typeof v === 'string') return {stringValue:v};
  if (typeof v === 'boolean') return {booleanValue:v};
  if (Number.isSafeInteger(v)) return {integerValue:String(v)};
  if (v instanceof Uint8Array) return {bytesValue:Buffer.from(v).toString('base64')};
  if (v && typeof v === 'object' && own(v,originalTimestamp)) return {timestampValue:v[originalTimestamp]};
  throw new TypeError('Unexpected Firestore write value');
}
function decode(v) {
  if (own(v,'stringValue')) return v.stringValue;
  if (own(v,'booleanValue')) return v.booleanValue;
  if (own(v,'integerValue')) return Number(v.integerValue);
  if (own(v,'timestampValue')) return {[originalTimestamp]:v.timestampValue};
  if (own(v,'bytesValue')) return Uint8Array.from(Buffer.from(v.bytesValue,'base64'));
  if (own(v,'arrayValue')) return (v.arrayValue.values??[]).map(decode);
  return null;
}
function fields(data) {
  return Object.fromEntries(Object.entries(data).map(([k,v])=>[k,encode(v)]));
}
function safe(...parts) {
  if (parts.some(part=>typeof part!=='string'||!id.test(part))) throw new TypeError('Invalid document path');
  return parts.join('/');
}
class RequestError extends Error {
  constructor(status, code) { super('Firestore request failed'); this.status=status; this.code=code; }
}
export function makeViewOnceRestRepository({projectId,getAccessToken,fetcher=fetch}) {
  if (!projectPattern.test(projectId??'') || typeof getAccessToken!=='function')
    throw new TypeError('Dedicated Firestore project identity required');
  const resource='projects/'+projectId+'/databases/(default)/documents';
  const endpoint='https://firestore.googleapis.com/v1/'+resource;
  const path=(...parts)=>resource+'/'+safe(...parts);
  const pair=p=>path('sparkPairs',p);
  const message=(p,m)=>path('sparkPairs',p,'messages',m);
  const payload=(p,m)=>path('sparkPairs',p,'viewOncePayloads',m);
  return {
    async write(work) {
      const token=await getAccessToken();
      if(typeof token!=='string'||!(/^[A-Za-z0-9._~+\/-]{12,8192}$/).test(token)) throw new Error('Service credential not available');
      async function call(method,data) {
        const res=await fetcher(endpoint+':'+method,{
          method:'POST',redirect:'error',signal:AbortSignal.timeout(7000),
          headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify(data),
        });
        if (!res.ok) {
          const body=await res.json().catch(()=>null);
          throw new RequestError(res.status,body?.error?.status);
        }
        return res.status===204?null:res.json();
      }
      let retryTransaction;
      for(let attempt=0;attempt<3;attempt++) {
        const start=await call('beginTransaction',{options:{readWrite:retryTransaction?{retryTransaction}:{}}});
        const transaction=start?.transaction;
        if(typeof transaction!=='string'||!(/^[A-Za-z0-9_+/=-]{1,1024}$/).test(transaction)) throw new Error('Missing Firestore transaction');
        let committing=false,finished=false;
        const writes=[];
        async function get(name,fieldPaths) {
          const rows=await call('batchGet',{documents:[name],transaction,mask:{fieldPaths}});
          if(!Array.isArray(rows)||rows.length!==1) throw new Error('Unexpected Firestore read response');
          const row=rows[0];
          if(row?.missing===name) return undefined;
          if(row?.found?.name!==name) throw new Error('Unexpected Firestore document');
          return Object.fromEntries(Object.entries(row.found.fields??{}).map(([k,v])=>[k,decode(v)]));
        }
        function put(name,data,extra={}) {
          writes.push({update:{name,fields:fields(data)},...extra});
        }
        try {
          const value=await work({
            pair:p=>get(pair(p),['status','members']),
            profile:u=>get(path('sparkUsers',u),['pair_id']),
            blocked:async(a,b)=>(await get(path('sparkBlocks',a,'accounts',b),['__name__']))!==undefined,
            message:(p,m)=>get(message(p,m),['author_id','view_once','view_once_opened_at','created_at','server_created_at']),
            payload:async(p,m)=>{
              const d=await get(payload(p,m),['author','recipient','bytes','expiresAt']);
              return d?.bytes instanceof Uint8Array && d.bytes.length ? d : undefined;
            },
            createPayload:(p,m,d)=>put(payload(p,m),d,{currentDocument:{exists:false}}),
            createMessage:(p,m,d)=>put(message(p,m),d,{currentDocument:{exists:false},
              updateTransforms:[{fieldPath:'server_created_at',...stamp}]}),
            patchMessage:(p,m,d)=>put(message(p,m),d,{currentDocument:{exists:true},updateMask:{fieldPaths:Object.keys(d)}}),
            replaceWithTombstone:(p,m,d)=>put(message(p,m),d,{currentDocument:{exists:true},updateTransforms:[{fieldPath:'deleted_at',...stamp}]}),
            deletePayload:(p,m)=>writes.push({delete:payload(p,m)}),
          });
          // Verify the commit acknowledgment before returning any image bytes.
          committing=true;
          const ack=await call('commit',{transaction,writes});
          if (typeof ack?.commitTime!=='string'||(ack.writeResults??[]).length!==writes.length)
            throw new Error('Missing Firestore commit acknowledgment');
          finished=true;
          return value;
        } catch(e) {
          // A lost or malformed commit response is NOT retried; the image may already be consumed.
          if (!(e instanceof RequestError && e.status===409 && e.code==='ABORTED' && attempt<2)) throw e;
          retryTransaction=transaction;
        } finally {
          if(!finished&&!committing) await call('rollback',{transaction}).catch(()=>{});
        }
      }
      throw new Error('Transaction retries exhausted');
    },
  };
}
