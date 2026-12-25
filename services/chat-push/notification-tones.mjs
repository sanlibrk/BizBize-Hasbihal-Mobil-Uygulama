import tones from '../../config/chat-push-tones.json' with { type: 'json' };

// No change for legacy, mute or invalid values. Only built-in names can enter the push envelope.
export function notificationSoundFields(preference,platform='ios') {
  if(platform==='android')return {channelId:'biz-chat-'+(typeof preference==='string'&&Object.hasOwn(tones,preference)?preference:'muted')+'-v1'};
  return typeof preference === 'string' && Object.hasOwn(tones, preference)
    ? { sound: tones[preference] } : {};
}
