import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const home = readFileSync(new URL('../src/screens/Home.tsx', import.meta.url), 'utf8');
const hook = readFileSync(new URL('../src/components/useLocallyHiddenMessages.ts', import.meta.url), 'utf8');

test('device-only hide is available on paired Spark independently of server mutations', () => {
  assert.match(home, /localMessageHideAvailable = !app\.preview && isSparkNotes && paired && !!conversation/);
  assert.match(home, /useLocallyHiddenMessages\(app\.userId,conversation,localMessageHideAvailable\)/);
  assert.match(home, /canHideMessageLocally = localMessageHideAvailable && hiddenMessages.ready/);
  assert.match(home, /const hideable = canHideLocally && message.kind === 'text'/);
  assert.match(home, /const canMutateMessage = chatMessageMutationsEnabled/);
  assert.match(home, /canHideLocally=\{canHideMessageLocally && message.couple_id === conversation\}/);
  assert.match(home, /quotedBody=\{message.reply_to && !hiddenMessages.hidden.has\(message.reply_to\)/);
  assert.match(hook, /personalStickerScope\(uid,pair\)/);
  assert.match(hook, /AsyncStorage.setItem\(key,JSON.stringify\(ids\)\)/);
  assert.doesNotMatch(hook, /firebase|fetch\(/);
});
