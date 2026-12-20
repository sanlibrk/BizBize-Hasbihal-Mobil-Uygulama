// services/view-once/pilot/deploy-config.mjs
var ORIGIN = "https://bizbize-view-once-restricted-pilot.sanlibrk13.workers.dev";
function parsePilotConfig(raw, now = Date.now()) {
  if (typeof raw !== "string" || raw.length > 1800) return null;
  try {
    const c = JSON.parse(raw);
    if (!c || Object.keys(c).length !== 6 || !["pair", "uid", "key", "email", "password", "expiresAt"].every((k) => Object.hasOwn(c, k)) || !/^[A-F0-9]{12}$/.test(c.pair) || !/^[A-Za-z0-9_-]{10,128}$/.test(c.uid) || !/^[A-Za-z0-9_-]{30,100}$/.test(c.key) || !/^sanlibrk13\+bizfoto[0-9a-z-]+-worker@gmail\.com$/.test(c.email) || typeof c.password !== "string" || c.password.length < 24 || c.password.length > 128 || !Number.isSafeInteger(c.expiresAt) || now >= c.expiresAt || c.expiresAt - now > 2 * 60 * 60 * 1e3) return null;
    return Object.freeze({
      VIEW_ONCE_ENABLED: "true",
      VIEW_ONCE_PROJECT: "biz-bize-65c02",
      VIEW_ONCE_ORIGIN: ORIGIN,
      VIEW_ONCE_PAIR: c.pair,
      VIEW_ONCE_ACTOR_UID: c.uid,
      VIEW_ONCE_API_KEY: c.key,
      VIEW_ONCE_ACTOR_EMAIL: c.email,
      VIEW_ONCE_ACTOR_PASSWORD: c.password,
      expiresAt: c.expiresAt
    });
  } catch {
    return null;
  }
}

// services/view-once/pilot/firebase-identity.mjs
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
        redirect: "error",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ idToken: token }),
        signal: AbortSignal.timeout(5e3)
      });
      if (!response.ok) return null;
      const account = await response.json();
      if (!Array.isArray(account?.users) || account.users.length !== 1) return null;
      const user = account.users[0];
      if (!UID.test(user?.localId ?? "") || user.emailVerified !== true || user.disabled === true || user.tenantId || typeof user.validSince !== "string" || !/^\d{1,12}$/.test(user.validSince)) return null;
      const part = token.split(".")[1];
      const claims = JSON.parse(Buffer.from(part, "base64url").toString("utf8"));
      const seconds = Math.floor(now() / 1e3);
      if (claims.aud !== projectId || claims.iss !== "https://securetoken.google.com/" + projectId || claims.sub !== user.localId || claims.email_verified !== true || claims.firebase?.tenant || !Number.isSafeInteger(claims.auth_time) || claims.auth_time < Number(user.validSince) || !Number.isSafeInteger(claims.iat) || claims.iat < claims.auth_time || claims.iat > seconds || !Number.isSafeInteger(claims.exp) || claims.exp <= seconds) return null;
      return { uid: user.localId, emailVerified: true };
    } catch {
      return null;
    }
  };
}

// services/view-once/pilot/privatePhoto.ts
var MAX_PRIVATE_PHOTO_BYTES = 12e4;
var MAX_PRIVATE_PHOTO_EDGE = 1024;
var privatePhotosEnabled = process.env.EXPO_PUBLIC_FIREBASE_PRIVATE_PHOTOS === "1";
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

