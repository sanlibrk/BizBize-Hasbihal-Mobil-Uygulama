// Staging only: original pilot route remains time- and pair-limited.
import { runMaintenance } from './maintenance.mjs';
import { makeClosedPairCheck, makeRevocationIngress } from './revocation-ingress.mjs';
// bizbize-d1-pilot-candidate/contract.mjs
var VIEW_ONCE_SECONDS = Object.freeze([15, 30, 60, 90, 120]);
var RETRACT_MS = 15 * 60 * 1e3;
var OnceError = class extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
};

// bizbize-d1-pilot-candidate/worker-route.mjs
var jsonHeaders = { "content-type": "application/json", "cache-control": "no-store, max-age=0", "pragma": "no-cache", "x-content-type-options": "nosniff" };
var json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: jsonHeaders });
var MAX_BODY = 162e3;
var JPEG = /^[A-Za-z0-9+/]+={0,2}$/;
async function readBounded(req) {
  const reader = req.body?.getReader();
  if (!reader) throw new TypeError("body");
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let str2 = "", size = 0;
  try {
    for (; ; ) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY) throw new TypeError("body size");
      str2 += decoder.decode(value, { stream: true });
    }
    return JSON.parse(str2 + decoder.decode());
  } catch (e) {
    await reader.cancel().catch(() => {
    });
    throw e;
  }
}
function makeViewOnceWorkerRoute({ enabled = false, pairId, verifyIdentity, service }) {
  return async (req) => {
    if (!enabled) return json({ error: "not-found" }, 404);
    const url = new URL(req.url);
    const action = /^\/v1\/view-once\/(send|open|retract)$/.exec(url.pathname)?.[1];
    if (!action) return json({ error: "not-found" }, 404);
    if (req.method !== "POST" || !/^application\/json(?:;|$)/i.test(req.headers.get("content-type") ?? "")) return json({ error: "method-not-allowed" }, 405);
    const bearer = req.headers.get("authorization")?.match(/^Bearer ([A-Za-z0-9_.-]{40,8192})$/)?.[1];
    if (!bearer) return json({ error: "unauthenticated" }, 401);
    try {
      const identity = await verifyIdentity(bearer);
      if (identity?.emailVerified !== true || !identity.uid) return json({ error: "unauthenticated" }, 401);
      const body = await readBounded(req);
      if (!body || typeof body !== "object" || Array.isArray(body) || Object.keys(body).some((k) => !["pairId", "messageId", "jpeg", "seconds"].includes(k)) || typeof body.pairId !== "string" || typeof body.messageId !== "string") return json({ error: "invalid" }, 400);
      if (!/^[A-F0-9]{12}$/.test(pairId ?? "") || body.pairId !== pairId) return json({ error: "not-found" }, 404);
      const scope = { token: bearer, uid: identity.uid, emailVerified: identity.emailVerified, pairId, messageId: body.messageId };
      if (action === "send") {
        if (!VIEW_ONCE_SECONDS.includes(body.seconds) || typeof body.jpeg !== "string" || body.jpeg.length > 16e4 || !JPEG.test(body.jpeg)) return json({ error: "invalid" }, 400);
        return json(await service.send(scope, Uint8Array.from(atob(body.jpeg), (c) => c.charCodeAt(0)), body.seconds));
      }
      if ("jpeg" in body || "seconds" in body) return json({ error: "invalid" }, 400);
      if (action === "retract") return json(await service.retract(scope));
      const bytes = await service.open(scope);
      return new Response(bytes, { headers: { ...jsonHeaders, "content-type": "image/jpeg", "content-disposition": "inline" } });
    } catch (e) {
      if (e?.status === 403 && e?.code === "PERMISSION_DENIED") return json({ error: "unavailable" }, 404);
      if (e instanceof OnceError) return json({ error: e.code }, ["invalid-photo", "invalid-duration"].includes(e.code) ? 400 : 404);
      if (e instanceof SyntaxError || e instanceof TypeError) return json({ error: "invalid" }, 400);
      return json({ error: "unavailable" }, 503);
    }
  };
}

