import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHAT_REACTIONS,QUICK_CHAT_REACTIONS,canReactToChat,chatReactionGroups,isChatReaction,nextChatReaction } from '../src/lib/chatReactions';
import { translate } from '../src/i18n/translate';

test('quick bar, toggle and counted conversation badges',()=>{
  assert.deepEqual(QUICK_CHAT_REACTIONS,['👍','❤️','😂','😮','😢','🙏','🤣']);
  assert.equal(nextChatReaction('❤️','❤️'),null);
  assert.equal(nextChatReaction('❤️','👍'),'❤️');
  assert.deepEqual(chatReactionGroups({a:'❤️',b:'❤️',unexpected:'text'}),[{emoji:'❤️',count:2}]);
  assert.equal(isChatReaction('text'),false);
  assert.equal(canReactToChat({kind:'text'}),true);
  assert.equal(canReactToChat({kind:'text',view_once:true}),false);
  assert.equal(canReactToChat({kind:'text',deleted_at:true}),false);
  assert.equal(canReactToChat({kind:'task'}),false);
  assert.equal(translate('en','Daha fazla emoji'),'More emoji');
});
test('Firestore and client use the exact same emoji set',()=>{
  const rules=readFileSync('firebase/firestore.spark.rules','utf8');
  const allowed=rules.match(/next\[me\(\)\] in \[([^\]]+)\]/)?.[1];
  assert.ok(allowed);
  assert.deepEqual(allowed.replaceAll("'",'').split(','),CHAT_REACTIONS);
});
