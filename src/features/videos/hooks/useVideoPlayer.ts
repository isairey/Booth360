
import {
    useCallback,
    useEffect,
    useMemo,
    useState,
} from 'react';

import {
    useVideoPlayer as useExpoVideoPlayer,
} from 'expo-video';

import type {
    VideoPlayer as ExpoVideoPlayer,
    VideoSource,
} from 'expo-video';

import type { Video } from '../types/video.types';

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface UseVideoPlayerOptions {
  video?: Video | null;
  source?: string | null;

  autoPlay?: boolean;
  isLooping?: boolean;
  isMuted?: boolean;

  volume?: number;
  playbackRate?: number;

  onPlaybackStart?: () => void;
  onPlaybackPause?: () => void;
  onPlaybackEnd?: () => void;
  onPlaybackError?: (error: string) => void;
  onProgress?: (currentTime: number, duration: number) => void;
}

export interface UseVideoPlayerState {
  currentTime: number;
  duration: number;
  progress: number;

  isPlaying: boolean;
  isLoading: boolean;
  isReady: boolean;
  isMuted: boolean;
  isLooping: boolean;

  volume: number;
  playbackRate: number;

  error: string | null;
}

export interface UseVideoPlayerReturn extends UseVideoPlayerState {
  player: ExpoVideoPlayer;

  play: () => void;
  pause: () => void;
  togglePlayback: () => void;
  replay: () => void;

  seekTo: (seconds: number) => void;
  seekForward: (seconds?: number) => void;
  seekBackward: (seconds?: number) => void;

  setMuted: (muted: boolean) => void;
  toggleMute: () => void;

  setVolume: (volume: number) => void;

  setPlaybackRate: (rate: number) => void;

  setLooping: (looping: boolean) => void;
  toggleLooping: () => void;

  reset: () => void;
}

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------

const DEFAULT_VOLUME = 1;
const DEFAULT_PLAYBACK_RATE = 1;

const DEFAULT_SEEK_INTERVAL = 10;

const MIN_VOLUME = 0;
const MAX_VOLUME = 1;

const MIN_PLAYBACK_RATE = 0.25;
const MAX_PLAYBACK_RATE = 2;

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

function clamp(
  value: number,
  min: number,
  max: number,
): number {
  return Math.min(Math.max(value, min), max);
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return 'No fue posible reproducir el video.';
}

// -----------------------------------------------------------------------------
// Hook
// -----------------------------------------------------------------------------