// bizbize-d1-pilot-candidate/firebase-identity.mjs
var PROJECT = /^[a-z][a-z0-9-]{4,29}$/;
var API_KEY = /^[A-Za-z0-9_-]{30,100}$/;
var UID = /^[A-Za-z0-9_-]{1,128}$/;
var JWT = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
function makeFirebaseRestIdentity({ projectId, apiKey, fetcher = fetch, now = Date.now }) {
  if (!PROJECT.test(projectId ?? "") || !API_KEY.test(apiKey ?? "")) throw new TypeError("Project-bound Firebase client configuration required");
  const target = new URL("https://identitytoolkit.googleapis.com/v1/accounts:lookup");
  target.searchParams.set("key", apiKey);
  target.searchParams.set("fields", "users(localId,emailVerified,disabled,validSince,tenantId)");
  return async (token) => {
    if (typeof token !== "string" || token.length > 8192 || !JWT.test(token)) return null;
    try {
      const response = await fetcher(target, {
        method: "POST",
        redirect: "manual",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ idToken: token }),
        signal: AbortSignal.timeout(5e3)
      });
      if (!response.ok) return null;
      const account = await response.json();
      if (!Array.isArray(account?.users) || account.users.length !== 1) return null;
      const user = account.users[0];
      if (!UID.test(user?.localId ?? "") || user.emailVerified !== true || user.disabled === true || user.tenantId || typeof user.validSince !== "string" || !/^\d{1,12}$/.test(user.validSince)) return null;
      const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
      const decoded = Uint8Array.from(atob(part), (c) => c.charCodeAt(0));
      const claims = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(decoded));
      const seconds = Math.floor(now() / 1e3);
      if (claims.aud !== projectId || claims.iss !== "https://securetoken.google.com/" + projectId || claims.sub !== user.localId || claims.email_verified !== true || claims.firebase?.tenant || !Number.isSafeInteger(claims.auth_time) || claims.auth_time < Number(user.validSince) || !Number.isSafeInteger(claims.iat) || claims.iat < claims.auth_time || claims.iat > seconds || !Number.isSafeInteger(claims.exp) || claims.exp <= seconds) return null;
      return { uid: user.localId, emailVerified: true, authTimeMs: claims.auth_time * 1000 };
    } catch {
      return null;
    }
  };
}

// bizbize-d1-pilot-candidate/pair.mjs
var PAIR = /^[A-F0-9]{12}$/;
var UID2 = /^[\w-]{1,128}$/;
function makePairEligibility({ projectId, fetcher = fetch }) {
  if (!/^[a-z][a-z0-9-]{4,29}$/.test(projectId)) throw new TypeError("project");
  const root = "https://firestore.googleapis.com/v1/projects/" + projectId + "/databases/(default)/documents/";
  async function get(token, path, fields2) {
    const u = new URL(root + path);
    for (const field of fields2) u.searchParams.append("mask.fieldPaths", field);
    const res = await fetcher(u, { headers: { authorization: "Bearer " + token }, redirect: "manual", signal: AbortSignal.timeout(4e3) });
    return res.ok ? (await res.json()).fields : null;
  }
  return async function eligible({ token, pairId, uid }) {
    if (!PAIR.test(pairId) || !UID2.test(uid)) return null;
    try {
      const pair = await get(token, "sparkPairs/" + pairId, ["status", "members"]);
      const ids = pair?.members?.arrayValue?.values?.map((x) => x.stringValue);
      if (pair?.status?.stringValue !== "active" || !Array.isArray(ids) || ids.length !== 2 || !ids.includes(uid) || new Set(ids).size !== 2 || ids.some((id) => !UID2.test(id ?? ""))) return null;
      const peer = ids.find((id) => id !== uid);
      const [own, other] = await Promise.all([uid, peer].map((id) => get(token, "sparkUsers/" + id, ["pair_id"])));
      return own?.pair_id?.stringValue === pairId && other?.pair_id?.stringValue === pairId ? peer : null;
    } catch {
      return null;
    }
  };
}