// services/view-once/pilot/expiry.mjs
function makeViewOnceRestExpiry({ projectId, apiKey, pairId, getAccessToken, service, now = Date.now, fetcher = fetch }) {
  if (!/^[a-z][a-z0-9-]{4,29}$/.test(projectId) || !/^[A-F0-9]{12}$/.test(pairId)) throw new TypeError("Invalid cleanup scope");
  const database = "projects/" + projectId + "/databases/(default)";
  const parent = database + "/documents/sparkPairs/" + pairId;
  const query = apiKey ? "?key=" + encodeURIComponent(apiKey) : "";
  const prefix = parent + "/viewOncePayloads/";
  return async () => {
    const response = await fetcher("https://firestore.googleapis.com/v1/" + parent + ":runQuery" + query, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(7e3),
      headers: { authorization: "Bearer " + await getAccessToken(), "content-type": "text/plain", "google-cloud-resource-prefix": database, "x-goog-request-params": "project_id=" + projectId },
      body: JSON.stringify({ structuredQuery: {
        select: { fields: [{ fieldPath: "__name__" }] },
        from: [{ collectionId: "viewOncePayloads", allDescendants: false }],
        where: { fieldFilter: { field: { fieldPath: "expiresAt" }, op: "LESS_THAN_OR_EQUAL", value: { integerValue: String(now()) } } },
        orderBy: [{ field: { fieldPath: "expiresAt" }, direction: "ASCENDING" }],
        limit: 5
      } })
    });
    if (!response.ok) throw new Error("Expired photo query failed");
    const rows = await response.json();
    if (!Array.isArray(rows) || rows.length > 6) throw new Error("Unexpected expiry query results");
    const candidates = [];
    for (const row of rows) {
      const name = row?.document?.name;
      if (!name && row?.readTime) continue;
      if (typeof name !== "string" || !name.startsWith(prefix) || !/^[A-Za-z0-9_-]{1,100}$/.test(name.slice(prefix.length)))
        throw new Error("Unexpected expiry document");
      candidates.push({ pairId, messageId: name.slice(prefix.length) });
    }
    return service.sweepExpired(candidates);
  };
}

