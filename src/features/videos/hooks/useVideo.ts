
import { useCallback, useEffect, useRef, useState } from 'react';

import { VideoService } from '../services/video.service';

import type {
    UpdateVideoInput,
    Video,
} from '../types/video.types';

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface UseVideoOptions {
  videoId?: string;
  autoLoad?: boolean;
}

export interface UseVideoState {
  video: Video | null;
  isLoading: boolean;
  isUpdating: boolean;
  isDeleting: boolean;
  isRestoring: boolean;
  error: string | null;
  isFavorite: boolean;
  isDeleted: boolean;
}

export interface UseVideoReturn extends UseVideoState {
  loadVideo: (id?: string) => Promise<void>;
  refreshVideo: () => Promise<void>;

  updateVideo: (input: UpdateVideoInput) => Promise<boolean>;

  toggleFavorite: () => Promise<boolean>;

  deleteVideo: () => Promise<boolean>;
  restoreVideo: () => Promise<boolean>;

  clearVideo: () => void;
  clearError: () => void;
}

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return 'Ocurrió un error al administrar el video.';
}

// -----------------------------------------------------------------------------
// Hook
// -----------------------------------------------------------------------------

export function useVideo(
  options: UseVideoOptions = {},
): UseVideoReturn {
  const {
    videoId,
    autoLoad = true,
  } = options;

  const mountedRef = useRef(true);
  const requestIdRef = useRef(0);
  const currentVideoIdRef = useRef(videoId);

  const [video, setVideo] = useState<Video | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);

  const [error, setError] = useState<string | null>(null);

  // ---------------------------------------------------------------------------
  // Load video
  // ---------------------------------------------------------------------------

  const loadVideo = useCallback(
    async (id?: string): Promise<void> => {
      const targetId = id ?? currentVideoIdRef.current;

      if (!targetId) {
        setVideo(null);
        setError('No se proporcionó el identificador del video.');
        return;
      }

      currentVideoIdRef.current = targetId;

      const requestId = ++requestIdRef.current;

      setIsLoading(true);
      setError(null);

      try {
        const result = await VideoService.getVideoById(targetId);

        if (
          !mountedRef.current ||
          requestId !== requestIdRef.current
        ) {
          return;
        }

        if (!result) {
          setVideo(null);
          setError('No se encontró el video solicitado.');
          return;
        }

        setVideo(result);
      } catch (err) {
        if (
          mountedRef.current &&
          requestId === requestIdRef.current
        ) {
          setVideo(null);
          setError(getErrorMessage(err));
        }
      } finally {
        if (
          mountedRef.current &&
          requestId === requestIdRef.current
        ) {
          setIsLoading(false);
        }
      }
    },
    [],
  );

  // ---------------------------------------------------------------------------
  // Refresh video
  // ---------------------------------------------------------------------------

  const refreshVideo = useCallback(async (): Promise<void> => {
    const currentId = currentVideoIdRef.current;

    if (!currentId) {
      return;
    }

    await loadVideo(currentId);
  }, [loadVideo]);

  // ---------------------------------------------------------------------------
  // Update video
  // ---------------------------------------------------------------------------

  const updateVideo = useCallback(
    async (input: UpdateVideoInput): Promise<boolean> => {
      const currentId = currentVideoIdRef.current;

      if (!currentId) {
        setError('No hay un video seleccionado.');
        return false;
      }

      setIsUpdating(true);
      setError(null);

      try {
        await VideoService.updateVideo(currentId, input);

        if (!mountedRef.current) {
          return true;
        }

        await loadVideo(currentId);

        return true;
      } catch (err) {
        if (mountedRef.current) {
          setError(getErrorMessage(err));
        }

        return false;
      } finally {
        if (mountedRef.current) {
          setIsUpdating(false);
        }
      }
    },
    [loadVideo],
  );

  // ---------------------------------------------------------------------------
  // Toggle favorite
  // ---------------------------------------------------------------------------

  const toggleFavorite = useCallback(async (): Promise<boolean> => {
    const currentId = currentVideoIdRef.current;

    if (!currentId) {
      setError('No hay un video seleccionado.');
      return false;
    }

    setError(null);

    try {
      await VideoService.toggleFavorite(currentId);

      if (!mountedRef.current) {
        return true;
      }

      await loadVideo(currentId);

      return true;
    } catch (err) {
      if (mountedRef.current) {
        setError(getErrorMessage(err));
      }

      return false;
    }
  }, [loadVideo]);

  // ---------------------------------------------------------------------------
  // Delete video
  // ---------------------------------------------------------------------------

  const deleteVideo = useCallback(async (): Promise<boolean> => {
    const currentId = currentVideoIdRef.current;

    if (!currentId) {
      setError('No hay un video seleccionado.');
      return false;
    }

    setIsDeleting(true);
    setError(null);

    try {
      await VideoService.softDeleteVideo(currentId);

      if (!mountedRef.current) {
        return true;
      }

      await loadVideo(currentId);

      return true;
    } catch (err) {
      if (mountedRef.current) {
        setError(getErrorMessage(err));
      }

      return false;
    } finally {
      if (mountedRef.current) {
        setIsDeleting(false);
      }
    }
  }, [loadVideo]);

  // ---------------------------------------------------------------------------
  // Restore video
  // ---------------------------------------------------------------------------

  const restoreVideo = useCallback(async (): Promise<boolean> => {
    const currentId = currentVideoIdRef.current;

    if (!currentId) {
      setError('No hay un video seleccionado.');
      return false;
    }

    setIsRestoring(true);
    setError(null);

    try {
      await VideoService.restoreVideo(currentId);

      if (!mountedRef.current) {
        return true;
      }

      await loadVideo(currentId);

      return true;
    } catch (err) {
      if (mountedRef.current) {
        setError(getErrorMessage(err));
      }

      return false;
    } finally {
      if (mountedRef.current) {
        setIsRestoring(false);
      }
    }
  }, [loadVideo]);

  // ---------------------------------------------------------------------------
  // Clear video
  // ---------------------------------------------------------------------------

  const clearVideo = useCallback((): void => {
    requestIdRef.current += 1;
    currentVideoIdRef.current = undefined;

    setVideo(null);
    setError(null);
    setIsLoading(false);
  }, []);

  // ---------------------------------------------------------------------------
  // Clear error
  // ---------------------------------------------------------------------------

  const clearError = useCallback((): void => {
    setError(null);
  }, []);

  // ---------------------------------------------------------------------------
  // Effects
  // ---------------------------------------------------------------------------

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      requestIdRef.current += 1;
    };
  }, []);

  useEffect(() => {
    currentVideoIdRef.current = videoId;

    if (autoLoad && videoId) {
      void loadVideo(videoId);
    } else if (!videoId) {
      setVideo(null);
      setError(null);
    }
  }, [videoId, autoLoad, loadVideo]);

  // ---------------------------------------------------------------------------
  // Derived state
  // ---------------------------------------------------------------------------

  const isFavorite = video?.isFavorite ?? false;
  const isDeleted = video?.isDeleted ?? false;

  // ---------------------------------------------------------------------------
  // Return
  // ---------------------------------------------------------------------------

  return {
    video,

    isLoading,
    isUpdating,
    isDeleting,
    isRestoring,

    error,

    isFavorite,
    isDeleted,

    loadVideo,
    refreshVideo,

    updateVideo,
    toggleFavorite,

    deleteVideo,
    restoreVideo,

    clearVideo,
    clearError,
  };
}

export default useVideo;
