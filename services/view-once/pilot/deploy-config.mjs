// The short-lived worker grants no authority beyond its single synthetic pair.
export const ORIGIN = 'https://bizbize-view-once-restricted-pilot.sanlibrk13.workers.dev';
export function parsePilotConfig(raw, now=Date.now()) {
  if (typeof raw !== 'string' || raw.length > 1800) return null;
  try {
    const c=JSON.parse(raw);
    if (!c || Object.keys(c).length!==6 || !['pair','uid','key','email','password','expiresAt'].every(k=>Object.hasOwn(c,k))
      || !/^[A-F0-9]{12}$/.test(c.pair) || !/^[A-Za-z0-9_-]{10,128}$/.test(c.uid)
      || !/^[A-Za-z0-9_-]{30,100}$/.test(c.key)
      || !/^sanlibrk13\+bizfoto[0-9a-z-]+-worker@gmail\.com$/.test(c.email)
      || typeof c.password!=='string' || c.password.length<24 || c.password.length>128
      || !Number.isSafeInteger(c.expiresAt) || now>=c.expiresAt || c.expiresAt-now>2*60*60*1000) return null;
    return Object.freeze({VIEW_ONCE_ENABLED:'true', VIEW_ONCE_PROJECT:'biz-bize-65c02',
      VIEW_ONCE_ORIGIN:ORIGIN, VIEW_ONCE_PAIR:c.pair, VIEW_ONCE_ACTOR_UID:c.uid,
      VIEW_ONCE_API_KEY:c.key, VIEW_ONCE_ACTOR_EMAIL:c.email, VIEW_ONCE_ACTOR_PASSWORD:c.password,
      expiresAt:c.expiresAt});
  } catch {return null;}
}
