
/**
 * Booth360
 *
 * CameraPreview Component
 *
 * Vista previa de la cámara del dispositivo.
 *
 * Responsabilidades:
 * - Renderizar CameraView.
 * - Mostrar estados de permisos.
 * - Mostrar carga de cámara.
 * - Mostrar errores de inicialización.
 * - Indicar visualmente cuándo se está grabando.
 *
 * La lógica de cámara pertenece a useCamera.
 */

import {
    ActivityIndicator,
    Pressable,
    StyleSheet,
    Text,
    View,
    type StyleProp,
    type ViewStyle,
} from 'react-native';

import { CameraView } from 'expo-camera';

import type { useCamera } from '../hooks/useCamera';

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

type CameraController = ReturnType<typeof useCamera>;

export interface CameraPreviewProps {
  camera: CameraController;
  style?: StyleProp<ViewStyle>;
  showRecordingIndicator?: boolean;
  showLoadingIndicator?: boolean;
  showControlsOverlay?: boolean;
  overlayContent?: React.ReactNode;
  onPermissionGranted?: () => void;
  className?: string;
}

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const COLORS = {
  background: '#101210',
  surface: '#1C211C',
  primary: '#B2E85A',
  text: '#FFFFFF',
  secondary: '#B8C0B4',
  muted: '#879084',
  error: '#FF6477',
  border: '#303730',
  recording: '#FF4D5E',
};

/* -------------------------------------------------------------------------- */
/* Component                                                                  */
/* -------------------------------------------------------------------------- */

function CameraPreview({
  camera,
  style,
  showRecordingIndicator = true,
  showLoadingIndicator = true,
  showControlsOverlay = true,
  overlayContent,
  onPermissionGranted,
}: CameraPreviewProps) {
  const {
    cameraRef,
    cameraViewProps,
    cameraState,
    cameraPermission,
    hasCameraPermission,
    isPermissionLoading,
    isRecording,
    requestPermissions,
    resetCameraError,
  } = camera;

  /* ------------------------------------------------------------------------ */
  /* Permission handling                                                      */
  /* ------------------------------------------------------------------------ */

  const handleRequestPermission = async () => {
    const result = await requestPermissions();

    if (result.cameraGranted) {
      onPermissionGranted?.();
    }
  };

  /* ------------------------------------------------------------------------ */
  /* Permission loading                                                       */
  /* ------------------------------------------------------------------------ */

  if (isPermissionLoading) {
    return (
      <View style={[styles.container, styles.center, style]}>
        <ActivityIndicator
          size="large"
          color={COLORS.primary}
        />

        <Text style={styles.loadingText}>
          Verificando permisos de cámara...
        </Text>
      </View>
    );
  }

  /* ------------------------------------------------------------------------ */
  /* Permission denied                                                        */
  /* ------------------------------------------------------------------------ */

  if (!hasCameraPermission) {
    const permanentlyDenied =
      cameraPermission?.canAskAgain === false;

    return (
      <View style={[styles.container, styles.center, style]}>
        <View style={styles.permissionIcon}>
          <Text style={styles.permissionEmoji}>
            📷
          </Text>
        </View>

        <Text style={styles.permissionTitle}>
          Acceso a la cámara
        </Text>

        <Text style={styles.permissionDescription}>
          Booth360 necesita acceder a la cámara para
          capturar vídeos de tus eventos.
        </Text>

        <Pressable
          style={({ pressed }) => [
            styles.primaryButton,
            pressed && styles.buttonPressed,
          ]}
          onPress={handleRequestPermission}
          accessibilityRole="button"
          accessibilityLabel="Solicitar permiso de cámara"
        >
          <Text style={styles.primaryButtonText}>
            {permanentlyDenied
              ? 'Revisar permisos'
              : 'Conceder permiso'}
          </Text>
        </Pressable>

        {permanentlyDenied && (
          <Text style={styles.permissionHint}>
            Si el permiso fue bloqueado permanentemente,
            habilítalo desde los ajustes de tu dispositivo.
          </Text>
        )}
      </View>
    );
  }

  /* ------------------------------------------------------------------------ */
  /* Camera error                                                             */
  /* ------------------------------------------------------------------------ */

  const hasCameraError =
    cameraState.status === 'error';

  /* ------------------------------------------------------------------------ */
  /* Render                                                                   */
  /* ------------------------------------------------------------------------ */

  return (
    <View style={[styles.container, style]}>
      {/* Camera hardware preview */}

      <CameraView
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        {...cameraViewProps}
      />

      {/* Loading overlay */}

      {showLoadingIndicator &&
        !cameraState.isReady &&
        !hasCameraError && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator
              size="large"
              color={COLORS.primary}
            />

            <Text style={styles.loadingText}>
              Iniciando cámara...
            </Text>
          </View>
        )}

      {/* Error overlay */}

      {hasCameraError && (
        <View style={styles.errorOverlay}>
          <Text style={styles.errorIcon}>
            !
          </Text>

          <Text style={styles.errorTitle}>
            Error de cámara
          </Text>

          <Text style={styles.errorDescription}>
            {cameraState.error?.message ??
              'No fue posible iniciar la cámara.'}
          </Text>

          <Pressable
            style={({ pressed }) => [
              styles.retryButton,
              pressed && styles.buttonPressed,
            ]}
            onPress={resetCameraError}
            accessibilityRole="button"
            accessibilityLabel="Reintentar cámara"
          >
            <Text style={styles.retryButtonText}>
              Reintentar
            </Text>
          </Pressable>
        </View>
      )}

      {/* Recording indicator */}

      {showRecordingIndicator &&
        isRecording &&
        cameraState.isReady && (
          <View style={styles.recordingIndicator}>
            <View style={styles.recordingDot} />

            <Text style={styles.recordingText}>
              REC
            </Text>
          </View>
        )}

      {/* Camera information */}

      {showControlsOverlay && cameraState.isReady && (
        <View style={styles.cameraInfo}>
          <View style={styles.cameraInfoBadge}>
            <Text style={styles.cameraInfoText}>
              {cameraState.facing === 'front'
                ? 'Frontal'
                : 'Trasera'}
            </Text>
          </View>

          <View style={styles.cameraInfoBadge}>
            <Text style={styles.cameraInfoText}>
              {cameraState.orientation === 'portrait'
                ? 'Vertical'
                : 'Horizontal'}
            </Text>
          </View>
        </View>
      )}

      {/* Custom overlay */}

      {overlayContent && (
        <View
          pointerEvents="box-none"
          style={styles.customOverlay}
        >
          {overlayContent}
        </View>
      )}
    </View>
  );
}



