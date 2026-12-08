
import {
    ActivityIndicator,
    Modal,
    Pressable,
    StyleSheet,
    Text,
    View,
    type StyleProp,
    type TextStyle,
    type ViewStyle,
} from 'react-native';

import { useEffect } from 'react';

// ─────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────

export type ConfirmDialogVariant =
  | 'default'
  | 'danger'
  | 'warning'
  | 'success';

interface ConfirmDialogProps {
  /**
   * Controls dialog visibility.
   */
  visible: boolean;

  /**
   * Dialog title.
   */
  title: string;

  /**
   * Dialog description.
   */
  description?: string;

  /**
   * Main confirmation button label.
   */
  confirmLabel?: string;

  /**
   * Cancel button label.
   */
  cancelLabel?: string;

  /**
   * Dialog visual variant.
   */
  variant?: ConfirmDialogVariant;

  /**
   * Show loading state on confirmation.
   */
  loading?: boolean;

  /**
   * Disable all dialog actions.
   */
  disabled?: boolean;

  /**
   * Close dialog when backdrop is pressed.
   */
  closeOnBackdrop?: boolean;

  /**
   * Show cancel button.
   */
  showCancel?: boolean;

  /**
   * Confirmation callback.
   */
  onConfirm: () => void;

  /**
   * Cancel and close callback.
   */
  onCancel: () => void;

  /**
   * Optional custom icon or illustration.
   */
  icon?: React.ReactNode;

  /**
   * Custom dialog styles.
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

  danger: '#F77F98',
  warning: '#F2C75C',
  success: '#75D99A',

  background: '#101210',
  surface: '#1C211C',
  surfaceElevated: '#252A25',

  border: '#363E36',

  white: '#F5F7F2',
  textSecondary: '#B8C0B4',
  textDisabled: '#626B60',
  textDark: '#111510',
};

// ─────────────────────────────────────────────
// Variants
// ─────────────────────────────────────────────

const VARIANTS: Record<
  ConfirmDialogVariant,
  {
    accent: string;
    iconBackground: string;
    confirmBackground: string;
    confirmText: string;
  }
> = {
  default: {
    accent: COLORS.primary,
    iconBackground: '#29351D',
    confirmBackground: COLORS.primary,
    confirmText: COLORS.textDark,
  },

  danger: {
    accent: COLORS.danger,
    iconBackground: '#3A252B',
    confirmBackground: COLORS.danger,
    confirmText: COLORS.textDark,
  },

  warning: {
    accent: COLORS.warning,
    iconBackground: '#383326',
    confirmBackground: COLORS.warning,
    confirmText: COLORS.textDark,
  },

  success: {
    accent: COLORS.success,
    iconBackground: '#20382B',
    confirmBackground: COLORS.success,
    confirmText: COLORS.textDark,
  },
};

// ─────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────

export default function ConfirmDialog({
  visible,
  title,
  description,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  variant = 'default',
  loading = false,
  disabled = false,
  closeOnBackdrop = true,
  showCancel = true,
  onConfirm,
  onCancel,
  icon,
  style,
  titleStyle,
  descriptionStyle,
}: ConfirmDialogProps) {
  const colors = VARIANTS[variant];
  const actionsDisabled = disabled || loading;

  useEffect(() => {
    // Keep the component lifecycle synchronized with visibility.
  }, [visible]);

  const handleBackdropPress = () => {
    if (closeOnBackdrop && !actionsDisabled) {
      onCancel();
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleBackdropPress}
    >
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={handleBackdropPress}
          disabled={!closeOnBackdrop || actionsDisabled}
          accessibilityRole="button"
          accessibilityLabel="Cerrar diálogo"
        />

        <View
          accessibilityRole="alert"
          accessibilityViewIsModal
          style={[
            styles.dialog,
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
                titleStyle,
              ]}
            >
              {title}
            </Text>

            {description ? (
              <Text
                style={[
                  styles.description,
                  descriptionStyle,
                ]}
              >
                {description}
              </Text>
            ) : null}
          </View>

          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={confirmLabel}
              accessibilityState={{
                disabled: actionsDisabled,
                busy: loading,
              }}
              disabled={actionsDisabled}
              onPress={onConfirm}
              style={({ pressed }) => [
                styles.confirmButton,
                { backgroundColor: colors.confirmBackground },
                {
                  opacity: actionsDisabled ? 0.5 : pressed ? 0.8 : 1,
                },
              ]}
            >
              {loading ? (
                <ActivityIndicator
                  size="small"
                  color={colors.confirmText}
                />
              ) : (
                <Text
                  style={[
                    styles.confirmText,
                    { color: colors.confirmText },
                  ]}
                >
                  {confirmLabel}
                </Text>
              )}
            </Pressable>

            {showCancel ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={cancelLabel}
                accessibilityState={{
                  disabled: actionsDisabled,
                }}
                disabled={actionsDisabled}
                onPress={onCancel}
                style={({ pressed }) => [
                  styles.cancelButton,
                  {
                    opacity: pressed ? 0.7 : 1,
                  },
                ]}
              >
                <Text style={styles.cancelText}>
                  {cancelLabel}
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </View>
    </Modal>
  );
}

// ─────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
  },

  dialog: {
    width: '100%',
    maxWidth: 420,
    padding: 24,
    alignItems: 'center',
    gap: 20,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 20,
    elevation: 12,
  },

  iconContainer: {
    width: 58,
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
  },

  textContainer: {
    width: '100%',
    alignItems: 'center',
    gap: 8,
  },

  title: {
    color: COLORS.white,
    fontSize: 19,
    fontWeight: '800',
    textAlign: 'center',
  },

  description: {
    color: COLORS.textSecondary,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },

  actions: {
    width: '100%',
    gap: 10,
  },

  confirmButton: {
    minHeight: 48,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },

  confirmText: {
    fontSize: 14,
    fontWeight: '800',
  },

  cancelButton: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  cancelText: {
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: '700',
  },
});
