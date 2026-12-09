import * as MediaLibrary from 'expo-media-library/legacy';

const MEDIA_PERMISSIONS: MediaLibrary.GranularPermission[] = [
  'photo',
  'video',
];

export async function requestGalleryPermissions() {
  const currentPermission =
    await MediaLibrary.getPermissionsAsync(
      false,
      MEDIA_PERMISSIONS,
    );

  if (currentPermission.granted) {
    return currentPermission;
  }

  const requestedPermission =
    await MediaLibrary.requestPermissionsAsync(
      false,
      MEDIA_PERMISSIONS,
    );

  if (!requestedPermission.granted) {
    throw new Error(
      'Booth360 necesita permiso para acceder a fotos y videos.',
    );
  }

  return requestedPermission;
}