import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeFirebaseRestIdentity} from './firebase-identity.mjs';
const projectId='demo-bizbize', now=()=> 1_800_000_000_000, apiKey='synthetic_test_placeholder_public_key';
const good={aud:projectId,iss:'https://securetoken.google.com/'+projectId,sub:'synthetic-user',email_verified:true,auth_time:1_799_999_900,iat:1_799_999_950,exp:1_800_000_010};
const goodUser={localId:good.sub,emailVerified:true,validSince:String(good.auth_time)};
const token=c=>'synthetic.'+Buffer.from(JSON.stringify(c)).toString('base64url')+'.synthetic';
function fake(user=goodUser,status=200) {
  return async (url,options)=>{
    assert.equal(url.origin,'https://identitytoolkit.googleapis.com');
    assert.equal(url.pathname,'/v1/accounts:lookup');
    assert.equal(url.searchParams.get('key'),apiKey);
    assert.equal(options.redirect,'error');
    assert.equal(typeof JSON.parse(options.body).idToken,'string');
    return new Response(JSON.stringify({users:[user]}),{status});
  };
}
const verifyWith=(fetcher=fake())=>makeFirebaseRestIdentity({projectId,apiKey,now,fetcher});
test('exact token must be accepted by the upstream Firebase service',async()=>{
  assert.deepEqual(await verifyWith()(token(good)),{uid:good.sub,emailVerified:true});
  assert.equal(await verifyWith(fake(goodUser,401))(token(good)),null);
  assert.equal(await verifyWith(async()=>{throw Error('offline')})(token(good)),null);
});
test('disabled, unverified, revoked, deleted, mismatched and expired identities fail closed',async()=>{
  for (const user of [{...goodUser,disabled:true},{...goodUser,emailVerified:false},
    {...goodUser,validSince:String(good.auth_time+1)},{...goodUser,localId:'different-user'},
    {...goodUser,validSince:undefined},null])
    assert.equal(await verifyWith(fake(user))(token(good)),null,JSON.stringify(user));
  for(const claims of [{...good,aud:'other-project'},{...good,exp:1_800_000_000},{...good,email_verified:false}])
    assert.equal(await verifyWith()(token(claims)),null,JSON.stringify(claims));
});
