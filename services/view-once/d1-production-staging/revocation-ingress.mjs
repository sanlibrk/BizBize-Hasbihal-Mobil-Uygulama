import { enqueueRevocation } from './maintenance.mjs';

const UID = /^[A-Za-z0-9_-]{1,128}$/;
const PAIR = /^[A-F0-9]{12}$/;
const reply = (status) => new Response(null, { status, headers: { 'cache-control': 'no-store' } });
export function makeRevocationIngress({ db, verify, closedPair, now = Date.now }) {
  return async function revoke(request, scope) {
    if (scope !== 'account' && scope !== 'pair') return reply(404);
    if (request.method !== 'POST' || !/^application\/json(?:;|$)/i.test(request.headers.get('content-type') ?? '')) return reply(405);
    const raw = request.headers.get('authorization')?.match(/^Bearer ([A-Za-z0-9_.-]{40,8192})$/)?.[1];
    if (!raw) return reply(401);
    try {
      const caller = await verify(raw);
      if (caller?.emailVerified !== true || !UID.test(caller.uid ?? '')) return reply(401);
      const reader = request.body?.getReader();
      if (!reader) return reply(400);
      const decoder = new TextDecoder('utf-8', { fatal:true });
      let total=0, json='';
      try {
        for (;;) {
          const part=await reader.read();
          if (part.done) break;
          total+=part.value.byteLength;
          if (total>256) { await reader.cancel();return reply(413); }
          json+=decoder.decode(part.value,{stream:true});
        }
        json+=decoder.decode();
      } finally { reader.releaseLock(); }
      const body=JSON.parse(json);
      if (!body || typeof body!=='object' || Array.isArray(body)) return reply(400);
      const t=now();
      let id=caller.uid;
      if (scope==='account') {
        // Identity derives only from the verified token. Never accept a supplied user id.
        if (Object.keys(body).length || !Number.isSafeInteger(caller.authTimeMs) ||
            caller.authTimeMs>t || t-caller.authTimeMs>4*60_000) return reply(403);
      } else {
        if (Object.keys(body).length!==1 || typeof body.pairId!=='string' || !PAIR.test(body.pairId)) return reply(400);
        if (!(await closedPair({ token:raw, uid:caller.uid, pairId:body.pairId }))) return reply(404);
        id=body.pairId;
      }
      await enqueueRevocation(db, { kind:scope, id, now:t });
      return reply(204);
    } catch(e) {
      return reply(e instanceof SyntaxError ? 400 : 503);
    }
  };
}
export function makeClosedPairCheck(project, fetcher=fetch) {
  if (!/^[a-z][a-z0-9-]{4,29}$/.test(project)) throw new TypeError('project');
  return async ({token,uid,pairId})=>{
    if (!PAIR.test(pairId) || !UID.test(uid)) return false;
    const u=new URL('https://firestore.googleapis.com/v1/projects/'+project+'/databases/(default)/documents/sparkPairs/'+pairId);
    for(const field of ['members','status']) u.searchParams.append('mask.fieldPaths',field);
    const response=await fetcher(u,{headers:{authorization:'Bearer '+token},redirect:'manual',signal:AbortSignal.timeout(4500)});
    if ([401,403,404].includes(response.status)) return false;
    if(!response.ok) throw new Error('pair check temporarily unavailable');
    const fields=(await response.json())?.fields;
    const members=fields?.members?.arrayValue?.values?.map(x=>x.stringValue);
    return fields?.status?.stringValue==='closed' && Array.isArray(members) &&
      members.length===2 && new Set(members).size===2 && members.includes(uid) &&
      members.every(x=>typeof x==='string' && UID.test(x));
  };
}
