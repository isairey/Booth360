
import {
    useCallback,
    useEffect,
    useRef,
    useState,
} from 'react';

import { AlbumService } from '../services/album.service';

import type {
    AddAlbumVideoInput,
    Album,
    AlbumOperationResult,
    AlbumPublishResult,
    AlbumQRCode,
    AlbumStatistics,
    AlbumSyncOptions,
    AlbumSyncResult,
    AlbumVideo,
    CreateAlbumInput,
    ReorderAlbumVideosInput,
    UpdateAlbumInput,
    UpdateAlbumVideoInput,
} from '../types/album.types';

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface UseAlbumOptions {
  albumId?: string;
  autoLoad?: boolean;
  includeDeleted?: boolean;
}

export interface UseAlbumReturn {
  // Data
  album: Album | null;
  videos: AlbumVideo[];

  // Loading
  loading: boolean;
  refreshing: boolean;
  updating: boolean;
  deleting: boolean;
  loadingVideos: boolean;
  updatingVideos: boolean;

  // Status
  error: string | null;
  videosError: string | null;
  isLoaded: boolean;
  hasAlbum: boolean;
  hasVideos: boolean;
  isEmpty: boolean;

  // Album loading
  loadAlbum: (id?: string) => Promise<Album | null>;
  refresh: () => Promise<void>;
  setAlbumId: (id: string | undefined) => void;

  // CRUD
  createAlbum: (input: CreateAlbumInput) => Promise<Album | null>;
  updateAlbum: (input: UpdateAlbumInput) => Promise<Album | null>;
  updateStatus: (status: Album['status']) => Promise<Album | null>;
  archiveAlbum: () => Promise<Album | null>;
  unpublishAlbum: () => Promise<Album | null>;

  // Publishing
  publishAlbum: (
    shareUrl: string,
    qrCode?: AlbumQRCode,
  ) => Promise<AlbumPublishResult | null>;

  // Videos
  loadVideos: () => Promise<AlbumVideo[]>;
  addVideo: (
    input: AddAlbumVideoInput,
  ) => Promise<AlbumVideo | null>;
  removeVideo: (
    videoId: string,
  ) => Promise<AlbumOperationResult | null>;
  updateVideo: (
    videoId: string,
    input: UpdateAlbumVideoInput,
  ) => Promise<AlbumVideo | null>;
  reorderVideos: (
    input: ReorderAlbumVideosInput,
  ) => Promise<AlbumVideo[]>;

  // Statistics
  updateStatistics: (
    statistics: Partial<AlbumStatistics>,
  ) => Promise<Album | null>;
  recalculateStatistics: () => Promise<AlbumStatistics | null>;

  // Storage
  updateStorage: (
    storage: Partial<Album['storage']>,
  ) => Promise<Album | null>;

  // Synchronization
  markSyncPending: () => Promise<Album | null>;
  markSyncing: () => Promise<Album | null>;
  markSynced: (lastSyncedAt?: string) => Promise<Album | null>;
  markSyncFailed: (message: string) => Promise<Album | null>;
  applySyncResult: (
    result: AlbumSyncResult,
  ) => Promise<Album | null>;
  getSyncOptions: () => Promise<AlbumSyncOptions | null>;

  // QR
  setQRCode: (qrCode: AlbumQRCode) => Promise<Album | null>;
  removeQRCode: () => Promise<Album | null>;

  // Deletion
  deleteAlbum: () => Promise<AlbumOperationResult | null>;
  restoreAlbum: () => Promise<Album | null>;
  permanentlyDeleteAlbum: () => Promise<AlbumOperationResult | null>;

  // Utilities
  getVideo: (videoId: string) => AlbumVideo | undefined;
  clearError: () => void;
  clearAlbum: () => void;
}

// -----------------------------------------------------------------------------
// Hook
// -----------------------------------------------------------------------------