export function useVideoPlayer(
  options: UseVideoPlayerOptions = {},
): UseVideoPlayerReturn {
  const {
    video,
    source: customSource,

    autoPlay = false,
    isLooping = false,
    isMuted = false,

    volume: initialVolume = DEFAULT_VOLUME,
    playbackRate: initialPlaybackRate = DEFAULT_PLAYBACK_RATE,

    onPlaybackStart,
    onPlaybackPause,
    onPlaybackEnd,
    onPlaybackError,
    onProgress,
  } = options;

  // ---------------------------------------------------------------------------
  // Video source
  // ---------------------------------------------------------------------------

  const source = useMemo<VideoSource | null>(() => {
    const uri = customSource || video?.localUri || video?.uri;

    if (!uri) {
      return null;
    }

    return { uri };
  }, [customSource, video?.localUri, video?.uri]);

  // ---------------------------------------------------------------------------
  // Player
  // ---------------------------------------------------------------------------

  const player = useExpoVideoPlayer(source, (instance) => {
    instance.loop = isLooping;
    instance.muted = isMuted;
    instance.volume = clamp(initialVolume, MIN_VOLUME, MAX_VOLUME);
    instance.playbackRate = clamp(
      initialPlaybackRate,
      MIN_PLAYBACK_RATE,
      MAX_PLAYBACK_RATE,
    );
  });

  // ---------------------------------------------------------------------------
  // State
  // ---------------------------------------------------------------------------

  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isReady, setIsReady] = useState(false);

  const [muted, setMutedState] = useState(isMuted);
  const [looping, setLoopingState] = useState(isLooping);

  const [volumeState, setVolumeState] = useState(
    clamp(initialVolume, MIN_VOLUME, MAX_VOLUME),
  );

  const [playbackRateState, setPlaybackRateState] = useState(
    clamp(
      initialPlaybackRate,
      MIN_PLAYBACK_RATE,
      MAX_PLAYBACK_RATE,
    ),
  );

  const [error, setError] = useState<string | null>(null);

  // ---------------------------------------------------------------------------
  // Playback
  // ---------------------------------------------------------------------------

  const play = useCallback((): void => {
    if (!source) {
      setError('No hay un video disponible para reproducir.');
      return;
    }

    try {
      setError(null);
      player.play();
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);
      onPlaybackError?.(message);
    }
  }, [player, source, onPlaybackError]);

  const pause = useCallback((): void => {
    try {
      player.pause();
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);
      onPlaybackError?.(message);
    }
  }, [player, onPlaybackError]);

  const togglePlayback = useCallback((): void => {
    if (isPlaying) {
      pause();
    } else {
      play();
    }
  }, [isPlaying, play, pause]);

  const replay = useCallback((): void => {
    try {
      player.currentTime = 0;
      setCurrentTime(0);
      setError(null);
      player.play();
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);
      onPlaybackError?.(message);
    }
  }, [player, onPlaybackError]);

  // ---------------------------------------------------------------------------
  // Seeking
  // ---------------------------------------------------------------------------

  const seekTo = useCallback(
    (seconds: number): void => {
      if (!Number.isFinite(seconds)) {
        return;
      }

      const nextTime = clamp(seconds, 0, duration || 0);

      try {
        player.currentTime = nextTime;
        setCurrentTime(nextTime);
      } catch (err) {
        const message = getErrorMessage(err);
        setError(message);
        onPlaybackError?.(message);
      }
    },
    [player, duration, onPlaybackError],
  );

  const seekForward = useCallback(
    (seconds: number = DEFAULT_SEEK_INTERVAL): void => {
      seekTo(currentTime + Math.max(0, seconds));
    },
    [currentTime, seekTo],
  );

  const seekBackward = useCallback(
    (seconds: number = DEFAULT_SEEK_INTERVAL): void => {
      seekTo(currentTime - Math.max(0, seconds));
    },
    [currentTime, seekTo],
  );

  // ---------------------------------------------------------------------------
  // Mute
  // ---------------------------------------------------------------------------

  const setMuted = useCallback(
    (value: boolean): void => {
      player.muted = value;
      setMutedState(value);
    },
    [player],
  );

  const toggleMute = useCallback((): void => {
    setMuted(!muted);
  }, [muted, setMuted]);

  // ---------------------------------------------------------------------------
  // Volume
  // ---------------------------------------------------------------------------

  const setVolume = useCallback(
    (value: number): void => {
      const nextVolume = clamp(value, MIN_VOLUME, MAX_VOLUME);

      player.volume = nextVolume;
      setVolumeState(nextVolume);
    },
    [player],
  );

  // ---------------------------------------------------------------------------
  // Playback rate
  // ---------------------------------------------------------------------------

  const setPlaybackRate = useCallback(
    (rate: number): void => {
      const nextRate = clamp(
        rate,
        MIN_PLAYBACK_RATE,
        MAX_PLAYBACK_RATE,
      );

      player.playbackRate = nextRate;
      setPlaybackRateState(nextRate);
    },
    [player],
  );

  // ---------------------------------------------------------------------------
  // Loop
  // ---------------------------------------------------------------------------

  const setLooping = useCallback(
    (value: boolean): void => {
      player.loop = value;
      setLoopingState(value);
    },
    [player],
  );

  const toggleLooping = useCallback((): void => {
    setLooping(!looping);
  }, [looping, setLooping]);

  // ---------------------------------------------------------------------------
  // Reset
  // ---------------------------------------------------------------------------

  const reset = useCallback((): void => {
    try {
      player.pause();
      player.currentTime = 0;

      setCurrentTime(0);
      setIsPlaying(false);
      setError(null);
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);
      onPlaybackError?.(message);
    }
  }, [player, onPlaybackError]);

  // ---------------------------------------------------------------------------
  // Player events
  // ---------------------------------------------------------------------------

  useEffect(() => {
    const timeSubscription = player.addListener(
      'timeUpdate',
      (event) => {
        const nextTime = event.currentTime;
        const nextDuration = player.duration || 0;

        setCurrentTime(nextTime);
        setDuration(nextDuration);

        onProgress?.(nextTime, nextDuration);
      },
    );

    const playingSubscription = player.addListener(
      'playingChange',
      (event) => {
        setIsPlaying(event.isPlaying);

        if (event.isPlaying) {
          onPlaybackStart?.();
        } else {
          onPlaybackPause?.();
        }
      },
    );

    const statusSubscription = player.addListener(
      'statusChange',
      (event) => {
        if (event.status === 'loading') {
          setIsLoading(true);
          setIsReady(false);
          return;
        }

        if (event.status === 'readyToPlay') {
          setIsLoading(false);
          setIsReady(true);
          setDuration(player.duration || 0);
          setError(null);
          return;
        }

        if (event.status === 'error') {
          const message =
            event.error?.message ||
            'Ocurrió un error durante la reproducción.';

          setIsLoading(false);
          setIsReady(false);
          setError(message);
          onPlaybackError?.(message);
        }
      },
    );

    const endSubscription = player.addListener(
      'playToEnd',
      () => {
        setIsPlaying(false);
        setCurrentTime(player.duration || 0);
        onPlaybackEnd?.();
      },
    );

    return () => {
      timeSubscription.remove();
      playingSubscription.remove();
      statusSubscription.remove();
      endSubscription.remove();
    };
  }, [
    player,
    onPlaybackStart,
    onPlaybackPause,
    onPlaybackEnd,
    onPlaybackError,
    onProgress,
  ]);

  // ---------------------------------------------------------------------------
  // Synchronize player options
  // ---------------------------------------------------------------------------

  useEffect(() => {
    player.loop = isLooping;
    setLoopingState(isLooping);
  }, [player, isLooping]);

  useEffect(() => {
    player.muted = isMuted;
    setMutedState(isMuted);
  }, [player, isMuted]);

  // ---------------------------------------------------------------------------
  // Autoplay
  // ---------------------------------------------------------------------------

  useEffect(() => {
    if (autoPlay && source) {
      player.play();
    }
  }, [player, autoPlay, source]);

  // ---------------------------------------------------------------------------
  // Derived state
  // ---------------------------------------------------------------------------

  const progress = useMemo(() => {
    if (duration <= 0) {
      return 0;
    }

    return clamp((currentTime / duration) * 100, 0, 100);
  }, [currentTime, duration]);

  // ---------------------------------------------------------------------------
  // Return
  // ---------------------------------------------------------------------------

  return {
    player,

    currentTime,
    duration,
    progress,

    isPlaying,
    isLoading,
    isReady,

    isMuted: muted,
    isLooping: looping,

    volume: volumeState,
    playbackRate: playbackRateState,

    error,

    play,
    pause,
    togglePlayback,
    replay,

    seekTo,
    seekForward,
    seekBackward,

    setMuted,
    toggleMute,

    setVolume,

    setPlaybackRate,

    setLooping,
    toggleLooping,

    reset,
  };
}

export default useVideoPlayer;