// bizbize-d1-pilot-candidate/storage.mjs
var PAIR2 = /^[A-F0-9]{12}$/;
var ID = /^[\w-]{1,100}$/;
var UID3 = /^[\w-]{1,128}$/;
var deny = () => {
  throw new OnceError("unavailable");
};
function makeStorage({ db, eligible, validatePhoto, now = Date.now }) {
  const one = (sql, ...args) => db.prepare(sql).bind(...args).first();
  const run = (sql, ...args) => db.prepare(sql).bind(...args).run();
  const notRevoked = "NOT EXISTS (SELECT 1 FROM photo_revocations WHERE (kind='pair' AND id=?) OR (kind='account' AND id IN (?,?)))";
  async function stillAllowed(pairId,sender,recipient) {
    const row = await one("SELECT "+notRevoked+" AS allowed", pairId,sender,recipient);
    return row?.allowed === 1;
  }
  async function partner(s) {
    if (!PAIR2.test(s.pairId) || !ID.test(s.messageId) || !UID3.test(s.uid) || s.emailVerified !== true) deny();
    const peer = await eligible(s);
    if (!UID3.test(peer ?? "") || peer === s.uid) deny();
    return peer;
  }
  return {
    async send(s, bytes, seconds) {
      if (!VIEW_ONCE_SECONDS.includes(seconds)) throw new OnceError("invalid-duration");
      const photo = validatePhoto(bytes);
      if (!photo) throw new OnceError("invalid-photo");
      const recipient = await partner(s), t = now(), { pairId, messageId, uid } = s;
      const data = btoa(Array.from(photo.bytes, (b) => String.fromCharCode(b)).join(""));
      const row = await one(
        "INSERT INTO view_once(pair,message,sender,recipient,born,expires,jpeg) SELECT ?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM view_once WHERE pair=? AND jpeg IS NOT NULL AND expires>?)<20 AND " + notRevoked + " ON CONFLICT(pair,message) DO NOTHING RETURNING message,expires",
        pairId,
        messageId,
        uid,
        recipient,
        t,
        t + seconds * 1e3,
        data,
        pairId,
        t,
        pairId,
        uid,
        recipient
      );
      if (!row) deny();
      return { id: row.message, expiresAt: new Date(row.expires).toISOString() };
    },
    async open(s) {
      const sender = await partner(s), { pairId, messageId, uid } = s, t = now();
      const base = "pair=? AND message=? AND recipient=? AND sender=? AND expires>? AND jpeg IS NOT NULL";
      if (!await stillAllowed(pairId,sender,uid)) deny();
      const original = await one("SELECT born,expires FROM view_once WHERE " + base, pairId, messageId, uid, sender, t);
      if (!original || original.expires <= now()) deny();
      const q = db.prepare("DELETE FROM view_once WHERE " + base + " AND born=? AND expires=? AND " + notRevoked + " RETURNING jpeg,expires").bind(pairId, messageId, uid, sender, now(), original.born, original.expires, pairId, sender, uid);
      const mark = db.prepare("INSERT INTO view_once(pair,message,sender,recipient,born,expires,jpeg) SELECT ?,?,?,?,?,?,NULL WHERE changes()=1 AND NOT EXISTS(SELECT 1 FROM view_once WHERE pair=? AND message=?)").bind(pairId, messageId, sender, uid, original.born, original.expires, pairId, messageId);
      const [removed] = await db.batch([q, mark]);
      const row = removed?.results?.[0];
      if (!row || typeof row.jpeg !== "string" || row.expires <= now()) deny();
      if (await partner(s) !== sender || !await stillAllowed(pairId,sender,uid) || row.expires <= now()) deny();
      return Uint8Array.from(atob(row.jpeg), (c) => c.charCodeAt(0));
    },
    async retract(s) {
      const peer = await partner(s), t = now();
      const row = await one("UPDATE view_once SET jpeg=NULL WHERE pair=? AND message=? AND sender=? AND recipient=? AND born<=? AND born>? RETURNING message", s.pairId, s.messageId, s.uid, peer, t, t - 9e5);
      if (!row) deny();
      return { id: row.message };
    },
    async sweep() {
      const t = now();
      const expired = await run("UPDATE view_once SET jpeg=NULL WHERE (pair,message) IN (SELECT pair,message FROM view_once WHERE expires<=? AND jpeg IS NOT NULL ORDER BY expires LIMIT 100)", t);
      await run("DELETE FROM view_once WHERE (pair,message) IN (SELECT pair,message FROM view_once WHERE expires<? AND jpeg IS NULL ORDER BY expires LIMIT 100)", t - 864e5);
      return expired.meta.changes;
    }
  };
}

