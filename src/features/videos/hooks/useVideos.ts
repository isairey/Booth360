
import { useCallback, useEffect, useRef, useState } from 'react';

import { VideoService } from '../services/video.service';

import type {
    UpdateVideoInput,
    Video,
    VideoFilters,
    VideoQueryOptions,
    VideoSort,
} from '../types/video.types';

import {
    DEFAULT_VIDEO_FILTERS,
    DEFAULT_VIDEO_SORT,
} from '../types/video.types';

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface UseVideosOptions {
  autoLoad?: boolean;
  initialFilters?: Partial<VideoFilters>;
  initialSort?: Partial<VideoSort>;
  page?: number;
  limit?: number;
  eventId?: string;
}

export interface UseVideosState {
  videos: Video[];
  isLoading: boolean;
  isRefreshing: boolean;
  isLoadingMore: boolean;
  error: string | null;
  filters: VideoFilters;
  sort: VideoSort;
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
}

export interface UseVideosReturn extends UseVideosState {
  loadVideos: () => Promise<void>;
  refreshVideos: () => Promise<void>;
  loadMore: () => Promise<void>;

  setFilters: (filters: Partial<VideoFilters>) => void;
  resetFilters: () => void;
  setSort: (sort: Partial<VideoSort>) => void;
  setPage: (page: number) => void;

  searchVideos: (query: string) => void;

  getVideoById: (id: string) => Video | undefined;
  updateVideo: (
    id: string,
    input: UpdateVideoInput,
  ) => Promise<Video | null>;

  toggleFavorite: (id: string) => Promise<void>;
  deleteVideo: (id: string) => Promise<void>;
  restoreVideo: (id: string) => Promise<void>;

  clearError: () => void;
}

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return 'Ocurrió un error al administrar los videos.';
}

// -----------------------------------------------------------------------------
// Hook
// -----------------------------------------------------------------------------