// services/view-once/pilot/contract.mjs
var pairID = /^[A-F0-9]{12}$/;
var messageID = /^[a-zA-Z0-9_-]{1,100}$/;
var uid = /^[a-zA-Z0-9_-]{1,128}$/;
var VIEW_ONCE_SECONDS = Object.freeze([15, 30, 60, 90, 120]);
var RETRACT_MS = 15 * 60 * 1e3;
var OnceError = class extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
};
var refuse = (code) => {
  throw new OnceError(code);
};
function checkScope(scope) {
  if (!pairID.test(scope?.pairId ?? "") || !messageID.test(scope?.messageId ?? "") || !uid.test(scope?.uid ?? "") || scope?.emailVerified !== true) refuse("unavailable");
}
async function eligiblePartner(tx, { pairId, uid: member }) {
  const pair = await tx.pair(pairId);
  if (pair?.status !== "active" || !Array.isArray(pair.members) || pair.members.length !== 2 || new Set(pair.members).size !== 2 || !pair.members.includes(member)) return null;
  const other = pair.members.find((it) => it !== member);
  if (typeof other !== "string" || !uid.test(other)) return null;
  const [own2, peer, a, b] = await Promise.all([tx.profile(member), tx.profile(other), tx.blocked(member, other), tx.blocked(other, member)]);
  if (own2?.pair_id !== pairId || peer?.pair_id !== pairId || a || b) return null;
  return other;
}
async function partner(tx, scope) {
  return await eligiblePartner(tx, scope) ?? refuse("unavailable");
}
function makeViewOnce({ repository, validatePhoto, now = Date.now }) {
  return {
    async send(scope, bytes, seconds) {
      checkScope(scope);
      if (!VIEW_ONCE_SECONDS.includes(seconds)) refuse("invalid-duration");
      const photo = validatePhoto(bytes);
      if (!photo) refuse("invalid-photo");
      return repository.write(async (tx) => {
        const recipient = await partner(tx, scope);
        const existing = await tx.message(scope.pairId, scope.messageId);
        if (existing) {
          if (existing.view_once === true && existing.author_id === scope.uid) return { id: scope.messageId };
          refuse("unavailable");
        }
        const at = now(), expiresAt = at + seconds * 1e3;
        tx.createPayload(scope.pairId, scope.messageId, {
          author: scope.uid,
          recipient,
          bytes: photo.bytes,
          expiresAt
        });
        tx.createMessage(scope.pairId, scope.messageId, {
          id: scope.messageId,
          couple_id: scope.pairId,
          author_id: scope.uid,
          kind: "text",
          body: "Tek seferlik foto\u011Fraf",
          view_once: true,
          view_once_expires_at: new Date(expiresAt).toISOString(),
          completed_at: null,
          memory_id: null,
          created_at: new Date(at).toISOString()
        });
        return { id: scope.messageId };
      });
    },
    async retract(scope) {
      checkScope(scope);
      return repository.write(async (tx) => {
        await partner(tx, scope);
        const [message] = await Promise.all([tx.message(scope.pairId, scope.messageId), tx.payload(scope.pairId, scope.messageId)]);
        if (message?.author_id !== scope.uid || message.view_once !== true) refuse("unavailable");
        const created = Date.parse(message.created_at), current = now();
        if (!Number.isFinite(created) || current < created || current - created >= RETRACT_MS) refuse("unavailable");
        const tombstone = {
          id: scope.messageId,
          couple_id: scope.pairId,
          author_id: scope.uid,
          kind: "text",
          body: "Bu mesaj silindi",
          completed_at: null,
          memory_id: null,
          created_at: message.created_at
        };
        if (message.server_created_at != null) tombstone.server_created_at = message.server_created_at;
        tx.deletePayload(scope.pairId, scope.messageId);
        tx.replaceWithTombstone(scope.pairId, scope.messageId, tombstone);
        return { id: scope.messageId };
      });
    },
    async sweepExpired(candidates) {
      if (!Array.isArray(candidates) || candidates.length > 20) refuse("invalid-sweep");
      const cutoff = now();
      let removed = 0;
      for (const candidate of candidates) {
        const { pairId, messageId } = candidate ?? {};
        if (typeof pairId !== "string" || typeof messageId !== "string" || !pairID.test(pairId) || !messageID.test(messageId)) continue;
        const cleaned = await repository.write(async (tx) => {
          const [payload, message] = await Promise.all([tx.payload(pairId, messageId), tx.message(pairId, messageId)]);
          if (!payload) return false;
          const pending = message?.view_once === true && !message.view_once_opened_at && message.author_id === payload.author;
          const timely = Number.isFinite(payload.expiresAt) && payload.expiresAt > cutoff;
          if (pending && timely && typeof payload.author === "string" && uid.test(payload.author) && typeof payload.recipient === "string" && uid.test(payload.recipient) && await eligiblePartner(tx, { pairId, uid: payload.author }) === payload.recipient) return false;
          tx.deletePayload(pairId, messageId);
          if (pending)
            tx.patchMessage(pairId, messageId, { view_once_expired: true });
          return true;
        });
        if (cleaned) removed++;
      }
      return removed;
    },
    async open(scope) {
      checkScope(scope);
      const result = await repository.write(async (tx) => {
        const author = await partner(tx, scope);
        const [message, payload] = await Promise.all([tx.message(scope.pairId, scope.messageId), tx.payload(scope.pairId, scope.messageId)]);
        if (message?.view_once !== true || message.author_id !== author || message.view_once_opened_at || !payload || payload.recipient !== scope.uid || payload.author !== author) refuse("unavailable");
        const at = now();
        tx.deletePayload(scope.pairId, scope.messageId);
        if (!(payload.expiresAt > at)) {
          tx.patchMessage(scope.pairId, scope.messageId, { view_once_expired: true });
          return null;
        }
        tx.patchMessage(scope.pairId, scope.messageId, { view_once_opened_at: new Date(at).toISOString() });
        return { bytes: payload.bytes, expiresAt: payload.expiresAt };
      });
      if (!result || !(result.expiresAt > now())) refuse("unavailable");
      return result.bytes;
    }
  };
}

