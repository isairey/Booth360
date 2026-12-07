
import type { ReactNode } from 'react';
import {
    ActivityIndicator,
    Pressable,
    StyleSheet,
    type PressableProps,
    type StyleProp,
    type ViewStyle,
} from 'react-native';

// ─────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────

export type IconButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'danger'
  | 'camera';

export type IconButtonSize = 'small' | 'medium' | 'large' | 'xlarge';

interface IconButtonProps
  extends Omit<PressableProps, 'style' | 'children'> {
  icon: ReactNode;
  variant?: IconButtonVariant;
  size?: IconButtonSize;
  loading?: boolean;
  disabled?: boolean;
  active?: boolean;
  rounded?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel: string;
}

// ─────────────────────────────────────────────
// Colors
// ─────────────────────────────────────────────

const COLORS = {
  primary: '#B2E85A',
  primaryDark: '#91C83F',
  secondary: '#A788F6',
  accent: '#69DDF3',
  danger: '#F77F98',

  background: '#101210',
  surface: '#1C211C',
  surfaceElevated: '#252A25',

  border: '#363E36',
  borderActive: '#B2E85A',

  white: '#F5F7F2',
  textSecondary: '#B8C0B4',
  disabled: '#626B60',

  camera: '#080A08',
  record: '#FF4D5E',
};

const VARIANTS = {
  primary: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
    iconColor: COLORS.background,
  },
  secondary: {
    backgroundColor: COLORS.secondary,
    borderColor: COLORS.secondary,
    iconColor: COLORS.background,
  },
  outline: {
    backgroundColor: 'transparent',
    borderColor: COLORS.border,
    iconColor: COLORS.white,
  },
  ghost: {
    backgroundColor: 'transparent',
    borderColor: 'transparent',
    iconColor: COLORS.white,
  },
  danger: {
    backgroundColor: COLORS.danger,
    borderColor: COLORS.danger,
    iconColor: COLORS.background,
  },
  camera: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderColor: 'rgba(255,255,255,0.2)',
    iconColor: COLORS.white,
  },
};

const SIZES: Record<IconButtonSize, number> = {
  small: 34,
  medium: 44,
  large: 52,
  xlarge: 64,
};

// ─────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────

export default function IconButton({
  icon,
  variant = 'ghost',
  size = 'medium',
  loading = false,
  disabled = false,
  active = false,
  rounded = true,
  style,
  accessibilityLabel,
  ...pressableProps
}: IconButtonProps) {
  const isDisabled = disabled || loading;
  const variantStyle = VARIANTS[variant];
  const dimension = SIZES[size];

  const iconColor = isDisabled
    ? COLORS.disabled
    : variantStyle.iconColor;

  return (
    <Pressable
      {...pressableProps}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{
        disabled: isDisabled,
        selected: active,
        busy: loading,
      }}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        {
          width: dimension,
          height: dimension,
          borderRadius: rounded ? dimension / 2 : 12,
          backgroundColor: active
            ? COLORS.primary
            : variantStyle.backgroundColor,
          borderColor: active
            ? COLORS.borderActive
            : variantStyle.borderColor,
          opacity: isDisabled ? 0.45 : pressed ? 0.72 : 1,
          transform: [{ scale: pressed && !isDisabled ? 0.94 : 1 }],
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={iconColor}
        />
      ) : (
        <PressableIconColorContext
          color={active ? COLORS.background : iconColor}
        >
          {icon}
        </PressableIconColorContext>
      )}
    </Pressable>
  );
}

// ─────────────────────────────────────────────
// Icon color context
// ─────────────────────────────────────────────

interface PressableIconColorContextProps {
  color: string;
  children: ReactNode;
}

/**
 * Wrapper intentionally does not modify the icon.
 * Pass the desired color directly to your icon component.
 */
function PressableIconColorContext({
  children,
}: PressableIconColorContextProps) {
  return <>{children}</>;
}

// ─────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    overflow: 'hidden',
  },
});
