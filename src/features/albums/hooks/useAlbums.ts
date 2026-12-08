
import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';

import { AlbumService } from '../services/album.service';

import {
    DEFAULT_ALBUM_FILTERS,
    DEFAULT_ALBUM_SORT,
} from '../types/album.types';

import type {
    Album,
    AlbumFilters,
    AlbumListResult,
    AlbumPagination,
    AlbumQueryOptions,
    AlbumSort,
    CreateAlbumInput,
    UpdateAlbumInput,
} from '../types/album.types';

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface UseAlbumsOptions {
  autoLoad?: boolean;
  initialFilters?: Partial<AlbumFilters>;
  initialSort?: AlbumSort;
  pageSize?: number;
  includeDeleted?: boolean;
}

export interface UseAlbumsReturn {
  // Data
  albums: Album[];
  pagination: AlbumPagination | null;

  // Filters and sorting
  filters: AlbumFilters;
  sort: AlbumSort;
  search: string;

  // Loading states
  loading: boolean;
  refreshing: boolean;
  loadingMore: boolean;
  creating: boolean;
  updating: boolean;
  deleting: boolean;

  // Status
  error: string | null;
  isEmpty: boolean;
  hasAlbums: boolean;
  hasMore: boolean;
  isLoaded: boolean;

  // Loading operations
  loadAlbums: (page?: number) => Promise<AlbumListResult | null>;
  refresh: () => Promise<void>;
  loadMore: () => Promise<void>;

  // Filtering
  searchAlbums: (value: string) => void;
  setFilters: (filters: Partial<AlbumFilters>) => void;
  replaceFilters: (filters: AlbumFilters) => void;
  resetFilters: () => void;

  // Sorting
  setSort: (sort: AlbumSort) => void;
  toggleSortOrder: () => void;

  // CRUD
  createAlbum: (input: CreateAlbumInput) => Promise<Album | null>;
  updateAlbum: (
    albumId: string,
    input: UpdateAlbumInput,
  ) => Promise<Album | null>;
  deleteAlbum: (albumId: string) => Promise<boolean>;
  restoreAlbum: (albumId: string) => Promise<Album | null>;
  permanentlyDeleteAlbum: (albumId: string) => Promise<boolean>;

  // Utilities
  getAlbum: (albumId: string) => Album | undefined;
  clearError: () => void;
  invalidate: () => void;
}

// -----------------------------------------------------------------------------
// Hook
// -----------------------------------------------------------------------------