// services/view-once/pilot/firestore-rest.mjs
var projectPattern = /^[a-z][a-z0-9-]{4,29}$/;
var id = /^[a-zA-Z0-9_-]{1,128}$/;
var originalTimestamp = /* @__PURE__ */ Symbol("firestore-timestamp");
var stamp = { setToServerValue: "REQUEST_TIME" };
var own = (v, k) => Object.prototype.hasOwnProperty.call(v, k);
function encode(v) {
  if (v === null) return { nullValue: null };
  if (typeof v === "string") return { stringValue: v };
  if (typeof v === "boolean") return { booleanValue: v };
  if (Number.isSafeInteger(v)) return { integerValue: String(v) };
  if (v instanceof Uint8Array) return { bytesValue: Buffer.from(v).toString("base64") };
  if (v && typeof v === "object" && own(v, originalTimestamp)) return { timestampValue: v[originalTimestamp] };
  throw new TypeError("Unexpected Firestore write value");
}
function decode(v) {
  if (own(v, "stringValue")) return v.stringValue;
  if (own(v, "booleanValue")) return v.booleanValue;
  if (own(v, "integerValue")) return Number(v.integerValue);
  if (own(v, "timestampValue")) return { [originalTimestamp]: v.timestampValue };
  if (own(v, "bytesValue")) return Uint8Array.from(Buffer.from(v.bytesValue, "base64"));
  if (own(v, "arrayValue")) return (v.arrayValue.values ?? []).map(decode);
  return null;
}
function fields(data) {
  return Object.fromEntries(Object.entries(data).map(([k, v]) => [k, encode(v)]));
}
function safe(...parts) {
  if (parts.some((part) => typeof part !== "string" || !id.test(part))) throw new TypeError("Invalid document path");
  return parts.join("/");
}
var RequestError = class extends Error {
  constructor(status, code) {
    super("Firestore request failed");
    this.status = status;
    this.code = code;
  }
};
function makeViewOnceRestRepository({ projectId, apiKey, getAccessToken, fetcher = fetch }) {
  if (!projectPattern.test(projectId ?? "") || typeof getAccessToken !== "function")
    throw new TypeError("Dedicated Firestore project identity required");
  const database = "projects/" + projectId + "/databases/(default)";
  const resource = database + "/documents";
  const clientKey = apiKey ? "?key=" + encodeURIComponent(apiKey) : "";
  const endpoint = "https://firestore.googleapis.com/v1/" + resource;
  const path = (...parts) => resource + "/" + safe(...parts);
  const pair = (p) => path("sparkPairs", p);
  const message = (p, m) => path("sparkPairs", p, "messages", m);
  const payload = (p, m) => path("sparkPairs", p, "viewOncePayloads", m);
  return {
    async write(work) {
      const token = await getAccessToken();
      if (typeof token !== "string" || !/^[A-Za-z0-9._~+\/-]{12,8192}$/.test(token)) throw new Error("Service credential not available");
      async function call(method, data) {
        const res = await fetcher(endpoint + ":" + method + clientKey, {
          method: "POST",
          redirect: "error",
          signal: AbortSignal.timeout(7e3),
          headers: {
            authorization: "Bearer " + token,
            "content-type": "text/plain",
            "google-cloud-resource-prefix": database,
            "x-goog-request-params": "project_id=" + projectId
          },
          body: JSON.stringify(data)
        });
        if (!res.ok) {
          const body = await res.json().catch(() => null);
          throw new RequestError(res.status, body?.error?.status);
        }
        return res.status === 204 ? null : res.json();
      }
      for (let attempt = 0; attempt < 3; attempt++) {
        let remember2 = function(name, precondition) {
          const old = reads.get(name);
          if (old && JSON.stringify(old) !== JSON.stringify(precondition))
            throw new RequestError(409, "ABORTED");
          reads.set(name, precondition);
        }, queue2 = function(name, change, expected) {
          if (writes.has(name)) throw new Error("Duplicate Firestore mutation");
          const version = reads.get(name);
          if (expected === true && !version?.updateTime)
            throw new Error("Cannot update an unread or missing document");
          if (expected === false && version?.updateTime)
            throw new RequestError(409, "ABORTED");
          writes.set(name, { ...change, currentDocument: version ?? { exists: false } });
        }, put2 = function(name, data, expected, extra = {}) {
          queue2(name, { update: { name, fields: fields(data) }, ...extra }, expected);
        };
        var remember = remember2, queue = queue2, put = put2;
        const reads = /* @__PURE__ */ new Map();
        const writes = /* @__PURE__ */ new Map();
        async function get(name, fieldPaths) {
          const rows = await call("batchGet", { documents: [name], mask: { fieldPaths } });
          if (!Array.isArray(rows) || rows.length !== 1) throw new Error("Unexpected Firestore read response");
          const row = rows[0];
          if (row?.missing === name) {
            remember2(name, { exists: false });
            return void 0;
          }
          if (row?.found?.name !== name || typeof row.found.updateTime !== "string")
            throw new Error("Unexpected Firestore document/version");
          remember2(name, { updateTime: row.found.updateTime });
          return Object.fromEntries(Object.entries(row.found.fields ?? {}).map(([k, v]) => [k, decode(v)]));
        }
        try {
          const value = await work({
            pair: (p) => get(pair(p), ["status", "members"]),
            profile: (u) => get(path("sparkUsers", u), ["pair_id"]),
            blocked: async (a, b) => await get(path("sparkBlocks", a, "accounts", b), ["__name__"]) !== void 0,
            message: (p, m) => get(message(p, m), ["author_id", "view_once", "view_once_opened_at", "created_at", "server_created_at"]),
            payload: async (p, m) => {
              const d = await get(payload(p, m), ["author", "recipient", "bytes", "expiresAt"]);
              return d?.bytes instanceof Uint8Array && d.bytes.length ? d : void 0;
            },
            createPayload: (p, m, d) => put2(payload(p, m), d, false),
            createMessage: (p, m, d) => put2(message(p, m), d, false, {
              updateTransforms: [{ fieldPath: "server_created_at", ...stamp }]
            }),
            patchMessage: (p, m, d) => put2(message(p, m), d, true, { updateMask: { fieldPaths: Object.keys(d) } }),
            replaceWithTombstone: (p, m, d) => put2(message(p, m), d, true, { updateTransforms: [{ fieldPath: "deleted_at", ...stamp }] }),
            deletePayload: (p, m) => {
              const name = payload(p, m);
              if (!reads.has(name)) throw new Error("Cannot delete an unread payload");
              if (reads.get(name)?.updateTime) queue2(name, { delete: name }, true);
            }
          });
          const operations = [...writes.values()];
          for (const [name, version] of reads)
            if (!writes.has(name)) operations.push({ verify: name, currentDocument: version });
          const ack = await call("commit", { writes: operations });
          if (typeof ack?.commitTime !== "string" || (ack.writeResults ?? []).length !== operations.length)
            throw new Error("Missing Firestore commit acknowledgment");
          return value;
        } catch (e) {
          const conflict = e instanceof RequestError && (e.status === 409 && (e.code === "ABORTED" || e.code === "ALREADY_EXISTS") || e.status === 400 && e.code === "FAILED_PRECONDITION");
          if (!conflict || attempt === 2) throw e;
        }
      }
      throw new Error("Transaction retries exhausted");
    }
  };
}

