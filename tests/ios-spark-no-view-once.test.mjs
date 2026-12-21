import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
const source = name => readFileSync(new URL('../' + name, import.meta.url),'utf8');
test('ordinary chat photo and caption still use the established Firebase photo path',()=>{
  const home = source('src/screens/Home.tsx');
  assert.match(home, /<PrivatePhotoPicker camera[\s\S]*?onSelect=\{\(p,description\)=>sendPhoto\(p,false,description\)\}/);
  assert.match(home, /call\('sendMessage', \{ id:randomUUID\(\), kind:'text', body:\(!photoSticker && description\) \|\| PHOTO_PLACEHOLDER, photo,/);
  assert.doesNotMatch(home, /\bshowViewOnce\b|\bonSelectOnce\b|\bsendOncePhoto\b/);
});
test('no flag or transport origin can enable view-once in the Spark IPA',()=>{
  assert.match(source('src/lib/viewOncePhoto.ts'), /function oncePhotoAvailable\(\): boolean \{\s*return false;\s*\}/);
  assert.doesNotMatch(source('src/lib/viewOncePhoto.ts'), /process\.env\.EXPO_PUBLIC_BIZBIZE_VIEW_ONCE/);
  assert.match(source('modules/biz-photo-editor/ios/OncePhotoTransport.swift'),/static let approvedOrigins: Set<String> = \[\]/);
  const ci = source('codemagic.yaml');
  assert.match(ci,/EXPO_PUBLIC_BIZBIZE_VIEW_ONCE: "0"/);
  assert.match(ci,/EXPO_PUBLIC_FIREBASE_EXTENDED_VOICE_NOTES: "1"/);
  assert.doesNotMatch(ci,/publish|EXPO_PUBLIC_BIZBIZE_VIEW_ONCE_ORIGIN/i);
});