// bizbize-d1-pilot-candidate/chat-marker.mjs
var deny2 = () => {
  throw new OnceError("unavailable");
};
var fields = ["id", "couple_id", "author_id", "kind", "body", "view_once", "view_once_expires_at", "view_once_opened_at", "deleted_at"];
var str = (f) => ({ stringValue: f });
function makeChatMarkers({ projectId, fetcher = fetch, now = Date.now }) {
  if (!/^[a-z][a-z0-9-]{4,29}$/.test(projectId)) throw TypeError("project");
  const db = "projects/" + projectId + "/databases/(default)/documents";
  function name(s) {
    if (!/^[A-F0-9]{12}$/.test(s.pairId) || !/^[-_\w]{1,100}$/.test(s.messageId) || !/^[-_\w]{1,128}$/.test(s.uid) || !/^[-_.\w]{40,8192}$/.test(s.token)) deny2();
    return db + "/sparkPairs/" + s.pairId + "/messages/" + s.messageId;
  }
  async function request(s, url, body) {
    const r = await fetcher(url, {
      method: body ? "POST" : "GET",
      redirect: "manual",
      signal: AbortSignal.timeout(4500),
      headers: { "content-type": "application/json", authorization: "Bearer " + s.token },
      ...body ? { body: JSON.stringify(body) } : {}
    });
    if (!r.ok) deny2();
    const data = await r.json();
    if (!data || typeof data !== "object") deny2();
    return data;
  }
  async function load(s) {
    const n = name(s), url = new URL("https://firestore.googleapis.com/v1/" + n);
    for (const field of fields) url.searchParams.append("mask.fieldPaths", field);
    const d = await request(s, url);
    const f = d.fields;
    if (d.name !== n || f?.id?.stringValue !== s.messageId || f?.couple_id?.stringValue !== s.pairId || f?.kind?.stringValue !== "text" || f?.body?.stringValue !== "Tek seferlik foto\u011Fraf" || f?.view_once?.booleanValue !== true || f.deleted_at || !/^[-_\w]{1,128}$/.test(f?.author_id?.stringValue ?? "") || !d.updateTime) deny2();
    return { name: n, author: f.author_id.stringValue, expires: Date.parse(f.view_once_expires_at?.stringValue ?? ""), opened: !!f.view_once_opened_at, updateTime: d.updateTime };
  }
  const commit = (s, write) => request(s, "https://firestore.googleapis.com/v1/" + db + ":commit", { writes: [write] });
  return {
    load,
    async publish(s, expiresAt) {
      const t = now();
      if (!Number.isFinite(Date.parse(expiresAt)) || Date.parse(expiresAt) <= t || Date.parse(expiresAt) > t + 12e4) deny2();
      const f = {
        id: str(s.messageId),
        couple_id: str(s.pairId),
        author_id: str(s.uid),
        kind: str("text"),
        body: str("Tek seferlik foto\u011Fraf"),
        created_at: str(new Date(t).toISOString()),
        completed_at: { nullValue: null },
        memory_id: { nullValue: null },
        view_once: { booleanValue: true },
        view_once_expires_at: str(expiresAt)
      };
      const r = await commit(s, {
        update: { name: name(s), fields: f },
        currentDocument: { exists: false },
        updateTransforms: [{ fieldPath: "server_created_at", setToServerValue: "REQUEST_TIME" }]
      });
      if (r.writeResults?.length !== 1) deny2();
    },
    async opened(s, m, at = now()) {
      if (m.author === s.uid || m.opened || !Number.isFinite(m.expires) || m.expires <= at) deny2();
      const r = await commit(s, {
        update: { name: name(s), fields: { view_once_opened_at: str(new Date(at).toISOString()) } },
        updateMask: { fieldPaths: ["view_once_opened_at"] },
        currentDocument: { updateTime: m.updateTime }
      });
      if (r.writeResults?.length !== 1) deny2();
    },
    async retracted(s, m) {
      if (m.author !== s.uid) deny2();
      const r = await commit(s, {
        update: { name: name(s), fields: { body: str("Bu mesaj silindi") } },
        updateMask: { fieldPaths: ["body", "view_once", "view_once_expires_at", "view_once_opened_at"] },
        updateTransforms: [{ fieldPath: "deleted_at", setToServerValue: "REQUEST_TIME" }],
        currentDocument: { updateTime: m.updateTime }
      });
      if (r.writeResults?.length !== 1) deny2();
    }
  };
}
function connectPhotoChat({ store, markers, now = Date.now }) {
  return {
    async send(s, bytes, seconds) {
      const result = await store.send(s, bytes, seconds);
      try {
        await markers.publish(s, result.expiresAt);
      } catch (e) {
        await store.retract(s).catch(() => {
        });
        throw e;
      }
      return { id: result.id };
    },
    async open(s) {
      const current = await markers.load(s);
      if (current.author === s.uid || current.opened || !Number.isFinite(current.expires) || current.expires <= now()) deny2();
      const payload = await store.open(s);
      await markers.opened(s, current);
      if (current.expires <= now()) deny2();
      return payload;
    },
    async retract(s) {
      const current = await markers.load(s);
      if (current.author !== s.uid) deny2();
      const result = await store.retract(s);
      await markers.retracted(s, current);
      return result;
    }
  };
}

