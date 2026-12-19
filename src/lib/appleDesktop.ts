import { requireOptionalNativeModule } from 'expo-modules-core';
import { Platform } from 'react-native';

type AppleDesktopBridge = { runsOnMac?: () => boolean };

// A wide iPad isn't a Mac. Older test binaries and non-iOS targets stay mobile.
const native = Platform.OS === 'ios'
  ? requireOptionalNativeModule<AppleDesktopBridge>('BizPhotoEditor')
  : null;

export const runsOnAppleDesktop = native?.runsOnMac?.() === true;
