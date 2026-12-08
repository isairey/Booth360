
/**
 * Booth360
 *
 * Camera Service
 *
 * Servicio central para administrar las capacidades
 * y permisos del dispositivo mediante expo-camera.
 *
 * Responsabilidades:
 * - Consultar permisos de cámara y micrófono.
 * - Solicitar permisos.
 * - Comprobar disponibilidad de cámara.
 * - Validar configuraciones.
 * - Construir errores estandarizados.
 *
 * Nota:
 * La vista CameraView y las operaciones de grabación
 * se administran desde los hooks del módulo.
 */

import { Camera } from 'expo-camera';

import type {
    CameraConfiguration,
    CameraError,
    CameraErrorCode,
    CameraFacing,
    CameraOrientation,
    CameraPermissionResult,
    CameraPermissionStatus,
    CameraPermissions,
    CameraQuality,
} from '../types/camera.types';

/* -------------------------------------------------------------------------- */
/* Default configuration                                                      */
/* -------------------------------------------------------------------------- */

export const DEFAULT_CAMERA_CONFIGURATION: CameraConfiguration = {
  facing: 'back',
  mode: 'video',
  orientation: 'portrait',
  quality: 'high',
  aspectRatio: '16:9',
  flashMode: 'off',
  torchMode: 'off',
  mute: false,
};

/* -------------------------------------------------------------------------- */
/* Internal helpers                                                           */
/* -------------------------------------------------------------------------- */

/**
 * Converts native permission status into the application's
 * normalized permission status.
 */
const normalizePermissionStatus = (
  status: string
): CameraPermissionStatus => {
  switch (status) {
    case 'granted':
      return 'granted';

    case 'denied':
      return 'denied';

    default:
      return 'undetermined';
  }
};

/**
 * Converts an Expo permission response into the application's
 * permission result.
 */
const normalizePermissionResult = (
  response: {
    granted: boolean;
    canAskAgain: boolean;
    status: string;
  }
): CameraPermissionResult => ({
  granted: response.granted,
  canAskAgain: response.canAskAgain,
  status: normalizePermissionStatus(response.status),
});

/**
 * Extracts a readable message from an unknown error.
 */
const getErrorMessage = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === 'string') {
    return error;
  }

  return 'Ha ocurrido un error inesperado con la cámara.';
};

/* -------------------------------------------------------------------------- */
/* Error factory                                                              */
/* -------------------------------------------------------------------------- */

export const createCameraError = (
  code: CameraErrorCode,
  message: string,
  cause?: unknown
): CameraError => ({
  code,
  message,
  timestamp: Date.now(),
  ...(cause !== undefined && {
    cause,
    details: getErrorMessage(cause),
  }),
});

/* -------------------------------------------------------------------------- */
/* Camera availability                                                        */
/* -------------------------------------------------------------------------- */

/**
 * Checks whether the camera is available on the device.
 *
 * This does not replace the permission checks.
 */
/**
 * Checks whether camera access is available.
 *
 * Actual hardware availability is confirmed when CameraView
 * mounts successfully and triggers onCameraReady.
 */
export const isCameraAvailable = async (): Promise<boolean> => {
  try {
    const permission = await Camera.getCameraPermissionsAsync();

    return permission.granted;
  } catch (error) {
    console.error(
      '[Booth360][CameraService] Error checking camera availability:',
      error
    );

    return false;
  }
};

/* -------------------------------------------------------------------------- */
/* Camera permissions                                                         */
/* -------------------------------------------------------------------------- */

/**
 * Retrieves the current camera permission status.
 */
export const getCameraPermission =
  async (): Promise<CameraPermissionResult> => {
    try {
      const response = await Camera.getCameraPermissionsAsync();

      return normalizePermissionResult(response);
    } catch (error) {
      throw createCameraError(
        'CAMERA_PERMISSION_DENIED',
        'No fue posible consultar los permisos de la cámara.',
        error
      );
    }
  };

/**
 * Requests access to the device camera.
 */
export const requestCameraPermission =
  async (): Promise<CameraPermissionResult> => {
    try {
      const response = await Camera.requestCameraPermissionsAsync();

      return normalizePermissionResult(response);
    } catch (error) {
      throw createCameraError(
        'CAMERA_PERMISSION_DENIED',
        'No fue posible solicitar el permiso de la cámara.',
        error
      );
    }
  };

/* -------------------------------------------------------------------------- */
/* Microphone permissions                                                     */
/* -------------------------------------------------------------------------- */

