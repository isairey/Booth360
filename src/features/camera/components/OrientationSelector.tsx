
import { useCallback } from 'react';

import {
    Pressable,
    StyleSheet,
    Text,
    View,
} from 'react-native';

import {
    RectangleHorizontal,
    Smartphone,
} from 'lucide-react-native';

import type { CameraOrientation } from '../types/camera.types';

interface OrientationSelectorProps {
  orientation: CameraOrientation;
  onOrientationChange: (orientation: CameraOrientation) => void;

  disabled?: boolean;
  compact?: boolean;
  showLabel?: boolean;
  showDescription?: boolean;

  className?: string;
}

interface OrientationOption {
  value: CameraOrientation;
  label: string;
  description: string;
}

const ORIENTATION_OPTIONS: OrientationOption[] = [
  {
    value: 'portrait',
    label: 'Vertical',
    description: '9:16',
  },
  {
    value: 'landscape',
    label: 'Horizontal',
    description: '16:9',
  },
];

function OrientationSelector({
  orientation,
  onOrientationChange,
  disabled = false,
  compact = false,
  showLabel = true,
  showDescription = true,
}: OrientationSelectorProps) {
  const handleOrientationChange = useCallback(
    (value: CameraOrientation) => {
      if (disabled || value === orientation) return;

      onOrientationChange(value);
    },
    [disabled, orientation, onOrientationChange],
  );

  return (
    <View
      style={[
        styles.container,
        compact && styles.containerCompact,
      ]}
    >
      {showLabel && (
        <Text style={styles.sectionLabel}>
          ORIENTACIÓN
        </Text>
      )}

      <View style={styles.optionsContainer}>
        {ORIENTATION_OPTIONS.map((option) => {
          const isSelected = orientation === option.value;
          const isPortrait = option.value === 'portrait';

          return (
            <Pressable
              key={option.value}
              accessibilityRole="button"
              accessibilityLabel={`Orientación ${option.label}`}
              accessibilityState={{
                selected: isSelected,
                disabled,
              }}
              disabled={disabled}
              onPress={() =>
                handleOrientationChange(option.value)
              }
              style={({ pressed }) => [
                styles.option,
                compact && styles.optionCompact,
                isSelected && styles.optionSelected,
                pressed && styles.optionPressed,
                disabled && styles.optionDisabled,
              ]}
            >
              <View
                style={[
                  styles.previewContainer,
                  isSelected && styles.previewContainerSelected,
                ]}
              >
                {isPortrait ? (
                  <Smartphone
                    size={compact ? 21 : 26}
                    color={isSelected ? '#171A15' : '#FFFFFF'}
                    strokeWidth={1.8}
                  />
                ) : (
                  <RectangleHorizontal
                    size={compact ? 23 : 28}
                    color={isSelected ? '#171A15' : '#FFFFFF'}
                    strokeWidth={1.8}
                  />
                )}
              </View>

              <View style={styles.optionTextContainer}>
                <Text
                  style={[
                    styles.optionLabel,
                    isSelected && styles.optionLabelSelected,
                  ]}
                >
                  {option.label}
                </Text>

                {showDescription && (
                  <Text
                    style={[
                      styles.optionDescription,
                      isSelected &&
                        styles.optionDescriptionSelected,
                    ]}
                  >
                    {option.description}
                  </Text>
                )}
              </View>

              {isSelected && (
                <View style={styles.selectedIndicator} />
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default OrientationSelector;

const styles = StyleSheet.create({
  container: {
    width: '100%',
    gap: 10,
  },

  containerCompact: {
    gap: 6,
  },

  sectionLabel: {
    color: '#A5AA9F',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
  },

  optionsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  option: {
    flex: 1,
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingHorizontal: 13,
    paddingVertical: 12,
    gap: 11,
    position: 'relative',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#3B4037',
    backgroundColor: '#252A22',
  },

  optionCompact: {
    minHeight: 58,
    paddingHorizontal: 9,
    paddingVertical: 8,
    gap: 7,
    borderRadius: 11,
  },

  optionSelected: {
    backgroundColor: '#B2E85A',
    borderColor: '#B2E85A',
  },

  previewContainer: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: '#343A30',
  },

  previewContainerSelected: {
    backgroundColor: 'rgba(23, 26, 21, 0.10)',
  },

  optionTextContainer: {
    flex: 1,
    gap: 3,
  },

  optionLabel: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },

  optionLabelSelected: {
    color: '#171A15',
  },

  optionDescription: {
    color: '#A5AA9F',
    fontSize: 10,
    fontWeight: '600',
  },

  optionDescriptionSelected: {
    color: '#3B4D25',
  },

  selectedIndicator: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#171A15',
  },

  optionPressed: {
    opacity: 0.75,
    transform: [{ scale: 0.98 }],
  },

  optionDisabled: {
    opacity: 0.4,
  },
});
