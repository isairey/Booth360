
import {
    ActivityIndicator,
    Pressable,
    StyleSheet,
    Text,
    View,
    type PressableProps,
    type StyleProp,
    type TextStyle,
    type ViewStyle,
} from 'react-native';

import type { ReactNode } from 'react';

// ======================================================
// TYPES
// ======================================================

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'danger';

export type ButtonSize = 'small' | 'medium' | 'large';

export interface ButtonProps
  extends Omit<PressableProps, 'style' | 'children'> {
  children: ReactNode;

  variant?: ButtonVariant;

  size?: ButtonSize;

  fullWidth?: boolean;

  loading?: boolean;

  disabled?: boolean;

  leftIcon?: ReactNode;

  rightIcon?: ReactNode;

  style?: StyleProp<ViewStyle>;

  textStyle?: StyleProp<TextStyle>;

  loadingText?: string;
}

// ======================================================
// COLORS
// ======================================================

const COLORS = {
  primary: '#B2E85A',
  primaryDark: '#91C83F',

  secondary: '#A788F6',
  secondaryDark: '#8965E0',

  cyan: '#69DDF3',

  danger: '#F77F98',

  background: '#101210',
  surface: '#1C211C',
  surfaceHover: '#252B25',

  white: '#FFFFFF',
  textPrimary: '#F5F7F2',
  textSecondary: '#B8C0B4',
  textDisabled: '#626B60',

  border: '#414A41',
  transparent: 'transparent',
} as const;

// ======================================================
// BUTTON VARIANTS
// ======================================================

const VARIANTS = {
  primary: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
    textColor: '#17200D',
    pressedColor: COLORS.primaryDark,
  },

  secondary: {
    backgroundColor: COLORS.secondary,
    borderColor: COLORS.secondary,
    textColor: COLORS.white,
    pressedColor: COLORS.secondaryDark,
  },

  outline: {
    backgroundColor: COLORS.transparent,
    borderColor: COLORS.primary,
    textColor: COLORS.primary,
    pressedColor: COLORS.surface,
  },

  ghost: {
    backgroundColor: COLORS.transparent,
    borderColor: COLORS.transparent,
    textColor: COLORS.textPrimary,
    pressedColor: COLORS.surface,
  },

  danger: {
    backgroundColor: COLORS.danger,
    borderColor: COLORS.danger,
    textColor: '#35151D',
    pressedColor: '#E96985',
  },
} as const;

// ======================================================
// BUTTON SIZES
// ======================================================

const SIZES = {
  small: {
    height: 38,
    paddingHorizontal: 14,
    fontSize: 13,
    borderRadius: 10,
  },

  medium: {
    height: 48,
    paddingHorizontal: 20,
    fontSize: 15,
    borderRadius: 12,
  },

  large: {
    height: 56,
    paddingHorizontal: 24,
    fontSize: 16,
    borderRadius: 14,
  },
} as const;

// ======================================================
// COMPONENT
// ======================================================

export default function Button({
  children,
  variant = 'primary',
  size = 'medium',
  fullWidth = false,
  loading = false,
  disabled = false,
  leftIcon,
  rightIcon,
  style,
  textStyle,
  loadingText,
  onPress,
  ...pressableProps
}: ButtonProps) {
  const currentVariant = VARIANTS[variant];
  const currentSize = SIZES[size];

  const isDisabled = disabled || loading;

  const indicatorColor = currentVariant.textColor;

  return (
    <Pressable
      {...pressableProps}
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{
        disabled: isDisabled,
        busy: loading,
      }}
      style={({ pressed }) => [
        styles.button,
        {
          height: currentSize.height,
          paddingHorizontal: currentSize.paddingHorizontal,
          borderRadius: currentSize.borderRadius,
          backgroundColor: pressed && !isDisabled
            ? currentVariant.pressedColor
            : currentVariant.backgroundColor,
          borderColor: currentVariant.borderColor,
          opacity: isDisabled ? 0.55 : 1,
        },
        fullWidth && styles.fullWidth,
        pressed && !isDisabled && styles.pressed,
        style,
      ]}
    >
      {loading ? (
        <View style={styles.content}>
          <ActivityIndicator
            size="small"
            color={indicatorColor}
          />

          {loadingText ? (
            <Text
              style={[
                styles.label,
                {
                  fontSize: currentSize.fontSize,
                  color: currentVariant.textColor,
                },
                textStyle,
              ]}
            >
              {loadingText}
            </Text>
          ) : null}
        </View>
      ) : (
        <View style={styles.content}>
          {leftIcon ? (
            <View style={styles.icon}>
              {leftIcon}
            </View>
          ) : null}

          <Text
            numberOfLines={1}
            style={[
              styles.label,
              {
                fontSize: currentSize.fontSize,
                color: currentVariant.textColor,
              },
              textStyle,
            ]}
          >
            {children}
          </Text>

          {rightIcon ? (
            <View style={styles.icon}>
              {rightIcon}
            </View>
          ) : null}
        </View>
      )}
    </Pressable>
  );
}

// ======================================================
// STYLES
// ======================================================

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',

    borderWidth: 1,

    overflow: 'hidden',
  },

  fullWidth: {
    width: '100%',
  },

  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },

  label: {
    fontWeight: '700',
    letterSpacing: 0.2,
    textAlign: 'center',
  },

  icon: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  pressed: {
    transform: [{ scale: 0.97 }],
  },
});
