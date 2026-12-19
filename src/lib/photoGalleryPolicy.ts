import type { Message } from '../types';

export type GalleryConsent = { since: number; handled: Record<string, number> };
export function galleryConsent(raw: string | null): GalleryConsent | undefined {
  try {
    const value = JSON.parse(raw ?? 'null');
    if (!value || !Number.isFinite(value.since) || value.since <= 0 || !value.handled || typeof value.handled !== 'object') return;
    return { since: value.since, handled: Object.fromEntries(Object.entries(value.handled).filter(
      (pair): pair is [string, number] => typeof pair[1] === 'number' && Number.isFinite(pair[1]) && pair[1] >= value.since
    )) };
  } catch { return undefined; }
}
export function photoGalleryTime(message: Message) {
  return message.server_created_at?.toMillis() ?? Date.parse(message.created_at);
}
export function incomingGalleryPhotos(messages: readonly Message[], viewer: string, pair: string, consent: GalleryConsent) {
  return messages.filter(message => message.kind === 'text' && message.couple_id === pair && message.author_id !== viewer
    && message.author_id && message.sync?.accepted !== false && message.photo_bytes && !message.deleted_at
    && !message.view_once && !message.photo_sticker && !message.sticker_id
    && photoGalleryTime(message) > consent.since && !Object.hasOwn(consent.handled, message.id))
    .sort((a,b) => photoGalleryTime(a) - photoGalleryTime(b));
}
export function markGalleryPhotoHandled(consent: GalleryConsent, message: Message): GalleryConsent {
  const handled = { ...consent.handled, [message.id]: photoGalleryTime(message) };
  // Keep local metadata bounded without reimporting evicted items.
  const newest = Object.entries(handled).sort((a,b) => b[1] - a[1]);
  const since = newest.length > 250 ? Math.max(consent.since, newest[250][1]) : consent.since;
  return { since, handled: Object.fromEntries(newest.slice(0, 250).filter(([,time]) => time > since)) };
}