export function useAlbum(
  options: UseAlbumOptions = {},
): UseAlbumReturn {
  const {
    albumId: initialAlbumId,
    autoLoad = true,
    includeDeleted = false,
  } = options;

  // ---------------------------------------------------------------------------
  // State
  // ---------------------------------------------------------------------------

  const [albumId, setAlbumIdState] = useState<string | undefined>(
    initialAlbumId,
  );

  const [album, setAlbum] = useState<Album | null>(null);
  const [videos, setVideos] = useState<AlbumVideo[]>([]);

  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [loadingVideos, setLoadingVideos] = useState(false);
  const [updatingVideos, setUpdatingVideos] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [videosError, setVideosError] = useState<string | null>(null);

  const [isLoaded, setIsLoaded] = useState(false);

  // ---------------------------------------------------------------------------
  // Refs
  // ---------------------------------------------------------------------------

  const mountedRef = useRef(true);
  const albumIdRef = useRef(albumId);

  const albumRequestRef = useRef(0);
  const videosRequestRef = useRef(0);

  // ---------------------------------------------------------------------------
  // Derived values
  // ---------------------------------------------------------------------------

  const hasAlbum = album !== null;
  const hasVideos = videos.length > 0;
  const isEmpty = isLoaded && !hasVideos;

  // ---------------------------------------------------------------------------
  // Error helper
  // ---------------------------------------------------------------------------

  const getErrorMessage = useCallback(
    (err: unknown, fallback: string): string => {
      return err instanceof Error ? err.message : fallback;
    },
    [],
  );

  // ---------------------------------------------------------------------------
  // Load album
  // ---------------------------------------------------------------------------

  const loadAlbum = useCallback(
    async (id?: string): Promise<Album | null> => {
      const targetId = id ?? albumIdRef.current;

      if (!targetId) {
        setError('No se ha especificado el identificador del álbum.');
        return null;
      }

      const requestId = ++albumRequestRef.current;

      setLoading(true);
      setError(null);

      try {
        const result = await AlbumService.getAlbumById(
          targetId,
          includeDeleted,
        );

        if (
          !mountedRef.current ||
          requestId !== albumRequestRef.current
        ) {
          return null;
        }

        if (!result) {
          setAlbum(null);
          setVideos([]);
          setIsLoaded(true);
          setError('No se encontró el álbum solicitado.');
          return null;
        }

        setAlbum(result);
        setIsLoaded(true);

        return result;
      } catch (err) {
        if (
          mountedRef.current &&
          requestId === albumRequestRef.current
        ) {
          setError(
            getErrorMessage(err, 'No se pudo cargar el álbum.'),
          );
        }

        return null;
      } finally {
        if (
          mountedRef.current &&
          requestId === albumRequestRef.current
        ) {
          setLoading(false);
        }
      }
    },
    [includeDeleted, getErrorMessage],
  );

  // ---------------------------------------------------------------------------
  // Load videos
  // ---------------------------------------------------------------------------

  const loadVideos = useCallback(async (): Promise<AlbumVideo[]> => {
    const currentId = albumIdRef.current;

    if (!currentId) {
      setVideos([]);
      return [];
    }

    const requestId = ++videosRequestRef.current;

    setLoadingVideos(true);
    setVideosError(null);

    try {
      const result = await AlbumService.getAlbumVideos(currentId);

      if (
        !mountedRef.current ||
        requestId !== videosRequestRef.current
      ) {
        return [];
      }

      setVideos(result);

      return result;
    } catch (err) {
      if (
        mountedRef.current &&
        requestId === videosRequestRef.current
      ) {
        setVideosError(
          getErrorMessage(
            err,
            'No se pudieron cargar los videos.',
          ),
        );
      }

      return [];
    } finally {
      if (
        mountedRef.current &&
        requestId === videosRequestRef.current
      ) {
        setLoadingVideos(false);
      }
    }
  }, [getErrorMessage]);

  // ---------------------------------------------------------------------------
  // Refresh
  // ---------------------------------------------------------------------------

  const refresh = useCallback(async (): Promise<void> => {
    setRefreshing(true);

    try {
      const currentId = albumIdRef.current;

      if (!currentId) return;

      await Promise.all([
        loadAlbum(currentId),
        loadVideos(),
      ]);
    } finally {
      if (mountedRef.current) {
        setRefreshing(false);
      }
    }
  }, [loadAlbum, loadVideos]);

  // ---------------------------------------------------------------------------
  // Change album
  // ---------------------------------------------------------------------------

  const setAlbumId = useCallback(
    (id: string | undefined): void => {
      albumIdRef.current = id;
      setAlbumIdState(id);

      albumRequestRef.current += 1;
      videosRequestRef.current += 1;

      setAlbum(null);
      setVideos([]);

      setError(null);
      setVideosError(null);
      setIsLoaded(false);
    },
    [],
  );

  // ---------------------------------------------------------------------------
  // Create album
  // ---------------------------------------------------------------------------

  const createAlbum = useCallback(
    async (input: CreateAlbumInput): Promise<Album | null> => {
      setUpdating(true);
      setError(null);

      try {
        const result = await AlbumService.createAlbum(input);

        if (!mountedRef.current) return result;

        setAlbumId(result.id);
        setAlbum(result);
        setIsLoaded(true);

        return result;
      } catch (err) {
        if (mountedRef.current) {
          setError(
            getErrorMessage(err, 'No se pudo crear el álbum.'),
          );
        }

        return null;
      } finally {
        if (mountedRef.current) {
          setUpdating(false);
        }
      }
    },
    [getErrorMessage, setAlbumId],
  );

  // ---------------------------------------------------------------------------
  // Update album
  // ---------------------------------------------------------------------------

  const updateAlbum = useCallback(
    async (input: UpdateAlbumInput): Promise<Album | null> => {
      const currentId = albumIdRef.current;

      if (!currentId) return null;

      setUpdating(true);
      setError(null);

      try {
        const result = await AlbumService.updateAlbum(
          currentId,
          input,
        );

        if (mountedRef.current) {
          setAlbum(result);
        }

        return result;
      } catch (err) {
        if (mountedRef.current) {
          setError(
            getErrorMessage(err, 'No se pudo actualizar el álbum.'),
          );
        }

        return null;
      } finally {
        if (mountedRef.current) {
          setUpdating(false);
        }
      }
    },
    [getErrorMessage],
  );

  // ---------------------------------------------------------------------------
  // Update status
  // ---------------------------------------------------------------------------

  const updateStatus = useCallback(
    async (status: Album['status']): Promise<Album | null> => {
      const currentId = albumIdRef.current;

      if (!currentId) return null;

      setUpdating(true);

      try {
        const result = await AlbumService.updateAlbumStatus(
          currentId,
          status,
        );

        if (mountedRef.current) {
          setAlbum(result);
        }

        return result;
      } catch (err) {
        if (mountedRef.current) {
          setError(
            getErrorMessage(
              err,
              'No se pudo cambiar el estado del álbum.',
            ),
          );
        }

        return null;
      } finally {
        if (mountedRef.current) {
          setUpdating(false);
        }
      }
    },
    [getErrorMessage],
  );

  // ---------------------------------------------------------------------------
  // Archive
  // ---------------------------------------------------------------------------

  const archiveAlbum = useCallback(async (): Promise<Album | null> => {
    const currentId = albumIdRef.current;

    if (!currentId) return null;

    setUpdating(true);

    try {
      const result = await AlbumService.archiveAlbum(currentId);

      if (mountedRef.current) {
        setAlbum(result);
      }

      return result;
    } catch (err) {
      if (mountedRef.current) {
        setError(
          getErrorMessage(err, 'No se pudo archivar el álbum.'),
        );
      }

      return null;
    } finally {
      if (mountedRef.current) {
        setUpdating(false);
      }
    }
  }, [getErrorMessage]);

  // ---------------------------------------------------------------------------
  // Publish
  // ---------------------------------------------------------------------------

  const publishAlbum = useCallback(
    async (
      shareUrl: string,
      qrCode?: AlbumQRCode,
    ): Promise<AlbumPublishResult | null> => {
      const currentId = albumIdRef.current;

      if (!currentId) return null;

      setUpdating(true);
      setError(null);

      try {
        const result = await AlbumService.publishAlbum(
          currentId,
          shareUrl,
          qrCode,
        );

        if (mountedRef.current && result.success) {
          await loadAlbum(currentId);
        }

        return result;
      } catch (err) {
        if (mountedRef.current) {
          setError(
            getErrorMessage(err, 'No se pudo publicar el álbum.'),
          );
        }

        return null;
      } finally {
        if (mountedRef.current) {
          setUpdating(false);
        }
      }
    },
    [getErrorMessage, loadAlbum],
  );

  // ---------------------------------------------------------------------------
  // Unpublish
  // ---------------------------------------------------------------------------

  const unpublishAlbum = useCallback(async (): Promise<Album | null> => {
    const currentId = albumIdRef.current;

    if (!currentId) return null;

    setUpdating(true);

    try {
      const result = await AlbumService.unpublishAlbum(currentId);

      if (mountedRef.current) {
        setAlbum(result);
      }

      return result;
    } catch (err) {
      if (mountedRef.current) {
        setError(
          getErrorMessage(err, 'No se pudo despublicar el álbum.'),
        );
      }

      return null;
    } finally {
      if (mountedRef.current) {
        setUpdating(false);
      }
    }
  }, [getErrorMessage]);

  // ---------------------------------------------------------------------------
  // Add video
  // ---------------------------------------------------------------------------

  const addVideo = useCallback(
    async (input: AddAlbumVideoInput): Promise<AlbumVideo | null> => {
      setUpdatingVideos(true);
      setVideosError(null);

      try {
        const result = await AlbumService.addVideoToAlbum(input);

        if (mountedRef.current) {
          await loadVideos();
          await loadAlbum(input.albumId);
        }

        return result;
      } catch (err) {
        if (mountedRef.current) {
          setVideosError(
            getErrorMessage(err, 'No se pudo agregar el video.'),
          );
        }

        return null;
      } finally {
        if (mountedRef.current) {
          setUpdatingVideos(false);
        }
      }
    },
    [getErrorMessage, loadAlbum, loadVideos],
  );

  // ---------------------------------------------------------------------------
  // Remove video
  // ---------------------------------------------------------------------------

  const removeVideo = useCallback(
    async (
      videoId: string,
    ): Promise<AlbumOperationResult | null> => {
      const currentId = albumIdRef.current;

      if (!currentId) return null;

      setUpdatingVideos(true);
      setVideosError(null);

      try {
        const result = await AlbumService.removeVideoFromAlbum(
          currentId,
          videoId,
        );

        if (mountedRef.current && result.success) {
          await loadVideos();
          await loadAlbum(currentId);
        }

        return result;
      } catch (err) {
        if (mountedRef.current) {
          setVideosError(
            getErrorMessage(err, 'No se pudo quitar el video.'),
          );
        }

        return null;
      } finally {
        if (mountedRef.current) {
          setUpdatingVideos(false);
        }
      }
    },
    [getErrorMessage, loadAlbum, loadVideos],
  );

  // ---------------------------------------------------------------------------
  // Update video
  // ---------------------------------------------------------------------------

  const updateVideo = useCallback(
    async (
      videoId: string,
      input: UpdateAlbumVideoInput,
    ): Promise<AlbumVideo | null> => {
      const currentId = albumIdRef.current;

      if (!currentId) return null;

      setUpdatingVideos(true);
      setVideosError(null);

      try {
        const result = await AlbumService.updateAlbumVideo(
          currentId,
          videoId,
          input,
        );

        if (mountedRef.current) {
          await loadVideos();
          await loadAlbum(currentId);
        }

        return result;
      } catch (err) {
        if (mountedRef.current) {
          setVideosError(
            getErrorMessage(err, 'No se pudo actualizar el video.'),
          );
        }

        return null;
      } finally {
        if (mountedRef.current) {
          setUpdatingVideos(false);
        }
      }
    },
    [getErrorMessage, loadAlbum, loadVideos],
  );

  // ---------------------------------------------------------------------------
  // Reorder videos
  // ---------------------------------------------------------------------------

  const reorderVideos = useCallback(
    async (
      input: ReorderAlbumVideosInput,
    ): Promise<AlbumVideo[]> => {
      setUpdatingVideos(true);
      setVideosError(null);

      try {
        const result = await AlbumService.reorderAlbumVideos(input);

        if (mountedRef.current) {
          setVideos(result);
          await loadAlbum(input.albumId);
        }

        return result;
      } catch (err) {
        if (mountedRef.current) {
          setVideosError(
            getErrorMessage(err, 'No se pudo ordenar los videos.'),
          );
        }

        return [];
      } finally {
        if (mountedRef.current) {
          setUpdatingVideos(false);
        }
      }
    },
    [getErrorMessage, loadAlbum],
  );

  // ---------------------------------------------------------------------------
  // Statistics
  // ---------------------------------------------------------------------------

  const updateStatistics = useCallback(
    async (
      statistics: Partial<AlbumStatistics>,
    ): Promise<Album | null> => {
      const currentId = albumIdRef.current;

      if (!currentId) return null;

      try {
        const result = await AlbumService.updateStatistics(
          currentId,
          statistics,
        );

        if (mountedRef.current) {
          setAlbum(result);
        }

        return result;
      } catch (err) {
        if (mountedRef.current) {
          setError(
            getErrorMessage(
              err,
              'No se pudieron actualizar las estadísticas.',
            ),
          );
        }

        return null;
      }
    },
    [getErrorMessage],
  );

  const recalculateStatistics =
    useCallback(async (): Promise<AlbumStatistics | null> => {
      const currentId = albumIdRef.current;

      if (!currentId) return null;

      try {
        const result =
          await AlbumService.recalculateStatistics(currentId);

        if (mountedRef.current) {
          setAlbum((previous) =>
            previous
              ? {
                  ...previous,
                  statistics: result,
                }
              : previous,
          );
        }

        return result;
      } catch (err) {
        if (mountedRef.current) {
          setError(
            getErrorMessage(
              err,
              'No se pudieron recalcular las estadísticas.',
            ),
          );
        }

        return null;
      }
    }, [getErrorMessage]);

  // ---------------------------------------------------------------------------
  // Storage
  // ---------------------------------------------------------------------------

  const updateStorage = useCallback(
    async (
      storage: Partial<Album['storage']>,
    ): Promise<Album | null> => {
      const currentId = albumIdRef.current;

      if (!currentId) return null;

      setUpdating(true);

      try {
        const result = await AlbumService.updateAlbumStorage(
          currentId,
          storage,
        );

        if (mountedRef.current) {
          setAlbum(result);
        }

        return result;
      } catch (err) {
        if (mountedRef.current) {
          setError(
            getErrorMessage(
              err,
              'No se pudo actualizar el almacenamiento.',
            ),
          );
        }

        return null;
      } finally {
        if (mountedRef.current) {
          setUpdating(false);
        }
      }
    },
    [getErrorMessage],
  );

  // ---------------------------------------------------------------------------
  // Synchronization
  // ---------------------------------------------------------------------------

  const markSyncPending = useCallback(async (): Promise<Album | null> => {
    const currentId = albumIdRef.current;

    if (!currentId) return null;

    try {
      const result = await AlbumService.markSyncPending(currentId);

      if (mountedRef.current) {
        setAlbum(result);
      }

      return result;
    } catch (err) {
      if (mountedRef.current) {
        setError(getErrorMessage(err, 'Error al marcar la sincronización.'));
      }

      return null;
    }
  }, [getErrorMessage]);

  const markSyncing = useCallback(async (): Promise<Album | null> => {
    const currentId = albumIdRef.current;

    if (!currentId) return null;

    try {
      const result = await AlbumService.markSyncing(currentId);

      if (mountedRef.current) {
        setAlbum(result);
      }

      return result;
    } catch (err) {
      if (mountedRef.current) {
        setError(getErrorMessage(err, 'Error al iniciar la sincronización.'));
      }

      return null;
    }
  }, [getErrorMessage]);

  const markSynced = useCallback(
    async (lastSyncedAt?: string): Promise<Album | null> => {
      const currentId = albumIdRef.current;

      if (!currentId) return null;

      try {
        const result = await AlbumService.markSynced(
          currentId,
          lastSyncedAt,
        );

        if (mountedRef.current) {
          setAlbum(result);
        }

        return result;
      } catch (err) {
        if (mountedRef.current) {
          setError(getErrorMessage(err, 'Error al finalizar la sincronización.'));
        }

        return null;
      }
    },
    [getErrorMessage],
  );

  const markSyncFailed = useCallback(
    async (message: string): Promise<Album | null> => {
      const currentId = albumIdRef.current;

      if (!currentId) return null;

      try {
        const result = await AlbumService.markSyncFailed(
          currentId,
          message,
        );

        if (mountedRef.current) {
          setAlbum(result);
        }

        return result;
      } catch (err) {
        if (mountedRef.current) {
          setError(getErrorMessage(err, 'Error al registrar la sincronización.'));
        }

        return null;
      };
    },
    [getErrorMessage],
  );

  const applySyncResult = useCallback(
    async (result: AlbumSyncResult): Promise<Album | null> => {
      try {
        const updated = await AlbumService.applySyncResult(result);

        if (mountedRef.current) {
          setAlbum(updated);
        }

        return updated;
      } catch (err) {
        if (mountedRef.current) {
          setError(getErrorMessage(err, 'No se pudo aplicar la sincronización.'));
        }

        return null;
      }
    },
    [getErrorMessage],
  );

  const getSyncOptions = useCallback(
    async (): Promise<AlbumSyncOptions | null> => {
      const currentId = albumIdRef.current;

      if (!currentId) return null;

      try {
        return await AlbumService.getSyncOptions(currentId);
      } catch (err) {
        if (mountedRef.current) {
          setError(getErrorMessage(err, 'No se pudieron obtener las opciones de sincronización.'));
        }

        return null;
      }
    },
    [getErrorMessage],
  );

  // ---------------------------------------------------------------------------
  // QR
  // ---------------------------------------------------------------------------

  const setQRCode = useCallback(
    async (qrCode: AlbumQRCode): Promise<Album | null> => {
      const currentId = albumIdRef.current;

      if (!currentId) return null;

      try {
        const result = await AlbumService.setAlbumQRCode(
          currentId,
          qrCode,
        );

        if (mountedRef.current) {
          setAlbum(result);
        }

        return result;
      } catch (err) {
        if (mountedRef.current) {
          setError(
            getErrorMessage(err, 'No se pudo guardar el código QR.'),
          );
        }

        return null;
      }
    },
    [getErrorMessage],
  );

  const removeQRCode = useCallback(async (): Promise<Album | null> => {
    const currentId = albumIdRef.current;

    if (!currentId) return null;

    try {
      const result = await AlbumService.removeAlbumQRCode(currentId);

      if (mountedRef.current) {
        setAlbum(result);
      }

      return result;
    } catch (err) {
      if (mountedRef.current) {
        setError(
          getErrorMessage(err, 'No se pudo eliminar el código QR.'),
        );
      }

      return null;
    }
  }, [getErrorMessage]);

  // ---------------------------------------------------------------------------
  // Delete
  // ---------------------------------------------------------------------------

  const deleteAlbum = useCallback(
    async (): Promise<AlbumOperationResult | null> => {
      const currentId = albumIdRef.current;

      if (!currentId) return null;

      setDeleting(true);

      try {
        const result = await AlbumService.deleteAlbum(currentId);

        if (mountedRef.current && result.success) {
          setAlbum(null);
          setVideos([]);
          setIsLoaded(false);
        }

        return result;
      } catch (err) {
        if (mountedRef.current) {
          setError(
            getErrorMessage(err, 'No se pudo eliminar el álbum.'),
          );
        }

        return null;
      } finally {
        if (mountedRef.current) {
          setDeleting(false);
        }
      }
    },
    [getErrorMessage],
  );

  // ---------------------------------------------------------------------------
  // Restore
  // ---------------------------------------------------------------------------

  const restoreAlbum = useCallback(async (): Promise<Album | null> => {
    const currentId = albumIdRef.current;

    if (!currentId) return null;

    setUpdating(true);

    try {
      const result = await AlbumService.restoreAlbum(currentId);

      if (mountedRef.current) {
        setAlbum(result);
        setIsLoaded(true);
        await loadVideos();
      }

      return result;
    } catch (err) {
      if (mountedRef.current) {
        setError(
          getErrorMessage(err, 'No se pudo restaurar el álbum.'),
        );
      }

      return null;
    } finally {
      if (mountedRef.current) {
        setUpdating(false);
      }
    }
  }, [getErrorMessage, loadVideos]);

  // ---------------------------------------------------------------------------
  // Permanent deletion
  // ---------------------------------------------------------------------------

  const permanentlyDeleteAlbum =
    useCallback(async (): Promise<AlbumOperationResult | null> => {
      const currentId = albumIdRef.current;

      if (!currentId) return null;

      setDeleting(true);

      try {
        const result =
          await AlbumService.permanentlyDeleteAlbum(currentId);

        if (mountedRef.current && result.success) {
          setAlbum(null);
          setVideos([]);
          setIsLoaded(false);
        }

        return result;
      } catch (err) {
        if (mountedRef.current) {
          setError(
            getErrorMessage(
              err,
              'No se pudo eliminar permanentemente el álbum.',
            ),
          );
        }

        return null;
      } finally {
        if (mountedRef.current) {
          setDeleting(false);
        }
      }
    }, [getErrorMessage]);

  // ---------------------------------------------------------------------------
  // Utilities
  // ---------------------------------------------------------------------------

  const getVideo = useCallback(
    (videoId: string): AlbumVideo | undefined =>
      videos.find((video) => video.videoId === videoId),
    [videos],
  );

  const clearError = useCallback((): void => {
    setError(null);
    setVideosError(null);
  }, []);

  const clearAlbum = useCallback((): void => {
    setAlbumId(undefined);
  }, [setAlbumId]);

  // ---------------------------------------------------------------------------
  // Effects
  // ---------------------------------------------------------------------------

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      albumRequestRef.current += 1;
      videosRequestRef.current += 1;
    };
  }, []);

  useEffect(() => {
    if (!autoLoad || !albumId) return;

    void loadAlbum(albumId);
    void loadVideos();
  }, [autoLoad, albumId, loadAlbum, loadVideos]);

  // ---------------------------------------------------------------------------
  // Return
  // ---------------------------------------------------------------------------

  return {
    album,
    videos,

    loading,
    refreshing,
    updating,
    deleting,
    loadingVideos,
    updatingVideos,

    error,
    videosError,
    isLoaded,
    hasAlbum,
    hasVideos,
    isEmpty,

    loadAlbum,
    refresh,
    setAlbumId,

    createAlbum,
    updateAlbum,
    updateStatus,
    archiveAlbum,
    unpublishAlbum,
    publishAlbum,

    loadVideos,
    addVideo,
    removeVideo,
    updateVideo,
    reorderVideos,

    updateStatistics,
    recalculateStatistics,

    updateStorage,

    markSyncPending,
    markSyncing,
    markSynced,
    markSyncFailed,
    applySyncResult,
    getSyncOptions,

    setQRCode,
    removeQRCode,

    deleteAlbum,
    restoreAlbum,
    permanentlyDeleteAlbum,

    getVideo,
    clearError,
    clearAlbum,
  };
}

export default useAlbum;
