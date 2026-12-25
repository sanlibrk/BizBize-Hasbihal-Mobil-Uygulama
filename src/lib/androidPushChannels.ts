import tones from '../../config/chat-push-tones.json';
/** Android notification channels are immutable once created; version each ID consistently
 * with the private notification relay. The default is silent, never a message preview. */
export type AndroidChatTone='silent'|keyof typeof tones;
export function androidChatChannel(tone:AndroidChatTone) {
  return 'biz-chat-'+(tone==='silent'?'muted':tone)+'-v1';
}
export function androidChannelTones():readonly [AndroidChatTone, string|null][] {
  return [['silent',null], ...(Object.entries(tones) as [keyof typeof tones,string][]).map(([key,sound])=>[key,sound==='default'?'default':sound] as [AndroidChatTone,string])];
}
