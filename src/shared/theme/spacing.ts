
/**
 * Booth360
 *
 * Design System - Spacing & Dimensions
 *
 * Define las medidas globales de la aplicación.
 *
 * Incluye:
 * - Escala de espaciado
 * - Márgenes y paddings
 * - Border radius
 * - Bordes
 * - Dimensiones de componentes
 * - Tamaños de iconos
 * - Elevaciones
 * - Opacidades y proporciones
 */

/**
 * Base spacing scale
 *
 * Unidad base: 4 puntos.
 */
export const spacing = {
  0: 0,
  0.5: 2,
  1: 4,
  1.5: 6,
  2: 8,
  2.5: 10,
  3: 12,
  3.5: 14,
  4: 16,
  5: 20,
  6: 24,
  7: 28,
  8: 32,
  9: 36,
  10: 40,
  12: 48,
  14: 56,
  16: 64,
  18: 72,
  20: 80,
  24: 96,
  28: 112,
  32: 128,
} as const;

/**
 * Screen spacing
 *
 * Medidas recomendadas para pantallas.
 */
export const screenSpacing = {
  horizontal: spacing[5],
  vertical: spacing[6],

  horizontalCompact: spacing[4],
  verticalCompact: spacing[4],

  horizontalLarge: spacing[6],
  verticalLarge: spacing[8],

  headerTop: spacing[3],
  headerBottom: spacing[4],

  footerBottom: spacing[6],

  sectionGap: spacing[8],
  sectionGapCompact: spacing[6],
} as const;

/**
 * Component spacing
 *
 * Separaciones entre elementos.
 */
export const componentSpacing = {
  xs: spacing[1],
  sm: spacing[2],
  md: spacing[3],
  lg: spacing[4],
  xl: spacing[5],
  '2xl': spacing[6],
  '3xl': spacing[8],
} as const;

/**
 * Border radius
 *
 * Curvatura de esquinas.
 */
export const borderRadius = {
  none: 0,
  xs: 4,
  sm: 6,
  md: 10,
  lg: 14,
  xl: 18,
  '2xl': 24,
  '3xl': 32,

  round: 999,
  full: 9999,
} as const;

/**
 * Border width
 *
 * Grosor de bordes.
 */
export const borderWidth = {
  none: 0,
  thin: 0.5,
  regular: 1,
  medium: 1.5,
  thick: 2,
  heavy: 3,
} as const;

/**
 * Component dimensions
 *
 * Alturas y tamaños de componentes comunes.
 */
export const dimensions = {
  /**
   * Buttons
   */
  button: {
    small: 36,
    medium: 46,
    large: 54,
    extraLarge: 62,
  },

  /**
   * Input fields
   */
  input: {
    small: 40,
    medium: 48,
    large: 56,
  },

  /**
   * Header
   */
  header: {
    height: 60,
    compact: 52,
    large: 72,
  },

  /**
   * Bottom navigation
   */
  tabBar: {
    height: 68,
    iconSize: 24,
  },

  /**
   * Cards
   */
  card: {
    padding: spacing[4],
    paddingCompact: spacing[3],
    minHeight: 100,
  },

  /**
   * Camera controls
   */
  camera: {
    shutterButton: 76,
    shutterButtonInner: 60,
    controlButton: 48,
    smallControlButton: 40,
    topControlsHeight: 56,
    bottomControlsHeight: 112,
  },

  /**
   * Editor
   */
  editor: {
    toolbarHeight: 64,
    timelineHeight: 112,
    trackHeight: 44,
    thumbnailWidth: 64,
    thumbnailHeight: 44,
    playheadWidth: 2,
  },

  /**
   * Icons
   */
  icon: {
    xs: 12,
    sm: 16,
    md: 20,
    lg: 24,
    xl: 28,
    '2xl': 32,
    '3xl': 40,
    display: 48,
  },

  /**
   * Avatars
   */
  avatar: {
    xs: 24,
    sm: 32,
    md: 40,
    lg: 48,
    xl: 64,
    '2xl': 80,
  },

  /**
   * QR Code
   */
  qr: {
    small: 120,
    medium: 180,
    large: 240,
    extraLarge: 280,
  },

  /**
   * Thumbnails
   */
  thumbnail: {
    small: 72,
    medium: 112,
    large: 160,
  },

  /**
   * Modal
   */
  modal: {
    maxWidth: 560,
    padding: spacing[5],
  },
} as const;

/**
 * Elevation
 *
 * Niveles de profundidad para superficies.
 * Se utilizan como referencia para las sombras nativas.
 */
export const elevation = {
  none: 0,
  low: 2,
  medium: 4,
  high: 8,
  highest: 16,
} as const;

/**
 * Z-index
 *
 * Orden de superposición de elementos.
 */
export const zIndex = {
  base: 0,
  content: 1,
  sticky: 10,
  header: 20,
  dropdown: 30,
  overlay: 40,
  modal: 50,
  toast: 60,
  tooltip: 70,
} as const;

/**
 * Aspect ratios
 *
 * Proporciones para imágenes y videos.
 */
export const aspectRatio = {
  square: 1,
  landscape: 16 / 9,
  portrait: 9 / 16,
  classic: 4 / 3,
  classicPortrait: 3 / 4,
  cinematic: 21 / 9,
} as const;

/**
 * Opacity scale
 */
export const opacity = {
  invisible: 0,
  subtle: 0.08,
  light: 0.16,
  medium: 0.32,
  strong: 0.56,
  heavy: 0.72,
  almostFull: 0.88,
  full: 1,
} as const;

/**
 * Layout constraints
 */
export const layout = {
  maxContentWidth: 560,
  minTouchTarget: 44,
  recommendedTouchTarget: 48,

  gridColumns: 2,
  gridGap: spacing[3],

  listItemGap: spacing[3],
  sectionGap: spacing[8],
} as const;

/**
 * Exported types
 */
export type SpacingScale = keyof typeof spacing;

export type BorderRadiusScale = keyof typeof borderRadius;

export type BorderWidthScale = keyof typeof borderWidth;

export type ElevationLevel = keyof typeof elevation;

export type ZIndexLevel = keyof typeof zIndex;

export type IconSize = keyof typeof dimensions.icon;
