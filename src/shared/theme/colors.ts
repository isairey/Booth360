
/**
 * Booth360
 *
 * Design System - Color Palette
 *
 * Define los colores oficiales de la aplicación.
 * Incluye:
 * - Colores principales
 * - Fondos y superficies
 * - Textos
 * - Estados y notificaciones
 * - Cámara y grabación
 * - Editor multimedia
 * - Bordes y transparencias
 */

export const colors = {
  /**
   * Brand
   * Identidad visual de Booth360.
   */
  brand: {
    primary: '#B2E85A',
    primaryDark: '#91C83F',
    primaryLight: '#D2F49A',

    secondary: '#A788F6',
    secondaryDark: '#8965E0',
    secondaryLight: '#C7B5FA',

    accent: '#69DDF3',
    accentDark: '#32BFD9',
    accentLight: '#A5EDFA',
  },

  /**
   * Background
   * Fondos generales de la aplicación.
   */
  background: {
    primary: '#101210',
    secondary: '#171A17',
    tertiary: '#1E221E',

    elevated: '#252A25',
    overlay: '#000000',

    camera: '#080A08',
  },

  /**
   * Surface
   * Superficies de tarjetas, paneles y controles.
   */
  surface: {
    primary: '#1C211C',
    secondary: '#252B25',
    tertiary: '#303730',

    elevated: '#363E36',
    hover: '#414A41',

    input: '#202620',
    disabled: '#292D29',
  },

  /**
   * Text
   * Jerarquía de textos.
   */
  text: {
    primary: '#F5F7F2',
    secondary: '#B8C0B4',
    tertiary: '#879084',

    inverse: '#111510',
    disabled: '#626B60',
    placeholder: '#737C70',

    onPrimary: '#17200D',
    onSecondary: '#FFFFFF',
  },

  /**
   * Status
   * Estados de la aplicación.
   */
  status: {
    success: '#75D99A',
    successBackground: '#183A27',

    warning: '#F2C75C',
    warningBackground: '#40351B',

    error: '#F77F98',
    errorBackground: '#401F28',

    info: '#69DDF3',
    infoBackground: '#173640',

    offline: '#A1A89D',
    offlineBackground: '#30352F',
  },

  /**
   * Camera
   * Colores específicos de la experiencia de grabación.
   */
  camera: {
    background: '#080A08',
    controls: '#151915',
    controlsBorder: '#353D35',

    record: '#FF4D5E',
    recordDark: '#D93649',
    recordGlow: 'rgba(255, 77, 94, 0.25)',

    timer: '#FFFFFF',
    focus: '#B2E85A',

    recordingIndicator: '#FF4D5E',
    grid: 'rgba(255, 255, 255, 0.18)',
  },

  /**
   * Editor
   * Colores de la interfaz de edición multimedia.
   */
  editor: {
    background: '#121512',
    timeline: '#202620',
    timelineTrack: '#343C34',

    playhead: '#B2E85A',
    selection: '#B2E85A',

    audio: '#A788F6',
    video: '#69DDF3',
    effects: '#F2C75C',
    text: '#F77F98',

    waveform: '#8E9A8B',
  },

  /**
   * Events
   * Identificación visual de eventos y álbumes.
   */
  events: {
    primary: '#B2E85A',
    secondary: '#A788F6',
    accent: '#69DDF3',
    highlight: '#F2C75C',

    albumBackground: '#252B25',
    eventBackground: '#1C211C',
  },

  /**
   * Borders
   * Bordes y separadores.
   */
  border: {
    primary: '#353D35',
    secondary: '#454E44',
    subtle: '#2A312A',

    focus: '#B2E85A',
    error: '#F77F98',
    disabled: '#303630',
  },

  /**
   * Common
   * Colores auxiliares.
   */
  common: {
    white: '#FFFFFF',
    black: '#000000',
    transparent: 'transparent',

    shadow: '#000000',
    scrim: 'rgba(0, 0, 0, 0.65)',
    modalOverlay: 'rgba(0, 0, 0, 0.72)',
  },

  /**
   * Opacity
   * Valores de opacidad reutilizables.
   */
  opacity: {
    disabled: 0.38,
    muted: 0.55,
    secondary: 0.72,
    overlay: 0.65,
    full: 1,
  },
} as const;

/**
 * Type definitions
 */

export type ColorPalette = typeof colors;

export type BrandColor = keyof typeof colors.brand;

export type StatusColor = keyof typeof colors.status;

export type BackgroundColor = keyof typeof colors.background;

export type SurfaceColor = keyof typeof colors.surface;

/**
 * Default application colors.
 */

export const primaryColor = colors.brand.primary;

export const secondaryColor = colors.brand.secondary;

export const accentColor = colors.brand.accent;

export const backgroundColor = colors.background.primary;

export const textColor = colors.text.primary;
