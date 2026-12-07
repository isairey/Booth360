
/**
 * Booth360
 *
 * Design System - Typography
 *
 * Define la configuración tipográfica global.
 *
 * Incluye:
 * - Familias tipográficas
 * - Tamaños de fuente
 * - Pesos tipográficos
 * - Alturas de línea
 * - Espaciado entre letras
 * - Estilos predefinidos
 */

import type { TextStyle } from 'react-native';

/**
 * Font families
 *
 * Se utiliza la fuente nativa del sistema para mantener
 * una buena legibilidad y rendimiento.
 *
 * Posteriormente podremos incorporar fuentes personalizadas.
 */
export const fontFamily = {
  regular: 'System',
  medium: 'System',
  semibold: 'System',
  bold: 'System',
  extrabold: 'System',
} as const;

/**
 * Font sizes
 *
 * Escala tipográfica expresada en puntos.
 */
export const fontSize = {
  '2xs': 10,
  xs: 11,
  sm: 12,
  md: 14,
  base: 16,
  lg: 18,
  xl: 20,
  '2xl': 24,
  '3xl': 28,
  '4xl': 32,
  '5xl': 36,
  '6xl': 42,
  '7xl': 48,
  display: 56,
} as const;

/**
 * Font weights
 *
 * Pesos compatibles con React Native.
 */
export const fontWeight = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
  extrabold: '800',
  black: '900',
} as const;

/**
 * Line heights
 *
 * Valores proporcionales para mejorar la lectura.
 */
export const lineHeight = {
  tight: 1.15,
  compact: 1.25,
  normal: 1.45,
  relaxed: 1.6,
  loose: 1.8,
} as const;

/**
 * Letter spacing
 *
 * Espaciado entre caracteres.
 */
export const letterSpacing = {
  tighter: -1.2,
  tight: -0.6,
  normal: 0,
  wide: 0.4,
  wider: 0.8,
  widest: 1.4,
  uppercase: 1.8,
} as const;

/**
 * Typography styles
 *
 * Estilos tipográficos reutilizables.
 */
export const typography = {
  /**
   * Display
   * Títulos destacados y encabezados principales.
   */
  display: {
    fontFamily: fontFamily.extrabold,
    fontSize: fontSize.display,
    fontWeight: fontWeight.extrabold,
    lineHeight: fontSize.display * lineHeight.tight,
    letterSpacing: letterSpacing.tighter,
  },

  /**
   * Headings
   * Jerarquía de encabezados.
   */
  h1: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize['5xl'],
    fontWeight: fontWeight.bold,
    lineHeight: fontSize['5xl'] * lineHeight.tight,
    letterSpacing: letterSpacing.tight,
  },

  h2: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize['4xl'],
    fontWeight: fontWeight.bold,
    lineHeight: fontSize['4xl'] * lineHeight.compact,
    letterSpacing: letterSpacing.tight,
  },

  h3: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize['3xl'],
    fontWeight: fontWeight.bold,
    lineHeight: fontSize['3xl'] * lineHeight.compact,
    letterSpacing: letterSpacing.normal,
  },

  h4: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize['2xl'],
    fontWeight: fontWeight.semibold,
    lineHeight: fontSize['2xl'] * lineHeight.normal,
    letterSpacing: letterSpacing.normal,
  },

  h5: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.xl,
    fontWeight: fontWeight.semibold,
    lineHeight: fontSize.xl * lineHeight.normal,
    letterSpacing: letterSpacing.normal,
  },

  h6: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
    lineHeight: fontSize.lg * lineHeight.normal,
    letterSpacing: letterSpacing.normal,
  },

  /**
   * Body
   * Textos generales.
   */
  body: {
    fontFamily: fontFamily.regular,
    fontSize: fontSize.base,
    fontWeight: fontWeight.regular,
    lineHeight: fontSize.base * lineHeight.normal,
    letterSpacing: letterSpacing.normal,
  },

  bodyMedium: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.base,
    fontWeight: fontWeight.medium,
    lineHeight: fontSize.base * lineHeight.normal,
    letterSpacing: letterSpacing.normal,
  },

  bodySmall: {
    fontFamily: fontFamily.regular,
    fontSize: fontSize.md,
    fontWeight: fontWeight.regular,
    lineHeight: fontSize.md * lineHeight.normal,
    letterSpacing: letterSpacing.normal,
  },

  bodyLarge: {
    fontFamily: fontFamily.regular,
    fontSize: fontSize.lg,
    fontWeight: fontWeight.regular,
    lineHeight: fontSize.lg * lineHeight.relaxed,
    letterSpacing: letterSpacing.normal,
  },

  /**
   * Labels
   * Etiquetas, campos y botones.
   */
  label: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
    lineHeight: fontSize.md * lineHeight.normal,
    letterSpacing: letterSpacing.normal,
  },

  labelSmall: {
    fontFamily: fontFamily.medium,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    lineHeight: fontSize.sm * lineHeight.normal,
    letterSpacing: letterSpacing.wide,
  },

  labelUppercase: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    lineHeight: fontSize.xs * lineHeight.normal,
    letterSpacing: letterSpacing.uppercase,
    textTransform: 'uppercase',
  },

  /**
   * Buttons
   * Textos de botones y acciones.
   */
  button: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    lineHeight: fontSize.md * lineHeight.normal,
    letterSpacing: letterSpacing.wide,
  },

  buttonSmall: {
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    lineHeight: fontSize.sm * lineHeight.normal,
    letterSpacing: letterSpacing.normal,
  },

  buttonLarge: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.lg,
    fontWeight: fontWeight.bold,
    lineHeight: fontSize.lg * lineHeight.normal,
    letterSpacing: letterSpacing.wide,
  },

  /**
   * Caption
   * Información complementaria.
   */
  caption: {
    fontFamily: fontFamily.regular,
    fontSize: fontSize.xs,
    fontWeight: fontWeight.regular,
    lineHeight: fontSize.xs * lineHeight.relaxed,
    letterSpacing: letterSpacing.normal,
  },

  captionSmall: {
    fontFamily: fontFamily.regular,
    fontSize: fontSize['2xs'],
    fontWeight: fontWeight.regular,
    lineHeight: fontSize['2xs'] * lineHeight.relaxed,
    letterSpacing: letterSpacing.wide,
  },

  /**
   * Overline
   * Pequeñas etiquetas superiores.
   */
  overline: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    lineHeight: fontSize.xs * lineHeight.normal,
    letterSpacing: letterSpacing.uppercase,
    textTransform: 'uppercase',
  },

  /**
   * Numeric
   * Temporizadores, duración y métricas.
   */
  timer: {
    fontFamily: fontFamily.bold,
    fontSize: fontSize['4xl'],
    fontWeight: fontWeight.bold,
    lineHeight: fontSize['4xl'] * lineHeight.tight,
    letterSpacing: letterSpacing.tight,
    fontVariant: ['tabular-nums'],
  },

  metric: {
    fontFamily: fontFamily.extrabold,
    fontSize: fontSize['3xl'],
    fontWeight: fontWeight.extrabold,
    lineHeight: fontSize['3xl'] * lineHeight.tight,
    letterSpacing: letterSpacing.tight,
    fontVariant: ['tabular-nums'],
  },
} satisfies Record<string, TextStyle>;

/**
 * Exported typography types.
 */
export type TypographyVariant = keyof typeof typography;

export type FontSize = keyof typeof fontSize;

export type FontWeight = keyof typeof fontWeight;

export type FontFamily = keyof typeof fontFamily;
