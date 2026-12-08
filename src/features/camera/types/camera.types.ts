
/**
 * Booth360
 *
 * Camera Types
 *
 * Definiciones de tipos para el módulo de cámara.
 *
 * Responsabilidades:
 * - Configuración de cámara.
 * - Orientación y resolución.
 * - Permisos.
 * - Estados de cámara.
 * - Grabación de vídeo.
 * - Controles de cámara.
 * - Resultados y errores.
 */

/* -------------------------------------------------------------------------- */
/* Camera configuration                                                       */
/* -------------------------------------------------------------------------- */

export type CameraFacing = 'front' | 'back';

export type CameraMode = 'picture' | 'video';

export type CameraOrientation = 'portrait' | 'landscape';

export type CameraFlashMode = 'off' | 'on' | 'auto';

export type CameraTorchMode = 'off' | 'on';

export type CameraQuality =
  | 'low'
  | 'medium'
  | 'high'
  | 'maximum';

export type CameraAspectRatio =
  | '4:3'
  | '16:9'
  | '1:1';

/* -------------------------------------------------------------------------- */
/* Camera resolution                                                          */
/* -------------------------------------------------------------------------- */

export interface CameraResolution {
  width: number;
  height: number;
}

export interface CameraConfiguration {
  facing: CameraFacing;
  mode: CameraMode;
  orientation: CameraOrientation;
  quality: CameraQuality;
  aspectRatio: CameraAspectRatio;
  flashMode: CameraFlashMode;
  torchMode: CameraTorchMode;
  mute: boolean;
}

/* -------------------------------------------------------------------------- */
/* Camera permissions                                                         */
/* -------------------------------------------------------------------------- */

export type CameraPermissionStatus =
  | 'granted'
  | 'denied'
  | 'undetermined';

export interface CameraPermissions {
  camera: CameraPermissionStatus;
  microphone: CameraPermissionStatus;
}

export interface CameraPermissionResult {
  granted: boolean;
  canAskAgain: boolean;
  status: CameraPermissionStatus;
  message?: string;
}

/* -------------------------------------------------------------------------- */
/* Camera state                                                               */
/* -------------------------------------------------------------------------- */

export type CameraStatus =
  | 'idle'
  | 'initializing'
  | 'ready'
  | 'recording'
  | 'paused'
  | 'stopping'
  | 'error';

export interface CameraState {
  status: CameraStatus;
  isReady: boolean;
  isRecording: boolean;
  isPaused: boolean;
  isLoading: boolean;
  facing: CameraFacing;
  mode: CameraMode;
  orientation: CameraOrientation;
  error: CameraError | null;
}

/* -------------------------------------------------------------------------- */
/* Camera errors                                                              */
/* -------------------------------------------------------------------------- */

export type CameraErrorCode =
  | 'CAMERA_NOT_AVAILABLE'
  | 'CAMERA_PERMISSION_DENIED'
  | 'MICROPHONE_PERMISSION_DENIED'
  | 'CAMERA_INITIALIZATION_FAILED'
  | 'CAMERA_NOT_READY'
  | 'RECORDING_ALREADY_ACTIVE'
  | 'RECORDING_NOT_ACTIVE'
  | 'RECORDING_FAILED'
  | 'RECORDING_CANCELLED'
  | 'VIDEO_FILE_NOT_FOUND'
  | 'UNSUPPORTED_ORIENTATION'
  | 'UNKNOWN_ERROR';

export interface CameraError {
  code: CameraErrorCode;
  message: string;
  details?: string;
  timestamp: number;
  cause?: unknown;
}

/* -------------------------------------------------------------------------- */
/* Recording configuration                                                    */
/* -------------------------------------------------------------------------- */

export interface RecordingConfiguration {
  quality: CameraQuality;
  maxDuration?: number;
  maxFileSize?: number;
  mute: boolean;
  orientation: CameraOrientation;
  codec?: string;
}

/* -------------------------------------------------------------------------- */
/* Recording state                                                            */
/* -------------------------------------------------------------------------- */

export type RecordingStatus =
  | 'idle'
  | 'preparing'
  | 'recording'
  | 'stopping'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface RecordingState {
  status: RecordingStatus;
  isRecording: boolean;
  isPaused: boolean;
  duration: number;
  startedAt: number | null;
  stoppedAt: number | null;
  error: CameraError | null;
}

/* -------------------------------------------------------------------------- */
/* Recording result                                                           */
/* -------------------------------------------------------------------------- */

export interface RecordingResult {
  uri: string;
  filename: string;
  duration: number;
  width?: number;
  height?: number;
  fileSize?: number;
  mimeType: 'video/mp4' | 'video/quicktime' | string;
  orientation: CameraOrientation;
  createdAt: string;
}

/* -------------------------------------------------------------------------- */
/* Camera controls                                                            */
/* -------------------------------------------------------------------------- */

export interface CameraControlsState {
  facing: CameraFacing;
  flashMode: CameraFlashMode;
  torchMode: CameraTorchMode;
  isMuted: boolean;
  orientation: CameraOrientation;
}

export interface CameraControlActions {
  switchCamera: () => void;
  toggleFlash: () => void;
  toggleTorch: () => void;
  toggleMute: () => void;
  setOrientation: (orientation: CameraOrientation) => void;
}

/* -------------------------------------------------------------------------- */
/* Camera events                                                              */
/* -------------------------------------------------------------------------- */

export interface CameraReadyEvent {
  timestamp: number;
}

export interface CameraMountErrorEvent {
  message: string;
  cause?: unknown;
}

export interface RecordingProgressEvent {
  duration: number;
  elapsedTime: number;
  remainingTime?: number;
}

/* -------------------------------------------------------------------------- */
/* Camera service results                                                     */
/* -------------------------------------------------------------------------- */

export interface CameraOperationResult {
  success: boolean;
  error?: CameraError;
}

export interface CameraInitializationResult
  extends CameraOperationResult {
  isReady: boolean;
}

export interface CameraRecordingResult
  extends CameraOperationResult {
  recording?: RecordingResult;
}

/* -------------------------------------------------------------------------- */
/* Camera callbacks                                                           */
/* -------------------------------------------------------------------------- */

export type CameraReadyCallback = () => void;

export type CameraErrorCallback = (error: CameraError) => void;

export type RecordingCompleteCallback = (
  result: RecordingResult
) => void;

export type RecordingProgressCallback = (
  event: RecordingProgressEvent
) => void;
