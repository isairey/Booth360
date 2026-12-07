
import type { ReactNode } from 'react';
import {
    Pressable,
    StyleSheet,
    View,
    type PressableProps,
    type StyleProp,
    type ViewStyle,
} from 'react-native';

// ─────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────

export type CardVariant =
  | 'default'
  | 'elevated'
  | 'outlined'
  | 'filled'
  | 'primary'
  | 'secondary'
  | 'camera';

export type CardPadding = 'none' | 'small' | 'medium' | 'large';

interface CardProps
  extends Omit<PressableProps, 'style' | 'children'> {
  children: ReactNode;
  variant?: CardVariant;
  padding?: CardPadding;
  radius?: number;
  bordered?: boolean;
  active?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
}

// ─────────────────────────────────────────────
// Colors
// ─────────────────────────────────────────────

const COLORS = {
  primary: '#B2E85A',
  primaryDark: '#91C83F',
  secondary: '#A788F6',
  accent: '#69DDF3',

  background: '#101210',
  surface: '#1C211C',
  surfaceElevated: '#252A25',
  surfaceFilled: '#303730',

  border: '#363E36',
  borderActive: '#B2E85A',

  white: '#F5F7F2',
  textPrimary: '#F5F7F2',
  textInverse: '#111510',

  camera: '#080A08',
};

// ─────────────────────────────────────────────
// Variants
// ─────────────────────────────────────────────

const VARIANTS: Record<CardVariant, ViewStyle> = {
  default: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
  },

  elevated: {
    backgroundColor: COLORS.surfaceElevated,
    borderColor: COLORS.surfaceElevated,
    elevation: 3,
  },

  outlined: {
    backgroundColor: 'transparent',
    borderColor: COLORS.border,
  },

  filled: {
    backgroundColor: COLORS.surfaceFilled,
    borderColor: COLORS.surfaceFilled,
  },

  primary: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },

  secondary: {
    backgroundColor: COLORS.secondary,
    borderColor: COLORS.secondary,
  },

  camera: {
    backgroundColor: COLORS.camera,
    borderColor: COLORS.border,
  },
};

// ─────────────────────────────────────────────
// Padding
// ─────────────────────────────────────────────

const PADDINGS: Record<CardPadding, number> = {
  none: 0,
  small: 10,
  medium: 16,
  large: 22,
};

// ─────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────

export default function Card({
  children,
  variant = 'default',
  padding = 'medium',
  radius = 16,
  bordered = true,
  active = false,
  disabled = false,
  fullWidth = false,
  onPress,
  style,
  contentStyle,
  ...pressableProps
}: CardProps) {
  const isInteractive = typeof onPress === 'function';

  const cardStyle: ViewStyle = {
    ...VARIANTS[variant],
    padding: PADDINGS[padding],
    borderRadius: radius,
    borderWidth: bordered ? 1 : 0,
    borderColor: active
      ? COLORS.borderActive
      : VARIANTS[variant].borderColor,
    width: fullWidth ? '100%' : undefined,
    opacity: disabled ? 0.5 : 1,
  };

  const content = (
    <View style={[styles.content, contentStyle]}>
      {children}
    </View>
  );

  if (isInteractive) {
    return (
      <Pressable
        {...pressableProps}
        accessibilityRole="button"
        accessibilityState={{
          disabled,
          selected: active,
        }}
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [
          styles.card,
          cardStyle,
          {
            opacity: disabled ? 0.5 : pressed ? 0.82 : 1,
            transform: [
              { scale: pressed && !disabled ? 0.99 : 1 },
            ],
          },
          style,
        ]}
      >
        {content}
      </Pressable>
    );
  }

  return (
    <View
      style={[
        styles.card,
        cardStyle,
        style,
      ]}
    >
      {content}
    </View>
  );
}

// ─────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
  },

  content: {
    width: '100%',
  },
});
