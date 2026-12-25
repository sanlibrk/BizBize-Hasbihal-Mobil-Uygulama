import assert from 'node:assert/strict';
import test from 'node:test';
import {androidChatChannel,androidChannelTones} from '../src/lib/androidPushChannels';
test('Android channels distinguish opt-in tones from silent default',()=>{
  const rows=androidChannelTones();
  assert.equal(new Set(rows.map(([tone])=>androidChatChannel(tone))).size,rows.length);
  assert.deepEqual(rows[0],['silent',null]);
  assert.equal(androidChatChannel('silent'),'biz-chat-muted-v1');
});
