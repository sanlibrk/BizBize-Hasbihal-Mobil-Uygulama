import tones from '../../config/chat-push-tones.json';
import {androidChatChannel,androidChannelTones} from './androidPushChannels';

type NotificationRequest = {
  trigger?:unknown;
  content?:{ data?:unknown; sound?:unknown };
};
type AlertPermission = {
  granted:boolean;
  ios?:{
    allowsAlert?:boolean | null;
    allowsDisplayInNotificationCenter?:boolean | null;
    allowsDisplayOnLockScreen?:boolean | null;
  };
};
const soundNames = new Set<unknown>(Object.values(tones));
const androidSoundChannels=new Set<unknown>(androidChannelTones().filter(([key])=>key!=='silent').map(([key])=>androidChatChannel(key)));
const fields=(input:unknown):Record<string,unknown> =>
  typeof input==='object' && input!==null && !Array.isArray(input) ? input as Record<string,unknown> : {};

export function canReceiveChatNotifications(p:AlertPermission) {
  return p.granted && (!p.ios || p.ios.allowsAlert !== false ||
    p.ios.allowsDisplayInNotificationCenter === true || p.ios.allowsDisplayOnLockScreen === true);
}

export function chatPushPresentation(request:NotificationRequest, livePair:boolean) {
  const trigger=fields(request.trigger);
  const eligible=livePair && trigger.type==='push' && fields(request.content?.data).type==='chat-message';
  const payload=fields(trigger.payload), aps=fields(payload.aps);
  const sound=Object.hasOwn(payload,'aps') ? aps.sound : request.content?.sound;
  const android=fields(trigger.remoteMessage);
  const channel=fields(android.notification).channelId ?? fields(android.data).channelId;
  return {
    shouldShowBanner:false,
    shouldShowList:eligible,
    shouldPlaySound:eligible && (Object.hasOwn(trigger,'remoteMessage') ? androidSoundChannels.has(channel) : soundNames.has(sound)),
    shouldSetBadge:false,
  };
}
