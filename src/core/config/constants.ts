
/**
 * Booth360 - Application Constants
 *
 * Configuración central de la aplicación.
 *
 * Contiene:
 * - Aplicación
 * - Cámara
 * - Grabación
 * - Multimedia
 * - Almacenamiento
 * - Eventos y álbumes
 * - Videos
 * - Editor
 * - Google Drive
 * - Cuentas de Google
 * - Sincronización
 * - Códigos QR
 * - Compartir
 * - Red
 * - Notificaciones
 * - Paginación
 * - Límites y formatos
 */

// ======================================================
// APPLICATION
// ======================================================

export const APP_CONFIG = {
  NAME: 'Booth360',
  VERSION: '1.0.0',
  DESCRIPTION: '360° Event Video Experience',
  TAGLINE: '360° Event Video Experience',

  DEFAULT_LANGUAGE: 'es',
  SUPPORTED_LANGUAGES: ['es', 'en'],

  DEFAULT_THEME: 'dark',

  ENABLE_ANALYTICS: false,
  ENABLE_DEBUG_LOGS: __DEV__,

  DEFAULT_TIME_FORMAT: '24h',
  DEFAULT_DATE_FORMAT: 'DD/MM/YYYY',

  AUTO_SAVE: true,
  AUTO_GENERATE_THUMBNAILS: true,

  KEEP_ORIGINAL_VIDEOS: true,
  ENABLE_OFFLINE_MODE: true,
} as const;

// ======================================================
// CAMERA
// ======================================================

export const CAMERA = {
  DEFAULT_FACING: 'back',

  FACING: {
    FRONT: 'front',
    BACK: 'back',
  },

  DEFAULT_MODE: 'video',

  MODES: {
    VIDEO: 'video',
  },

  DEFAULT_ORIENTATION: 'portrait',

  ORIENTATION: {
    PORTRAIT: 'portrait',
    LANDSCAPE: 'landscape',
  },

  DEFAULT_QUALITY: '1080p',

  QUALITY: {
    LOW: '480p',
    MEDIUM: '720p',
    HIGH: '1080p',
  },

  DEFAULT_FRAME_RATE: 30,

  FRAME_RATES: [24, 30, 60],

  ENABLE_AUDIO: true,

  ENABLE_FLASH: false,

  DEFAULT_FLASH: 'off',

  ZOOM: {
    MIN: 0,
    MAX: 1,
    DEFAULT: 0,
  },

  CONTROLS: {
    SHOW_FLIP_CAMERA: true,
    SHOW_ORIENTATION: true,
    SHOW_TIMER: true,
    SHOW_FLASH: true,
    SHOW_ZOOM: true,
  },
} as const;

// ======================================================
// RECORDING
// ======================================================

export const RECORDING = {
  DEFAULT_MAX_DURATION: 0,

  MIN_DURATION: 3,

  DEFAULT_COUNTDOWN: 3,

  COUNTDOWN_OPTIONS: [0, 3, 5, 10],

  AUTO_SAVE: true,

  SAVE_TO_GALLERY: true,

  SAVE_TO_APP_STORAGE: true,

  PAUSE_ENABLED: false,

  DEFAULT_AUDIO_ENABLED: true,

  FORMAT: 'mp4',

  MIME_TYPE: 'video/mp4',

  FILE_NAME_PREFIX: 'booth360',

  STATUS: {
    IDLE: 'idle',
    COUNTDOWN: 'countdown',
    RECORDING: 'recording',
    PROCESSING: 'processing',
    SAVED: 'saved',
    ERROR: 'error',
  },
} as const;

// ======================================================
// MEDIA
// ======================================================

export const MEDIA = {
  VIDEO_FORMAT: 'mp4',

  VIDEO_MIME_TYPE: 'video/mp4',

  IMAGE_FORMAT: 'jpg',

  IMAGE_MIME_TYPE: 'image/jpeg',

  THUMBNAIL: {
    WIDTH: 640,
    HEIGHT: 360,
    QUALITY: 0.8,
    FORMAT: 'jpg',
  },

  VIDEO: {
    DEFAULT_QUALITY: 0.9,
    MAX_CONCURRENT_PROCESSING: 1,
  },

  IMAGE: {
    DEFAULT_QUALITY: 0.85,
  },

  ASPECT_RATIOS: {
    PORTRAIT: '9:16',
    LANDSCAPE: '16:9',
    SQUARE: '1:1',
  },
} as const;

