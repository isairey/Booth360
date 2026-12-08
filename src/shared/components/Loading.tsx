
import {
    ActivityIndicator,
    StyleSheet,
    Text,
    View,
    type StyleProp,
    type TextStyle,
    type ViewStyle,
} from 'react-native';

// ─────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────

export type LoadingSize = 'small' | 'medium' | 'large';

export type LoadingVariant =
  | 'default'
  | 'primary'
  | 'secondary'
  | 'light'
  | 'dark';

interface LoadingProps {
  /**
   * Optional loading message.
   */
  message?: string;

  /**
   * Optional secondary description.
   */
  description?: string;

  /**
   * Indicator size.
   */
  size?: LoadingSize;

  /**
   * Indicator and text color variant.
   */
  variant?: LoadingVariant;

  /**
   * Show the loading indicator.
   */
  visible?: boolean;

  /**
   * Use the entire available screen.
   */
  fullScreen?: boolean;

  /**
   * Show a background behind the loader.
   */
  showBackground?: boolean;

  /**
   * Center the content.
   */
  centered?: boolean;

  /**
   * Custom indicator color.
   */
  color?: string;

  /**
   * Custom background color.
   */
  backgroundColor?: string;

  /**
   * Custom container styles.
   */
  style?: StyleProp<ViewStyle>;

  /**
   * Custom message styles.
   */
  messageStyle?: StyleProp<TextStyle>;

  /**
   * Custom description styles.
   */
  descriptionStyle?: StyleProp<TextStyle>;
}

// ─────────────────────────────────────────────
// Colors
// ─────────────────────────────────────────────

const COLORS = {
  primary: '#B2E85A',
  secondary: '#A788F6',
  accent: '#69DDF3',

  background: '#101210',
  surface: '#1C211C',

  white: '#F5F7F2',
  textSecondary: '#B8C0B4',
  textDark: '#111510',
};

// ─────────────────────────────────────────────
// Variants
// ─────────────────────────────────────────────

const VARIANTS: Record<
  LoadingVariant,
  {
    indicator: string;
    message: string;
    description: string;
  }
> = {
  default: {
    indicator: COLORS.primary,
    message: COLORS.white,
    description: COLORS.textSecondary,
  },

  primary: {
    indicator: COLORS.primary,
    message: COLORS.primary,
    description: COLORS.textSecondary,
  },

  secondary: {
    indicator: COLORS.secondary,
    message: COLORS.secondary,
    description: COLORS.textSecondary,
  },

  light: {
    indicator: COLORS.white,
    message: COLORS.white,
    description: COLORS.textSecondary,
  },

  dark: {
    indicator: COLORS.textDark,
    message: COLORS.textDark,
    description: '#414A41',
  },
};

// ─────────────────────────────────────────────
// Sizes
// ─────────────────────────────────────────────

const SIZES: Record<LoadingSize, number> = {
  small: 20,
  medium: 32,
  large: 48,
};

// ─────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────

export default function Loading({
  message,
  description,
  size = 'medium',
  variant = 'default',
  visible = true,
  fullScreen = false,
  showBackground = false,
  centered = true,
  color,
  backgroundColor,
  style,
  messageStyle,
  descriptionStyle,
}: LoadingProps) {
  if (!visible) {
    return null;
  }

  const variantColors = VARIANTS[variant];
  const indicatorColor = color ?? variantColors.indicator;

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={message ?? 'Cargando'}
      accessibilityState={{ busy: true }}
      style={[
        styles.container,
        fullScreen && styles.fullScreen,
        centered && styles.centered,
        showBackground && styles.background,
        backgroundColor ? { backgroundColor } : undefined,
        style,
      ]}
    >
      <ActivityIndicator
        size={SIZES[size]}
        color={indicatorColor}
        animating
      />

      {message ? (
        <Text
          style={[
            styles.message,
            { color: variantColors.message },
            messageStyle,
          ]}
        >
          {message}
        </Text>
      ) : null}

      {description ? (
        <Text
          style={[
            styles.description,
            { color: variantColors.description },
            descriptionStyle,
          ]}
        >
          {description}
        </Text>
      ) : null}
    </View>
  );
}

// ─────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },

  centered: {
    flex: 1,
  },

  fullScreen: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 999,
  },

  background: {
    backgroundColor: COLORS.background,
  },

  message: {
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },

  description: {
    fontSize: 13,
    fontWeight: '400',
    textAlign: 'center',
    lineHeight: 19,
  },
});