// services/view-once/pilot/worker-route.mjs
var jsonHeaders = { "content-type": "application/json", "cache-control": "no-store, max-age=0", "pragma": "no-cache", "x-content-type-options": "nosniff" };
var json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: jsonHeaders });
var MAX_BODY = 162e3;
var JPEG = /^[A-Za-z0-9+/]+={0,2}$/;
async function readBounded(req) {
  const reader = req.body?.getReader();
  if (!reader) throw new TypeError("body");
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let str = "", size = 0;
  try {
    for (; ; ) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY) throw new TypeError("body size");
      str += decoder.decode(value, { stream: true });
    }
    return JSON.parse(str + decoder.decode());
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
      const scope = { uid: identity.uid, emailVerified: identity.emailVerified, pairId, messageId: body.messageId };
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

// services/view-once/pilot/worker-service.ts
function makeViewOnceRestHandler({
  projectId,
  apiKey,
  pairId,
  verifyIdentity,
  getAccessToken,
  enabled = false,
  fetcher,
  now
}) {
  if (typeof verifyIdentity !== "function") throw new TypeError("Verified Firebase identity provider required");
  const repository = makeViewOnceRestRepository({ projectId, apiKey, getAccessToken, fetcher });
  const service = makeViewOnce({
    repository,
    now,
    validatePhoto: (bytes) => bytes.length <= MAX_PRIVATE_PHOTO_BYTES ? cleanPrivateJpeg(bytes) : null
  });
  const cleanup = makeViewOnceRestExpiry({ projectId, apiKey, pairId, getAccessToken, service, now, fetcher });
  return {
    fetch: makeViewOnceWorkerRoute({ enabled, pairId, verifyIdentity, service }),
    runExpiry: () => enabled ? cleanup() : Promise.resolve(0)
  };
}

