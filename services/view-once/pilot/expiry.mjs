export function makeViewOnceRestExpiry({projectId,apiKey,pairId,getAccessToken,service,now=Date.now,fetcher=fetch}) {
  if(!/^[a-z][a-z0-9-]{4,29}$/.test(projectId)||!/^[A-F0-9]{12}$/.test(pairId)) throw new TypeError('Invalid cleanup scope');
  const database='projects/'+projectId+'/databases/(default)';
  const parent=database+'/documents/sparkPairs/'+pairId;
  const query=apiKey ? '?key='+encodeURIComponent(apiKey) : '';
  const prefix=parent+'/viewOncePayloads/';
  return async () => {
    const response=await fetcher('https://firestore.googleapis.com/v1/'+parent+':runQuery'+query,{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(7000),
      headers:{authorization:'Bearer '+await getAccessToken(),'content-type':'text/plain','google-cloud-resource-prefix':database,'x-goog-request-params':'project_id='+projectId},
      body:JSON.stringify({structuredQuery:{
        select:{fields:[{fieldPath:'__name__'}]},
        from:[{collectionId:'viewOncePayloads',allDescendants:false}],
        where:{fieldFilter:{field:{fieldPath:'expiresAt'},op:'LESS_THAN_OR_EQUAL',value:{integerValue:String(now())}}},
        orderBy:[{field:{fieldPath:'expiresAt'},direction:'ASCENDING'}],limit:5,
      }}),
    });
    if(!response.ok) throw new Error('Expired photo query failed');
    const rows=await response.json();
    if(!Array.isArray(rows)||rows.length>6)throw new Error('Unexpected expiry query results');
    const candidates=[];
    for(const row of rows) {
      const name=row?.document?.name;
      if(!name&&row?.readTime)continue;
      if(typeof name!=='string'||!name.startsWith(prefix)||!/^[A-Za-z0-9_-]{1,100}$/.test(name.slice(prefix.length)))
        throw new Error('Unexpected expiry document');
      candidates.push({pairId,messageId:name.slice(prefix.length)});
    }
    return service.sweepExpired(candidates);
  };
}