// ======================================================
// STORAGE
// ======================================================

export const STORAGE = {
  DIRECTORIES: {
    ROOT: 'Booth360',
    VIDEOS: 'videos',
    ORIGINALS: 'originals',
    EDITED: 'edited',
    THUMBNAILS: 'thumbnails',
    EVENTS: 'events',
    ALBUMS: 'albums',
    TEMP: 'temp',
    EXPORTS: 'exports',
  },

  MAX_FILE_SIZE_MB: 2048,

  MIN_FREE_SPACE_MB: 500,

  CLEAN_TEMP_FILES: true,

  AUTO_DELETE_TEMP_FILES: true,

  KEEP_ORIGINALS: true,

  USE_APP_DIRECTORY: true,

  USE_DEVICE_GALLERY: true,
} as const;

// ======================================================
// EVENTS
// ======================================================

export const EVENTS = {
  DEFAULT_NAME: 'Nuevo evento',

  DEFAULT_STATUS: 'active',

  STATUS: {
    ACTIVE: 'active',
    COMPLETED: 'completed',
    ARCHIVED: 'archived',
  },

  AUTO_CREATE_ALBUM: true,

  ALLOW_EVENT_EDITING: true,

  ALLOW_EVENT_DELETION: true,

  DEFAULT_SORT: 'newest',

  MAX_NAME_LENGTH: 100,

  MAX_DESCRIPTION_LENGTH: 500,
} as const;

// ======================================================
// ALBUMS
// ======================================================

export const ALBUMS = {
  DEFAULT_NAME: 'Nuevo álbum',

  DEFAULT_VISIBILITY: 'private',

  VISIBILITY: {
    PRIVATE: 'private',
    SHARED: 'shared',
  },

  AUTO_ASSIGN_VIDEOS: true,

  ALLOW_DOWNLOADS: true,

  ALLOW_QR_GENERATION: true,

  DEFAULT_SORT: 'newest',
} as const;

// ======================================================
// VIDEOS
// ======================================================

export const VIDEOS = {
  STATUS: {
    LOCAL: 'local',
    PENDING: 'pending',
    UPLOADING: 'uploading',
    UPLOADED: 'uploaded',
    PROCESSING: 'processing',
    READY: 'ready',
    ERROR: 'error',
  },

  DEFAULT_SORT: 'newest',

  ALLOW_RENAME: true,

  ALLOW_DELETE: true,

  ALLOW_DUPLICATE: true,

  KEEP_ORIGINAL: true,

  AUTO_GENERATE_THUMBNAIL: true,

  MAX_TITLE_LENGTH: 120,
} as const;

// ======================================================
// VIDEO EDITOR
// ======================================================

export const EDITOR = {
  DEFAULT_SPEED: 1,

  SPEED_OPTIONS: [
    0.25,
    0.5,
    0.75,
    1,
    1.25,
    1.5,
    2,
    3,
  ],

  FEATURES: {
    MUSIC: true,
    SLOW_MOTION: true,
    REVERSE: true,
    BOOMERANG: true,
    SPEED_RAMP: true,
    FILTERS: true,
    TEXT: true,
    LOGO: true,
    WATERMARK: true,
    TRIM: true,
    CROP: true,
  },

  DEFAULT_FILTER: 'none',

  FILTERS: [
    'none',
    'warm',
    'cool',
    'vintage',
    'cinematic',
    'black-white',
    'vivid',
  ],

  BOOMERANG: {
    ENABLED: true,
    DEFAULT_REPEAT: 1,
  },

  SLOW_MOTION: {
    DEFAULT_SPEED: 0.5,
  },

  REVERSE: {
    ENABLED: true,
  },

  WATERMARK: {
    ENABLED: true,
    DEFAULT_POSITION: 'bottom-right',
    DEFAULT_OPACITY: 0.8,
  },

  EXPORT: {
    FORMAT: 'mp4',
    MIME_TYPE: 'video/mp4',
    DEFAULT_QUALITY: 'high',
  },
} as const;

// ======================================================
// GOOGLE DRIVE
// ======================================================