export function useVideos(
  options: UseVideosOptions = {},
): UseVideosReturn {
  const {
    autoLoad = true,
    initialFilters,
    initialSort,
    page: initialPage = DEFAULT_PAGE,
    limit = DEFAULT_LIMIT,
    eventId,
  } = options;

  const mountedRef = useRef(true);

  const [videos, setVideos] = useState<Video[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [filters, setFiltersState] = useState<VideoFilters>({
    ...DEFAULT_VIDEO_FILTERS,
    ...initialFilters,
  });

  const [sort, setSortState] = useState<VideoSort>({
    ...DEFAULT_VIDEO_SORT,
    ...initialSort,
  });

  const [page, setPageState] = useState(initialPage);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);

  // ---------------------------------------------------------------------------
  // Load videos
  // ---------------------------------------------------------------------------

  const loadVideos = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setError(null);

    try {
      const queryOptions: VideoQueryOptions = {
  filters: {
    ...filters,
    ...(eventId ? { eventId } : {}),
  },
  sort,
  pagination: {
    page: 1,
    limit,
  },
};

      const result = await VideoService.listVideos(queryOptions);

      if (!mountedRef.current) return;

      setVideos(result.videos);
      setTotal(result.total);
      setPageState(1);
      setHasMore(result.videos.length < result.total);
    } catch (err) {
      if (!mountedRef.current) return;

      setError(getErrorMessage(err));
      setVideos([]);
      setTotal(0);
      setHasMore(false);
    } finally {
      if (mountedRef.current) {
        setIsLoading(false);
      }
    }
  }, [filters, sort, limit, eventId]);

  // ---------------------------------------------------------------------------
  // Refresh
  // ---------------------------------------------------------------------------

  const refreshVideos = useCallback(async (): Promise<void> => {
    setIsRefreshing(true);
    setError(null);

    try {
      const queryOptions: VideoQueryOptions = {
  filters: {
    ...filters,
    ...(eventId ? { eventId } : {}),
  },
  sort,
  pagination: {
    page: 1,
    limit,
  },
};

      const result = await VideoService.listVideos(queryOptions);

      if (!mountedRef.current) return;

      setVideos(result.videos);
      setTotal(result.total);
      setPageState(1);
      setHasMore(result.videos.length < result.total);
    } catch (err) {
      if (mountedRef.current) {
        setError(getErrorMessage(err));
      }
    } finally {
      if (mountedRef.current) {
        setIsRefreshing(false);
      }
    }
  }, [filters, sort, limit, eventId]);

  // ---------------------------------------------------------------------------
  // Load more
  // ---------------------------------------------------------------------------

  const loadMore = useCallback(async (): Promise<void> => {
    if (isLoadingMore || isLoading || !hasMore) {
      return;
    }

    const nextPage = page + 1;

    setIsLoadingMore(true);
    setError(null);

    try {
      const queryOptions: VideoQueryOptions = {
  filters: {
    ...filters,
    ...(eventId ? { eventId } : {}),
  },
  sort,
  pagination: {
    page: nextPage,
    limit,
  },
};

      const result = await VideoService.listVideos(queryOptions);

      if (!mountedRef.current) return;

      setVideos((previous) => {
        const existingIds = new Set(previous.map((video) => video.id));
        const newVideos = result.videos.filter(
          (video) => !existingIds.has(video.id),
        );

        return [...previous, ...newVideos];
      });

      setPageState(nextPage);
      setTotal(result.total);
      setHasMore(nextPage * limit < result.total);
    } catch (err) {
      if (mountedRef.current) {
        setError(getErrorMessage(err));
      }
    } finally {
      if (mountedRef.current) {
        setIsLoadingMore(false);
      }
    }
  }, [
    isLoadingMore,
    isLoading,
    hasMore,
    page,
    filters,
    sort,
    limit,
    eventId,
  ]);

  // ---------------------------------------------------------------------------
  // Filters
  // ---------------------------------------------------------------------------

  const setFilters = useCallback(
    (newFilters: Partial<VideoFilters>): void => {
      setFiltersState((previous) => ({
        ...previous,
        ...newFilters,
      }));

      setPageState(1);
    },
    [],
  );

  const resetFilters = useCallback((): void => {
    setFiltersState(DEFAULT_VIDEO_FILTERS);
    setPageState(1);
  }, []);

  // ---------------------------------------------------------------------------
  // Sorting
  // ---------------------------------------------------------------------------

  const setSort = useCallback((newSort: Partial<VideoSort>): void => {
    setSortState((previous) => ({
      ...previous,
      ...newSort,
    }));

    setPageState(1);
  }, []);

  // ---------------------------------------------------------------------------
  // Pagination
  // ---------------------------------------------------------------------------

  const setPage = useCallback((newPage: number): void => {
    setPageState(Math.max(1, newPage));
  }, []);

  // ---------------------------------------------------------------------------
  // Search
  // ---------------------------------------------------------------------------

  const searchVideos = useCallback((query: string): void => {
    setFiltersState((previous) => ({
      ...previous,
      search: query.trim(),
    }));

    setPageState(1);
  }, []);

  // ---------------------------------------------------------------------------
  // Get video
  // ---------------------------------------------------------------------------

  const getVideoById = useCallback(
    (id: string): Video | undefined => {
      return videos.find((video) => video.id === id);
    },
    [videos],
  );

  // ---------------------------------------------------------------------------
  // Update video
  // ---------------------------------------------------------------------------

  const updateVideo = useCallback(
    async (
      id: string,
      input: UpdateVideoInput,
    ): Promise<Video | null> => {
      setError(null);

      try {
        const updatedVideo = await VideoService.updateVideo(id, input);

        if (!mountedRef.current) {
          return updatedVideo;
        }

        setVideos((previous) =>
          previous.map((video) =>
            video.id === id ? updatedVideo : video,
          ),
        );

        return updatedVideo;
      } catch (err) {
        if (mountedRef.current) {
          setError(getErrorMessage(err));
        }

        return null;
      }
    },
    [],
  );

  // ---------------------------------------------------------------------------
  // Favorite
  // ---------------------------------------------------------------------------

  const toggleFavorite = useCallback(
    async (id: string): Promise<void> => {
      setError(null);

      try {
        const updatedVideo = await VideoService.toggleFavorite(id);

        if (!mountedRef.current) return;

        setVideos((previous) =>
          previous.map((video) =>
            video.id === id ? updatedVideo : video,
          ),
        );
      } catch (err) {
        if (mountedRef.current) {
          setError(getErrorMessage(err));
        }
      }
    },
    [],
  );

  // ---------------------------------------------------------------------------
  // Delete video
  // ---------------------------------------------------------------------------

  const deleteVideo = useCallback(
    async (id: string): Promise<void> => {
      setError(null);

      try {
        await VideoService.softDeleteVideo(id);

        if (!mountedRef.current) return;

        setVideos((previous) =>
          previous.filter((video) => video.id !== id),
        );

        setTotal((previous) => Math.max(0, previous - 1));
      } catch (err) {
        if (mountedRef.current) {
          setError(getErrorMessage(err));
        }
      }
    },
    [],
  );

  // ---------------------------------------------------------------------------
  // Restore video
  // ---------------------------------------------------------------------------

  const restoreVideo = useCallback(
    async (id: string): Promise<void> => {
      setError(null);

      try {
        const restoredVideo = await VideoService.restoreVideo(id);

        if (!mountedRef.current) return;

        setVideos((previous) => {
          const exists = previous.some(
            (video) => video.id === restoredVideo.id,
          );

          if (exists) {
            return previous.map((video) =>
              video.id === restoredVideo.id ? restoredVideo : video,
            );
          }

          return [...previous, restoredVideo];
        });

        setTotal((previous) => previous + 1);
      } catch (err) {
        if (mountedRef.current) {
          setError(getErrorMessage(err));
        }
      }
    },
    [],
  );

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
    };
  }, []);

  useEffect(() => {
    if (autoLoad) {
      void loadVideos();
    }
  }, [autoLoad, loadVideos]);

  // ---------------------------------------------------------------------------
  // Return
  // ---------------------------------------------------------------------------

  return {
    videos,
    isLoading,
    isRefreshing,
    isLoadingMore,
    error,
    filters,
    sort,
    page,
    limit,
    total,
    hasMore,

    loadVideos,
    refreshVideos,
    loadMore,

    setFilters,
    resetFilters,
    setSort,
    setPage,

    searchVideos,

    getVideoById,
    updateVideo,

    toggleFavorite,
    deleteVideo,
    restoreVideo,

    clearError,
  };
}

export default useVideos;
