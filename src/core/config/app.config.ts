
import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Booth360 - Expo Application Configuration
 *
 * Configuración principal de la aplicación.
 *
 * Incluye:
 * - Identidad de la aplicación.
 * - Android e iOS.
 * - Permisos de cámara y micrófono.
 * - Orientación de pantalla.
 * - Almacenamiento multimedia.
 * - Plugins de Expo.
 * - Configuración de compilación.
 */

const APP_NAME = 'Booth360';
const APP_SLUG = 'booth360';
const APP_VERSION = '1.0.0';

const ANDROID_PACKAGE = 'com.booth360.app';
const IOS_BUNDLE_IDENTIFIER = 'com.booth360.app';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,

  // ==================================================
  // APPLICATION
  // ==================================================

  name: APP_NAME,
  slug: APP_SLUG,
  version: APP_VERSION,

  description: '360° Event Video Experience',

  orientation: 'default',

  userInterfaceStyle: 'dark',

  scheme: 'booth360',

  platforms: ['android', 'ios'],

  // ==================================================
  // ASSETS
  // ==================================================

  icon: './assets/icons/icon.png',

 

  assetBundlePatterns: ['**/*'],

  // ==================================================
  // ANDROID
  // ==================================================

  android: {
    package: ANDROID_PACKAGE,

    versionCode: 1,

    adaptiveIcon: {
      foregroundImage: './assets/icons/adaptive-icon.png',
      backgroundColor: '#101210',
    },

    permissions: [
      'android.permission.CAMERA',
      'android.permission.RECORD_AUDIO',
      'android.permission.READ_MEDIA_IMAGES',
      'android.permission.READ_MEDIA_VIDEO',
      'android.permission.INTERNET',
      'android.permission.ACCESS_NETWORK_STATE',
    ],

    blockedPermissions: [
      'android.permission.READ_CONTACTS',
      'android.permission.READ_CALL_LOG',
      'android.permission.RECORD_AUDIO_BACKGROUND',
    ],

    allowBackup: false,

    softwareKeyboardLayoutMode: 'pan',
  },

  // ==================================================
  // IOS
  // ==================================================

  ios: {
    bundleIdentifier: IOS_BUNDLE_IDENTIFIER,

    buildNumber: '1',

    supportsTablet: true,

    requireFullScreen: false,

    infoPlist: {
      NSCameraUsageDescription:
        'Booth360 necesita acceder a la cámara para grabar videos 360° durante los eventos.',

      NSMicrophoneUsageDescription:
        'Booth360 necesita acceder al micrófono para grabar el audio de tus videos.',

      NSPhotoLibraryUsageDescription:
        'Booth360 necesita acceder a tu galería para guardar y seleccionar videos.',

      NSPhotoLibraryAddUsageDescription:
        'Booth360 necesita permiso para guardar los videos editados en tu galería.',

      ITSAppUsesNonExemptEncryption: false,
    },
  },

  // ==================================================
  // WEB
  // ==================================================

  web: {
    bundler: 'metro',
  },

  // ==================================================
  // PLUGINS
  // ==================================================

  plugins: [
    [
      'expo-camera',
      {
        cameraPermission:
          'Booth360 necesita acceder a la cámara para grabar videos 360°.',

        microphonePermission:
          'Booth360 necesita acceder al micrófono para grabar audio.',

        recordAudioAndroid: true,
      },
    ],


    [
  'expo-splash-screen',
  {
    image: './assets/images/splash.png',
    imageWidth: 200,
    resizeMode: 'contain',
    backgroundColor: '#101210',
  },
],
    [
      'expo-media-library',
      {
        photosPermission:
          'Booth360 necesita acceder a tus fotos para administrar tus videos.',

        savePhotosPermission:
          'Booth360 necesita guardar los videos editados en tu galería.',

        granularPermissions: ['photo', 'video'],
      },
    ],

    'expo-file-system',

    'expo-sqlite',

    'expo-secure-store',

    'expo-screen-orientation',

    'expo-video',

    'expo-image-picker',

    'expo-web-browser',

    'expo-auth-session',
  ],

  // ==================================================
  // EXTRA
  // ==================================================

  extra: {
    app: {
      name: APP_NAME,
      version: APP_VERSION,
      tagline: '360° Event Video Experience',
    },

    features: {
      offlineMode: true,
      cameraRecording: true,
      videoEditor: true,
      events: true,
      albums: true,
      qrCodes: true,
      googleDrive: true,
      multipleGoogleAccounts: true,
    },

    eas: {
      projectId: process.env.EAS_PROJECT_ID,
    },
  },

  // ==================================================
  // RUNTIME
  // ==================================================

  runtimeVersion: {
    policy: 'appVersion',
  },

  // ==================================================
  // UPDATES
  // ==================================================

  updates: {
    enabled: true,
    checkAutomatically: 'ON_LOAD',
    fallbackToCacheTimeout: 0,
  },
});