// bizbize-d1-pilot-candidate/privatePhoto.ts
var MAX_PRIVATE_PHOTO_BYTES = 12e4;
var MAX_PRIVATE_PHOTO_EDGE = 1024;
function cleanPrivateJpeg(input) {
  if (input.length < 24 || input[0] !== 255 || input[1] !== 216) return null;
  const out = new Uint8Array(input.length);
  out.set([255, 216]);
  let used = 2, i = 2, width = 0, height = 0;
  while (i + 4 < input.length) {
    const mark = input[i + 1];
    if (input[i] !== 255) return null;
    const len = input[i + 2] * 256 + input[i + 3], end = i + 2 + len;
    if (len < 2 || end >= input.length) return null;
    if (mark === 192) {
      if (len < 8 || width || input[i + 4] !== 8) return null;
      height = input[i + 5] * 256 + input[i + 6];
      width = input[i + 7] * 256 + input[i + 8];
      if (!width || !height || Math.max(width, height) > MAX_PRIVATE_PHOTO_EDGE) return null;
    }
    if (mark === 218) {
      if (!width || end + 2 >= input.length) return null;
      for (let scan = end; scan < input.length - 1; scan++) {
        if (input[scan] !== 255) continue;
        const marker = input[++scan];
        if (marker === 217 && scan === input.length - 1) {
          out.set(input.subarray(i), used);
          used += input.length - i;
          return used <= MAX_PRIVATE_PHOTO_BYTES ? { bytes: out.slice(0, used), width, height } : null;
        }
        if (marker !== 0 && !(marker >= 208 && marker <= 215)) return null;
      }
      return null;
    }
    if (mark === 192 || mark === 196 || mark === 219 || mark === 221) {
      out.set(input.subarray(i, end), used);
      used += end - i;
    } else if (!(mark >= 224 && mark <= 239) && mark !== 254) return null;
    i = end;
  }
  return null;
}

