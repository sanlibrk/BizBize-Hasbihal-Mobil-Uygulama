const toneAssets = Object.values(require('./config/chat-push-tones.json')).filter(name => name.endsWith('.wav')).map(name => './assets/notification-tones/' + name);
const { withInfoPlist } = require('expo/config-plugins');

module.exports = ({ config }) => {
  const android = process.env.BIZBIZE_ANDROID_BUILD === '1';
  const androidPush = android && process.env.BIZBIZE_ANDROID_CHAT_PUSH === 'true';
  if (androidPush && (!process.env.BIZBIZE_ANDROID_FCM_JSON || process.env.BIZBIZE_ANDROID_PUSH_ACKNOWLEDGED !== '1' ||
      process.env.EXPO_PUBLIC_FIREBASE_PRODUCT !== 'spark-notes' || process.env.EXPO_PUBLIC_FIREBASE_USE_EMULATORS === '1'))
    throw new Error('Android remote push requires separately verified FCM configuration and relay/rules acknowledgement.');
  const bundleIdentifier = process.env.BIZBIZE_IOS_BUNDLE_IDENTIFIER || config.ios?.bundleIdentifier;
  const projectId = process.env.EAS_PROJECT_ID || config.extra?.eas?.projectId;
  const chatPush = process.env.BIZBIZE_IOS_CHAT_PUSH === 'true';
  const chatPushTones = (chatPush || androidPush) && process.env.BIZBIZE_CHAT_PUSH_TONES === 'true';
  if (chatPushTones && process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID === 'biz-bize-65c02'
      && process.env.BIZBIZE_PUSH_TONE_ROLLOUT_ACKNOWLEDGED !== '1') {
    throw new Error('Verify production push tone rules and relay with a signed candidate before enabling notification tone settings.');
  }
  const pushContentPreview = (chatPush || androidPush) && process.env.BIZBIZE_PUSH_CONTENT_PREVIEW === 'true';
  if (pushContentPreview && process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID === 'biz-bize-65c02'
      && process.env.BIZBIZE_PUSH_PREVIEW_ROLLOUT_ACKNOWLEDGED !== '1') {
    throw new Error('Verify the exact opt-in message-preview Rules and private release relay before enabling previews.');
  }
  const apns = process.env.BIZBIZE_APNS_ENV;
  const storePush = (chatPush && apns === 'production' || androidPush) && process.env.EXPO_PUBLIC_FIREBASE_USE_EMULATORS === '0';
  const reactions = process.env.EXPO_PUBLIC_FIREBASE_CHAT_REACTIONS === '1';
  if (reactions && (process.env.EXPO_PUBLIC_FIREBASE_PRODUCT !== 'spark-notes'
    || (process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID === 'biz-bize-65c02'
      && process.env.BIZBIZE_CHAT_REACTION_RULES_ACKNOWLEDGED !== '1'))) {
    throw new Error('Verify the deployed chat-reaction Rules before enabling production reactions.');
  }
  const voice = process.env.EXPO_PUBLIC_FIREBASE_VOICE_NOTES === '1';
  if (voice && process.env.EXPO_PUBLIC_FIREBASE_PRODUCT !== 'spark-notes') {
    throw new Error('Voice notes require the Spark Notes Firestore backend.');
  }
  if (voice && process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID === 'biz-bize-65c02'
      && (process.env.EXPO_PUBLIC_FIREBASE_USE_EMULATORS === '1'
        || process.env.BIZBIZE_VOICE_RULES_ACKNOWLEDGED !== '1')) {
    throw new Error('Verify the deployed, backward-compatible voice rules/index and acknowledge the production voice gate before archiving.');
  }
  const photos = process.env.EXPO_PUBLIC_FIREBASE_PRIVATE_PHOTOS === '1';
  if (photos && process.env.EXPO_PUBLIC_FIREBASE_PRODUCT !== 'spark-notes') {
    throw new Error('Private photos require the Spark Notes Firestore backend.');
  }
  if (photos && process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID === 'biz-bize-65c02'
      && (process.env.EXPO_PUBLIC_FIREBASE_USE_EMULATORS === '1'
        || process.env.BIZBIZE_PHOTO_RULES_ACKNOWLEDGED !== '1')) {
    throw new Error('Verify the deployed, backward-compatible private photo/media report rules and indexes before archiving.');
  }
  const caption = process.env.EXPO_PUBLIC_BIZBIZE_PHOTO_CAPTION === '1';
  const receipts = process.env.EXPO_PUBLIC_BIZBIZE_DELIVERY_RECEIPTS === '1';
  const spark = process.env.EXPO_PUBLIC_FIREBASE_PRODUCT === 'spark-notes';
  const liveFirestore = process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID === 'biz-bize-65c02';
  if (caption && (!photos || !spark || (liveFirestore && (
    process.env.EXPO_PUBLIC_FIREBASE_USE_EMULATORS === '1' || process.env.BIZBIZE_PHOTO_CAPTION_RULES_ACKNOWLEDGED !== '1'
  )))) throw new Error('Photo captions require the verified Spark Notes photo rules.');
  if (receipts && (!spark || (liveFirestore && (
    process.env.EXPO_PUBLIC_FIREBASE_USE_EMULATORS === '1' || process.env.BIZBIZE_DELIVERY_RULES_ACKNOWLEDGED !== '1'
  )))) throw new Error('Delivery receipts require the verified Spark Notes receipt rules.');
  if (process.env.EXPO_PUBLIC_FIREBASE_CHAT_MUTATIONS === '1' && (!spark || (liveFirestore && (
    process.env.EXPO_PUBLIC_FIREBASE_USE_EMULATORS === '1' || process.env.BIZBIZE_CHAT_MUTATION_RULES_ACKNOWLEDGED !== '1'
  )))) throw new Error('Chat mutations require the verified Spark Notes mutation rules.');
  const pairProfiles = process.env.EXPO_PUBLIC_BIZBIZE_PAIR_PROFILE === '1';
  if (pairProfiles && (!spark || (liveFirestore && (
    process.env.EXPO_PUBLIC_FIREBASE_USE_EMULATORS === '1' || process.env.BIZBIZE_PAIR_PROFILE_RULES_ACKNOWLEDGED !== '1'
  )))) throw new Error('Verify production pair profile Rules and the avatar index exemption before enabling shared profiles.');
  const presence = process.env.EXPO_PUBLIC_BIZBIZE_SPARK_PRESENCE === '1';
  if (presence && process.env.EXPO_PUBLIC_FIREBASE_PRODUCT !== 'spark-notes') {
    throw new Error('Private chat status requires the Spark Notes Firestore backend.');
  }
  if (presence && process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID === 'biz-bize-65c02'
      && (process.env.EXPO_PUBLIC_FIREBASE_USE_EMULATORS === '1'
        || process.env.BIZBIZE_PRESENCE_RULES_ACKNOWLEDGED !== '1')) {
    throw new Error('Verify the deployed, backward-compatible private chat status rules before archiving.');
  }
  if (process.env.EXPO_PUBLIC_FIREBASE_RELEASE_PUSH_QUEUE === '1' && (
    (!(chatPush && apns === 'production' && bundleIdentifier === 'com.sanlibrk.bizbize') && !androidPush) ||
    projectId !== '50c9cb19-c56a-4ab0-904f-1f1ffd0a9ab4' ||
    process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID !== 'biz-bize-65c02' ||
    process.env.EXPO_PUBLIC_FIREBASE_USE_EMULATORS === '1' ||
    process.env.EXPO_PUBLIC_FIREBASE_PILOT_QUEUE === '1'
  )) throw new Error('Release notification queue requires the exact signed BizBize production configuration.');
  if (process.env.EXPO_PUBLIC_FIREBASE_PUSH_MEDIA_LABELS === '1' && (
    !storePush || !pushContentPreview || !spark ||
    process.env.EXPO_PUBLIC_FIREBASE_RELEASE_PUSH_QUEUE !== '1' ||
    !liveFirestore || process.env.BIZBIZE_PUSH_MEDIA_LABELS_ROLLOUT_ACKNOWLEDGED !== '1'
  )) throw new Error('Verify deployed media-label Rules and relay before enabling the store media-label build.');
  if (chatPush && apns !== 'development' && apns !== 'production') {
    throw new Error('Set BIZBIZE_APNS_ENV to match the signed iOS profile before enabling chat push.');
  }
  if (android && chatPush) throw new Error('Android push needs separately verified FCM credentials and server rules; do not reuse APNs.');
  const result = {
    ...config,
    ios: { ...config.ios, bundleIdentifier },
    ...(android ? { android: { ...config.android, package: 'com.sanlibrk.bizbize', versionCode: 12, allowBackup:false, softwareKeyboardLayoutMode: 'resize', ...(androidPush ? {googleServicesFile:process.env.BIZBIZE_ANDROID_FCM_JSON} : {}) } } : {}),
    plugins: [...(config.plugins ?? []), ...((chatPush || androidPush) ? [['expo-notifications', {...(chatPush ? {mode:apns} : {defaultChannel:'biz-chat-muted-v1'}), ...(chatPushTones ? {sounds:toneAssets} : {})}]] : [])],
    extra: { ...config.extra, bizBizeChatPush: chatPush || androidPush, bizBizeChatPushTones: chatPushTones, bizBizePushContentPreview:pushContentPreview, ...(projectId ? { eas: { ...config.extra?.eas, projectId } } : {}) },
  };
  if (android) {
    const { withAndroidManifest, withDangerousMod } = require('expo/config-plugins');
    result.plugins = result.plugins.map(plugin => {
      if (!Array.isArray(plugin)) return plugin;
      const [name, options] = plugin;
      if (name === 'expo-image-picker') return [name, {...options, cameraPermission:photos ? 'Fotoğraf çekme izni' : false, microphonePermission:voice ? 'Ses kaydı izni' : false}];
      if (name === 'expo-camera') return [name,{...options,cameraPermission:photos?'Fotoğraf çekme izni':false}];
      if (name === 'expo-audio') return [name, {...options, recordAudioAndroid: voice}];
      if (name === 'expo-media-library') return [name, {...options, granularPermissions: photos ? ['photo'] : []}];
      return plugin;
    });
    // Keep R8 optimization enabled; Room resolves WorkDatabase by class name at
    // startup. Preserve exactly that reflection contract if a future native
    // dependency reintroduces WorkManager.
    const guarded = withDangerousMod(result,['android',async config=>{
      const fs=require('node:fs/promises'),path=require('node:path');
      const file=path.join(config.modRequest.platformProjectRoot,'app','proguard-rules.pro');
      const rule='\n# Android WorkManager/Room reflective database startup\n-keep class androidx.work.impl.WorkDatabase { *; }\n-keep class androidx.work.impl.WorkDatabase_Impl { *; }\n';
      const existing=await fs.readFile(file,'utf8');
      if(!existing.includes('Android WorkManager/Room reflective database startup'))await fs.appendFile(file,rule);
      return config;
    }]);
    return withAndroidManifest(guarded, config => {
      const manifest = config.modResults.manifest;
      const permissions = manifest['uses-permission'] ?? [];
      const add = name => {
        const qualified = 'android.permission.' + name;
        if (!permissions.some(p => p.$?.['android:name'] === qualified)) permissions.push({$: {'android:name': qualified}});
      };
      if (voice) add('RECORD_AUDIO');
      if (photos) add('CAMERA');
      manifest['uses-permission'] = permissions;
      // Local Android emulator only: allow traffic to the host Firebase emulator.
      // Production and showroom builds keep cleartext disabled.
      if (manifest.application?.[0]?.$)
        manifest.application[0].$['android:usesCleartextTraffic'] = process.env.EXPO_PUBLIC_FIREBASE_USE_EMULATORS === '1' ? 'true' : 'false';
      return config;
    });
  }
  // Image Picker explicitly disables microphone access; the voice-only mod reinstates the prompt
  // after all static plugins have run, and only when voice is enabled at build time.
  return withInfoPlist(result, config => {
    if (storePush) {
      // The shipping client uses HTTPS; do not inherit Expo's local-development exceptions.
      config.modResults.NSAppTransportSecurity = { NSAllowsArbitraryLoads: false };
    }
    if (voice) config.modResults.NSMicrophoneUsageDescription =
      'Bu izin, kayıt düğmesine dokunduğunda sesli mesaj veya sesli anı kaydetmek için kullanılır.';
    if (photos) config.modResults.NSCameraUsageDescription =
      'Partnerine göndermek için fotoğraf çekmeyi seçtiğinde kamera kullanılır. Fotoğraf onaylamadan gönderilmez.';
    if (photos) config.modResults.NSPhotoLibraryUsageDescription =
      "İzin verdiğin son fotoğrafları kamera ekranında göstermek için kullanılır. Fotoğraflar seçip onaylamadan gönderilmez.";
    if (photos) config.modResults.NSPhotoLibraryAddUsageDescription =
      'Sohbet veya Anılar fotoğraflarını, sen seçtiğinde bu cihazın galerisine kaydetmek için ekleme izni kullanılır.';
    return config;
  });
};
