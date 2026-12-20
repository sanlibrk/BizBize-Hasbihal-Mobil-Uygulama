import { cleanPrivateJpeg, MAX_PRIVATE_PHOTO_BYTES } from './privatePhoto';
import { makeViewOnceRestExpiry } from './expiry.mjs';
import { makeViewOnce } from './contract.mjs';
import { makeViewOnceRestRepository } from './firestore-rest.mjs';
import { makeViewOnceWorkerRoute } from './worker-route.mjs';
type Identity = { uid: string; emailVerified: true };
type Options = {
  projectId: string;
  apiKey?: string;
  pairId: string;
  verifyIdentity: (token: string) => Promise<Identity | null>;
  getAccessToken: () => Promise<string>;
  enabled?: boolean;
  fetcher?: typeof fetch;
  now?: () => number;
};
export function makeViewOnceRestHandler({
  projectId, apiKey, pairId, verifyIdentity, getAccessToken, enabled = false, fetcher, now,
}: Options) {
  if (typeof verifyIdentity !== 'function') throw new TypeError('Verified Firebase identity provider required');
  const repository = makeViewOnceRestRepository({ projectId, apiKey, getAccessToken, fetcher });
  const service = makeViewOnce({
    repository,
    now,
    validatePhoto: (bytes: Uint8Array) =>
      bytes.length <= MAX_PRIVATE_PHOTO_BYTES ? cleanPrivateJpeg(bytes) : null,
  });
  const cleanup = makeViewOnceRestExpiry({projectId,apiKey,pairId,getAccessToken,service,now,fetcher});
  return { fetch: makeViewOnceWorkerRoute({ enabled, pairId, verifyIdentity, service }),
    runExpiry: () => enabled ? cleanup() : Promise.resolve(0) };
}
