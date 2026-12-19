export const chatReactionsEnabled = process.env.EXPO_PUBLIC_FIREBASE_CHAT_REACTIONS === '1';
const quick = ['👍','❤️','😂','😮','😢','🙏','🤣'] as const;
const more = ['😍','🥰','😘','😊','😁','😅','🤔','😎','🙈','😭','😡','🥺','👏','🙌','🤝','👌','👎','👀','🔥','🎉','✨','💯','💖','💕','🫶','💔','⭐','✅'] as const;
export const QUICK_CHAT_REACTIONS = quick;
export const CHAT_REACTIONS = [...quick,...more] as const;
export type ChatReaction = typeof CHAT_REACTIONS[number];
const known = new Set<unknown>(CHAT_REACTIONS);
export const isChatReaction = (value:unknown):value is ChatReaction => known.has(value);
export const canReactToChat = (m:{kind?:unknown;deleted_at?:unknown;view_once?:unknown}) =>
  m.kind==='text' && !m.deleted_at && m.view_once!==true;
export const nextChatReaction = (picked:ChatReaction,current:unknown) => picked===current ? null : picked;
export function chatReactionGroups(value:unknown) {
  if (!value || typeof value!=='object' || Array.isArray(value)) return [];
  const picked=Object.values(value);
  return CHAT_REACTIONS.map(emoji=>({emoji,count:picked.filter(x=>x===emoji).length})).filter(group=>group.count>0);
}
