
import { useCallback } from 'react';

import {
    ActivityIndicator,
    Pressable,
    StyleSheet,
    Text,
    View,
} from 'react-native';

import {
    Camera,
    RefreshCw
} from 'lucide-react-native';

import type { CameraFacing } from '../types/camera.types';

interface CameraSwitcherProps {
  facing: CameraFacing;
  onSwitch: () => void;

  disabled?: boolean;
  loading?: boolean;
  showLabel?: boolean;
  showFacingLabel?: boolean;
  compact?: boolean;

  className?: string;
}

function CameraSwitcher({
  facing,
  onSwitch,
  disabled = false,
  loading = false,
  showLabel = true,
  showFacingLabel = true,
  compact = false,
}: CameraSwitcherProps) {
  const isFrontCamera = facing === 'front';

  const handleSwitch = useCallback(() => {
    if (disabled || loading) return;

    onSwitch();
  }, [disabled, loading, onSwitch]);

  const accessibilityLabel = isFrontCamera
    ? 'Cambiar a cámara trasera'
    : 'Cambiar a cámara frontal';

  return (
    <View
      style={[
        styles.container,
        compact && styles.containerCompact,
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint="Alterna entre la cámara frontal y trasera"
        accessibilityState={{
          disabled: disabled || loading,
        }}
        disabled={disabled || loading}
        onPress={handleSwitch}
        style={({ pressed }) => [
          styles.button,
          compact && styles.buttonCompact,
          pressed && styles.buttonPressed,
          (disabled || loading) && styles.buttonDisabled,
        ]}
      >
        <View style={styles.iconContainer}>
          {loading ? (
            <ActivityIndicator
              size="small"
              color="#B2E85A"
            />
          ) : (
            <>
              <Camera
                size={compact ? 18 : 21}
                color="#FFFFFF"
                strokeWidth={2}
              />

              <View style={styles.switchIcon}>
                <RefreshCw
                  size={12}
                  color="#B2E85A"
                  strokeWidth={2.5}
                />
              </View>
            </>
          )}
        </View>

        {showLabel && (
          <View style={styles.labelContainer}>
            <Text style={styles.label}>
              CAMBIAR
            </Text>

            {showFacingLabel && (
              <Text style={styles.facingLabel}>
                {isFrontCamera ? 'Frontal' : 'Trasera'}
              </Text>
            )}
          </View>
        )}
      </Pressable>
    </View>
  );
}

export default CameraSwitcher;

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  containerCompact: {
    alignSelf: 'flex-start',
  },

  button: {
    minWidth: 112,
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 11,
    backgroundColor: 'rgba(23, 26, 21, 0.9)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    borderRadius: 14,
  },

  buttonCompact: {
    minWidth: 44,
    minHeight: 44,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
    gap: 0,
  },

  iconContainer: {
    width: 25,
    height: 25,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },

  switchIcon: {
    position: 'absolute',
    right: -7,
    bottom: -5,
    width: 17,
    height: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
    backgroundColor: '#252A22',
    borderWidth: 1,
    borderColor: '#3B4037',
  },

  labelContainer: {
    flexDirection: 'column',
    justifyContent: 'center',
    gap: 3,
  },

  label: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.2,
  },

  facingLabel: {
    color: '#B2E85A',
    fontSize: 12,
    fontWeight: '700',
  },

  buttonPressed: {
    opacity: 0.75,
    transform: [{ scale: 0.96 }],
  },

  buttonDisabled: {
    opacity: 0.4,
  },
});
