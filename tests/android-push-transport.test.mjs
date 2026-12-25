import assert from 'node:assert/strict';
import test from 'node:test';
import {notificationSoundFields} from '../services/chat-push/notification-tones.mjs';
test('Android relay selected channel is platform-specific and opt-in',()=>{
  assert.deepEqual(notificationSoundFields(undefined,'android'),{channelId:'biz-chat-muted-v1'});
  assert.deepEqual(notificationSoundFields('unexpected','android'),{channelId:'biz-chat-muted-v1'});
  assert.deepEqual(notificationSoundFields('rex','android'),{channelId:'biz-chat-rex-v1'});
  assert.deepEqual(notificationSoundFields(undefined,'ios'),{});
});
