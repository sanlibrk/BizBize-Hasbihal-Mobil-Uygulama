// Internal-only D1 lifecycle helpers. Never expose these as client routes.
const SCOPE = Object.freeze({ pair: 'pair=?', account: '(sender=? OR recipient=?)' });
export const enqueueRevocation = (db, { kind, id, now = Date.now() }) => {
  const valid = kind === 'pair' ? /^[A-F0-9]{12}$/ : kind === 'account' ? /^[A-Za-z0-9_-]{1,128}$/ : null;
  if (!valid?.test(id ?? '') || !Number.isSafeInteger(now) || now <= 0) throw new TypeError('invalid revocation');
  return db.prepare('INSERT INTO photo_revocations(kind,id,requested_at) VALUES (?,?,?) ON CONFLICT(kind,id) DO NOTHING').bind(kind,id,now).run();
};
export async function runMaintenance(db, { now = Date.now(), batchSize = 100, maxJobs = 12 } = {}) {
  if (!Number.isSafeInteger(now) || now <= 0 || !Number.isInteger(batchSize) || batchSize < 1 || batchSize > 100 || !Number.isInteger(maxJobs) || maxJobs < 1 || maxJobs > 12) throw new TypeError('invalid maintenance config');
  const bind = (sql, ...args) => db.prepare(sql).bind(...args);
  const expiry = await bind('UPDATE view_once SET jpeg=NULL WHERE (pair,message) IN (SELECT pair,message FROM view_once WHERE jpeg IS NOT NULL AND expires<=? ORDER BY expires,pair,message LIMIT ?)',now,batchSize).run();
  const jobs = await bind('SELECT kind,id FROM photo_revocations WHERE finished_at IS NULL ORDER BY COALESCE(last_attempt,0),requested_at,kind,id LIMIT ?',maxJobs).all();
  let removed = 0;
  for (const { kind,id } of jobs.results) {
    if (!Object.hasOwn(SCOPE,kind)) throw new TypeError('invalid queue entry');
    const condition = SCOPE[kind], args = kind === 'pair' ? [id] : [id,id];
    const [purged] = await db.batch([
      bind('UPDATE view_once SET jpeg=NULL WHERE (pair,message) IN (SELECT pair,message FROM view_once WHERE jpeg IS NOT NULL AND '+condition+' ORDER BY pair,message LIMIT ?)', ...args, batchSize),
      bind('UPDATE photo_revocations SET last_attempt=?,finished_at=CASE WHEN NOT EXISTS(SELECT 1 FROM view_once WHERE jpeg IS NOT NULL AND '+condition+') THEN ? END WHERE kind=? AND id=? AND finished_at IS NULL',now,...args,now,kind,id),
    ]);
    removed += purged.meta.changes;
  }
  await bind('DELETE FROM view_once WHERE (pair,message) IN (SELECT pair,message FROM view_once WHERE jpeg IS NULL AND expires<=? ORDER BY expires,pair,message LIMIT ?)',now-86_400_000,batchSize).run();
  return { expired: expiry.meta.changes, revoked: removed, jobs: jobs.results.length };
}
