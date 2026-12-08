
/**
 * Booth360
 *
 * Common Types
 *
 * Tipos compartidos por los diferentes módulos
 * de la aplicación.
 */

/* -------------------------------------------------------------------------- */
/* Identificadores                                                            */
/* -------------------------------------------------------------------------- */

export type ID = string;

export type ISODateString = string;

export type Timestamp = number;

/* -------------------------------------------------------------------------- */
/* Estados generales                                                          */
/* -------------------------------------------------------------------------- */

export type LoadingState =
  | 'idle'
  | 'loading'
  | 'success'
  | 'error';

export type OperationStatus =
  | 'pending'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'cancelled';

export type ConnectionStatus =
  | 'online'
  | 'offline'
  | 'unknown';

export type SyncStatus =
  | 'synced'
  | 'pending'
  | 'syncing'
  | 'failed';

/* -------------------------------------------------------------------------- */
/* Respuestas y errores                                                       */
/* -------------------------------------------------------------------------- */

export interface AppError {
  code: string;
  message: string;
  details?: string;
  timestamp?: Timestamp;
}

export interface Result<T> {
  success: boolean;
  data?: T;
  error?: AppError;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

/* -------------------------------------------------------------------------- */
/* Multimedia                                                                 */
/* -------------------------------------------------------------------------- */

export type MediaType =
  | 'video'
  | 'image'
  | 'audio';

export type VideoOrientation =
  | 'portrait'
  | 'landscape';

export type CameraFacing =
  | 'front'
  | 'back';

export interface MediaDimensions {
  width: number;
  height: number;
}

export interface MediaFile {
  id: ID;
  uri: string;
  filename: string;
  mimeType?: string;
  type: MediaType;
  size?: number;
  duration?: number;
  dimensions?: MediaDimensions;
  createdAt: ISODateString;
}

export interface LocalMediaFile extends MediaFile {
  localUri: string;
  isAvailableOffline: boolean;
}

/* -------------------------------------------------------------------------- */
/* Archivos y almacenamiento                                                  */
/* -------------------------------------------------------------------------- */

export type StorageProvider =
  | 'local'
  | 'google-drive';

export interface StorageInfo {
  provider: StorageProvider;
  fileId?: string;
  remoteUri?: string;
  localUri?: string;
  uploadedAt?: ISODateString;
}

export interface FileMetadata {
  filename: string;
  mimeType: string;
  size: number;
  createdAt: ISODateString;
}

/* -------------------------------------------------------------------------- */
/* Permisos                                                                   */
/* -------------------------------------------------------------------------- */

export type PermissionStatus =
  | 'granted'
  | 'denied'
  | 'undetermined';

export interface AppPermissions {
  camera: PermissionStatus;
  microphone: PermissionStatus;
  mediaLibrary: PermissionStatus;
}

/* -------------------------------------------------------------------------- */
/* Configuración                                                              */
/* -------------------------------------------------------------------------- */

export type ThemeMode =
  | 'light'
  | 'dark'
  | 'system';

export type LanguageCode =
  | 'es'
  | 'en';

export interface Coordinates {
  latitude: number;
  longitude: number;
}

/* -------------------------------------------------------------------------- */
/* Funciones asíncronas                                                       */
/* -------------------------------------------------------------------------- */

export type AsyncCallback<T = void> = () => Promise<T>;

export type ValueCallback<T> = (value: T) => void;

export type Optional<T> = T | null | undefined;