export const GOOGLE_DRIVE = {
  API_BASE_URL: 'https://www.googleapis.com/drive/v3',

  UPLOAD_BASE_URL:
    'https://www.googleapis.com/upload/drive/v3',

  DEFAULT_SCOPE:
    'https://www.googleapis.com/auth/drive.file',

  SCOPES: [
    'openid',
    'profile',
    'email',
    'https://www.googleapis.com/auth/drive.file',
  ],

  FOLDER_NAME: 'Booth360',

  EVENT_FOLDER_PREFIX: 'event_',

  VIDEO_FOLDER_NAME: 'videos',

  DEFAULT_UPLOAD_CHUNK_SIZE: 5 * 1024 * 1024,

  MAX_RETRIES: 3,

  RETRY_DELAY: 2000,

  REQUEST_TIMEOUT: 30000,

  SUPPORT_RESUMABLE_UPLOAD: true,

  CREATE_EVENT_FOLDERS: true,

  UPLOAD_ORIGINALS: true,

  UPLOAD_EDITED_VIDEOS: true,

  SHARE_LINK_PERMISSION: 'reader',
} as const;

// ======================================================
// GOOGLE ACCOUNTS
// ======================================================

export const GOOGLE_ACCOUNTS = {
  ALLOW_MULTIPLE_ACCOUNTS: true,

  MAX_ACCOUNTS: 5,

  DEFAULT_ACCOUNT_ROLE: 'primary',

  ACCOUNT_ROLES: {
    PRIMARY: 'primary',
    EVENT: 'event',
  },

  TOKEN_STORAGE: 'secure-store',

  USE_PKCE: true,

  AUTO_REFRESH_TOKEN: true,

  REQUIRE_ACCOUNT_PER_EVENT: false,
} as const;

// ======================================================
// SYNCHRONIZATION
// ======================================================

export const SYNC = {
  ENABLED: true,

  AUTO_SYNC: true,

  SYNC_ON_WIFI_ONLY: false,

  SYNC_ON_CELLULAR: true,

  RETRY_ATTEMPTS: 3,

  RETRY_DELAY: 3000,

  MAX_CONCURRENT_UPLOADS: 2,

  UPLOAD_ORDER: 'oldest-first',

  STATUS: {
    IDLE: 'idle',
    PENDING: 'pending',
    SYNCING: 'syncing',
    COMPLETED: 'completed',
    FAILED: 'failed',
    PAUSED: 'paused',
  },

  STRATEGY: {
    OFFLINE_FIRST: 'offline-first',
    ONLINE_FIRST: 'online-first',
  },
} as const;

// ======================================================
// QR CODES
// ======================================================

export const QR = {
  SIZE: 256,

  MARGIN: 2,

  FORMAT: 'svg',

  ERROR_CORRECTION_LEVEL: 'H',

  COLORS: {
    FOREGROUND: '#000000',
    BACKGROUND: '#FFFFFF',
  },

  VIDEO: {
    ENABLED: true,
    PREFIX: 'video',
  },

  ALBUM: {
    ENABLED: true,
    PREFIX: 'album',
  },

  ALLOW_DOWNLOAD: true,

  ALLOW_SHARING: true,

  GENERATE_OFFLINE: true,
} as const;

// ======================================================
// SHARING
// ======================================================

export const SHARING = {
  DEFAULT_VISIBILITY: 'restricted',

  VISIBILITY: {
    RESTRICTED: 'restricted',
    ANYONE_WITH_LINK: 'anyone',
  },

  ALLOW_VIDEO_SHARING: true,

  ALLOW_ALBUM_SHARING: true,

  ALLOW_DOWNLOADS: true,

  REQUIRE_AUTHENTICATION: false,

  LINK_EXPIRATION_ENABLED: false,
} as const;

// ======================================================
// NETWORK
// ======================================================

export const NETWORK = {
  REQUEST_TIMEOUT: 30000,

  CONNECTION_CHECK_INTERVAL: 10000,

  RETRY_ATTEMPTS: 3,

  RETRY_DELAY: 2000,

  STATUS: {
    ONLINE: 'online',
    OFFLINE: 'offline',
    UNKNOWN: 'unknown',
  },

  CONNECTION_TYPES: {
    WIFI: 'wifi',
    CELLULAR: 'cellular',
    ETHERNET: 'ethernet',
    NONE: 'none',
    UNKNOWN: 'unknown',
  },
} as const;

// ======================================================
// NOTIFICATIONS
// ======================================================

export const NOTIFICATIONS = {
  ENABLED: true,

  UPLOAD_SUCCESS: true,

  UPLOAD_ERROR: true,

  SYNC_COMPLETED: true,

  STORAGE_WARNING: true,

  RECORDING_COMPLETED: true,
} as const;

