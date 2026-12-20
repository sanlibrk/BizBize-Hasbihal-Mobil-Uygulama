export type SessionUser = { id: string; email: string; emailVerified: boolean };
export type Session = { user: SessionUser };
type SecureSlot = { read(): Promise<string | null>; write(value: string): Promise<void>; clear(): Promise<void> };
type Saved = { v: 2; audience: string; token: string; user: SessionUser; issuedNoEarlierThan: number; expiresAt: number };
export type SessionStamp = { revision: number; token?: string; saved?: Saved };
const TTL = 7 * 24 * 60 * 60 * 1000;
const validToken = (value: unknown): value is string => typeof value === 'string' && /^[A-Za-z0-9_-]{43}$/.test(value);
const cleanUser = (value: unknown): SessionUser | null => {
  if (!value || typeof value !== 'object') return null;
  const u = value as Partial<SessionUser>;
  if (typeof u.id !== 'string' || !u.id || u.id.length > 128
    || typeof u.email !== 'string' || !u.email || u.email.length > 320
    || typeof u.emailVerified !== 'boolean') return null;
  return { id: u.id, email: u.email, emailVerified: u.emailVerified };
};
export class ChangedSessionError extends Error {
  constructor() { super('Oturum değişti. İşlemi yeniden dene.'); }
}
export function createSessionState({
  audience, slot, publish, now = Date.now,
}: { audience: string; slot?: SecureSlot; publish(value: Session | null): void; now?: () => number }) {
  let revision = 0;
  let current: Session | null = null;
  let queue = Promise.resolve();
  let locallyInvalid = false;
  function serial<T>(work: () => Promise<T>): Promise<T> {
    const pending = queue.then(work);
    queue = pending.then(() => undefined, () => undefined);
    return pending;
  }
  const show = (value: Session | null) => { current = value; publish(value); };
  const unchanged = (stamp: SessionStamp) => stamp.revision === revision;
  async function read(expectedRevision: number): Promise<SessionStamp> {
    if (expectedRevision !== revision) throw new ChangedSessionError();
    const raw = slot && !locallyInvalid ? await slot.read() : null;
    if (expectedRevision !== revision) throw new ChangedSessionError();
    if (validToken(raw)) return { revision: expectedRevision, token: raw }; // v1 cannot safely restore an offline identity.
    if (!raw) return { revision: expectedRevision };
    try {
      const parsed = JSON.parse(raw) as Partial<Saved>;
      const user = cleanUser(parsed.user);
      const start = parsed.issuedNoEarlierThan;
      const expiresAt = parsed.expiresAt;
      if (parsed.v === 2 && parsed.audience === audience && validToken(parsed.token) && user
        && typeof start === 'number' && Number.isSafeInteger(start) && start > 0
        && expiresAt === start + TTL && Number.isSafeInteger(expiresAt)) {
        return { revision: expectedRevision, token: parsed.token,
          saved: { v: 2, audience, token: parsed.token, user, issuedNoEarlierThan: start, expiresAt } };
      }
    } catch { /* A malformed record supplies neither identity nor token. */ }
    return { revision: expectedRevision };
  }
  return {
    current: () => current,
    unchanged,
    capture() {
      const expectedRevision = revision;
      return serial(() => read(expectedRevision));
    },
    restore(stamp: SessionStamp) {
      const saved = stamp.saved, time = now();
      if (!current && unchanged(stamp) && saved && time >= saved.issuedNoEarlierThan && time < saved.expiresAt) {
        show({ user: saved.user });
      }
    },
    accept(value: Session & { token?: string }, issuedNoEarlierThan?: number) {
      const user = cleanUser(value.user);
      if (!user) throw new Error('Sunucu geçerli bir oturum döndürmedi.');
      if (slot && !validToken(value.token)) throw new Error('Sunucu oturum anahtarı döndürmedi.');
      const ownRevision = ++revision;
      return serial(async () => {
        if (ownRevision !== revision) throw new ChangedSessionError();
        if (slot) {
          const token = value.token!;
          const start = issuedNoEarlierThan;
          const time = now();
          if (typeof start !== 'number' || !Number.isSafeInteger(start) || start <= 0 || time < start || time >= start + TTL) {
            await slot.write(token); // Backwards-compatible in-memory session, without guessed offline expiry.
          } else {
            const saved: Saved = { v: 2, audience, token, user, issuedNoEarlierThan: start, expiresAt: start + TTL };
            await slot.write(JSON.stringify(saved));
          }
          if (ownRevision !== revision) throw new ChangedSessionError();
          locallyInvalid = false;
        }
        show({ user });
      });
    },
    confirm(stamp: SessionStamp, value: Session) {
      return serial(async () => {
        if (!unchanged(stamp)) throw new ChangedSessionError();
        const user = cleanUser(value.user);
        if (!user || (stamp.saved && user.id !== stamp.saved.user.id)) {
          throw new Error('Sunucu oturumu doğrulanamadı.');
        }
        if (slot && stamp.saved
          && (user.email !== stamp.saved.user.email || user.emailVerified !== stamp.saved.user.emailVerified)) {
          await slot.write(JSON.stringify({ ...stamp.saved, user }));
        }
        if (!unchanged(stamp)) throw new ChangedSessionError();
        const result = { user };
        show(result);
        return result;
      });
    },
    forget() {
      ++revision;
      locallyInvalid = true;
      show(null);
      return serial(async () => { if (slot) await slot.clear(); });
    },
    forgetMatching(stamp: SessionStamp) {
      return serial(async () => {
        if (!unchanged(stamp)) return false;
        const stored = await read(stamp.revision);
        if (!unchanged(stamp) || stored.token !== stamp.token) return false;
        ++revision;
        locallyInvalid = true;
        show(null);
        if (slot) await slot.clear();
        return true;
      });
    },
  };
}
