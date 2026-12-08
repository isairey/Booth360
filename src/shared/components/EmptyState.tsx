
import type { ReactNode } from 'react';
import {
    StyleSheet,
    Text,
    View,
    type StyleProp,
    type TextStyle,
    type ViewStyle,
} from 'react-native';

import Button from './Button';

// ─────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────

export type EmptyStateVariant =
  | 'default'
  | 'primary'
  | 'secondary'
  | 'camera'
  | 'offline';

interface EmptyStateProps {
  /**
   * Main title.
   */
  title: string;

  /**
   * Supporting description.
   */
  description?: string;

  /**
   * Custom icon or illustration.
   */
  icon?: ReactNode;

  /**
   * Visual variant.
   */
  variant?: EmptyStateVariant;

  /**
   * Optional action button label.
   */
  actionLabel?: string;

  /**
   * Optional secondary action button label.
   */
  secondaryActionLabel?: string;

  /**
   * Main action callback.
   */
  onAction?: () => void;

  /**
   * Secondary action callback.
   */
  onSecondaryAction?: () => void;

  /**
   * Full available height.
   */
  fullHeight?: boolean;

  /**
   * Center the component.
   */
  centered?: boolean;

  /**
   * Custom background color.
   */
  backgroundColor?: string;

  /**
   * Custom container styles.
   */
  style?: StyleProp<ViewStyle>;

  /**
   * Custom title styles.
   */
  titleStyle?: StyleProp<TextStyle>;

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
  warning: '#F2C75C',

  background: '#101210',
  surface: '#1C211C',

  white: '#F5F7F2',
  textSecondary: '#B8C0B4',
  textTertiary: '#879084',
};

// ─────────────────────────────────────────────
// Variants
// ─────────────────────────────────────────────

const VARIANTS: Record<
  EmptyStateVariant,
  {
    iconBackground: string;
    iconColor: string;
    titleColor: string;
    descriptionColor: string;
  }
> = {
  default: {
    iconBackground: '#252A25',
    iconColor: COLORS.primary,
    titleColor: COLORS.white,
    descriptionColor: COLORS.textSecondary,
  },

  primary: {
    iconBackground: '#29351D',
    iconColor: COLORS.primary,
    titleColor: COLORS.white,
    descriptionColor: COLORS.textSecondary,
  },

  secondary: {
    iconBackground: '#302744',
    iconColor: COLORS.secondary,
    titleColor: COLORS.white,
    descriptionColor: COLORS.textSecondary,
  },

  camera: {
    iconBackground: '#202A2C',
    iconColor: COLORS.accent,
    titleColor: COLORS.white,
    descriptionColor: COLORS.textSecondary,
  },

  offline: {
    iconBackground: '#383326',
    iconColor: COLORS.warning,
    titleColor: COLORS.white,
    descriptionColor: COLORS.textSecondary,
  },
};

// ─────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────

export default function EmptyState({
  title,
  description,
  icon,
  variant = 'default',
  actionLabel,
  secondaryActionLabel,
  onAction,
  onSecondaryAction,
  fullHeight = false,
  centered = true,
  backgroundColor,
  style,
  titleStyle,
  descriptionStyle,
}: EmptyStateProps) {
  const colors = VARIANTS[variant];

  const hasPrimaryAction = Boolean(actionLabel && onAction);
  const hasSecondaryAction = Boolean(
    secondaryActionLabel && onSecondaryAction,
  );

  return (
    <View
      accessibilityRole="summary"
      style={[
        styles.container,
        fullHeight && styles.fullHeight,
        centered && styles.centered,
        backgroundColor ? { backgroundColor } : undefined,
        style,
      ]}
    >
      {icon ? (
        <View
          style={[
            styles.iconContainer,
            { backgroundColor: colors.iconBackground },
          ]}
        >
          {icon}
        </View>
      ) : null}

      <View style={styles.textContainer}>
        <Text
          style={[
            styles.title,
            { color: colors.titleColor },
            titleStyle,
          ]}
        >
          {title}
        </Text>

        {description ? (
          <Text
            style={[
              styles.description,
              { color: colors.descriptionColor },
              descriptionStyle,
            ]}
          >
            {description}
          </Text>
        ) : null}
      </View>

      {hasPrimaryAction || hasSecondaryAction ? (
        <View style={styles.actions}>
          {hasPrimaryAction ? (
            <Button
              variant="primary"
              size="medium"
              onPress={onAction}
            >
              {actionLabel}
            </Button>
          ) : null}

          {hasSecondaryAction ? (
            <Button
              variant="outline"
              size="medium"
              onPress={onSecondaryAction}
            >
              {secondaryActionLabel}
            </Button>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

// ─────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    width: '100%',
    paddingHorizontal: 24,
    paddingVertical: 28,
    gap: 20,
  },

  fullHeight: {
    flex: 1,
  },

  centered: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  iconContainer: {
    width: 76,
    height: 76,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },

  textContainer: {
    width: '100%',
    alignItems: 'center',
    gap: 8,
  },

  title: {
    fontSize: 19,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.4,
  },

  description: {
    maxWidth: 300,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },

  actions: {
    width: '100%',
    alignItems: 'center',
    gap: 10,
  },
});