// services/view-once/pilot/pilot-worker.ts
var reply = (status, code) => new Response(JSON.stringify({ error: code }), {
  status,
  headers: { "content-type": "application/json", "cache-control": "no-store", "x-content-type-options": "nosniff" }
});
function getPhotoActorToken(env) {
  let token;
  let expiresAt = 0;
  let running;
  return async () => {
    if (token && Date.now() < expiresAt) return token;
    running ??= (async () => {
      const url = new URL("https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword");
      url.searchParams.set("key", env.VIEW_ONCE_API_KEY);
      const res = await fetch(url, {
        method: "POST",
        redirect: "error",
        signal: AbortSignal.timeout(5e3),
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: env.VIEW_ONCE_ACTOR_EMAIL, password: env.VIEW_ONCE_ACTOR_PASSWORD, returnSecureToken: true })
      });
      if (!res.ok) throw new Error("Photo actor unavailable");
      const result = await res.json();
      if (result.localId !== env.VIEW_ONCE_ACTOR_UID || !result.idToken || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(result.idToken) || !Number.isFinite(Number(result.expiresIn)) || Number(result.expiresIn) < 120) throw new Error("Unexpected photo actor");
      token = result.idToken;
      expiresAt = Date.now() + (Math.min(3600, Number(result.expiresIn)) - 60) * 1e3;
      return token;
    })().finally(() => {
      running = void 0;
    });
    return running;
  };
}
var installed;
var previousEnv;
var openedConfig = null;
var previousSecret;
function configFor(raw) {
  if (raw !== previousSecret) {
    openedConfig = parsePilotConfig(raw);
    previousSecret = raw;
  }
  return openedConfig && Date.now() < openedConfig.expiresAt ? openedConfig : null;
}
function handler(env) {
  const actor = env.VIEW_ONCE_ACTOR_UID, projectId = env.VIEW_ONCE_PROJECT, pairId = env.VIEW_ONCE_PAIR;
  if (env.VIEW_ONCE_ENABLED !== "true" || !projectId || !pairId || !/^[A-F0-9]{12}$/.test(pairId) || !env.VIEW_ONCE_API_KEY || !actor || !env.VIEW_ONCE_ACTOR_EMAIL || !env.VIEW_ONCE_ACTOR_PASSWORD) return null;
  if (!installed || previousEnv !== env) {
    const verify = makeFirebaseRestIdentity({ projectId, apiKey: env.VIEW_ONCE_API_KEY });
    installed = makeViewOnceRestHandler({
      projectId,
      apiKey: env.VIEW_ONCE_API_KEY,
      pairId,
      enabled: true,
      getAccessToken: getPhotoActorToken(env),
      verifyIdentity: async (token) => {
        const identity = await verify(token);
        return identity?.emailVerified === true && identity.uid !== actor ? { uid: identity.uid, emailVerified: true } : null;
      }
    });
    previousEnv = env;
  }
  return installed;
}
var pilot_worker_default = {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.origin !== ORIGIN || u.search || u.hash) return reply(404, "not-found");
    const cfg = configFor(env.VIEW_ONCE_PILOT_CONFIG);
    const current = cfg && handler(cfg);
    return current ? current.fetch(req) : reply(404, "not-found");
  },
  async scheduled(_event, env) {
    const cfg = configFor(env.VIEW_ONCE_PILOT_CONFIG);
    if (cfg) await handler(cfg)?.runExpiry();
  }
};
export {
  pilot_worker_default as default
};