const absoluteFill = {
  position: 'absolute' as const,
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
};
/* -------------------------------------------------------------------------- */
/* Styles                                                                     */
/* -------------------------------------------------------------------------- */

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minHeight: 220,
    overflow: 'hidden',
    backgroundColor: COLORS.background,
    position: 'relative',
  },
absoluteFill: {
  position: 'absolute',
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
},
  center: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
  },

  loadingOverlay: {
    ...absoluteFill,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 18, 16, 0.65)',
    gap: 14,
  },

  loadingText: {
    color: COLORS.secondary,
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
    marginTop: 12,
  },

  permissionIcon: {
    width: 76,
    height: 76,
    borderRadius: 24,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 22,
  },

  permissionEmoji: {
    fontSize: 34,
  },

  permissionTitle: {
    color: COLORS.text,
    fontSize: 23,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 12,
  },

  permissionDescription: {
    color: COLORS.secondary,
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'center',
    maxWidth: 310,
    marginBottom: 25,
  },

  primaryButton: {
    minHeight: 50,
    minWidth: 190,
    paddingHorizontal: 24,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },

  primaryButtonText: {
    color: '#171A15',
    fontSize: 15,
    fontWeight: '800',
  },

  buttonPressed: {
    opacity: 0.75,
    transform: [{ scale: 0.98 }],
  },

  permissionHint: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 18,
    maxWidth: 290,
  },

  errorOverlay: {
    ...absoluteFill,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 28,
  },

  errorIcon: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: 'rgba(255, 100, 119, 0.15)',
    color: COLORS.error,
    fontSize: 32,
    fontWeight: '800',
    textAlign: 'center',
    textAlignVertical: 'center',
    overflow: 'hidden',
    marginBottom: 18,
  },

  errorTitle: {
    color: COLORS.text,
    fontSize: 21,
    fontWeight: '800',
    marginBottom: 10,
  },

  errorDescription: {
    color: COLORS.secondary,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 22,
  },

  retryButton: {
    paddingHorizontal: 26,
    paddingVertical: 13,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
  },

  retryButtonText: {
    color: '#171A15',
    fontSize: 14,
    fontWeight: '800',
  },

  recordingIndicator: {
    position: 'absolute',
    top: 18,
    left: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 9,
    backgroundColor: 'rgba(16, 18, 16, 0.8)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },

  recordingDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: COLORS.recording,
  },

  recordingText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
  },

  cameraInfo: {
    position: 'absolute',
    top: 18,
    right: 18,
    flexDirection: 'row',
    gap: 8,
  },

  cameraInfoBadge: {
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(16, 18, 16, 0.75)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },

  cameraInfoText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '700',
  },

  customOverlay: {
    ...absoluteFill,
  },
});

export default CameraPreview;
