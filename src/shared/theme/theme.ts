
/**
 * Booth360
 *
 * Design System - Main Theme
 *
 * Punto central del sistema visual de la aplicación.
 *
 * Integra:
 * - Color palette
 * - Typography
 * - Spacing
 * - Dimensions
 * - Border radius
 * - Border width
 * - Elevation
 * - Z-index
 * - Aspect ratios
 * - Opacity
 * - Layout constraints
 */

import { colors } from './colors';

import {
    fontFamily,
    fontSize,
    fontWeight,
    letterSpacing,
    lineHeight,
    typography,
} from './typography';

import {
    aspectRatio,
    borderRadius,
    borderWidth,
    componentSpacing,
    dimensions,
    elevation,
    layout,
    opacity,
    screenSpacing,
    spacing,
    zIndex,
} from './spacing';

/**
 * Main theme
 *
 * Objeto principal para acceder al sistema de diseño.
 */
export const theme = {
  /**
   * Colors
   */
  colors,

  /**
   * Typography
   */
  typography: {
    ...typography,

    family: fontFamily,
    size: fontSize,
    weight: fontWeight,
    lineHeight,
    letterSpacing,
  },

  /**
   * Spacing
   */
  spacing,

  /**
   * Screen layout spacing
   */
  screenSpacing,

  /**
   * Component spacing
   */
  componentSpacing,

  /**
   * Dimensions
   */
  dimensions,

  /**
   * Border styles
   */
  border: {
    radius: borderRadius,
    width: borderWidth,
  },

  /**
   * Elevation
   */
  elevation,

  /**
   * Layering
   */
  zIndex,

  /**
   * Aspect ratios
   */
  aspectRatio,

  /**
   * Opacity
   */
  opacity,

  /**
   * Layout constraints
   */
  layout,
} as const;

/**
 * Theme type
 */
export type Theme = typeof theme;

/**
 * Theme section types
 */
export type ThemeColors = typeof colors;

export type ThemeTypography = typeof typography;

export type ThemeSpacing = typeof spacing;

/**
 * Default export
 */
export default theme;
