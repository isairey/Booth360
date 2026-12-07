
import { APP_CONFIG } from './constants';

/**
 * Booth360 - Environment Configuration
 *
 * Centraliza las variables de entorno y la configuración
 * necesaria para los distintos entornos de ejecución.
 *
 * IMPORTANTE:
 * - Las variables EXPO_PUBLIC_* son visibles dentro de la app.
 * - Nunca colocar client secrets, contraseñas o tokens privados aquí.
 * - Las credenciales de Google son opcionales para permitir
 *   el funcionamiento offline de Booth360.
 */

// ======================================================
// TYPES
// ======================================================

export type EnvironmentName = 'development' | 'production' | 'test';

export interface EnvironmentConfig {
  app: {
    name: string;
    version: string;
    environment: EnvironmentName;
    isDevelopment: boolean;
    isProduction: boolean;
    isTest: boolean;
    debug: boolean;
  };

  google: {
    androidClientId: string;
    iosClientId: string;
    webClientId: string;
    redirectUri: string;
    scopes: string[];
    isConfigured: boolean;
  };

  storage: {
    localStorageEnabled: boolean;
    googleDriveEnabled: boolean;
  };

  network: {
    requestTimeout: number;
    retryAttempts: number;
    retryDelay: number;
  };

  features: {
    camera: boolean;
    videoRecording: boolean;
    videoEditor: boolean;
    events: boolean;
    albums: boolean;
    qrCodes: boolean;
    googleDriveSync: boolean;
    offlineMode: boolean;
  };
}

// ======================================================
// ENVIRONMENT DETECTION
// ======================================================

const NODE_ENV = process.env.NODE_ENV ?? 'development';

const ENVIRONMENT: EnvironmentName =
  NODE_ENV === 'production'
    ? 'production'
    : NODE_ENV === 'test'
      ? 'test'
      : 'development';

const IS_DEVELOPMENT = ENVIRONMENT === 'development';
const IS_PRODUCTION = ENVIRONMENT === 'production';
const IS_TEST = ENVIRONMENT === 'test';

// ======================================================
// ENVIRONMENT VARIABLES
// ======================================================

const ENV = {
  GOOGLE_ANDROID_CLIENT_ID:
    process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID ?? '',

  GOOGLE_IOS_CLIENT_ID:
    process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ?? '',

  GOOGLE_WEB_CLIENT_ID:
    process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? '',

  GOOGLE_REDIRECT_URI:
    process.env.EXPO_PUBLIC_GOOGLE_REDIRECT_URI ?? '',

  REQUEST_TIMEOUT:
    process.env.EXPO_PUBLIC_REQUEST_TIMEOUT ?? '30000',

  RETRY_ATTEMPTS:
    process.env.EXPO_PUBLIC_RETRY_ATTEMPTS ?? '3',

  RETRY_DELAY:
    process.env.EXPO_PUBLIC_RETRY_DELAY ?? '2000',

  DEBUG:
    process.env.EXPO_PUBLIC_DEBUG ?? '',
} as const;

// ======================================================
// PARSERS
// ======================================================

function parseBoolean(
  value: string | undefined,
  defaultValue: boolean,
): boolean {
  if (value === undefined || value.trim() === '') {
    return defaultValue;
  }

  return ['true', '1', 'yes', 'on'].includes(
    value.trim().toLowerCase(),
  );
}

function parsePositiveInteger(
  value: string | undefined,
  defaultValue: number,
): number {
  if (!value) {
    return defaultValue;
  }

  const parsed = Number.parseInt(value, 10);

  if (!Number.isFinite(parsed) || parsed <= 0) {
    return defaultValue;
  }

  return parsed;
}

function normalizeString(value: string): string {
  return value.trim();
}

// ======================================================
// GOOGLE CONFIGURATION
// ======================================================

const GOOGLE_ANDROID_CLIENT_ID = normalizeString(
  ENV.GOOGLE_ANDROID_CLIENT_ID,
);

const GOOGLE_IOS_CLIENT_ID = normalizeString(
  ENV.GOOGLE_IOS_CLIENT_ID,
);

const GOOGLE_WEB_CLIENT_ID = normalizeString(
  ENV.GOOGLE_WEB_CLIENT_ID,
);

const GOOGLE_REDIRECT_URI = normalizeString(
  ENV.GOOGLE_REDIRECT_URI,
);

const GOOGLE_IS_CONFIGURED = Boolean(
  GOOGLE_ANDROID_CLIENT_ID ||
    GOOGLE_IOS_CLIENT_ID ||
    GOOGLE_WEB_CLIENT_ID,
);

// ======================================================
// NETWORK CONFIGURATION
// ======================================================

