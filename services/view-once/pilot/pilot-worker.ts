// Dedicated Cloudflare worker. This does not modify the notification worker.
// The only privileged identity is a Firebase Auth account scoped by Firestore rules to a synthetic pair.
import { ORIGIN, parsePilotConfig } from './deploy-config.mjs';
import { makeFirebaseRestIdentity } from './firebase-identity.mjs';
import { makeViewOnceRestHandler } from './worker-service';
type Config = {
  VIEW_ONCE_ENABLED?: string;
  VIEW_ONCE_PROJECT?: string;
  VIEW_ONCE_ORIGIN?: string;
  VIEW_ONCE_PAIR?: string;
  VIEW_ONCE_API_KEY?: string;
  VIEW_ONCE_ACTOR_UID?: string;
  VIEW_ONCE_ACTOR_EMAIL?: string;
  VIEW_ONCE_ACTOR_PASSWORD?: string;
};
const reply=(status:number,code:string)=>new Response(JSON.stringify({error:code}),{
  status,headers:{'content-type':'application/json','cache-control':'no-store','x-content-type-options':'nosniff'},
});
function getPhotoActorToken(env:Config) {
  let token: string | undefined;
  let expiresAt=0;
  let running: Promise<string> | undefined;
  return async () => {
    if(token && Date.now()<expiresAt) return token;
    running ??= (async()=>{
      const url=new URL('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword');
      url.searchParams.set('key',env.VIEW_ONCE_API_KEY!);
      const res=await fetch(url,{method:'POST',redirect:'error',signal:AbortSignal.timeout(5000),
        headers:{'content-type':'application/json'},
        body:JSON.stringify({email:env.VIEW_ONCE_ACTOR_EMAIL,password:env.VIEW_ONCE_ACTOR_PASSWORD,returnSecureToken:true}),
      });
      if(!res.ok) throw new Error('Photo actor unavailable');
      const result=await res.json() as {localId?: string; idToken?: string; expiresIn?: string};
      if(result.localId!==env.VIEW_ONCE_ACTOR_UID||!result.idToken||
        !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(result.idToken)||
        !Number.isFinite(Number(result.expiresIn))||Number(result.expiresIn)<120) throw new Error('Unexpected photo actor');
      token=result.idToken;
      expiresAt=Date.now()+(Math.min(3600,Number(result.expiresIn))-60)*1000;
      return token;
    })().finally(()=>{running=undefined;});
    return running;
  };
}
let installed: ReturnType<typeof makeViewOnceRestHandler> | undefined;
let previousEnv: Config | undefined;
let openedConfig: ReturnType<typeof parsePilotConfig> = null;
let previousSecret: string | undefined;
function configFor(raw?: string) {
  if (raw !== previousSecret) { openedConfig=parsePilotConfig(raw); previousSecret=raw; }
  return openedConfig && Date.now()<openedConfig.expiresAt ? openedConfig : null;
}
function handler(env:Config) {
    const actor=env.VIEW_ONCE_ACTOR_UID, projectId=env.VIEW_ONCE_PROJECT, pairId=env.VIEW_ONCE_PAIR;
    if(env.VIEW_ONCE_ENABLED!=='true'||!projectId||!pairId||!/^[A-F0-9]{12}$/.test(pairId)||
      !env.VIEW_ONCE_API_KEY||!actor||!env.VIEW_ONCE_ACTOR_EMAIL||!env.VIEW_ONCE_ACTOR_PASSWORD) return null;
    if(!installed||previousEnv!==env) {
      const verify=makeFirebaseRestIdentity({projectId,apiKey:env.VIEW_ONCE_API_KEY});
      installed=makeViewOnceRestHandler({
        projectId,apiKey:env.VIEW_ONCE_API_KEY,pairId,enabled:true,getAccessToken:getPhotoActorToken(env),
        verifyIdentity:async token=>{
          const identity=await verify(token);
          return identity?.emailVerified === true && identity.uid !== actor ? {uid: identity.uid, emailVerified: true} : null;
        },
      });
      previousEnv=env;
    }
    return installed;
}
export default {
  async fetch(req:Request, env:{VIEW_ONCE_PILOT_CONFIG?:string}) {
    const u=new URL(req.url);
    if (u.origin!==ORIGIN||u.search||u.hash) return reply(404,'not-found');
    const cfg=configFor(env.VIEW_ONCE_PILOT_CONFIG);
    const current=cfg && handler(cfg);
    return current ? current.fetch(req) : reply(404,'not-found');
  },
  async scheduled(_event:unknown,env:{VIEW_ONCE_PILOT_CONFIG?:string}) {
    const cfg=configFor(env.VIEW_ONCE_PILOT_CONFIG);
    if(cfg) await handler(cfg)?.runExpiry();
  },
};
