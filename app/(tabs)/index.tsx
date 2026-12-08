
import {
  CameraView,
  useCameraPermissions,
  useMicrophonePermissions,
  type CameraType,
} from 'expo-camera';

import {
  Asset,
  requestPermissionsAsync,
} from 'expo-media-library';

import { useFocusEffect, useRouter } from 'expo-router';

import {
  Camera,
  CircleCheck,
  Images,
  RefreshCw,
  Video,
  Zap,
  ZapOff,
} from 'lucide-react-native';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

const COLORS = {
  background: '#101210',
  surface: '#1C211C',
  surfaceElevated: '#252A25',
  primary: '#B2E85A',
  text: '#F5F7F2',
  textSecondary: '#B8C0B4',
  textTertiary: '#879084',
  border: '#303730',
  record: '#FF4D5E',
  success: '#75D99A',
};

export default function CameraScreen() {
  const router = useRouter();

  const cameraRef = useRef<CameraView>(null);
  const recordingRef = useRef(false);

  const [cameraPermission, requestCameraPermission] =
    useCameraPermissions();

  const [microphonePermission, requestMicrophonePermission] =
    useMicrophonePermissions();

  const [facing, setFacing] = useState<CameraType>('back');
  const [torchEnabled, setTorchEnabled] = useState(false);

  const [cameraReady, setCameraReady] = useState(false);
  const [screenFocused, setScreenFocused] = useState(true);

  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [savingVideo, setSavingVideo] = useState(false);

  // Activar o desactivar la cámara según la pestaña visible.
  useFocusEffect(
    useCallback(() => {
      setScreenFocused(true);

      return () => {
        setScreenFocused(false);
      };
    }, [])
  );

  // Cronómetro de grabación.
  useEffect(() => {
    if (!isRecording) return;

    const interval = setInterval(() => {
      setRecordingDuration((previous) => previous + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [isRecording]);

  // Formatear duración MM:SS.
  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, '0')}:${String(
      remainingSeconds
    ).padStart(2, '0')}`;
  };

  // Cambiar cámara frontal/trasera.
  const toggleCamera = () => {
    if (isRecording || savingVideo) return;

    setCameraReady(false);
    setFacing((current) =>
      current === 'back' ? 'front' : 'back'
    );

    setTorchEnabled(false);
  };

  // Activar o desactivar linterna.
  const toggleTorch = () => {
    if (
      facing === 'front' ||
      isRecording ||
      savingVideo
    ) {
      return;
    }

    setTorchEnabled((current) => !current);
  };

  // Iniciar grabación.
  const startRecording = async () => {
    if (
      !cameraRef.current ||
      !cameraReady ||
      recordingRef.current ||
      savingVideo
    ) {
      return;
    }

    try {
      // Comprobar permiso del micrófono.
      let microphoneGranted = microphonePermission?.granted;

      if (!microphoneGranted) {
        const permission = await requestMicrophonePermission();
        microphoneGranted = permission.granted;
      }

      if (!microphoneGranted) {
        Alert.alert(
          'Permiso de micrófono',
          'Booth360 necesita acceso al micrófono para grabar vídeos con audio.'
        );
        return;
      }

      // Preparar grabación.
      recordingRef.current = true;
      setRecordingDuration(0);
      setIsRecording(true);

      console.log('[Booth360] Iniciando grabación...');

      // Grabar vídeo hasta que se invoque stopRecording().
      const result = await cameraRef.current.recordAsync();

      console.log('[Booth360] Resultado de cámara:', result);

      if (!result?.uri) {
        throw new Error(
          'La cámara no generó una URI válida para el vídeo.'
        );
      }

      console.log('[Booth360] Archivo generado:', result.uri);

      // Finalizar estado de grabación.
      recordingRef.current = false;
      setIsRecording(false);
      setSavingVideo(true);

      // Solicitar permiso para acceder a la galería.
      // Solicitar permiso para acceder a la galería.
console.log('[DEBUG 1] Solicitando permisos de galería');

const mediaPermission = await requestPermissionsAsync();

console.log('[DEBUG 2] Permiso:', mediaPermission.granted);

if (!mediaPermission.granted) {
  Alert.alert(
    'Permiso necesario',
    'Necesitas conceder permiso para guardar el vídeo.'
  );
  return;
}

console.log('[DEBUG 3] Ejecutando Asset.create:', result.uri);

const savedAsset = await Asset.create(result.uri);

console.log('[DEBUG 4] Asset creado correctamente:', savedAsset.id);

Alert.alert(
  '¡Vídeo guardado!',
  'Tu grabación se guardó correctamente en la galería del dispositivo.',
  [
    {
      text: 'Aceptar',
      style: 'default',
    },
    {
      text: 'Ver galería',
      onPress: () => {
        router.navigate('/(tabs)/gallery');
      },
    },
  ]
);
    } catch (error) {
      console.error('[Booth360] Error al grabar vídeo:', error);

      const errorMessage =
        error instanceof Error
          ? error.message
          : String(error);

      Alert.alert(
        'Error de grabación',
        `No fue posible completar la grabación.\n\n${errorMessage}`
      );
    } finally {
      recordingRef.current = false;
      setIsRecording(false);
      setSavingVideo(false);
    }
  };

  // Detener grabación.
  const stopRecording = () => {
    if (!recordingRef.current) return;

    console.log('[Booth360] Deteniendo grabación...');

    cameraRef.current?.stopRecording();
  };

  // Control principal de grabación.
  const handleRecording = () => {
    if (savingVideo) return;

    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  // Estado de carga de permisos.
  if (!cameraPermission) {
    return (
      <View style={styles.permissionContainer}>
        <ActivityIndicator
          size="large"
          color={COLORS.primary}
        />

        <Text style={styles.permissionText}>
          Preparando cámara...
        </Text>
      </View>
    );
  }

  // Solicitar permiso de cámara.
  if (!cameraPermission.granted) {
    return (
      <View style={styles.permissionContainer}>
        <View style={styles.permissionIcon}>
          <Camera size={38} color={COLORS.primary} />
        </View>

        <Text style={styles.permissionTitle}>
          Activa tu cámara
        </Text>

        <Text style={styles.permissionDescription}>
          Booth360 necesita acceso a la cámara de tu teléfono
          para capturar tus experiencias 360°.
        </Text>

        <Pressable
          style={styles.permissionButton}
          onPress={requestCameraPermission}
        >
          <Text style={styles.permissionButtonText}>
            Conceder permiso
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Vista previa de cámara */}
      <CameraView
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        facing={facing}
        mode="video"
        mute={false}
        enableTorch={torchEnabled}
        active={screenFocused}
        onCameraReady={() => setCameraReady(true)}
        onMountError={(event) => {
          setCameraReady(false);

          Alert.alert(
            'Error de cámara',
            event.message || 'No se pudo iniciar la cámara.'
          );
        }}
      />

      {/* Interfaz */}
      <View style={styles.overlay}>
        {/* Encabezado */}
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>
              Booth<Text style={styles.brandHighlight}>360</Text>
            </Text>

            <Text style={styles.headerSubtitle}>
              360° EVENT VIDEO EXPERIENCE
            </Text>
          </View>

          <View style={styles.cameraStatus}>
            <View
              style={[
                styles.statusDot,
                cameraReady && styles.statusDotActive,
              ]}
            />

            <Text style={styles.statusText}>
              {cameraReady ? 'Cámara lista' : 'Conectando...'}
            </Text>
          </View>
        </View>

        {/* Indicador de grabación */}
        {isRecording && (
          <View style={styles.recordingIndicator}>
            <View style={styles.recordingDot} />

            <Text style={styles.recordingText}>
              GRABANDO
            </Text>

            <Text style={styles.recordingTimer}>
              {formatDuration(recordingDuration)}
            </Text>
          </View>
        )}

        {/* Guías de encuadre */}
        <View
          pointerEvents="none"
          style={styles.viewfinder}
        >
          <View style={[styles.corner, styles.topLeft]} />
          <View style={[styles.corner, styles.topRight]} />
          <View style={[styles.corner, styles.bottomLeft]} />
          <View style={[styles.corner, styles.bottomRight]} />

          <View style={styles.centerGuide}>
            <View style={styles.centerDot} />
          </View>
        </View>

        {/* Carga de cámara */}
        {!cameraReady && (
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

        {/* Controles inferiores */}
        <View style={styles.controls}>
          <View style={styles.controlsHeader}>
            <View>
              <Text style={styles.controlsTitle}>
                Captura tu momento
              </Text>

              <Text style={styles.controlsSubtitle}>
                {isRecording
                  ? 'Tu vídeo se está grabando'
                  : savingVideo
                    ? 'Guardando tu vídeo...'
                    : 'Todo está listo para comenzar'}
              </Text>
            </View>

            <View style={styles.qualityBadge}>
              <Text style={styles.qualityText}>
                VIDEO
              </Text>

              <Text style={styles.qualityValue}>
                HD
              </Text>
            </View>
          </View>

          {/* Acciones de cámara */}
          <View style={styles.cameraActions}>
            <Pressable
              style={styles.sideControl}
              onPress={() => {
                router.navigate('/(tabs)/gallery');
              }}
              disabled={isRecording || savingVideo}
            >
              <Images
                size={23}
                color={COLORS.text}
              />

              <Text style={styles.sideControlLabel}>
                Galería
              </Text>
            </Pressable>

            {/* Botón principal */}
            <Pressable
              style={[
                styles.recordButton,
                isRecording && styles.recordButtonActive,
                (!cameraReady || savingVideo) &&
                  styles.recordButtonDisabled,
              ]}
              onPress={handleRecording}
              disabled={!cameraReady || savingVideo}
              accessibilityRole="button"
              accessibilityLabel={
                isRecording
                  ? 'Detener grabación'
                  : 'Iniciar grabación'
              }
            >
              {savingVideo ? (
                <ActivityIndicator
                  size="large"
                  color={COLORS.primary}
                />
              ) : isRecording ? (
                <View style={styles.stopIcon} />
              ) : (
                <View style={styles.recordIcon} />
              )}
            </Pressable>

            <Pressable
              style={styles.sideControl}
              onPress={toggleCamera}
              disabled={isRecording || savingVideo}
            >
              <RefreshCw
                size={23}
                color={COLORS.text}
              />

              <Text style={styles.sideControlLabel}>
                Cambiar
              </Text>
            </Pressable>
          </View>

          {/* Opciones adicionales */}
          <View style={styles.bottomActions}>
            <Pressable
              style={[
                styles.optionButton,
                torchEnabled && styles.optionButtonActive,
              ]}
              onPress={toggleTorch}
              disabled={
                facing === 'front' ||
                isRecording ||
                savingVideo
              }
            >
              {torchEnabled ? (
                <Zap
                  size={17}
                  color={COLORS.primary}
                />
              ) : (
                <ZapOff
                  size={17}
                  color={
                    facing === 'front'
                      ? COLORS.textTertiary
                      : COLORS.textSecondary
                  }
                />
              )}

              <Text style={styles.optionText}>
                Linterna
              </Text>
            </Pressable>

            <View style={styles.recordingHint}>
              <Video
                size={15}
                color={COLORS.textSecondary}
              />

              <Text style={styles.recordingHintText}>
                {isRecording
                  ? 'Pulsa para finalizar'
                  : savingVideo
                    ? 'Procesando vídeo'
                    : 'Pulsa para grabar'}
              </Text>
            </View>

            <View style={styles.optionButton}>
              <CircleCheck
                size={17}
                color={COLORS.success}
              />

              <Text style={styles.optionText}>
                Local
              </Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: 'space-between',
  },

  header: {
    paddingHorizontal: 22,
    paddingTop: 18,
    paddingBottom: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(16,18,16,0.78)',
  },

  brand: {
    color: COLORS.text,
    fontSize: 25,
    fontWeight: '900',
    letterSpacing: -1,
  },

  brandHighlight: {
    color: COLORS.primary,
  },

  headerSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 1.7,
    marginTop: 3,
  },

  cameraStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: 'rgba(37,42,37,0.9)',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 20,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },

  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.textTertiary,
  },

  statusDotActive: {
    backgroundColor: COLORS.success,
  },

  statusText: {
    color: COLORS.text,
    fontSize: 10,
    fontWeight: '700',
  },

  recordingIndicator: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: 'rgba(16,18,16,0.9)',
    borderWidth: 1,
    borderColor: 'rgba(255,77,94,0.5)',
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 10,
    marginTop: 10,
  },

  recordingDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: COLORS.record,
  },

  recordingText: {
    color: COLORS.record,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
  },

  recordingTimer: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },

  viewfinder: {
    position: 'absolute',
    top: '23%',
    bottom: '31%',
    left: 28,
    right: 28,
  },

  corner: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderColor: 'rgba(245,247,242,0.75)',
  },

  topLeft: {
    top: 0,
    left: 0,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderTopLeftRadius: 8,
  },

  topRight: {
    top: 0,
    right: 0,
    borderTopWidth: 2,
    borderRightWidth: 2,
    borderTopRightRadius: 8,
  },

  bottomLeft: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 2,
    borderLeftWidth: 2,
    borderBottomLeftRadius: 8,
  },

  bottomRight: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 2,
    borderRightWidth: 2,
    borderBottomRightRadius: 8,
  },

  centerGuide: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 9,
    height: 9,
    marginLeft: -4.5,
    marginTop: -4.5,
    alignItems: 'center',
    justifyContent: 'center',
  },

  centerDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(245,247,242,0.8)',
  },

  loadingOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(16,18,16,0.45)',
  },

  loadingText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 12,
  },

  controls: {
    backgroundColor: 'rgba(16,18,16,0.96)',
    paddingTop: 19,
    paddingBottom: 18,
    paddingHorizontal: 22,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },

  controlsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },

  controlsTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '900',
  },

  controlsSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 5,
  },

  qualityBadge: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: 'center',
  },

  qualityText: {
    color: COLORS.textTertiary,
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 1,
  },

  qualityValue: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '900',
    marginTop: 2,
  },

  cameraActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    marginBottom: 20,
  },

  sideControl: {
    width: 68,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },

  sideControlLabel: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: '700',
  },

  recordButton: {
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 5,
    borderColor: COLORS.text,
    backgroundColor: 'rgba(255,255,255,0.12)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  recordButtonActive: {
    borderColor: COLORS.record,
  },

  recordButtonDisabled: {
    opacity: 0.5,
  },

  recordIcon: {
    width: 53,
    height: 53,
    borderRadius: 27,
    backgroundColor: COLORS.record,
  },

  stopIcon: {
    width: 27,
    height: 27,
    borderRadius: 6,
    backgroundColor: COLORS.record,
  },

  bottomActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 15,
  },

  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  optionButtonActive: {
    backgroundColor: 'rgba(178,232,90,0.1)',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
  },

  optionText: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: '700',
  },

  recordingHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  recordingHintText: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: '600',
  },

  permissionContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 35,
  },

  permissionIcon: {
    width: 90,
    height: 90,
    borderRadius: 25,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 25,
  },

  permissionTitle: {
    color: COLORS.text,
    fontSize: 23,
    fontWeight: '900',
    textAlign: 'center',
  },

  permissionDescription: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 21,
    textAlign: 'center',
    marginTop: 12,
    marginBottom: 25,
  },

  permissionButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingHorizontal: 25,
    paddingVertical: 15,
  },

  permissionButtonText: {
    color: '#17200D',
    fontSize: 13,
    fontWeight: '900',
  },

  permissionText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginTop: 15,
  },
});
