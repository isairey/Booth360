
import * as MediaLibrary from 'expo-media-library/legacy';

/* -------------------------------------------------------------------------- */
/*                                    TYPES                                   */
/* -------------------------------------------------------------------------- */

export interface GalleryPermissionResult {
  granted: boolean;
  canAskAgain: boolean;
  status: MediaLibrary.PermissionStatus;
}

/* -------------------------------------------------------------------------- */
/*                               CONFIGURATION                                */
/* -------------------------------------------------------------------------- */

/**
 * Booth360 solamente necesita acceder a fotografías y videos.
 * No solicitamos permisos de audio.
 */
const GRANULAR_PERMISSIONS: MediaLibrary.GranularPermission[] = [
  'photo',
  'video',
];

/* -------------------------------------------------------------------------- */
/*                                   HELPERS                                  */
/* -------------------------------------------------------------------------- */

/**
 * Normaliza la respuesta de permisos de MediaLibrary.
 */
function normalizePermission(
  permission: MediaLibrary.PermissionResponse,
): GalleryPermissionResult {
  return {
    granted: permission.granted,
    canAskAgain: permission.canAskAgain,
    status: permission.status,
  };
}

/* -------------------------------------------------------------------------- */
/*                         MEDIA LIBRARY PERMISSIONS                         */
/* -------------------------------------------------------------------------- */

/**
 * Consulta los permisos actuales de fotografías y videos.
 *
 * No solicita permisos al usuario.
 */
export async function getGalleryPermissions(): Promise<GalleryPermissionResult> {
  try {
    const permission =
      await MediaLibrary.getPermissionsAsync(
        false,
        GRANULAR_PERMISSIONS,
      );

    return normalizePermission(permission);
  } catch (error) {
    console.error(
      '[Booth360] Error al consultar permisos de galería:',
      error,
    );

    throw error;
  }
}

/**
 * Solicita permisos de fotografías y videos.
 *
 * Si los permisos ya fueron concedidos, no vuelve a solicitarlos.
 * Si Android ya no permite preguntar, devuelve el estado actual.
 */
export async function requestGalleryPermissions(): Promise<GalleryPermissionResult> {
  try {
    const currentPermission =
      await getGalleryPermissions();

    if (
      currentPermission.granted ||
      !currentPermission.canAskAgain
    ) {
      return currentPermission;
    }

    const requestedPermission =
      await MediaLibrary.requestPermissionsAsync(
        false,
        GRANULAR_PERMISSIONS,
      );

    return normalizePermission(requestedPermission);
  } catch (error) {
    console.error(
      '[Booth360] Error al solicitar permisos de galería:',
      error,
    );

    throw error;
  }
}

/**
 * Comprueba si Booth360 tiene permiso para acceder a la galería.
 */
export async function hasGalleryPermissions(): Promise<boolean> {
  try {
    const permission = await getGalleryPermissions();

    return permission.granted;
  } catch {
    return false;
  }
}

/**
 * Comprueba si Android permite volver a solicitar los permisos.
 */
export async function canRequestGalleryPermissions(): Promise<boolean> {
  try {
    const permission = await getGalleryPermissions();

    return permission.canAskAgain;
  } catch {
    return false;
  }
}
