
import {
    memo,
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';

import {
    ActivityIndicator,
    Pressable,
    StyleSheet,
    Text,
    View,
    type LayoutChangeEvent,
} from 'react-native';

import {
    VideoView,
    useVideoPlayer,
} from 'expo-video';

import {
    FastForward,
    Maximize,
    Pause,
    Play,
    Repeat,
    Rewind,
    Volume2,
    VolumeX,
} from 'lucide-react-native';

import type { Video } from '../types/video.types';

// ======================================================
// TYPES
// ======================================================

interface VideoPlayerProps {
  video: Video;
  autoplay?: boolean;
  showControls?: boolean;
  showVideoInfo?: boolean;

  onProgress?: (
    currentTime: number,
    duration: number,
  ) => void;

  onPlaybackChange?: (isPlaying: boolean) => void;

  onError?: (error: Error) => void;
}

// ======================================================
// CONSTANTS
// ======================================================

const COLORS = {
  background: '#171A15',
  surface: '#252A22',
  primary: '#B2E85A',
  white: '#FFFFFF',
  muted: '#A5AA9F',
  error: '#DC536B',
};

const PLAYBACK_RATES = [0.5, 1, 1.5, 2];

// ======================================================
// HELPERS
// ======================================================

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return '00:00';
  }

  const totalSeconds = Math.floor(seconds);

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor(
    (totalSeconds % 3600) / 60,
  );
  const remainingSeconds = totalSeconds % 60;

  const formattedMinutes = String(minutes).padStart(2, '0');
  const formattedSeconds = String(remainingSeconds).padStart(2, '0');

  if (hours > 0) {
    return [
      String(hours).padStart(2, '0'),
      formattedMinutes,
      formattedSeconds,
    ].join(':');
  }

  return `${formattedMinutes}:${formattedSeconds}`;
}

// ======================================================
// COMPONENT
// ======================================================

