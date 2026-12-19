import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Bytes, Timestamp } from 'firebase/firestore';
import { galleryConsent, incomingGalleryPhotos, markGalleryPhotoHandled } from '../src/lib/photoGalleryPolicy';
import type { Message } from '../src/types';
import { translate, type Language } from '../src/i18n/translate';

const since = Date.parse('2026-12-12T00:00:00Z');
const bytes=Bytes.fromUint8Array(new Uint8Array([1]));
const msg = (id:string, input:Partial<Message>={}): Message => ({
  id, couple_id:'pair', author_id:'partner', kind:'text', body:'Fotoğraf',
  completed_at:null, memory_id:null, created_at:new Date(since+2000).toISOString(), photo_bytes:bytes, ...input,
});
test('gallery is opt-in and corrupted local settings are ignored', () => {
  for (const invalid of [null,'null','{','{}','false','{"since":0,"handled":{}}']) {
    assert.equal(galleryConsent(invalid), undefined);
  }
  assert.deepEqual(galleryConsent(JSON.stringify({since,handled:{ok:since+1,old:since-1,bad:'bad'}})), {since,handled:{ok:since+1}});
});
test('auto import is scoped, excludes history, private media and non-photo messages', () => {
  const messages=[
    msg('old',{created_at:new Date(since-10).toISOString()}), msg('initial',{created_at:new Date(since).toISOString()}),
    msg('own',{author_id:'me'}), msg('other-pair',{couple_id:'unrelated'}),
    msg('once',{view_once:true}), msg('once-opened',{view_once:true,view_once_opened_at:'now'}),
    msg('deleted',{deleted_at:Timestamp.now()}), msg('sticker',{photo_sticker:true}), msg('asset-sticker',{sticker_id:'a'}),
    msg('text',{photo_bytes:undefined}),msg('task',{kind:'task'}),msg('pending',{sync:{accepted:false,fresh:false,delivered:false}}),
    msg('author-missing',{author_id:''}),msg('bad-time',{created_at:'not a date'}),msg('copy'),
    msg('server-before',{server_created_at:Timestamp.fromMillis(since-3)}),
    msg('partner'),
  ];
  assert.deepEqual(incomingGalleryPhotos(messages,'me','pair',{since,handled:{copy:since+2000}}).map(x=>x.id),['partner']);
});
test('receipt persistence and bounded deduplication do not reopen old imports', () => {
  const old=Array.from({length:251},(_,i)=>msg('id'+i,{created_at:new Date(since+1+i).toISOString()}));
  const handled=old.reduce(markGalleryPhotoHandled,{since,handled:{}});
  assert.equal(Object.keys(handled.handled).length,250);
  const decoded=galleryConsent(JSON.stringify(handled))!;
  assert.deepEqual(incomingGalleryPhotos(old,'me','pair',decoded),[]);
});
test('new controls have translated labels', () => {
  for (const lang of ['en','de','fr','ru','ar','it','es'] as Language[]) {
    for (const label of ['Galeriye kaydet','Otomatik kaydet','Tek görünümlük fotoğraflar hiçbir zaman galeriye kaydedilmez.']) {
      assert.notEqual(translate(lang,label),label);
    }
  }
});