export function useAlbums(
  options: UseAlbumsOptions = {},
): UseAlbumsReturn {
  const {
    autoLoad = true,
    initialFilters,
    initialSort,
    pageSize = 20,
    includeDeleted = false,
  } = options;

  // ---------------------------------------------------------------------------
  // State
  // ---------------------------------------------------------------------------

  const [albums, setAlbums] = useState<Album[]>([]);
  const [pagination, setPagination] =
    useState<AlbumPagination | null>(null);

  const [filters, setFiltersState] = useState<AlbumFilters>(() => ({
    ...DEFAULT_ALBUM_FILTERS,
    ...initialFilters,
    includeDeleted,
  }));

  const [sort, setSortState] = useState<AlbumSort>(() => ({
    ...DEFAULT_ALBUM_SORT,
    ...initialSort,
  }));

  const [search, setSearch] = useState(
    initialFilters?.search ?? '',
  );

  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const [creating, setCreating] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  // ---------------------------------------------------------------------------
  // Refs
  // ---------------------------------------------------------------------------

  const mountedRef = useRef(true);
  const requestIdRef = useRef(0);
  const loadingMoreRef = useRef(false);
  const pageRef = useRef(1);

  // ---------------------------------------------------------------------------
  // Derived state
  // ---------------------------------------------------------------------------

  const isEmpty = isLoaded && albums.length === 0;
  const hasAlbums = albums.length > 0;

  const hasMore = pagination?.hasNextPage ?? false;

  // ---------------------------------------------------------------------------
  // Query builder
  // ---------------------------------------------------------------------------

  const buildQueryOptions = useCallback(
    (page: number): AlbumQueryOptions => ({
      filters: {
        ...filters,
        search,
        includeDeleted,
      },
      sort,
      pagination: {
        page,
        limit: pageSize,
      },
    }),
    [
      filters,
      search,
      sort,
      includeDeleted,
      pageSize,
    ],
  );

  // ---------------------------------------------------------------------------
  // Load albums
  // ---------------------------------------------------------------------------

  const loadAlbums = useCallback(
    async (page = 1): Promise<AlbumListResult | null> => {
      const requestId = ++requestIdRef.current;

      if (page === 1) {
        setLoading(true);
      }

      setError(null);

      try {
        const result = await AlbumService.getAlbums(
          buildQueryOptions(page),
        );

        if (
          !mountedRef.current ||
          requestId !== requestIdRef.current
        ) {
          return null;
        }

        setAlbums((previous) =>
          page === 1
            ? result.albums
            : [
                ...previous,
                ...result.albums.filter(
                  (album) =>
                    !previous.some(
                      (item) => item.id === album.id,
                    ),
                ),
              ],
        );

        setPagination(result.pagination);
        pageRef.current = page;
        setIsLoaded(true);

        return result;
      } catch (err) {
        if (
          !mountedRef.current ||
          requestId !== requestIdRef.current
        ) {
          return null;
        }

        const message =
          err instanceof Error
            ? err.message
            : 'No se pudieron cargar los álbumes.';

        setError(message);

        return null;
      } finally {
        if (
          mountedRef.current &&
          requestId === requestIdRef.current
        ) {
          setLoading(false);
          setRefreshing(false);
          setLoadingMore(false);
          loadingMoreRef.current = false;
        }
      }
    },
    [buildQueryOptions],
  );

  // ---------------------------------------------------------------------------
  // Refresh
  // ---------------------------------------------------------------------------

  const refresh = useCallback(async (): Promise<void> => {
    setRefreshing(true);
    await loadAlbums(1);
  }, [loadAlbums]);

  // ---------------------------------------------------------------------------
  // Load more
  // ---------------------------------------------------------------------------

  const loadMore = useCallback(async (): Promise<void> => {
    if (
      loading ||
      loadingMoreRef.current ||
      !pagination?.hasNextPage
    ) {
      return;
    }

    loadingMoreRef.current = true;
    setLoadingMore(true);

    await loadAlbums(pageRef.current + 1);
  }, [loading, pagination, loadAlbums]);

  // ---------------------------------------------------------------------------
  // Search
  // ---------------------------------------------------------------------------

  const searchAlbums = useCallback((value: string): void => {
    setSearch(value);
    pageRef.current = 1;
  }, []);

  // ---------------------------------------------------------------------------
  // Filters
  // ---------------------------------------------------------------------------

  const setFilters = useCallback(
    (newFilters: Partial<AlbumFilters>): void => {
      setFiltersState((previous) => ({
        ...previous,
        ...newFilters,
      }));

      if (newFilters.search !== undefined) {
        setSearch(newFilters.search);
      }

      pageRef.current = 1;
    },
    [],
  );

  const replaceFilters = useCallback(
    (newFilters: AlbumFilters): void => {
      setFiltersState(newFilters);
      setSearch(newFilters.search ?? '');
      pageRef.current = 1;
    },
    [],
  );

  const resetFilters = useCallback((): void => {
    setFiltersState({
      ...DEFAULT_ALBUM_FILTERS,
      includeDeleted,
    });

    setSearch('');
    pageRef.current = 1;
  }, [includeDeleted]);

  // ---------------------------------------------------------------------------
  // Sorting
  // ---------------------------------------------------------------------------

  const setSort = useCallback((newSort: AlbumSort): void => {
    setSortState(newSort);
    pageRef.current = 1;
  }, []);

  const toggleSortOrder = useCallback((): void => {
    setSortState((previous) => ({
      ...previous,
      order: previous.order === 'asc' ? 'desc' : 'asc',
    }));

    pageRef.current = 1;
  }, []);

  // ---------------------------------------------------------------------------
  // Create album
  // ---------------------------------------------------------------------------

  const createAlbum = useCallback(
    async (input: CreateAlbumInput): Promise<Album | null> => {
      setCreating(true);
      setError(null);

      try {
        const album = await AlbumService.createAlbum(input);

        if (!mountedRef.current) {
          return album;
        }

        await loadAlbums(1);

        return album;
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'No se pudo crear el álbum.';

        if (mountedRef.current) {
          setError(message);
        }

        return null;
      } finally {
        if (mountedRef.current) {
          setCreating(false);
        }
      }
    },
    [loadAlbums],
  );

  // ---------------------------------------------------------------------------
  // Update album
  // ---------------------------------------------------------------------------

  const updateAlbum = useCallback(
    async (
      albumId: string,
      input: UpdateAlbumInput,
    ): Promise<Album | null> => {
      setUpdating(true);
      setError(null);

      try {
        const album = await AlbumService.updateAlbum(
          albumId,
          input,
        );

        if (!mountedRef.current) {
          return album;
        }

        setAlbums((previous) =>
          previous.map((item) =>
            item.id === albumId ? album : item,
          ),
        );

        return album;
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'No se pudo actualizar el álbum.';

        if (mountedRef.current) {
          setError(message);
        }

        return null;
      } finally {
        if (mountedRef.current) {
          setUpdating(false);
        }
      }
    },
    [],
  );

  // ---------------------------------------------------------------------------
  // Delete album (soft delete)
  // ---------------------------------------------------------------------------

  const deleteAlbum = useCallback(
    async (albumId: string): Promise<boolean> => {
      setDeleting(true);
      setError(null);

      try {
        await AlbumService.deleteAlbum(albumId);

        if (!mountedRef.current) {
          return true;
        }

        setAlbums((previous) =>
          previous.filter((album) => album.id !== albumId),
        );

        return true;
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'No se pudo eliminar el álbum.';

        if (mountedRef.current) {
          setError(message);
        }

        return false;
      } finally {
        if (mountedRef.current) {
          setDeleting(false);
        }
      }
    },
    [],
  );

  // ---------------------------------------------------------------------------
  // Restore album
  // ---------------------------------------------------------------------------

  const restoreAlbum = useCallback(
    async (albumId: string): Promise<Album | null> => {
      setUpdating(true);
      setError(null);

      try {
        const album = await AlbumService.restoreAlbum(albumId);

        if (!mountedRef.current) {
          return album;
        }

        await loadAlbums(1);

        return album;
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'No se pudo restaurar el álbum.';

        if (mountedRef.current) {
          setError(message);
        }

        return null;
      } finally {
        if (mountedRef.current) {
          setUpdating(false);
        }
      }
    },
    [loadAlbums],
  );

  // ---------------------------------------------------------------------------
  // Permanently delete album
  // ---------------------------------------------------------------------------

  const permanentlyDeleteAlbum = useCallback(
    async (albumId: string): Promise<boolean> => {
      setDeleting(true);
      setError(null);

      try {
        await AlbumService.permanentlyDeleteAlbum(albumId);

        if (!mountedRef.current) {
          return true;
        }

        setAlbums((previous) =>
          previous.filter((album) => album.id !== albumId),
        );

        return true;
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'No se pudo eliminar permanentemente el álbum.';

        if (mountedRef.current) {
          setError(message);
        }

        return false;
      } finally {
        if (mountedRef.current) {
          setDeleting(false);
        }
      }
    },
    [],
  );

  // ---------------------------------------------------------------------------
  // Get album from current state
  // ---------------------------------------------------------------------------

  const getAlbum = useCallback(
    (albumId: string): Album | undefined =>
      albums.find((album) => album.id === albumId),
    [albums],
  );

  // ---------------------------------------------------------------------------
  // Utilities
  // ---------------------------------------------------------------------------

  const clearError = useCallback((): void => {
    setError(null);
  }, []);

  const invalidate = useCallback((): void => {
    setIsLoaded(false);
    pageRef.current = 1;
  }, []);

  // ---------------------------------------------------------------------------
  // Automatic loading when query changes
  // ---------------------------------------------------------------------------

  useEffect(() => {
    if (!autoLoad) {
      return;
    }

    void loadAlbums(1);
  }, [autoLoad, loadAlbums]);

  // ---------------------------------------------------------------------------
  // Mounted state
  // ---------------------------------------------------------------------------

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      requestIdRef.current += 1;
    };
  }, []);

  // ---------------------------------------------------------------------------
  // Return
  // ---------------------------------------------------------------------------

  return useMemo(
    () => ({
      albums,
      pagination,

      filters,
      sort,
      search,

      loading,
      refreshing,
      loadingMore,

      creating,
      updating,
      deleting,

      error,
      isEmpty,
      hasAlbums,
      hasMore,
      isLoaded,

      loadAlbums,
      refresh,
      loadMore,

      searchAlbums,
      setFilters,
      replaceFilters,
      resetFilters,

      setSort,
      toggleSortOrder,

      createAlbum,
      updateAlbum,
      deleteAlbum,
      restoreAlbum,
      permanentlyDeleteAlbum,

      getAlbum,
      clearError,
      invalidate,
    }),
    [
      albums,
      pagination,
      filters,
      sort,
      search,
      loading,
      refreshing,
      loadingMore,
      creating,
      updating,
      deleting,
      error,
      isEmpty,
      hasAlbums,
      hasMore,
      isLoaded,
      loadAlbums,
      refresh,
      loadMore,
      searchAlbums,
      setFilters,
      replaceFilters,
      resetFilters,
      setSort,
      toggleSortOrder,
      createAlbum,
      updateAlbum,
      deleteAlbum,
      restoreAlbum,
      permanentlyDeleteAlbum,
      getAlbum,
      clearError,
      invalidate,
    ],
  );
}

export default useAlbums;
