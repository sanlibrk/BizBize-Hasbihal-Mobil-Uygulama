import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { ChangedSessionError, createSessionState, type Session, type SessionStamp } from './native-session-state';
export type { Session } from './native-session-state';

const base = (process.env.EXPO_PUBLIC_API_URL || '').trim().replace(/\/+$/, '');
export const isConfigured = !!base;
export const backendMode = isConfigured ? 'server' : 'preview';
const KEY = 'bizbize.api.session.v1';
const native = Platform.OS !== 'web';
const listeners = new Set<(value: Session | null) => void>();
const state = createSessionState({
  audience: base,
  slot: native ? {
    read: () => SecureStore.getItemAsync(KEY),
    write: value => SecureStore.setItemAsync(KEY, value, {
      keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
    }),
    clear: async () => {
      try { await SecureStore.deleteItemAsync(KEY); }
      catch {
        // A tombstone prevents offline restoration if the secure deletion operation failed.
        await SecureStore.setItemAsync(KEY, '-', {
          keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
        });
      }
    },
  } : undefined,
  publish: setSession,
});
let authAttempt = 0;
export function subscribeSession(listener: (value: Session | null) => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
function setSession(value: Session | null) {
  for (const listener of listeners) listener(value);
}
export async function forgetSession() {
  ++authAttempt;
  await state.forget();
}
type Options = { anonymous?: boolean; signal?: AbortSignal };
async function sendRequest<T>(path: string, body: Record<string, unknown> | undefined,
  options: Options, stamp: SessionStamp | undefined): Promise<T> {
  if (!base) throw new Error('Sunucu adresi yapılandırılmadı. Yerel önizlemeyi açabilirsin.');
  const url = new URL(base);
  if (url.protocol !== 'https:' && process.env.NODE_ENV === 'production'
    && !['localhost', '127.0.0.1', '10.0.2.2'].includes(url.hostname)) {
    throw new Error('Yayın sürümünde HTTPS sunucu adresi gerekli.');
  }
  const headers: Record<string, string> = {
    'Content-Type': 'application/json', 'X-BizBize-Client': native ? 'native' : 'web',
  };
  if (native && stamp?.token) headers.Authorization = `Bearer ${stamp.token}`;
  if (stamp && !state.unchanged(stamp)) throw new ChangedSessionError();
  let response: Response;
  let result: { error?: { message?: string } } | null;
  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(), 20000);
  const aborted = () => timeout.abort();
  if (options.signal?.aborted) aborted();
  options.signal?.addEventListener('abort', aborted, { once: true });
  try {
    response = await fetch(base + path, {
      method: body === undefined ? 'GET' : 'POST',
      credentials: native ? 'omit' : 'include',
      headers, body: body === undefined ? undefined : JSON.stringify(body), signal: timeout.signal,
    });
    result = await response.json();
  } catch {
    throw new Error('Sunucuya ulaşılamadı. İnternetini ve sunucu bağlantısını kontrol et.');
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener('abort', aborted);
  }
  if (!response.ok) {
    // Ignore HTML/proxy errors and redirects: only this backend's authenticated JSON 401 may clear its slot.
    if (response.status === 401 && stamp && typeof result?.error?.message === 'string'
      && !response.redirected && (!response.url || response.url === base + path)) {
      await state.forgetMatching(stamp);
    }
    throw new Error(result?.error?.message || 'Sunucu işlemi tamamlanamadı.');
  }
  if (stamp && !state.unchanged(stamp)) throw new ChangedSessionError();
  return result as T;
}
export async function request<T>(path: string, body?: Record<string, unknown>, options: Options = {}): Promise<T> {
  const stamp = options.anonymous ? undefined : await state.capture();
  return sendRequest<T>(path, body, options, stamp);
}
export async function authenticateSession(path: '/v1/auth/register' | '/v1/auth/login', body: Record<string, unknown>) {
  const attempt = ++authAttempt;
  const stamp = await state.capture();
  const issuedNoEarlierThan = Date.now();
  const value = await sendRequest<Session & { token?: string }>(path, body, { anonymous: true }, undefined);
  if (attempt !== authAttempt || !state.unchanged(stamp)) throw new ChangedSessionError();
  await state.accept(value, issuedNoEarlierThan);
}
export async function initializeSession() {
  if (!isConfigured) { setSession(null); return; }
  const stamp = await state.capture();
  state.restore(stamp);
  if (native && !stamp.token) return;
  try {
    const value = await sendRequest<Session>('/v1/auth/me', undefined, {}, stamp);
    await state.confirm(stamp, value);
  } catch (error) {
    if (!(error instanceof ChangedSessionError) && state.current()) throw error;
  }
}
export async function refreshSession() {
  const stamp = await state.capture();
  return state.confirm(stamp, await sendRequest<Session>('/v1/auth/me', undefined, {}, stamp));
}
export async function logoutSession() {
  ++authAttempt;
  const stamp = await state.capture();
  try { await sendRequest('/v1/auth/logout', {}, {}, stamp); }
  finally { await state.forgetMatching(stamp); }
}
