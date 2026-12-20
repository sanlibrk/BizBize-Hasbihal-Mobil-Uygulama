// AAC mono at 20 kbps is about 750 KB for five minutes. The byte ceiling
// also leaves room for a 120 KB photo and metadata in the same memory document.
export const VOICE_RECORD_BIT_RATE = 20_000;
export const MAX_VOICE_BYTES = 820_000;
export const MAX_VOICE_SECONDS = 5 * 60;
export const VOICE_PLACEHOLDER = 'Sesli mesaj';
export const extendedVoiceNotesEnabled = process.env.EXPO_PUBLIC_FIREBASE_EXTENDED_VOICE_NOTES === '1';
export const voiceRecordLimits = (extended: boolean) => extended
  ? { seconds: MAX_VOICE_SECONDS, bytes: MAX_VOICE_BYTES, bitRate: VOICE_RECORD_BIT_RATE }
  : { seconds: 15, bytes: 80_000, bitRate: 32_000 };
const recording = voiceRecordLimits(extendedVoiceNotesEnabled);
export const RECORD_VOICE_SECONDS = recording.seconds;
export const RECORD_VOICE_BIT_RATE = recording.bitRate;

export const voiceNotesEnabled = process.env.EXPO_PUBLIC_FIREBASE_VOICE_NOTES === '1';
export function validVoiceRecording(bytes: Uint8Array, duration: number): boolean {
  return bytes.length > 16 && bytes.length <= MAX_VOICE_BYTES
    && Number.isInteger(duration) && duration >= 1 && duration <= MAX_VOICE_SECONDS
    && bytes[4] === 102 && bytes[5] === 116 && bytes[6] === 121 && bytes[7] === 112;
}

export function validOutgoingVoiceRecording(bytes: Uint8Array, duration: number): boolean {
  return bytes.length <= recording.bytes && duration <= recording.seconds && validVoiceRecording(bytes, duration);
}

export const MEMORY_VOICE_PLACEHOLDER = 'Sesli anı';

// Expo Audio on iOS rejects allowsRecording=true with playsInSilentMode=false.
// User-triggered playback must be audible even in silent mode; idle never enables recording.
export function voiceAudioMode(recording: boolean, userPlayback = false) {
  return {
    allowsRecording: recording,
    playsInSilentMode: recording || userPlayback,
    allowsBackgroundRecording: false,
    shouldPlayInBackground: false,
    interruptionMode: 'doNotMix' as const,
  };
}

export function voiceTimeLabel(seconds: number): string {
  const whole = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
}

export function voiceProgress(position:number, total:number): number {
  return Number.isFinite(position) && Number.isFinite(total) && total > 0
    ? Math.max(0, Math.min(1, position / total)) : 0;
}