const REQUEST_TIMEOUT = parsePositiveInteger(
  ENV.REQUEST_TIMEOUT,
  30_000,
);

const RETRY_ATTEMPTS = parsePositiveInteger(
  ENV.RETRY_ATTEMPTS,
  3,
);

const RETRY_DELAY = parsePositiveInteger(
  ENV.RETRY_DELAY,
  2_000,
);

// ======================================================
// FEATURES
// ======================================================

const FEATURES = {
  CAMERA: true,
  VIDEO_RECORDING: true,
  VIDEO_EDITOR: true,
  EVENTS: true,
  ALBUMS: true,
  QR_CODES: true,

  GOOGLE_DRIVE_SYNC: GOOGLE_IS_CONFIGURED,

  OFFLINE_MODE: true,
} as const;

// ======================================================
// ENVIRONMENT CONFIGURATION
// ======================================================


export const environment: EnvironmentConfig = {
  app: {
    name: APP_CONFIG.NAME,
    version: APP_CONFIG.VERSION,
    environment: ENVIRONMENT,

    isDevelopment: IS_DEVELOPMENT,
    isProduction: IS_PRODUCTION,
    isTest: IS_TEST,

    debug: parseBoolean(
      ENV.DEBUG,
      IS_DEVELOPMENT,
    ),
  },

  google: {
    androidClientId: GOOGLE_ANDROID_CLIENT_ID,
    iosClientId: GOOGLE_IOS_CLIENT_ID,
    webClientId: GOOGLE_WEB_CLIENT_ID,
    redirectUri: GOOGLE_REDIRECT_URI,

    scopes: [
      'openid',
      'profile',
      'email',
      'https://www.googleapis.com/auth/drive.file',
    ],

    isConfigured: GOOGLE_IS_CONFIGURED,
  },

  storage: {
    localStorageEnabled: true,
    googleDriveEnabled: GOOGLE_IS_CONFIGURED,
  },

  network: {
    requestTimeout: REQUEST_TIMEOUT,
    retryAttempts: RETRY_ATTEMPTS,
    retryDelay: RETRY_DELAY,
  },

  features: {
    camera: FEATURES.CAMERA,
    videoRecording: FEATURES.VIDEO_RECORDING,
    videoEditor: FEATURES.VIDEO_EDITOR,
    events: FEATURES.EVENTS,
    albums: FEATURES.ALBUMS,
    qrCodes: FEATURES.QR_CODES,
    googleDriveSync: FEATURES.GOOGLE_DRIVE_SYNC,
    offlineMode: FEATURES.OFFLINE_MODE,
  },
};

// ======================================================
// ENVIRONMENT HELPERS
// ======================================================

export const isDevelopment = IS_DEVELOPMENT;

export const isProduction = IS_PRODUCTION;

export const isTest = IS_TEST;

export const isGoogleDriveConfigured = (): boolean => {
  return environment.google.isConfigured;
};

export const isFeatureEnabled = (
  feature: keyof EnvironmentConfig['features'],
): boolean => {
  return environment.features[feature];
};

// ======================================================
// VALIDATION
// ======================================================

export interface EnvironmentValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export function validateEnvironment(): EnvironmentValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!environment.app.name) {
    errors.push('APP_NAME is missing.');
  }

  if (!environment.app.version) {
    errors.push('APP_VERSION is missing.');
  }

  if (!environment.google.isConfigured) {
    warnings.push(
      'Google OAuth is not configured. Google Drive synchronization is unavailable.',
    );
  }

  if (
    environment.google.redirectUri &&
    !/^https?:\/\//i.test(environment.google.redirectUri)
  ) {
    errors.push(
      'GOOGLE_REDIRECT_URI must be a valid HTTP or HTTPS URL.',
    );
  }

  if (environment.network.requestTimeout <= 0) {
    errors.push('REQUEST_TIMEOUT must be greater than zero.');
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

// ======================================================
// DEBUG INFORMATION
// ======================================================

export function printEnvironmentInfo(): void {
  if (!environment.app.debug) {
    return;
  }

  const validation = validateEnvironment();

  console.info('================================');
  console.info('        BOOTH360 ENVIRONMENT');
  console.info('================================');

  console.info('Application:', environment.app.name);
  console.info('Version:', environment.app.version);
  console.info('Environment:', environment.app.environment);
  console.info('Debug:', environment.app.debug);

  console.info('Google Drive:', environment.google.isConfigured);
  console.info('Offline Mode:', environment.features.offlineMode);

  if (validation.warnings.length > 0) {
    console.warn('Warnings:', validation.warnings);
  }

  if (validation.errors.length > 0) {
    console.error('Errors:', validation.errors);
  }

  console.info('================================');
}

// ======================================================
// DEFAULT EXPORT
// ======================================================

export default environment;
