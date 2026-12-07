
import type { ConfigContext, ExpoConfig } from 'expo/config';

const APP_NAME = 'Booth360';
const APP_SLUG = 'booth360';
const APP_VERSION = '1.0.0';

const ANDROID_PACKAGE = 'com.booth360.app';
const IOS_BUNDLE_IDENTIFIER = 'com.booth360.app';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,

  name: APP_NAME,
  slug: APP_SLUG,
  version: APP_VERSION,

  description: '360° Event Video Experience',

  orientation: 'default',

  userInterfaceStyle: 'dark',

  scheme: 'booth360',

  platforms: ['ios', 'android', 'web'],

  icon: './assets/images/icon.png',

 

  android: {
    ...config.android,
    package: ANDROID_PACKAGE,
    versionCode: 1,
    permissions: [
      'android.permission.CAMERA',
      'android.permission.RECORD_AUDIO',
      'android.permission.INTERNET',
      'android.permission.ACCESS_NETWORK_STATE',
    ],
  },

  ios: {
    ...config.ios,
    bundleIdentifier: IOS_BUNDLE_IDENTIFIER,
    supportsTablet: true,
    infoPlist: {
      NSCameraUsageDescription:
        'Booth360 necesita acceder a la cámara para grabar videos 360°.',

      NSMicrophoneUsageDescription:
        'Booth360 necesita acceder al micrófono para grabar audio.',

      NSPhotoLibraryUsageDescription:
        'Booth360 necesita acceder a tu galería para administrar videos.',

      NSPhotoLibraryAddUsageDescription:
        'Booth360 necesita permiso para guardar videos en tu galería.',
    },
  },

  web: {
    ...config.web,
    bundler: 'metro',
    output: 'server',
  },

  plugins: [
    'expo-router',

    [
      'expo-splash-screen',
      {
        image: './assets/images/splash-icon.png',
        imageWidth: 200,
        resizeMode: 'contain',
        backgroundColor: '#101210',
      },
    ],


    [
  'expo-splash-screen',
  {
    image: './assets/images/splash-icon.png',
    imageWidth: 200,
    resizeMode: 'contain',
    backgroundColor: '#101210',
  },
],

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
      'expo-media-library',
      {
        photosPermission:
          'Booth360 necesita acceder a tus fotografías y videos.',
        savePhotosPermission:
          'Booth360 necesita guardar videos en tu galería.',
        granularPermissions: ['photo', 'video'],
      },
    ],

    'expo-sqlite',
    'expo-secure-store',
    'expo-web-browser',
    'expo-sharing',
    'expo-video',
    'expo-screen-orientation',
  ],

  experiments: {
    typedRoutes: true,
  },

  runtimeVersion: {
    policy: 'appVersion',
  },

  updates: {
    enabled: true,
    checkAutomatically: 'ON_LOAD',
    fallbackToCacheTimeout: 0,
  },

  extra: {
    ...config.extra,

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
      ...config.extra?.eas,
      projectId: process.env.EAS_PROJECT_ID,
    },
  },
});
