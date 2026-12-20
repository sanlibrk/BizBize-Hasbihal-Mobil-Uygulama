// Same-worker ingress for a separately authenticated, trusted view-once handler.
// The handler must verify Firebase identity and commit the one-use transaction
// before returning bytes. The existing scheduled push worker stays independent.
const pathAllowed = /^\/v1\/view-once\/(send|open|retract)$/;
const headers = {
  'cache-control': 'no-store, max-age=0',
  'pragma': 'no-cache',
  'x-content-type-options': 'nosniff',
};
const reject = (status) => new Response(null, { status, headers });

export async function viewOnceIngress(req, env) {
  const url = new URL(req.url);
  const binding = env.VIEW_ONCE_HANDLER;
  if (env.BIZ_VIEW_ONCE_ENABLED !== 'true' ||
      typeof env.BIZ_VIEW_ONCE_PUBLIC_ORIGIN !== 'string' ||
      url.protocol !== 'https:' || env.BIZ_VIEW_ONCE_PUBLIC_ORIGIN !== url.origin ||
      url.search || !pathAllowed.test(url.pathname) || typeof binding?.fetch !== 'function') {
    return reject(404);
  }
  if (req.method !== 'POST') return reject(405);
  const authorization = req.headers.get('authorization');
  if (!/^Bearer [A-Za-z0-9_.-]{40,8192}$/.test(authorization ?? '')) return reject(401);
  if (!/^application\/json(?:;|$)/i.test(req.headers.get('content-type') ?? '')) return reject(415);
  // Never forward a cookie, caller identity header, or user-controlled host.
  const internal = new Request('https://view-once.internal' + url.pathname, {
    method: 'POST', redirect: 'error', duplex: 'half', signal: req.signal,
    headers: { authorization, 'content-type': 'application/json' }, body: req.body,
  });
  try {
    const res = await binding.fetch(internal);
    if (res.status >= 300 && res.status < 400) return reject(502);
    const type = res.headers.get('content-type')?.split(';')[0].toLowerCase();
    if (res.ok && type !== (url.pathname.endsWith('/open') ? 'image/jpeg' : 'application/json')) return reject(502);
    if (type !== 'application/json' && !(res.ok && type === 'image/jpeg')) return reject(res.ok ? 502 : res.status);
    const out = new Headers(headers);
    out.set('content-type',type);
    if (type === 'image/jpeg') out.set('content-disposition','inline');
    return new Response(res.body, { status: res.status, headers: out });
  } catch {
    return reject(503);
  }
}