/**
 * Retrieves the current microphone permission status.
 */
export const getMicrophonePermission =
  async (): Promise<CameraPermissionResult> => {
    try {
      const response = await Camera.getMicrophonePermissionsAsync();

      return normalizePermissionResult(response);
    } catch (error) {
      throw createCameraError(
        'MICROPHONE_PERMISSION_DENIED',
        'No fue posible consultar los permisos del micrófono.',
        error
      );
    }
  };

/**
 * Requests access to the device microphone.
 */
export const requestMicrophonePermission =
  async (): Promise<CameraPermissionResult> => {
    try {
      const response =
        await Camera.requestMicrophonePermissionsAsync();

      return normalizePermissionResult(response);
    } catch (error) {
      throw createCameraError(
        'MICROPHONE_PERMISSION_DENIED',
        'No fue posible solicitar el permiso del micrófono.',
        error
      );
    }
  };

/* -------------------------------------------------------------------------- */
/* Combined permissions                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Retrieves both camera and microphone permissions.
 */
export const getCameraPermissions =
  async (): Promise<CameraPermissions> => {
    const [camera, microphone] = await Promise.all([
      getCameraPermission(),
      getMicrophonePermission(),
    ]);

    return {
      camera: camera.status,
      microphone: microphone.status,
    };
  };

/**
 * Requests camera and microphone permissions.
 *
 * The result reports each permission independently.
 */
export const requestCameraPermissions =
  async (): Promise<CameraPermissions> => {
    const camera = await requestCameraPermission();

    // Do not request microphone permission if camera access
    // has been denied.
    if (!camera.granted) {
      return {
        camera: camera.status,
        microphone: 'undetermined',
      };
    }

    const microphone = await requestMicrophonePermission();

    return {
      camera: camera.status,
      microphone: microphone.status,
    };
  };

/**
 * Checks whether all permissions required for recording
 * with audio have been granted.
 */
export const hasRecordingPermissions =
  async (): Promise<boolean> => {
    const permissions = await getCameraPermissions();

    return (
      permissions.camera === 'granted' &&
      permissions.microphone === 'granted'
    );
  };

/* -------------------------------------------------------------------------- */
/* Configuration validation                                                   */
/* -------------------------------------------------------------------------- */

export const validateCameraConfiguration = (
  configuration: CameraConfiguration
): boolean => {
  const validFacing: CameraFacing[] = ['front', 'back'];

  const validOrientations: CameraOrientation[] = [
    'portrait',
    'landscape',
  ];

  const validQualities: CameraQuality[] = [
    'low',
    'medium',
    'high',
    'maximum',
  ];

  return (
    validFacing.includes(configuration.facing) &&
    validOrientations.includes(configuration.orientation) &&
    validQualities.includes(configuration.quality) &&
    ['picture', 'video'].includes(configuration.mode) &&
    ['4:3', '16:9', '1:1'].includes(configuration.aspectRatio) &&
    ['off', 'on', 'auto'].includes(configuration.flashMode) &&
    ['off', 'on'].includes(configuration.torchMode) &&
    typeof configuration.mute === 'boolean'
  );
};

/* -------------------------------------------------------------------------- */
/* Configuration helpers                                                      */
/* -------------------------------------------------------------------------- */

/**
 * Creates a camera configuration using the default values
 * and the provided overrides.
 */
export const createCameraConfiguration = (
  overrides: Partial<CameraConfiguration> = {}
): CameraConfiguration => {
  const configuration: CameraConfiguration = {
    ...DEFAULT_CAMERA_CONFIGURATION,
    ...overrides,
  };

  if (!validateCameraConfiguration(configuration)) {
    throw createCameraError(
      'UNKNOWN_ERROR',
      'La configuración proporcionada para la cámara no es válida.'
    );
  }

  return configuration;
};

/**
 * Returns the opposite camera facing.
 */
export const getOppositeCameraFacing = (
  facing: CameraFacing
): CameraFacing => {
  return facing === 'back' ? 'front' : 'back';
};

/* -------------------------------------------------------------------------- */
/* Public service                                                             */
/* -------------------------------------------------------------------------- */

const CameraService = {
  isCameraAvailable,

  getCameraPermission,
  requestCameraPermission,

  getMicrophonePermission,
  requestMicrophonePermission,

  getCameraPermissions,
  requestCameraPermissions,

  hasRecordingPermissions,

  validateCameraConfiguration,
  createCameraConfiguration,

  getOppositeCameraFacing,

  createCameraError,
};

export default CameraService;
