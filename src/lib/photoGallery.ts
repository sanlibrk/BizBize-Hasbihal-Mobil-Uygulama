import { Platform } from 'react-native';
import * as Media from 'expo-media-library/legacy';
import { File, Paths } from 'expo-file-system';
import { randomUUID } from 'expo-crypto';
import { privatePhotosEnabled, validPrivatePhoto, type PrivatePhoto, type PrivatePhotoRecord } from './privatePhoto';

export const gallerySupported = Platform.OS !== 'web' && privatePhotosEnabled && typeof Media.isAvailableAsync === 'function';
export async function galleryPermission(ask: boolean) {
  if (!gallerySupported || !await Media.isAvailableAsync()) return false;
  const existing = await Media.getPermissionsAsync(true);
  return existing.granted || (ask && existing.canAskAgain && (await Media.requestPermissionsAsync(true)).granted);
}
export async function saveGalleryPhoto(photo: PrivatePhotoRecord, stillAllowed: () => boolean) {
  const value: PrivatePhoto | undefined = photo.photo_bytes && {
    bytes: photo.photo_bytes.toUint8Array(), width: photo.photo_width!, height: photo.photo_height!,
  };
  if (!value || !validPrivatePhoto(value) || !stillAllowed()) return false;
  const file = new File(Paths.cache, 'bizbize-' + randomUUID() + '.jpg');
  try {
    file.write(value.bytes);
    await Media.saveToLibraryAsync(file.uri);
    return true;
  } finally {
    try { if (file.exists) file.delete(); } catch { /* OS cache */ }
  }
}