function VideoPlayer({
  video,
  autoplay = false,
  showControls = true,
  showVideoInfo = true,
  onProgress,
  onPlaybackChange,
  onError,
}: VideoPlayerProps) {
  // --------------------------------------------------
  // SOURCE
  // --------------------------------------------------

  const videoUri = video.localUri || video.uri;

  const source = useMemo(
    () => (videoUri ? { uri: videoUri } : null),
    [videoUri],
  );

  // --------------------------------------------------
  // PLAYER
  // --------------------------------------------------

  const videoViewRef = useRef<VideoView>(null);

  const player = useVideoPlayer(source, (instance) => {
    instance.loop = false;
    instance.timeUpdateEventInterval = 0.25;

    if (autoplay) {
      instance.play();
    }
  });

  // --------------------------------------------------
  // STATE
  // --------------------------------------------------

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isLooping, setIsLooping] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);

  const [progressWidth, setProgressWidth] = useState(0);

  // --------------------------------------------------
  // PLAYER EVENTS
  // --------------------------------------------------

  useEffect(() => {
    const timeSubscription = player.addListener(
      'timeUpdate',
      (event) => {
        const current = event.currentTime;
        const total = player.duration || 0;

        setCurrentTime(current);
        setDuration(total);

        onProgress?.(current, total);
      },
    );

    const playingSubscription = player.addListener(
      'playingChange',
      (event) => {
        setIsPlaying(event.isPlaying);

        onPlaybackChange?.(event.isPlaying);
      },
    );

    const statusSubscription = player.addListener(
      'statusChange',
      (event) => {
        if (event.status === 'readyToPlay') {
          setIsLoading(false);
          setHasError(false);
          setDuration(player.duration || 0);
        }

        if (event.status === 'error') {
          setIsLoading(false);
          setHasError(true);

          onError?.(
            new Error(
              event.error?.message ||
                'No se pudo reproducir el video.',
            ),
          );
        }
      },
    );

    return () => {
      timeSubscription.remove();
      playingSubscription.remove();
      statusSubscription.remove();
    };
  }, [
    player,
    onProgress,
    onPlaybackChange,
    onError,
  ]);

  // --------------------------------------------------
  // PLAY / PAUSE
  // --------------------------------------------------

  const togglePlayback = useCallback(() => {
    if (hasError || !videoUri) return;

    if (player.playing) {
      player.pause();
      return;
    }

    if (
      player.duration > 0 &&
      player.currentTime >= player.duration
    ) {
      player.currentTime = 0;
    }

    player.play();
  }, [player, hasError, videoUri]);

  // --------------------------------------------------
  // SEEK
  // --------------------------------------------------

  const seek = useCallback(
    (seconds: number) => {
      const total = player.duration || duration;

      if (total <= 0) return;

      const nextTime = Math.max(
        0,
        Math.min(player.currentTime + seconds, total),
      );

      player.currentTime = nextTime;

      setCurrentTime(nextTime);
    },
    [player, duration],
  );

  // --------------------------------------------------
  // MUTE
  // --------------------------------------------------

  const toggleMute = useCallback(() => {
    const nextMuted = !isMuted;

    player.muted = nextMuted;

    setIsMuted(nextMuted);
  }, [player, isMuted]);

  // --------------------------------------------------
  // LOOP
  // --------------------------------------------------

  const toggleLoop = useCallback(() => {
    const nextLoop = !isLooping;

    player.loop = nextLoop;

    setIsLooping(nextLoop);
  }, [player, isLooping]);

  // --------------------------------------------------
  // PLAYBACK SPEED
  // --------------------------------------------------

  const changePlaybackRate = useCallback(() => {
    const currentIndex = PLAYBACK_RATES.indexOf(playbackRate);

    const nextIndex =
      (currentIndex + 1) % PLAYBACK_RATES.length;

    const nextRate = PLAYBACK_RATES[nextIndex];

    player.playbackRate = nextRate;

    setPlaybackRate(nextRate);
  }, [player, playbackRate]);

  // --------------------------------------------------
  // PROGRESS BAR
  // --------------------------------------------------

  const handleProgressLayout = useCallback(
    (event: LayoutChangeEvent) => {
      setProgressWidth(event.nativeEvent.layout.width);
    },
    [],
  );

  const handleProgressPress = useCallback(
    (event: {
      nativeEvent: {
        locationX: number;
      };
    }) => {
      if (progressWidth <= 0 || duration <= 0) {
        return;
      }

      const position = Math.max(
        0,
        Math.min(
          event.nativeEvent.locationX / progressWidth,
          1,
        ),
      );

      const nextTime = position * duration;

      player.currentTime = nextTime;

      setCurrentTime(nextTime);
    },
    [player, progressWidth, duration],
  );

  // --------------------------------------------------
  // FULLSCREEN
  // --------------------------------------------------

  const enterFullscreen = useCallback(() => {
    videoViewRef.current?.enterFullscreen();
  }, []);

  // --------------------------------------------------
  // RETRY
  // --------------------------------------------------

  const retryPlayback = useCallback(async () => {
    if (!source) return;

    setHasError(false);
    setIsLoading(true);

    try {
      await player.replaceAsync(source);
      player.play();
    } catch (error) {
      setIsLoading(false);
      setHasError(true);

      onError?.(
        error instanceof Error
          ? error
          : new Error('No se pudo cargar el video.'),
      );
    }
  }, [player, source, onError]);

  // --------------------------------------------------
  // DERIVED VALUES
  // --------------------------------------------------

  const progress =
    duration > 0
      ? Math.min((currentTime / duration) * 100, 100)
      : 0;

  const videoTitle = video.title || 'Video sin título';

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <View style={styles.container}>
      {/* VIDEO */}

      <View style={styles.videoContainer}>
        {videoUri ? (
          <VideoView
            ref={videoViewRef}
            player={player}
            style={styles.video}
            contentFit="contain"
            nativeControls={false}
            allowsPictureInPicture
          />
        ) : (
          <View style={styles.placeholder}>
            <Text style={styles.placeholderText}>
              No hay un archivo de video disponible.
            </Text>
          </View>
        )}

        {/* LOADING */}

        {isLoading && videoUri && !hasError && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator
              size="large"
              color={COLORS.primary}
            />

            <Text style={styles.loadingText}>
              Cargando video...
            </Text>
          </View>
        )}

        {/* ERROR */}

        {hasError && (
          <View style={styles.errorOverlay}>
            <Text style={styles.errorText}>
              No se pudo reproducir este video.
            </Text>

            <Pressable
              style={styles.retryButton}
              onPress={retryPlayback}
            >
              <Text style={styles.retryButtonText}>
                Intentar nuevamente
              </Text>
            </Pressable>
          </View>
        )}

        {/* CENTER PLAY BUTTON */}

        {showControls &&
          !isLoading &&
          !hasError &&
          videoUri && (
            <Pressable
              style={styles.centerPlayButton}
              onPress={togglePlayback}
              accessibilityRole="button"
              accessibilityLabel={
                isPlaying ? 'Pausar video' : 'Reproducir video'
              }
            >
              {isPlaying ? (
                <Pause
                  size={30}
                  color={COLORS.background}
                  fill={COLORS.background}
                />
              ) : (
                <Play
                  size={30}
                  color={COLORS.background}
                  fill={COLORS.background}
                />
              )}
            </Pressable>
          )}
      </View>

      {/* PLAYER CONTROLS */}

      {showControls && videoUri && (
        <View style={styles.controls}>
          {/* VIDEO INFORMATION */}

          {showVideoInfo && (
            <View style={styles.videoInfo}>
              <Text
                style={styles.videoTitle}
                numberOfLines={1}
              >
                {videoTitle}
              </Text>

              <Text style={styles.videoDuration}>
                {formatTime(currentTime)} / {formatTime(duration)}
              </Text>
            </View>
          )}

          {/* PROGRESS */}

          <Pressable
            style={styles.progressTrack}
            onLayout={handleProgressLayout}
            onPress={handleProgressPress}
            accessibilityRole="adjustable"
            accessibilityLabel="Progreso del video"
          >
            <View
              style={[
                styles.progressFill,
                { width: `${progress}%` },
              ]}
            />

            <View
              style={[
                styles.progressThumb,
                { left: `${progress}%` },
              ]}
            />
          </Pressable>

          {/* CONTROL BUTTONS */}

          <View style={styles.controlRow}>
            {/* LEFT CONTROLS */}

            <View style={styles.leftControls}>
              <Pressable
                style={styles.controlButton}
                onPress={() => seek(-10)}
                accessibilityLabel="Retroceder diez segundos"
              >
                <Rewind
                  size={19}
                  color={COLORS.white}
                />

                <Text style={styles.smallControlText}>
                  10
                </Text>
              </Pressable>

              <Pressable
                style={styles.playButton}
                onPress={togglePlayback}
                accessibilityLabel={
                  isPlaying ? 'Pausar' : 'Reproducir'
                }
              >
                {isPlaying ? (
                  <Pause
                    size={21}
                    color={COLORS.background}
                    fill={COLORS.background}
                  />
                ) : (
                  <Play
                    size={21}
                    color={COLORS.background}
                    fill={COLORS.background}
                  />
                )}
              </Pressable>

              <Pressable
                style={styles.controlButton}
                onPress={() => seek(10)}
                accessibilityLabel="Avanzar diez segundos"
              >
                <FastForward
                  size={19}
                  color={COLORS.white}
                />

                <Text style={styles.smallControlText}>
                  10
                </Text>
              </Pressable>
            </View>

            {/* RIGHT CONTROLS */}

            <View style={styles.rightControls}>
              {/* MUTE */}

              <Pressable
                style={styles.controlButton}
                onPress={toggleMute}
                accessibilityLabel={
                  isMuted ? 'Activar sonido' : 'Silenciar'
                }
              >
                {isMuted ? (
                  <VolumeX
                    size={20}
                    color={COLORS.white}
                  />
                ) : (
                  <Volume2
                    size={20}
                    color={COLORS.white}
                  />
                )}
              </Pressable>

              {/* SPEED */}

              <Pressable
                style={styles.speedButton}
                onPress={changePlaybackRate}
                accessibilityLabel={`Velocidad ${playbackRate}x`}
              >
                <Text style={styles.speedText}>
                  {playbackRate}x
                </Text>
              </Pressable>

              {/* LOOP */}

              <Pressable
                style={[
                  styles.controlButton,
                  isLooping && styles.activeControl,
                ]}
                onPress={toggleLoop}
                accessibilityLabel={
                  isLooping
                    ? 'Desactivar repetición'
                    : 'Activar repetición'
                }
              >
                <Repeat
                  size={20}
                  color={
                    isLooping
                      ? COLORS.primary
                      : COLORS.white
                  }
                />
              </Pressable>

              {/* FULLSCREEN */}

              <Pressable
                style={styles.controlButton}
                onPress={enterFullscreen}
                accessibilityLabel="Pantalla completa"
              >
                <Maximize
                  size={20}
                  color={COLORS.white}
                />
              </Pressable>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

// ======================================================
// ABSOLUTE FILL
// ======================================================

const absoluteFill = {
  position: 'absolute' as const,
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
};

// ======================================================
// STYLES
// ======================================================

const styles = StyleSheet.create({
  container: {
    width: '100%',
    overflow: 'hidden',
    backgroundColor: COLORS.background,
    borderRadius: 12,
  },

  videoContainer: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: '#080A07',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },

  video: {
    width: '100%',
    height: '100%',
  },

  placeholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },

  placeholderText: {
    color: COLORS.muted,
    fontSize: 13,
    textAlign: 'center',
  },

  loadingOverlay: {
    ...absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },

  loadingText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '600',
  },

  errorOverlay: {
    ...absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.88)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    gap: 14,
  },

  errorText: {
    color: COLORS.white,
    fontSize: 13,
    textAlign: 'center',
  },

  retryButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 8,
  },

  retryButtonText: {
    color: COLORS.background,
    fontSize: 12,
    fontWeight: '800',
  },

  centerPlayButton: {
    position: 'absolute',
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },

  controls: {
    paddingHorizontal: 14,
    paddingTop: 13,
    paddingBottom: 12,
    gap: 12,
  },

  videoInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },

  videoTitle: {
    flex: 1,
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },

  videoDuration: {
    color: COLORS.muted,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },

  progressTrack: {
    height: 5,
    borderRadius: 5,
    backgroundColor: '#454A40',
    justifyContent: 'center',
  },

  progressFill: {
    height: 5,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
  },

  progressThumb: {
    position: 'absolute',
    width: 11,
    height: 11,
    borderRadius: 6,
    marginLeft: -5,
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: COLORS.primary,
  },

  controlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  leftControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },

  rightControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  controlButton: {
    minWidth: 30,
    minHeight: 34,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },

  smallControlText: {
    position: 'absolute',
    color: COLORS.white,
    fontSize: 8,
    fontWeight: '800',
    bottom: 1,
  },

  playButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },

  speedButton: {
    minWidth: 42,
    height: 30,
    borderRadius: 7,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 7,
  },

  speedText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '800',
  },

  activeControl: {
    backgroundColor: 'rgba(178,232,90,0.12)',
    borderRadius: 7,
  },
});

export default memo(VideoPlayer);
