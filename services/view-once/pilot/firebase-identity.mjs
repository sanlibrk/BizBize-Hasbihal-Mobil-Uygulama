// Firebase itself authenticates the exact ID token through accounts.lookup.
// Token claims are read only after the project-bound service accepts that token.
const PROJECT=/^[a-z][a-z0-9-]{4,29}$/;
const API_KEY=/^[A-Za-z0-9_-]{30,100}$/;
const UID=/^[A-Za-z0-9_-]{1,128}$/;
const JWT=/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
export function makeFirebaseRestIdentity({projectId,apiKey,fetcher=fetch,now=Date.now}) {
  if(!PROJECT.test(projectId??'')||!API_KEY.test(apiKey??'')) throw new TypeError('Project-bound Firebase client configuration required');
  const target=new URL('https://identitytoolkit.googleapis.com/v1/accounts:lookup');
  target.searchParams.set('key',apiKey);
  target.searchParams.set('fields','users(localId,emailVerified,disabled,validSince,tenantId)');
  return async token=>{
    if(typeof token!=='string'||token.length>8192||!JWT.test(token)) return null;
    try {
      const response=await fetcher(target,{
        method:'POST',redirect:'error',headers:{'content-type':'application/json'},
        body:JSON.stringify({idToken:token}),signal:AbortSignal.timeout(5000),
      });
      if(!response.ok) return null;
      const account=await response.json();
      if(!Array.isArray(account?.users)||account.users.length!==1) return null;
      const user=account.users[0];
      if(!UID.test(user?.localId??'')||user.emailVerified!==true||user.disabled===true||user.tenantId||
        typeof user.validSince!=='string'||!(/^\d{1,12}$/).test(user.validSince)) return null;
      const part=token.split('.')[1];
      const claims=JSON.parse(Buffer.from(part,'base64url').toString('utf8'));
      const seconds=Math.floor(now()/1000);
      if(claims.aud!==projectId||claims.iss!=='https://securetoken.google.com/'+projectId||
        claims.sub!==user.localId||claims.email_verified!==true||claims.firebase?.tenant||
        !Number.isSafeInteger(claims.auth_time)||claims.auth_time<Number(user.validSince)||
        !Number.isSafeInteger(claims.iat)||claims.iat<claims.auth_time||claims.iat>seconds||
        !Number.isSafeInteger(claims.exp)||claims.exp<=seconds) return null;
      return {uid:user.localId,emailVerified:true};
    } catch { return null; }
  };
}
