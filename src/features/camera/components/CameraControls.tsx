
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
    Flashlight,
    FlashlightOff,
    Mic,
    MicOff,
    Pause,
    Video
} from 'lucide-react-native';

import type { useCamera } from '../hooks/useCamera';

type CameraController = ReturnType<typeof useCamera>;

interface CameraControlsProps {
  camera: CameraController;

  showModeSelector?: boolean;
  showFlashControl?: boolean;
  showMicrophoneControl?: boolean;
  showPauseControl?: boolean;

  disabled?: boolean;
  compact?: boolean;

  onRecordingStart?: () => void;
  onRecordingStop?: () => void;
  onModeChange?: (mode: 'picture' | 'video') => void;

  className?: string;
}

function CameraControls({
  camera,
  showModeSelector = true,
  showFlashControl = true,
  showMicrophoneControl = true,
  showPauseControl = false,
  disabled = false,
  compact = false,
  onRecordingStart,
  onRecordingStop,
  onModeChange,
}: CameraControlsProps) {
  const {
    cameraState,
    configuration,
    isRecording,
    canRecord,
    startRecording,
    stopRecording,
    setMode,
    toggleFlash,
    toggleMute,
  } = camera;

  const isBusy =
    disabled ||
    cameraState.status === 'initializing' ||
    cameraState.status === 'error' ||
    cameraState.status === 'stopping';

  const isVideoMode = configuration.mode === 'video';

  const handleRecording = useCallback(async () => {
    if (isBusy) return;

    if (isRecording) {
      await stopRecording();
      onRecordingStop?.();
      return;
    }

    if (!canRecord || !isVideoMode) return;

    await startRecording();
    onRecordingStart?.();
  }, [
    isBusy,
    isRecording,
    canRecord,
    isVideoMode,
    startRecording,
    stopRecording,
    onRecordingStart,
    onRecordingStop,
  ]);

  const handleModeChange = useCallback(
    (mode: 'picture' | 'video') => {
      if (isBusy || isRecording) return;

      setMode(mode);
      onModeChange?.(mode);
    },
    [isBusy, isRecording, setMode, onModeChange],
  );

  const handleFlash = useCallback(() => {
    if (isBusy || isRecording) return;
    toggleFlash();
  }, [isBusy, isRecording, toggleFlash]);

  const handleMute = useCallback(() => {
    if (isBusy || isRecording) return;
    toggleMute();
  }, [isBusy, isRecording, toggleMute]);

 const isMuted = camera.configuration.mute;
  const isFlashEnabled = configuration.flashMode !== 'off';

  return (
    <View
      style={[
        styles.container,
        compact && styles.containerCompact,
      ]}
    >
      {/* Secondary controls */}
      <View style={styles.secondaryControls}>
        {showFlashControl && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              isFlashEnabled ? 'Desactivar flash' : 'Activar flash'
            }
            accessibilityState={{
              disabled: isBusy || isRecording,
            }}
            disabled={isBusy || isRecording}
            onPress={handleFlash}
            style={({ pressed }) => [
              styles.secondaryButton,
              isFlashEnabled && styles.secondaryButtonActive,
              pressed && styles.buttonPressed,
              (isBusy || isRecording) && styles.buttonDisabled,
            ]}
          >
            {isFlashEnabled ? (
              <Flashlight size={20} color="#B2E85A" />
            ) : (
              <FlashlightOff size={20} color="#FFFFFF" />
            )}
          </Pressable>
        )}

        {showModeSelector && (
          <View style={styles.modeSelector}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Modo fotografía"
              accessibilityState={{
                selected: !isVideoMode,
                disabled: isBusy || isRecording,
              }}
              disabled={isBusy || isRecording}
              onPress={() => handleModeChange('picture')}
              style={[
                styles.modeButton,
                !isVideoMode && styles.modeButtonActive,
              ]}
            >
              <Camera
                size={16}
                color={!isVideoMode ? '#171A15' : '#FFFFFF'}
              />
              <Text
                style={[
                  styles.modeText,
                  !isVideoMode && styles.modeTextActive,
                ]}
              >
                Foto
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Modo video"
              accessibilityState={{
                selected: isVideoMode,
                disabled: isBusy || isRecording,
              }}
              disabled={isBusy || isRecording}
              onPress={() => handleModeChange('video')}
              style={[
                styles.modeButton,
                isVideoMode && styles.modeButtonActive,
              ]}
            >
              <Video
                size={16}
                color={isVideoMode ? '#171A15' : '#FFFFFF'}
              />
              <Text
                style={[
                  styles.modeText,
                  isVideoMode && styles.modeTextActive,
                ]}
              >
                Video
              </Text>
            </Pressable>
          </View>
        )}

        {showMicrophoneControl && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              isMuted ? 'Activar micrófono' : 'Silenciar micrófono'
            }
            accessibilityState={{
              disabled: isBusy || isRecording,
            }}
            disabled={isBusy || isRecording}
            onPress={handleMute}
            style={({ pressed }) => [
              styles.secondaryButton,
              !isMuted && styles.secondaryButtonActive,
              pressed && styles.buttonPressed,
              (isBusy || isRecording) && styles.buttonDisabled,
            ]}
          >
            {isMuted ? (
              <MicOff size={20} color="#FFFFFF" />
            ) : (
              <Mic size={20} color="#171A15" />
            )}
          </Pressable>
        )}
      </View>

      {/* Main recording control */}
      <View style={styles.mainControls}>
        <View style={styles.recordingHintContainer}>
          {isRecording ? (
            <View style={styles.recordingHint}>
              <View style={styles.recordingDot} />
              <Text style={styles.recordingHintText}>
                GRABANDO
              </Text>
            </View>
          ) : (
            <Text style={styles.recordingHintText}>
              {isVideoMode ? 'LISTO PARA GRABAR' : 'MODO FOTOGRAFÍA'}
            </Text>
          )}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            isRecording ? 'Detener grabación' : 'Iniciar grabación'
          }
          accessibilityState={{
            disabled:
              isBusy ||
              (!isRecording && (!canRecord || !isVideoMode)),
          }}
          disabled={
            isBusy ||
            (!isRecording && (!canRecord || !isVideoMode))
          }
          onPress={handleRecording}
          style={({ pressed }) => [
            styles.recordButton,
            isRecording && styles.recordButtonRecording,
            pressed && styles.recordButtonPressed,
            (isBusy ||
              (!isRecording && (!canRecord || !isVideoMode))) &&
              styles.buttonDisabled,
          ]}
        >
          {cameraState.status === 'initializing' ? (
            <ActivityIndicator color="#FFFFFF" size="large" />
          ) : isRecording ? (
            <View style={styles.stopIcon} />
          ) : (
            <View style={styles.recordIcon} />
          )}
        </Pressable>

        <Text style={styles.recordButtonLabel}>
          {isRecording ? 'DETENER' : 'GRABAR'}
        </Text>
      </View>

      {/* Optional pause indicator */}
      {showPauseControl && (
        <View style={styles.pauseContainer}>
          <View style={styles.pauseInfo}>
            <Pause size={14} color="#A5AA9F" />
            <Text style={styles.pauseText}>
              Pausa no disponible en esta versión
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}

export default CameraControls;

const styles = StyleSheet.create({
  container: {
    width: '100%',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 28,
    backgroundColor: '#171A15',
    gap: 24,
  },

  containerCompact: {
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 16,
    gap: 16,
  },

  secondaryControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },

  secondaryButton: {
    width: 46,
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#3B4037',
    backgroundColor: '#252A22',
    justifyContent: 'center',
    alignItems: 'center',
  },

  secondaryButtonActive: {
    backgroundColor: '#B2E85A',
    borderColor: '#B2E85A',
  },

  modeSelector: {
    flex: 1,
    flexDirection: 'row',
    padding: 4,
    borderRadius: 14,
    backgroundColor: '#252A22',
    borderWidth: 1,
    borderColor: '#3B4037',
    gap: 4,
  },

  modeButton: {
    flex: 1,
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 10,
    paddingHorizontal: 8,
  },

  modeButtonActive: {
    backgroundColor: '#B2E85A',
  },

  modeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },

  modeTextActive: {
    color: '#171A15',
  },

  mainControls: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },

  recordingHintContainer: {
    minHeight: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },

  recordingHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },

  recordingDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#F05252',
  },

  recordingHintText: {
    color: '#A5AA9F',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.8,
  },

  recordButton: {
    width: 82,
    height: 82,
    borderRadius: 41,
    borderWidth: 5,
    borderColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },

  recordButtonRecording: {
    borderColor: '#F05252',
  },

  recordButtonPressed: {
    transform: [{ scale: 0.94 }],
  },

  recordIcon: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#F05252',
  },

  stopIcon: {
    width: 27,
    height: 27,
    borderRadius: 6,
    backgroundColor: '#F05252',
  },

  recordButtonLabel: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
  },

  buttonPressed: {
    opacity: 0.75,
    transform: [{ scale: 0.96 }],
  },

  buttonDisabled: {
    opacity: 0.4,
  },

  pauseContainer: {
    alignItems: 'center',
  },

  pauseInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },

  pauseText: {
    color: '#A5AA9F',
    fontSize: 11,
    fontWeight: '500',
  },
});
