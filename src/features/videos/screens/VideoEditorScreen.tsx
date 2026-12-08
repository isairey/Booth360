import { VideoView, useVideoPlayer } from 'expo-video';
import {
    ArrowLeft,
    Check,
    ChevronRight,
    Clock,
    FlipHorizontal,
    Gauge,
    Music,
    Play,
    Repeat,
    RotateCcw,
    Sparkles,
    Type,
    Video as VideoIcon,
    Volume2,
    WandSparkles,
    Zap,
} from 'lucide-react-native';
import { useCallback, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StatusBar,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

import { useVideoEditor } from '../hooks/useVideoEditor';
import type { VideoProcessingOptions } from '../services/video-processing.service';
import type { Video } from '../types/video.types';

const COLORS = {
  background: '#F4F3EF',
  surface: '#FFFFFF',
  surfaceLight: '#F8F9F5',
  elevated: '#E9EDE4',
  primary: '#B2E85A',
  primaryDark: '#91C83F',
  text: '#171A15',
  secondary: '#555E50',
  muted: '#737B6E',
  border: '#E3E7DE',
  success: '#269B5D',
  warning: '#C58A16',
  error: '#DC536B',
};


const FILTER_OPTIONS: {
  id: FilterType;
  label: string;
  description: string;
  previewColor: string;
}[] = [
  {
    id: 'none',
    label: 'Original',
    description: 'Sin modificaciones',
    previewColor: '#E9EDE4',
  },
  {
    id: 'warm',
    label: 'Cálido',
    description: 'Tonos cálidos',
    previewColor: '#F3D8B9',
  },
  {
    id: 'cool',
    label: 'Frío',
    description: 'Tonos azulados',
    previewColor: '#C9DFF0',
  },
  {
    id: 'vintage',
    label: 'Vintage',
    description: 'Estilo retro',
    previewColor: '#D9C5A5',
  },
  {
    id: 'mono',
    label: 'B&N',
    description: 'Blanco y negro',
    previewColor: '#C9C9C9',
  },
  {
    id: 'bright',
    label: 'Brillante',
    description: 'Mayor luminosidad',
    previewColor: '#F2EFBF',
  },
];
type PlaybackSpeed = 0.5 | 0.75 | 1 | 1.5 | 2;
type EditMode = 'normal' | 'reverse' | 'boomerang';
type FilterType =
  | 'none'
  | 'warm'
  | 'cool'
  | 'vintage'
  | 'mono'
  | 'bright';

export interface VideoEditSettings {
  speed: PlaybackSpeed;
  mode: EditMode;
  filter: FilterType;
  musicEnabled: boolean;
  musicName?: string;
  text: string;
  watermarkEnabled: boolean;
  originalAudioEnabled: boolean;
}

interface VideoEditorScreenProps {
  video: Video;
  onBack?: () => void;
  onExport?: (
    video: Video,
    settings: VideoEditSettings,
  ) => void | Promise<void>;
}

const INITIAL_SETTINGS: Partial<VideoProcessingOptions> = {
  speed: 1,
  mode: 'normal',
  filter: 'none',
  musicEnabled: false,
  originalAudioEnabled: true,
  watermarkEnabled: true,
  watermarkText: 'BOOTH360',
  text: '',
};

const SPEED_OPTIONS: PlaybackSpeed[] = [0.5, 0.75, 1, 1.5, 2];



const MODE_OPTIONS: {
  id: EditMode;
  label: string;
  description: string;
}[] = [
  {
    id: 'normal',
    label: 'Normal',
    description: 'Reproducción normal',
  },
  {
    id: 'reverse',
    label: 'Reversa',
    description: 'Reproducir al revés',
  },
  {
    id: 'boomerang',
    label: 'Boomerang',
    description: 'Adelante y hacia atrás',
  },
];

function getSpeedLabel(speed: number): string {
  return `${speed}x`;
}

export function VideoEditorScreen({
  video,
  onBack,
  onExport,
}: VideoEditorScreenProps) {
  const editor = useVideoEditor({
    video,
    initialSettings: INITIAL_SETTINGS,
    autoInitialize: true,
  });

  const settings = editor.settings;

  const [showMusicOptions, setShowMusicOptions] = useState(false);
  const [showTextOptions, setShowTextOptions] = useState(false);
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false);

  const player = useVideoPlayer(
    video.localUri || video.uri,
    (instance) => {
      instance.loop = true;
      instance.muted = false;
    },
  );

  const selectedFilter = useMemo(
    () =>
      FILTER_OPTIONS.find((filter) => filter.id === settings.filter) ??
      FILTER_OPTIONS[0],
    [settings.filter],
  );

  const isBusy = editor.isProcessing || editor.isExporting;
  const isDisabled = isBusy || editor.isInitializing;

  const updateSettings = useCallback(
    (changes: Partial<VideoProcessingOptions>) => {
      editor.updateSettings(changes);
    },
    [editor.updateSettings],
  );

  const handleSpeedChange = useCallback(
    (speed: PlaybackSpeed) => {
      editor.updateSetting('speed', speed);
      player.playbackRate = speed;
    },
    [editor.updateSetting, player],
  );

  const handleModeChange = useCallback(
    (mode: EditMode) => {
      editor.updateSetting('mode', mode);
    },
    [editor.updateSetting],
  );

  const handleFilterChange = useCallback(
    (filter: FilterType) => {
      editor.updateSetting('filter', filter);
    },
    [editor.updateSetting],
  );

  const handleToggleOriginalAudio = useCallback(
    (enabled: boolean) => {
      updateSettings({
        originalAudioEnabled: enabled,
      });

      player.muted = !enabled;
    },
    [player, updateSettings],
  );

  const handleToggleWatermark = useCallback(
    (enabled: boolean) => {
      updateSettings({
        watermarkEnabled: enabled,
        watermarkText: 'BOOTH360',
      });
    },
    [updateSettings],
  );

  const handleTextChange = useCallback(
    (text: string) => {
      editor.updateSetting('text', text);
    },
    [editor.updateSetting],
  );

  const handleTogglePreview = useCallback(() => {
    if (isPreviewPlaying) {
      player.pause();
      setIsPreviewPlaying(false);
      return;
    }

    player.play();
    setIsPreviewPlaying(true);
  }, [isPreviewPlaying, player]);

  const handleReset = useCallback(() => {
    Alert.alert(
      'Restablecer edición',
      '¿Quieres regresar todos los ajustes a sus valores originales?',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Restablecer',
          style: 'destructive',
          onPress: () => {
            editor.resetEditor();
            player.playbackRate = 1;
            player.muted = false;
            player.pause();
            setIsPreviewPlaying(false);
          },
        },
      ],
    );
  }, [editor, player]);

  const handleSelectMusic = useCallback(() => {
    Alert.alert(
      'Música',
      'La selección de pistas todavía no está conectada a archivos de audio. Para mezclar música durante la exportación se necesita seleccionar un archivo real.',
      [{ text: 'Entendido' }],
    );
  }, []);

  const handleRemoveMusic = useCallback(() => {
    updateSettings({
      musicEnabled: false,
      musicUri: undefined,
    });
  }, [updateSettings]);

  const handleExport = useCallback(async () => {
    if (editor.isInitializing) {
      Alert.alert(
        'Preparando editor',
        'Espera a que termine la inicialización.',
      );
      return;
    }

    if (isBusy) {
      return;
    }

    const result = await editor.processAndExport({
      title: video.title,
      description: video.description,
      eventId: video.eventId,
      albumId: video.albumId,
      tags: ['booth360', 'edited'],
      saveToGallery: true,
      deleteTemporaryFile: false,
    });

    if (!result) {
      Alert.alert(
        'No se pudo exportar',
        editor.error ||
          'Ocurrió un error durante el procesamiento del video.',
      );
      return;
    }

    const legacySettings: VideoEditSettings = {
      speed: settings.speed as PlaybackSpeed,
      mode: settings.mode,
      filter: settings.filter,
      musicEnabled: settings.musicEnabled,
      text: settings.text ?? '',
      watermarkEnabled: settings.watermarkEnabled,
      originalAudioEnabled: settings.originalAudioEnabled,
    };

    Alert.alert(
      'Exportación completada',
      'El video se procesó y guardó correctamente.',
      [
        {
          text: 'Aceptar',
          onPress: () => {
            void onExport?.(result.video, legacySettings);
          },
        },
      ],
    );
  }, [
    editor,
    isBusy,
    onExport,
    settings,
    video,
  ]);

  const handleCancelProcessing = useCallback(async () => {
    await editor.cancelProcessing();
  }, [editor.cancelProcessing]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.headerButton}
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel="Regresar"
        >
          <ArrowLeft size={21} color={COLORS.text} />
        </TouchableOpacity>

        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle}>Editor de video</Text>
          <Text style={styles.headerSubtitle}>
            Personaliza tu experiencia 360°
          </Text>
        </View>

        <TouchableOpacity
          style={styles.resetButton}
          onPress={handleReset}
          disabled={isDisabled}
          accessibilityRole="button"
          accessibilityLabel="Restablecer ajustes"
        >
          <RotateCcw size={17} color={COLORS.secondary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* VIDEO PREVIEW */}
        <View style={styles.previewContainer}>
          <View style={styles.previewHeader}>
            <View style={styles.previewLabelContainer}>
              <View style={styles.liveDot} />
              <Text style={styles.previewLabel}>VISTA PREVIA</Text>
            </View>

            <View style={styles.previewFormat}>
              <Text style={styles.previewFormatText}>360° VIDEO</Text>
            </View>
          </View>

          <View style={styles.videoFrame}>
            <VideoView
              player={player}
              style={styles.video}
              contentFit="contain"
              nativeControls={false}
            />

            {settings.filter !== 'none' && (
              <View
                pointerEvents="none"
                style={[
                  styles.filterOverlay,
                  settings.filter === 'warm' && styles.filterWarm,
                  settings.filter === 'cool' && styles.filterCool,
                  settings.filter === 'vintage' && styles.filterVintage,
                  settings.filter === 'mono' && styles.filterMono,
                  settings.filter === 'bright' && styles.filterBright,
                ]}
              />
            )}

            {settings.text ? (
              <View style={styles.previewTextContainer}>
                <Text style={styles.previewText}>{settings.text}</Text>
              </View>
            ) : null}

            {settings.watermarkEnabled && (
              <View style={styles.watermarkContainer}>
                <Text style={styles.watermarkText}>BOOTH360</Text>
              </View>
            )}

            <TouchableOpacity
              style={styles.playButton}
              onPress={handleTogglePreview}
              accessibilityRole="button"
              accessibilityLabel={
                isPreviewPlaying ? 'Pausar video' : 'Reproducir video'
              }
            >
              {isPreviewPlaying ? (
                <View style={styles.pauseIcon}>
                  <View style={styles.pauseBar} />
                  <View style={styles.pauseBar} />
                </View>
              ) : (
                <Play size={24} color={COLORS.text} fill={COLORS.text} />
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.previewFooter}>
            <View style={styles.previewFooterItem}>
              <Clock size={13} color={COLORS.muted} />
              <Text style={styles.previewFooterText}>
                {video.metadata.duration.toFixed(1)} s
              </Text>
            </View>

            <View style={styles.previewFooterItem}>
              <Gauge size={13} color={COLORS.muted} />
              <Text style={styles.previewFooterText}>
                {getSpeedLabel(settings.speed)}
              </Text>
            </View>

            <View style={styles.previewFooterItem}>
              <Sparkles size={13} color={COLORS.muted} />
              <Text style={styles.previewFooterText}>
                {selectedFilter.label}
              </Text>
            </View>
          </View>
        </View>

        {/* SPEED */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <Gauge size={18} color={COLORS.text} />
            </View>

            <View style={styles.sectionHeading}>
              <Text style={styles.sectionTitle}>Velocidad</Text>
              <Text style={styles.sectionDescription}>
                Ajusta el ritmo de reproducción
              </Text>
            </View>

            <View style={styles.valueBadge}>
              <Text style={styles.valueBadgeText}>
                {getSpeedLabel(settings.speed)}
              </Text>
            </View>
          </View>

          <View style={styles.optionsRow}>
            {SPEED_OPTIONS.map((speed) => {
              const active = settings.speed === speed;

              return (
                <TouchableOpacity
                  key={speed}
                  style={[
                    styles.speedOption,
                    active && styles.speedOptionActive,
                  ]}
                  onPress={() => handleSpeedChange(speed)}
                  disabled={isDisabled}
                >
                  <Text
                    style={[
                      styles.speedOptionText,
                      active && styles.speedOptionTextActive,
                    ]}
                  >
                    {getSpeedLabel(speed)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* PLAYBACK MODE */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <Repeat size={18} color={COLORS.text} />
            </View>

            <View style={styles.sectionHeading}>
              <Text style={styles.sectionTitle}>Modo de reproducción</Text>
              <Text style={styles.sectionDescription}>
                Elige cómo se reproducirá el video
              </Text>
            </View>
          </View>

          <View style={styles.modeList}>
            {MODE_OPTIONS.map((mode) => {
              const active = settings.mode === mode.id;

              return (
                <TouchableOpacity
                  key={mode.id}
                  style={[
                    styles.modeOption,
                    active && styles.modeOptionActive,
                  ]}
                  onPress={() => handleModeChange(mode.id)}
                  disabled={isDisabled}
                >
                  <View style={styles.modeOptionContent}>
                    <Text
                      style={[
                        styles.modeOptionTitle,
                        active && styles.modeOptionTitleActive,
                      ]}
                    >
                      {mode.label}
                    </Text>

                    <Text style={styles.modeOptionDescription}>
                      {mode.description}
                    </Text>
                  </View>

                  {active ? (
                    <View style={styles.selectedCheck}>
                      <Check size={14} color={COLORS.text} />
                    </View>
                  ) : (
                    <ChevronRight size={17} color={COLORS.muted} />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* FILTERS */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <WandSparkles size={18} color={COLORS.text} />
            </View>

            <View style={styles.sectionHeading}>
              <Text style={styles.sectionTitle}>Filtros</Text>
              <Text style={styles.sectionDescription}>
                Dale personalidad a tu video
              </Text>
            </View>
          </View>

          <View style={styles.filterGrid}>
            {FILTER_OPTIONS.map((filter, index) => {
              const active = settings.filter === filter.id;

              return (
                <TouchableOpacity
                  key={filter.id}
                  style={[
                    styles.filterOption,
                    active && styles.filterOptionActive,
                  ]}
                  onPress={() => handleFilterChange(filter.id)}
                  disabled={isDisabled}
                >
                 <View
  style={[
    styles.filterPreview,
    { backgroundColor: filter.previewColor },
  ]}
>
  <Sparkles
    size={19}
    color={active ? COLORS.text : COLORS.secondary}
  />
</View>

                  <Text
                    style={[
                      styles.filterLabel,
                      active && styles.filterLabelActive,
                    ]}
                  >
                    {filter.label}
                  </Text>

                  <Text style={styles.filterDescription}>
                    {filter.description}
                  </Text>

                  {active && (
                    <View style={styles.filterCheck}>
                      <Check size={12} color={COLORS.text} />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* MUSIC */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <Music size={18} color={COLORS.text} />
            </View>

            <View style={styles.sectionHeading}>
              <Text style={styles.sectionTitle}>Música</Text>
              <Text style={styles.sectionDescription}>
                Añade una pista de audio
              </Text>
            </View>

            <TouchableOpacity
              style={styles.addButton}
              onPress={() => setShowMusicOptions((value) => !value)}
              disabled={isDisabled}
            >
              <Text style={styles.addButtonText}>
                {showMusicOptions ? 'Cerrar' : 'Agregar'}
              </Text>
            </TouchableOpacity>
          </View>

          {settings.musicEnabled && settings.musicUri ? (
            <View style={styles.musicSelected}>
              <View style={styles.musicSelectedIcon}>
                <Music size={18} color={COLORS.text} />
              </View>

              <View style={styles.musicSelectedInfo}>
                <Text style={styles.musicSelectedTitle}>
                  Pista seleccionada
                </Text>
                <Text style={styles.musicSelectedSubtitle}>
                  Audio listo para procesar
                </Text>
              </View>

              <TouchableOpacity onPress={handleRemoveMusic}>
                <Text style={styles.removeText}>Quitar</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.emptyMusic}>
              <Music size={20} color={COLORS.muted} />
              <Text style={styles.emptyMusicText}>
                No has agregado música
              </Text>
            </View>
          )}

          {showMusicOptions && (
            <View style={styles.musicOptions}>
              <Text style={styles.musicNotice}>
                Para activar esta función se necesita seleccionar un archivo
                de audio del dispositivo.
              </Text>

              <TouchableOpacity
                style={styles.musicAction}
                onPress={handleSelectMusic}
              >
                <Text style={styles.musicActionText}>
                  Selección de música
                </Text>
                <ChevronRight size={16} color={COLORS.secondary} />
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.switchRow}>
            <View style={styles.switchTextContainer}>
              <Volume2 size={16} color={COLORS.secondary} />
              <Text style={styles.switchLabel}>Audio original</Text>
            </View>

            <Switch
              value={settings.originalAudioEnabled}
              onValueChange={handleToggleOriginalAudio}
              disabled={isDisabled}
              trackColor={{
                false: COLORS.border,
                true: COLORS.primaryDark,
              }}
              thumbColor={COLORS.surface}
            />
          </View>
        </View>

        {/* TEXT */}
        <View style={styles.section}>
          <TouchableOpacity
            style={styles.sectionHeader}
            onPress={() => setShowTextOptions((value) => !value)}
          >
            <View style={styles.sectionIcon}>
              <Type size={18} color={COLORS.text} />
            </View>

            <View style={styles.sectionHeading}>
              <Text style={styles.sectionTitle}>Texto personalizado</Text>
              <Text style={styles.sectionDescription}>
                Agrega un mensaje a tu video
              </Text>
            </View>

            <ChevronRight
              size={18}
              color={COLORS.muted}
              style={{
                transform: [
                  { rotate: showTextOptions ? '90deg' : '0deg' },
                ],
              }}
            />
          </TouchableOpacity>

          {showTextOptions && (
            <View style={styles.textEditor}>
              <TextInput
                style={styles.textInput}
                placeholder="Escribe tu mensaje..."
                placeholderTextColor={COLORS.muted}
                value={settings.text ?? ''}
                onChangeText={handleTextChange}
                maxLength={80}
                editable={!isDisabled}
              />

              <Text style={styles.characterCount}>
                {(settings.text ?? '').length}/80 caracteres
              </Text>

              <Text style={styles.textPreviewLabel}>
                Vista previa del texto
              </Text>

              <View style={styles.textPreview}>
                <Text style={styles.textPreviewValue}>
                  {settings.text || 'No has agregado texto.'}
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* WATERMARK */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <FlipHorizontal size={18} color={COLORS.text} />
            </View>

            <View style={styles.sectionHeading}>
              <Text style={styles.sectionTitle}>Marca de agua</Text>
              <Text style={styles.sectionDescription}>
                Identidad visual de Booth360
              </Text>
            </View>

            <Switch
              value={settings.watermarkEnabled}
              onValueChange={handleToggleWatermark}
              disabled={isDisabled}
              trackColor={{
                false: COLORS.border,
                true: COLORS.primaryDark,
              }}
              thumbColor={COLORS.surface}
            />
          </View>

          {settings.watermarkEnabled && (
            <View style={styles.watermarkPreview}>
              <View style={styles.watermarkPreviewLogo}>
                <Zap size={17} color={COLORS.text} fill={COLORS.primary} />
              </View>

              <View style={styles.watermarkPreviewInfo}>
                <Text style={styles.watermarkPreviewTitle}>BOOTH360</Text>
                <Text style={styles.watermarkPreviewDescription}>
                  360° Event Video Experience
                </Text>
              </View>

              <View style={styles.enabledBadge}>
                <Text style={styles.enabledBadgeText}>ACTIVA</Text>
              </View>
            </View>
          )}
        </View>

        {/* PROCESSING PROGRESS */}
        {isBusy && (
          <View style={styles.processingCard}>
            <View style={styles.processingHeader}>
              <ActivityIndicator color={COLORS.primaryDark} />

              <View style={styles.processingInfo}>
                <Text style={styles.processingTitle}>
                  {editor.isProcessing
                    ? 'Procesando video...'
                    : 'Guardando video...'}
                </Text>

                <Text style={styles.processingDescription}>
                  {editor.progress?.message ||
                    'Preparando exportación'}
                </Text>
              </View>

              <Text style={styles.processingPercentage}>
                {Math.round(editor.progress?.progress ?? 0)}%
              </Text>
            </View>

            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${Math.max(
                      0,
                      Math.min(100, editor.progress?.progress ?? 0),
                    )}%`,
                  },
                ]}
              />
            </View>

            {editor.isProcessing && (
              <TouchableOpacity
                style={styles.cancelProcessingButton}
                onPress={() => void handleCancelProcessing()}
                disabled={editor.isCancelling}
              >
                <Text style={styles.cancelProcessingText}>
                  {editor.isCancelling
                    ? 'Cancelando...'
                    : 'Cancelar procesamiento'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* INITIALIZATION */}
        {editor.isInitializing && (
          <View style={styles.initializingCard}>
            <ActivityIndicator color={COLORS.primaryDark} />
            <Text style={styles.initializingText}>
              Preparando herramientas de edición...
            </Text>
          </View>
        )}

        {/* ERROR */}
        {editor.error && (
          <View style={styles.errorCard}>
            <Text style={styles.errorTitle}>
              No se pudo completar la operación
            </Text>

            <Text style={styles.errorDescription}>
              {editor.error}
            </Text>

            <TouchableOpacity onPress={editor.clearError}>
              <Text style={styles.errorAction}>Cerrar mensaje</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* EXPORT BUTTON */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={[
            styles.exportButton,
            isDisabled && styles.exportButtonDisabled,
          ]}
          onPress={() => void handleExport()}
          disabled={isDisabled}
          accessibilityRole="button"
        >
          {isDisabled ? (
            <ActivityIndicator color={COLORS.text} />
          ) : (
            <>
              <VideoIcon size={19} color={COLORS.text} />
              <Text style={styles.exportButtonText}>
                Procesar y exportar
              </Text>
              <ChevronRight size={18} color={COLORS.text} />
            </>
          )}
        </TouchableOpacity>

        <Text style={styles.exportDisclaimer}>
          El video original se conservará sin modificaciones.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 15,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  headerTitleContainer: {
    flex: 1,
    marginLeft: 12,
  },

  headerTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '900',
  },

  headerSubtitle: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 3,
  },

  resetButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },

  scrollView: {
    flex: 1,
  },

  scrollContent: {
    paddingTop: 17,
    paddingBottom: 20,
  },

  previewContainer: {
    marginHorizontal: 17,
    padding: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
  },

  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 11,
  },

  previewLabelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },

  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.success,
  },

  previewLabel: {
    color: COLORS.secondary,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
  },

  previewFormat: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: COLORS.elevated,
  },

  previewFormatText: {
    color: COLORS.secondary,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.5,
  },

  videoFrame: {
    width: '100%',
    aspectRatio: 9 / 16,
    maxHeight: 390,
    alignSelf: 'center',
    overflow: 'hidden',
    borderRadius: 10,
    backgroundColor: '#171A15',
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },

  video: {
    width: '100%',
    height: '100%',
  },

  filterOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },

  filterWarm: {
    backgroundColor: 'rgba(255, 153, 51, 0.15)',
  },

  filterCool: {
    backgroundColor: 'rgba(65, 145, 255, 0.16)',
  },

  filterVintage: {
    backgroundColor: 'rgba(180, 130, 70, 0.23)',
  },

  filterMono: {
    backgroundColor: 'rgba(30, 30, 30, 0.30)',
  },

  filterBright: {
    backgroundColor: 'rgba(255, 255, 190, 0.13)',
  },

  previewTextContainer: {
    position: 'absolute',
    top: '42%',
    left: 15,
    right: 15,
    alignItems: 'center',
  },

  previewText: {
    color: COLORS.surface,
    fontSize: 21,
    fontWeight: '900',
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 1, height: 2 },
    textShadowRadius: 5,
  },

  watermarkContainer: {
    position: 'absolute',
    right: 13,
    bottom: 14,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 5,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },

  watermarkText: {
    color: COLORS.surface,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1,
  },

  playButton: {
    position: 'absolute',
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.surface,
  },

  pauseIcon: {
    flexDirection: 'row',
    gap: 5,
  },

  pauseBar: {
    width: 5,
    height: 18,
    borderRadius: 2,
    backgroundColor: COLORS.text,
  },

  previewFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 13,
  },

  previewFooterItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },

  previewFooterText: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: '700',
  },

  section: {
    marginHorizontal: 17,
    marginTop: 17,
    padding: 15,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 15,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },

  sectionIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
  },

  sectionHeading: {
    flex: 1,
    marginLeft: 10,
  },

  sectionTitle: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '900',
  },

  sectionDescription: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 3,
  },

  valueBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: COLORS.elevated,
    borderRadius: 7,
  },

  valueBadgeText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '900',
  },

  optionsRow: {
    flexDirection: 'row',
    gap: 8,
  },

  speedOption: {
    flex: 1,
    minHeight: 41,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 9,
    backgroundColor: COLORS.surfaceLight,
  },

  speedOptionActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.text,
    borderWidth: 1.5,
  },

  speedOptionText: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '800',
  },

  speedOptionTextActive: {
    color: COLORS.text,
    fontWeight: '900',
  },

  modeList: {
    gap: 8,
  },

  modeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceLight,
  },

  modeOptionActive: {
    borderColor: COLORS.text,
    backgroundColor: '#F1F8E7',
  },

  modeOptionContent: {
    flex: 1,
  },

  modeOptionTitle: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
  },

  modeOptionTitleActive: {
    fontWeight: '900',
  },

  modeOptionDescription: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 4,
  },

  selectedCheck: {
    width: 25,
    height: 25,
    borderRadius: 8,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  filterGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },

  filterOption: {
    width: '31%',
    flexGrow: 1,
    minWidth: 82,
    alignItems: 'center',
    padding: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceLight,
    position: 'relative',
  },

  filterOptionActive: {
    borderColor: COLORS.text,
    backgroundColor: '#F1F8E7',
  },

  filterPreview: {
    width: '100%',
    height: 55,
    borderRadius: 7,
    backgroundColor: COLORS.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },

  filterPreview0: {
    backgroundColor: '#E9EDE4',
  },

  filterPreview1: {
    backgroundColor: '#F3D8B9',
  },

  filterPreview2: {
    backgroundColor: '#C9DFF0',
  },

  filterPreview3: {
    backgroundColor: '#D9C5A5',
  },

  filterPreview4: {
    backgroundColor: '#C9C9C9',
  },

  filterPreview5: {
    backgroundColor: '#F2EFBF',
  },

  filterLabel: {
    color: COLORS.secondary,
    fontSize: 10,
    fontWeight: '800',
    marginTop: 8,
  },

  filterLabelActive: {
    color: COLORS.text,
    fontWeight: '900',
  },

  filterDescription: {
    color: COLORS.muted,
    fontSize: 8,
    marginTop: 3,
    textAlign: 'center',
  },

  filterCheck: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 19,
    height: 19,
    borderRadius: 6,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  addButton: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 7,
    backgroundColor: COLORS.primary,
  },

  addButtonText: {
    color: COLORS.text,
    fontSize: 10,
    fontWeight: '900',
  },

  emptyMusic: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 13,
    borderRadius: 9,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceLight,
  },

  emptyMusicText: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: '600',
  },

  musicSelected: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  musicSelectedIcon: {
    width: 35,
    height: 35,
    borderRadius: 9,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },

  musicSelectedInfo: {
    flex: 1,
    marginLeft: 10,
  },

  musicSelectedTitle: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '900',
  },

  musicSelectedSubtitle: {
    color: COLORS.muted,
    fontSize: 9,
    marginTop: 3,
  },

  removeText: {
    color: COLORS.error,
    fontSize: 10,
    fontWeight: '900',
  },

  musicOptions: {
    marginTop: 10,
    padding: 12,
    borderRadius: 9,
    backgroundColor: COLORS.surfaceLight,
  },

  musicNotice: {
    color: COLORS.secondary,
    fontSize: 10,
    lineHeight: 16,
  },

  musicAction: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },

  musicActionText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '800',
  },

  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 13,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },

  switchTextContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  switchLabel: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '700',
  },

  textEditor: {
    marginTop: 3,
  },

  textInput: {
    minHeight: 46,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceLight,
    color: COLORS.text,
    fontSize: 12,
  },

  characterCount: {
    color: COLORS.muted,
    fontSize: 9,
    textAlign: 'right',
    marginTop: 6,
  },

  textPreviewLabel: {
    color: COLORS.secondary,
    fontSize: 10,
    fontWeight: '800',
    marginTop: 14,
    marginBottom: 7,
  },

  textPreview: {
    minHeight: 48,
    padding: 12,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#252820',
  },

  textPreviewValue: {
    color: COLORS.surface,
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'center',
  },

  watermarkPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 11,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  watermarkPreviewLogo: {
    width: 35,
    height: 35,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
  },

  watermarkPreviewInfo: {
    flex: 1,
    marginLeft: 10,
  },

  watermarkPreviewTitle: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
  },

  watermarkPreviewDescription: {
    color: COLORS.muted,
    fontSize: 9,
    marginTop: 3,
  },

  enabledBadge: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 5,
    backgroundColor: '#E4F4D0',
  },

  enabledBadgeText: {
    color: COLORS.success,
    fontSize: 8,
    fontWeight: '900',
  },

  processingCard: {
    marginHorizontal: 17,
    marginTop: 17,
    padding: 15,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  processingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },

  processingInfo: {
    flex: 1,
  },

  processingTitle: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '900',
  },

  processingDescription: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 4,
  },

  processingPercentage: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '900',
  },

  progressTrack: {
    height: 8,
    marginTop: 15,
    borderRadius: 5,
    overflow: 'hidden',
    backgroundColor: COLORS.elevated,
  },

  progressFill: {
    height: '100%',
    borderRadius: 5,
    backgroundColor: COLORS.primaryDark,
  },

  cancelProcessingButton: {
    alignSelf: 'flex-end',
    paddingVertical: 10,
    marginTop: 5,
  },

  cancelProcessingText: {
    color: COLORS.error,
    fontSize: 11,
    fontWeight: '800',
  },

  initializingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 17,
    marginTop: 15,
    padding: 14,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  initializingText: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '700',
  },

  errorCard: {
    marginHorizontal: 17,
    marginTop: 15,
    padding: 15,
    borderRadius: 12,
    backgroundColor: '#FFF0F1',
    borderWidth: 1,
    borderColor: '#F2C9CE',
  },

  errorTitle: {
    color: COLORS.error,
    fontSize: 12,
    fontWeight: '900',
  },

  errorDescription: {
    color: COLORS.secondary,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 5,
  },

  errorAction: {
    color: COLORS.error,
    fontSize: 11,
    fontWeight: '900',
    marginTop: 10,
  },

  bottomSpacer: {
    height: 12,
  },

  bottomBar: {
    paddingHorizontal: 17,
    paddingTop: 12,
    paddingBottom: 15,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },

  exportButton: {
    minHeight: 51,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: COLORS.text,
    backgroundColor: COLORS.primary,
  },

  exportButtonDisabled: {
    opacity: 0.55,
  },

  exportButtonText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '900',
  },

  exportDisclaimer: {
    color: COLORS.muted,
    fontSize: 9,
    textAlign: 'center',
    marginTop: 8,
  },
});