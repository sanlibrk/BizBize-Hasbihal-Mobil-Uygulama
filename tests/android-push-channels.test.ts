import assert from 'node:assert/strict';
import test from 'node:test';
import {androidChatChannel,androidChannelTones} from '../src/lib/androidPushChannels';
import {chatPushPresentation} from '../src/lib/chatPushPresentation';
test('Android channels distinguish opt-in tones from silent default',()=>{
  const rows=androidChannelTones();
  assert.equal(new Set(rows.map(([tone])=>androidChatChannel(tone))).size,rows.length);
  assert.deepEqual(rows[0],['silent',null]);
  assert.equal(androidChatChannel('silent'),'biz-chat-muted-v1');
});

test('Android FCM presentation honours the channel allowlist and signed-in pair',()=>{
  const notification=(channelId:string,type='chat-message')=>({trigger:{type:'push',remoteMessage:{notification:{channelId}}},content:{data:{type}}});
  assert.equal(chatPushPresentation(notification('biz-chat-rex-v1'),true).shouldPlaySound,true);
  assert.equal(chatPushPresentation(notification('biz-chat-muted-v1'),true).shouldPlaySound,false);
  assert.equal(chatPushPresentation(notification('untrusted'),true).shouldPlaySound,false);
  assert.equal(chatPushPresentation(notification('biz-chat-rex-v1'),false).shouldShowList,false);
  assert.equal(chatPushPresentation(notification('biz-chat-rex-v1','unrelated'),true).shouldShowList,false);
});