// ======================================================
// PAGINATION
// ======================================================

export const PAGINATION = {
  DEFAULT_PAGE: 1,

  DEFAULT_LIMIT: 20,

  MAX_LIMIT: 100,

  EVENTS_LIMIT: 20,

  VIDEOS_LIMIT: 30,

  ALBUMS_LIMIT: 20,
} as const;

// ======================================================
// TIME
// ======================================================

export const TIME = {
  SECOND: 1000,

  MINUTE: 60 * 1000,

  HOUR: 60 * 60 * 1000,

  DAY: 24 * 60 * 60 * 1000,

  DEFAULT_COUNTDOWN: 3,
} as const;

// ======================================================
// FILE SIZE
// ======================================================

export const FILE_SIZE = {
  BYTE: 1,

  KB: 1024,

  MB: 1024 * 1024,

  GB: 1024 * 1024 * 1024,

  MAX_VIDEO_SIZE: 2 * 1024 * 1024 * 1024,

  MIN_FREE_STORAGE: 500 * 1024 * 1024,
} as const;

// ======================================================
// APPLICATION EVENTS
// ======================================================

export const APP_EVENTS = {
  CAMERA_READY: 'camera:ready',
  CAMERA_ERROR: 'camera:error',

  RECORDING_STARTED: 'recording:started',
  RECORDING_STOPPED: 'recording:stopped',
  RECORDING_SAVED: 'recording:saved',

  VIDEO_CREATED: 'video:created',
  VIDEO_UPDATED: 'video:updated',
  VIDEO_DELETED: 'video:deleted',

  EVENT_CREATED: 'event:created',
  EVENT_UPDATED: 'event:updated',
  EVENT_DELETED: 'event:deleted',

  ALBUM_CREATED: 'album:created',
  ALBUM_UPDATED: 'album:updated',

  UPLOAD_STARTED: 'upload:started',
  UPLOAD_PROGRESS: 'upload:progress',
  UPLOAD_COMPLETED: 'upload:completed',
  UPLOAD_FAILED: 'upload:failed',

  SYNC_STARTED: 'sync:started',
  SYNC_COMPLETED: 'sync:completed',
  SYNC_FAILED: 'sync:failed',

  NETWORK_ONLINE: 'network:online',
  NETWORK_OFFLINE: 'network:offline',
} as const;

// ======================================================
// LIMITS
// ======================================================

export const LIMITS = {
  MAX_EVENT_NAME_LENGTH: 100,

  MAX_ALBUM_NAME_LENGTH: 100,

  MAX_VIDEO_NAME_LENGTH: 120,

  MAX_DESCRIPTION_LENGTH: 500,

  MAX_TEXT_OVERLAY_LENGTH: 200,

  MAX_WATERMARK_LENGTH: 100,

  MAX_MUSIC_TRACKS: 100,

  MAX_FILTERS: 20,

  MAX_RECENT_EVENTS: 10,

  MAX_RECENT_VIDEOS: 50,
} as const;

// ======================================================
// TYPE EXPORTS
// ======================================================

export type CameraFacing =
  (typeof CAMERA.FACING)[keyof typeof CAMERA.FACING];

export type CameraOrientation =
  (typeof CAMERA.ORIENTATION)[keyof typeof CAMERA.ORIENTATION];

export type CameraQuality =
  (typeof CAMERA.QUALITY)[keyof typeof CAMERA.QUALITY];

export type RecordingStatus =
  (typeof RECORDING.STATUS)[keyof typeof RECORDING.STATUS];

export type EventStatus =
  (typeof EVENTS.STATUS)[keyof typeof EVENTS.STATUS];

export type AlbumVisibility =
  (typeof ALBUMS.VISIBILITY)[keyof typeof ALBUMS.VISIBILITY];

export type VideoStatus =
  (typeof VIDEOS.STATUS)[keyof typeof VIDEOS.STATUS];

export type SyncStatus =
  (typeof SYNC.STATUS)[keyof typeof SYNC.STATUS];

export type NetworkStatus =
  (typeof NETWORK.STATUS)[keyof typeof NETWORK.STATUS];

export type GoogleAccountRole =
  (typeof GOOGLE_ACCOUNTS.ACCOUNT_ROLES)[keyof typeof GOOGLE_ACCOUNTS.ACCOUNT_ROLES];

export type VideoEditorFilter =
  (typeof EDITOR.FILTERS)[number];

