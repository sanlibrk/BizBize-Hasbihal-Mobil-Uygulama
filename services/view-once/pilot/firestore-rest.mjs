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
export function makeViewOnceRestRepository({projectId,apiKey,getAccessToken,fetcher=fetch}) {
  if (!projectPattern.test(projectId??'') || typeof getAccessToken!=='function')
    throw new TypeError('Dedicated Firestore project identity required');
  const database='projects/'+projectId+'/databases/(default)';
  const resource=database+'/documents';
  const clientKey=apiKey ? '?key='+encodeURIComponent(apiKey) : '';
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
        const res=await fetcher(endpoint+':'+method+clientKey,{
          method:'POST',redirect:'error',signal:AbortSignal.timeout(7000),
          headers:{authorization:'Bearer '+token,'content-type':'text/plain',
            'google-cloud-resource-prefix':database,'x-goog-request-params':'project_id='+projectId},body:JSON.stringify(data),
        });
        if (!res.ok) {
          const body=await res.json().catch(()=>null);
          throw new RequestError(res.status,body?.error?.status);
        }
        return res.status===204?null:res.json();
      }
      // Firebase client transactions are optimistic: pin each document read to its
      // version in an atomic Commit, including absent documents (e.g. no block).
      // Do not send image bytes if the commit outcome is unknown.
      for(let attempt=0;attempt<3;attempt++) {
        const reads=new Map();
        const writes=new Map();
        function remember(name, precondition) {
          const old=reads.get(name);
          if(old && JSON.stringify(old)!==JSON.stringify(precondition))
            throw new RequestError(409,'ABORTED');
          reads.set(name,precondition);
        }
        async function get(name,fieldPaths) {
          const rows=await call('batchGet',{documents:[name],mask:{fieldPaths}});
          if(!Array.isArray(rows)||rows.length!==1) throw new Error('Unexpected Firestore read response');
          const row=rows[0];
          if(row?.missing===name) {
            remember(name,{exists:false});
            return undefined;
          }
          if(row?.found?.name!==name||typeof row.found.updateTime!=='string')
            throw new Error('Unexpected Firestore document/version');
          remember(name,{updateTime:row.found.updateTime});
          return Object.fromEntries(Object.entries(row.found.fields??{}).map(([k,v])=>[k,decode(v)]));
        }
        function queue(name,change,expected) {
          if(writes.has(name)) throw new Error('Duplicate Firestore mutation');
          const version=reads.get(name);
          if(expected===true && !version?.updateTime)
            throw new Error('Cannot update an unread or missing document');
          if(expected===false && version?.updateTime)
            throw new RequestError(409,'ABORTED');
          writes.set(name,{...change,currentDocument:version??{exists:false}});
        }
        function put(name,data,expected,extra={}) {
          queue(name,{update:{name,fields:fields(data)},...extra},expected);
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
            createPayload:(p,m,d)=>put(payload(p,m),d,false),
            createMessage:(p,m,d)=>put(message(p,m),d,false,{
              updateTransforms:[{fieldPath:'server_created_at',...stamp}]}),
            patchMessage:(p,m,d)=>put(message(p,m),d,true,{updateMask:{fieldPaths:Object.keys(d)}}),
            replaceWithTombstone:(p,m,d)=>put(message(p,m),d,true,{updateTransforms:[{fieldPath:'deleted_at',...stamp}]}),
            deletePayload:(p,m)=>{
              const name=payload(p,m);
              if(!reads.has(name)) throw new Error('Cannot delete an unread payload');
              if(reads.get(name)?.updateTime) queue(name,{delete:name},true);
            },
          });
          const operations=[...writes.values()];
          for(const [name,version] of reads)
            if(!writes.has(name)) operations.push({verify:name,currentDocument:version});
          const ack=await call('commit',{writes:operations});
          if (typeof ack?.commitTime!=='string'||(ack.writeResults??[]).length!==operations.length)
            throw new Error('Missing Firestore commit acknowledgment');
          return value;
        } catch(e) {
          // Only an explicit contention/precondition rejection may be retried.
          const conflict = e instanceof RequestError && (
            (e.status===409 && (e.code==='ABORTED'||e.code==='ALREADY_EXISTS')) ||
            (e.status===400 && e.code==='FAILED_PRECONDITION'));
          if(!conflict||attempt===2) throw e;
        }
      }
      throw new Error('Transaction retries exhausted');
    },
  };
}