// bizbize-d1-pilot-candidate/candidate.ts
var PROJECT2 = "biz-bize-65c02";
var ORIGIN = "https://bizbize-view-once-restricted-pilot.sanlibrk13.workers.dev";
var closed = () => new Response('{"error":"not-found"}', { status: 404, headers: { "content-type": "application/json", "cache-control": "no-store" } });
function setup(env) {
  const exp = Number(env.PILOT_UNTIL), now = Date.now();
  if (!/^[A-F0-9]{12}$/.test(env.PILOT_PAIR || "") || !env.PHOTO_D1 || !env.FIREBASE_CLIENT_API_KEY || !Number.isSafeInteger(exp) || exp <= now || exp > now + 2 * 60 * 60 * 1e3) return null;
  const eligible = makePairEligibility({ projectId: PROJECT2 });
  const store = makeStorage({ db: env.PHOTO_D1, eligible, validatePhoto: cleanPrivateJpeg });
  const chat = connectPhotoChat({ store, markers: makeChatMarkers({ projectId: PROJECT2 }) });
  return { store, route: makeViewOnceWorkerRoute({
    enabled: true,
    pairId: env.PILOT_PAIR,
    verifyIdentity: makeFirebaseRestIdentity({ projectId: PROJECT2, apiKey: env.FIREBASE_CLIENT_API_KEY }),
    service: chat
  }) };
}
// Explicit opt-in and dedicated database binding; not called by the pilot deployment.
export function makeStagingRevocationRoute({ origin, pairId, accounts, until,
    stagingDb, verify, checkClosedPair, now = Date.now }) {
  const allowed = new Set(Array.isArray(accounts) ? accounts : []);
  let validOrigin = false;
  try { validOrigin = new URL(origin).origin === origin && new URL(origin).protocol === 'https:'; } catch {}
  if (!validOrigin || origin === ORIGIN || !PAIR.test(pairId ?? '') ||
      allowed.size !== 2 || [...allowed].some(uid => typeof uid !== 'string' || !UID.test(uid)) ||
      !Number.isSafeInteger(until) || !stagingDb || !verify || !checkClosedPair) return closed;
  const endpoint = makeRevocationIngress({
    db: stagingDb,
    verify: async token => {
      const identity = await verify(token);
      return allowed.has(identity?.uid) ? identity : null;
    },
    closedPair: scope => scope.pairId === pairId && checkClosedPair(scope),
    now
  });
  return async request => {
    const time = now();
    if (until <= time || until > time + 2 * 60 * 60 * 1000) return closed();
    const u = new URL(request.url);
    const scope = /^\/v1\/view-once\/revocation\/(account|pair)$/.exec(u.pathname)?.[1];
    if (u.origin !== origin || u.search || u.hash || !scope) return closed();
    return endpoint(request, scope);
  };
}
export function stagingRevocationFromEnv(env, { fetcher = fetch, now = Date.now } = {}) {
  if (env.STAGING_REVOCATION_ENABLED !== '1' || !env.STAGING_REVOCATION_D1) return closed;
  const projectId = env.STAGING_FIREBASE_PROJECT;
  if (typeof projectId !== 'string' || projectId === PROJECT2) return closed;
  try {
    return makeStagingRevocationRoute({
      origin: env.STAGING_REVOCATION_ORIGIN,
      pairId: env.STAGING_REVOCATION_PAIR,
      accounts: [env.STAGING_REVOCATION_USER_A, env.STAGING_REVOCATION_USER_B],
      until: Number(env.STAGING_REVOCATION_UNTIL),
      stagingDb: env.STAGING_REVOCATION_D1,
      verify: makeFirebaseRestIdentity({ projectId, apiKey: env.STAGING_FIREBASE_KEY, fetcher, now }),
      checkClosedPair: makeClosedPairCheck(projectId, fetcher),
      now
    });
  } catch { return closed; }
}
var candidate_default = {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.origin !== ORIGIN || u.search || u.hash) return closed();
    return setup(env)?.route(req) ?? closed();
  },
  async scheduled(_event, env) {
    if (env.PHOTO_D1) await runMaintenance(env.PHOTO_D1);
  }
};
export {
  makeStorage,
  candidate_default as default
};
