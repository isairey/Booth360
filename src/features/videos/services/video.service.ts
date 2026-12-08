
import * as FileSystem from 'expo-file-system/legacy';

import ThumbnailStorageService from '../../../core/storage/thumbnail-storage.service';
import VideoStorageService from '../../../core/storage/video-storage.service';

import type {
    ID,
    ISODateString,
    SyncStatus,
} from '../../../types/common.types';

import type {
    CreateVideoInput,
    UpdateVideoInput,
    Video,
    VideoFilters,
    VideoFormat,
    VideoMetadata,
    VideoQueryOptions,
    VideoSort,
    VideoStatistics,
    VideoStatus
} from '../types/video.types';

/* -------------------------------------------------------------------------- */
/*                                    TYPES                                   */
/* -------------------------------------------------------------------------- */

export type VideoServiceErrorCode =
  | 'VIDEO_NOT_FOUND'
  | 'VIDEO_ALREADY_EXISTS'
  | 'INVALID_VIDEO_DATA'
  | 'STORAGE_ERROR'
  | 'INDEX_READ_FAILED'
  | 'INDEX_WRITE_FAILED'
  | 'VIDEO_CREATION_FAILED'
  | 'VIDEO_UPDATE_FAILED'
  | 'VIDEO_DELETION_FAILED'
  | 'VIDEO_QUERY_FAILED'
  | 'UNKNOWN_ERROR';

export interface VideoServiceError {
  code: VideoServiceErrorCode;
  message: string;
  originalError?: unknown;
}

export interface VideoListResult {
  videos: Video[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

interface VideoIndex {
  version: number;
  updatedAt: ISODateString;
  videos: Video[];
}

export interface DeleteVideoOptions {
  permanently?: boolean;
  deleteThumbnail?: boolean;
}

export interface CreateVideoOptions extends CreateVideoInput {
  generateThumbnail?: boolean;
  thumbnailTime?: number;
}

/* -------------------------------------------------------------------------- */
/*                                 CONSTANTS                                  */
/* -------------------------------------------------------------------------- */

const INDEX_FILE_NAME = '.booth360-videos.json';

const INDEX_VERSION = 1;

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;

const DEFAULT_VIDEO_INDEX: VideoIndex = {
  version: INDEX_VERSION,
  updatedAt: new Date().toISOString(),
  videos: [],
};

/* -------------------------------------------------------------------------- */
/*                                   HELPERS                                  */
/* -------------------------------------------------------------------------- */

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Ha ocurrido un error inesperado.';
}

function createVideoError(
  code: VideoServiceErrorCode,
  message: string,
  originalError?: unknown,
): VideoServiceError {
  return {
    code,
    message,
    originalError,
  };
}

function generateId(): ID {
  return `${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 10)}`;
}

function getCurrentDate(): ISODateString {
  return new Date().toISOString();
}

function getIndexUri(): string {
  return `${VideoStorageService.getDirectory()}/${INDEX_FILE_NAME}`;
}

function getVideoFormat(fileName: string): VideoFormat {
  const extension = fileName
    .split('.')
    .pop()
    ?.toLowerCase();

  switch (extension) {
    case 'mov':
      return 'mov';
    case 'webm':
      return 'webm';
    case 'm4v':
      return 'm4v';
    default:
      return 'mp4';
  }
}

function getMimeType(format: VideoFormat): string {
  switch (format) {
    case 'mov':
      return 'video/quicktime';
    case 'webm':
      return 'video/webm';
    case 'm4v':
      return 'video/x-m4v';
    default:
      return 'video/mp4';
  }
}

function validateCreateInput(
  input: CreateVideoInput,
): void {
  if (!input.title?.trim()) {
    throw createVideoError(
      'INVALID_VIDEO_DATA',
      'El título del video es obligatorio.',
    );
  }

  if (!input.uri?.trim()) {
    throw createVideoError(
      'INVALID_VIDEO_DATA',
      'La URI del video es obligatoria.',
    );
  }

  if (!input.metadata) {
    throw createVideoError(
      'INVALID_VIDEO_DATA',
      'Los metadatos del video son obligatorios.',
    );
  }

  if (input.metadata.duration < 0) {
    throw createVideoError(
      'INVALID_VIDEO_DATA',
      'La duración del video no puede ser negativa.',
    );
  }
}

function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function matchesFilters(
  video: Video,
  filters: VideoFilters,
): boolean {
  if (
    filters.search &&
    !normalizeSearch(
      `${video.title} ${video.description ?? ''} ${video.tags.join(' ')}`,
    ).includes(normalizeSearch(filters.search))
  ) {
    return false;
  }

  if (
    filters.eventId &&
    video.eventId !== filters.eventId
  ) {
    return false;
  }

  if (
    filters.albumId &&
    video.albumId !== filters.albumId
  ) {
    return false;
  }

  if (
    filters.status &&
    filters.status !== 'all' &&
    video.status !== filters.status
  ) {
    return false;
  }

  if (
    filters.source &&
    video.source !== filters.source
  ) {
    return false;
  }

  if (
    filters.isFavorite !== undefined &&
    video.isFavorite !== filters.isFavorite
  ) {
    return false;
  }

  if (
    filters.isDeleted !== undefined &&
    video.isDeleted !== filters.isDeleted
  ) {
    return false;
  }

  if (
    filters.minDuration !== undefined &&
    video.metadata.duration < filters.minDuration
  ) {
    return false;
  }

  if (
    filters.maxDuration !== undefined &&
    video.metadata.duration > filters.maxDuration
  ) {
    return false;
  }

  if (
    filters.minSize !== undefined &&
    video.metadata.size < filters.minSize
  ) {
    return false;
  }

  if (
    filters.maxSize !== undefined &&
    video.metadata.size > filters.maxSize
  ) {
    return false;
  }

  if (
    filters.createdAfter &&
    video.createdAt < filters.createdAfter
  ) {
    return false;
  }

  if (
    filters.createdBefore &&
    video.createdAt > filters.createdBefore
  ) {
    return false;
  }

  if (
    filters.tags?.length &&
    !filters.tags.every((tag) =>
      video.tags.includes(tag),
    )
  ) {
    return false;
  }

  return true;
}

function sortVideos(
  videos: Video[],
  sort: VideoSort,
): Video[] {
  const result = [...videos];

  result.sort((a, b) => {
    let comparison = 0;

    switch (sort.field) {
      case 'name':
        comparison = a.title.localeCompare(b.title);
        break;

      case 'duration':
        comparison =
          a.metadata.duration - b.metadata.duration;
        break;

      case 'size':
        comparison =
          a.metadata.size - b.metadata.size;
        break;

      case 'modifiedAt':
        comparison =
          new Date(a.updatedAt).getTime() -
          new Date(b.updatedAt).getTime();
        break;

      case 'createdAt':
      default:
        comparison =
          new Date(a.createdAt).getTime() -
          new Date(b.createdAt).getTime();
        break;
    }

    return sort.order === 'asc'
      ? comparison
      : -comparison;
  });

  return result;
}

/* -------------------------------------------------------------------------- */
/*                              INDEX MANAGEMENT                              */
/* -------------------------------------------------------------------------- */

async function ensureIndexDirectory(): Promise<void> {
  await VideoStorageService.initialize();
}

async function readIndex(): Promise<VideoIndex> {
  try {
    await ensureIndexDirectory();

    const indexUri = getIndexUri();
    const info = await FileSystem.getInfoAsync(indexUri);

    if (!info.exists) {
      return {
        ...DEFAULT_VIDEO_INDEX,
        updatedAt: getCurrentDate(),
        videos: [],
      };
    }

    const content = await FileSystem.readAsStringAsync(
      indexUri,
    );

    const parsed: unknown = JSON.parse(content);

    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      !('videos' in parsed) ||
      !Array.isArray(parsed.videos)
    ) {
      throw new Error('El índice local de videos no es válido.');
    }

    return {
      version:
        'version' in parsed &&
        typeof parsed.version === 'number'
          ? parsed.version
          : INDEX_VERSION,
      updatedAt:
        'updatedAt' in parsed &&
        typeof parsed.updatedAt === 'string'
          ? parsed.updatedAt
          : getCurrentDate(),
      videos: parsed.videos as Video[],
    };
  } catch (error) {
    throw createVideoError(
      'INDEX_READ_FAILED',
      getErrorMessage(error),
      error,
    );
  }
}

async function writeIndex(index: VideoIndex): Promise<void> {
  try {
    await ensureIndexDirectory();

    const updatedIndex: VideoIndex = {
      ...index,
      version: INDEX_VERSION,
      updatedAt: getCurrentDate(),
    };

    await FileSystem.writeAsStringAsync(
      getIndexUri(),
      JSON.stringify(updatedIndex, null, 2),
    );
  } catch (error) {
    throw createVideoError(
      'INDEX_WRITE_FAILED',
      getErrorMessage(error),
      error,
    );
  }
}

/* -------------------------------------------------------------------------- */
/*                             VIDEO SERVICE                                  */
/* -------------------------------------------------------------------------- */

export const VideoService = {
  /**
   * Inicializa el módulo de videos y su índice local.
   */
  async initialize(): Promise<void> {
    try {
      await ensureIndexDirectory();

      const indexUri = getIndexUri();
      const info = await FileSystem.getInfoAsync(indexUri);

      if (!info.exists) {
        await writeIndex({
          ...DEFAULT_VIDEO_INDEX,
          updatedAt: getCurrentDate(),
        });
      }
    } catch (error) {
      throw createVideoError(
        'STORAGE_ERROR',
        getErrorMessage(error),
        error,
      );
    }
  },

  /**
   * Crea un video y lo registra en el índice local.
   */
  async createVideo(
    input: CreateVideoOptions,
  ): Promise<Video> {
    try {
      validateCreateInput(input);

      const {
        generateThumbnail = true,
        thumbnailTime = 1000,
        ...videoInput
      } = input;

      const index = await readIndex();

      const videoId = generateId();

      const savedFile = await VideoStorageService.saveVideo({
        sourceUri: videoInput.uri,
        fileName: videoInput.metadata.fileName,
        eventId: videoInput.eventId,
        duration: videoInput.metadata.duration,
        orientation: videoInput.metadata.orientation,
        width: videoInput.metadata.dimensions.width,
        height: videoInput.metadata.dimensions.height,
      });

      const format = getVideoFormat(savedFile.fileName);
      const now = getCurrentDate();

      const metadata: VideoMetadata = {
        ...videoInput.metadata,
        title: videoInput.title,
        description: videoInput.description,
        fileName: savedFile.fileName,
        format,
        mimeType: getMimeType(format),
        size: savedFile.size,
        duration: videoInput.metadata.duration,
        orientation: videoInput.metadata.orientation,
        dimensions: videoInput.metadata.dimensions,
      };

      const video: Video = {
        id: videoId,

        title: videoInput.title.trim(),
        description: videoInput.description,

        uri: savedFile.uri,
        localUri: savedFile.uri,

        thumbnailUri: videoInput.thumbnailUri,

        status: 'ready',
        source: videoInput.source,

        metadata,
        camera: videoInput.camera,

        eventId: videoInput.eventId,
        albumId: videoInput.albumId,

        createdAt: now,
        updatedAt: now,
        recordedAt:
          videoInput.source === 'camera' ? now : undefined,

        syncStatus: 'pending' as SyncStatus,

        isFavorite: false,
        isDeleted: false,

        tags: videoInput.tags ?? [],
      };

      if (generateThumbnail) {
        try {
          const thumbnail =
            await ThumbnailStorageService.generateThumbnail({
              videoUri: savedFile.uri,
              videoId,
              eventId: videoInput.eventId,
              time: thumbnailTime,
              quality: 0.8,
            });

          video.thumbnailUri = thumbnail.uri;
        } catch {
          // La miniatura es opcional.
          // Un error al generarla no debe descartar el video.
        }
      }

      index.videos.push(video);

      try {
        await writeIndex(index);
      } catch (error) {
        // Evita dejar un video sin registrar si falla el índice.
        await VideoStorageService.deleteVideo(savedFile.uri);
        throw error;
      }

      return video;
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error
      ) {
        throw error;
      }

      throw createVideoError(
        'VIDEO_CREATION_FAILED',
        getErrorMessage(error),
        error,
      );
    }
  },

  /**
   * Obtiene un video por su identificador.
   */
  async getVideoById(id: ID): Promise<Video | null> {
    const index = await readIndex();

    return (
      index.videos.find(
        (video) => video.id === id && !video.isDeleted,
      ) ?? null
    );
  },

  /**
   * Obtiene un video por su URI local.
   */
  async getVideoByUri(uri: string): Promise<Video | null> {
    const index = await readIndex();

    return (
      index.videos.find(
        (video) =>
          (video.localUri === uri || video.uri === uri) &&
          !video.isDeleted,
      ) ?? null
    );
  },

  /**
   * Consulta videos con filtros, ordenamiento y paginación.
   */
  async listVideos(
    options: VideoQueryOptions = {},
  ): Promise<VideoListResult> {
    try {
      const index = await readIndex();

      const filters = options.filters ?? {
        isDeleted: false,
      };

      const sort = options.sort ?? {
        field: 'createdAt',
        order: 'desc',
      };

      const page = Math.max(
        1,
        options.pagination?.page ?? DEFAULT_PAGE,
      );

      const limit = Math.max(
        1,
        options.pagination?.limit ?? DEFAULT_LIMIT,
      );

      const filteredVideos = index.videos.filter(
        (video) => matchesFilters(video, filters),
      );

      const sortedVideos = sortVideos(
        filteredVideos,
        sort,
      );

      const total = sortedVideos.length;
      const totalPages = Math.ceil(total / limit);

      const startIndex = (page - 1) * limit;

      const videos = sortedVideos.slice(
        startIndex,
        startIndex + limit,
      );

      return {
        videos,
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      };
    } catch (error) {
      throw createVideoError(
        'VIDEO_QUERY_FAILED',
        getErrorMessage(error),
        error,
      );
    }
  },

  /**
   * Actualiza los datos de un video.
   */
  async updateVideo(
    id: ID,
    changes: UpdateVideoInput,
  ): Promise<Video> {
    try {
      const index = await readIndex();

      const videoIndex = index.videos.findIndex(
        (video) => video.id === id,
      );

      if (videoIndex === -1) {
        throw createVideoError(
          'VIDEO_NOT_FOUND',
          'No se encontró el video solicitado.',
        );
      }

      const currentVideo = index.videos[videoIndex];

      const updatedVideo: Video = {
        ...currentVideo,
        ...changes,

        metadata: {
          ...currentVideo.metadata,
        },

        updatedAt: getCurrentDate(),
      };

      index.videos[videoIndex] = updatedVideo;

      await writeIndex(index);

      return updatedVideo;
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error
      ) {
        throw error;
      }

      throw createVideoError(
        'VIDEO_UPDATE_FAILED',
        getErrorMessage(error),
        error,
      );
    }
  },

  /**
   * Cambia el estado de favorito de un video.
   */
  async toggleFavorite(id: ID): Promise<Video> {
    const video = await this.getVideoById(id);

    if (!video) {
      throw createVideoError(
        'VIDEO_NOT_FOUND',
        'No se encontró el video solicitado.',
      );
    }

    return this.updateVideo(id, {
      isFavorite: !video.isFavorite,
    });
  },

  /**
   * Marca un video como eliminado sin borrar el archivo.
   */
  async softDeleteVideo(id: ID): Promise<Video> {
    return this.updateVideo(id, {
      isDeleted: true,
    } as UpdateVideoInput);
  },

  /**
   * Elimina un video del índice y opcionalmente del dispositivo.
   */
  async deleteVideo(
    id: ID,
    options: DeleteVideoOptions = {},
  ): Promise<void> {
    try {
      const {
        permanently = true,
        deleteThumbnail = true,
      } = options;

      const index = await readIndex();

      const videoIndex = index.videos.findIndex(
        (video) => video.id === id,
      );

      if (videoIndex === -1) {
        throw createVideoError(
          'VIDEO_NOT_FOUND',
          'No se encontró el video solicitado.',
        );
      }

      const video = index.videos[videoIndex];

      if (!permanently) {
        index.videos[videoIndex] = {
          ...video,
          isDeleted: true,
          updatedAt: getCurrentDate(),
        };

        await writeIndex(index);
        return;
      }

      index.videos.splice(videoIndex, 1);

      await writeIndex(index);

      try {
        await VideoStorageService.deleteVideo(video.localUri);
      } catch (error) {
        // El registro ya fue eliminado; el archivo puede limpiarse después.
        throw createVideoError(
          'VIDEO_DELETION_FAILED',
          getErrorMessage(error),
          error,
        );
      }

      if (deleteThumbnail && video.thumbnailUri) {
        await ThumbnailStorageService.deleteThumbnail(
          video.thumbnailUri,
        );
      }
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error
      ) {
        throw error;
      }

      throw createVideoError(
        'VIDEO_DELETION_FAILED',
        getErrorMessage(error),
        error,
      );
    }
  },

  /**
   * Restaura un video marcado como eliminado.
   */
  async restoreVideo(id: ID): Promise<Video> {
    const index = await readIndex();

    const videoIndex = index.videos.findIndex(
      (video) => video.id === id,
    );

    if (videoIndex === -1) {
      throw createVideoError(
        'VIDEO_NOT_FOUND',
        'No se encontró el video solicitado.',
      );
    }

    const video = index.videos[videoIndex];

    if (!(await VideoStorageService.exists(video.localUri))) {
      throw createVideoError(
        'VIDEO_NOT_FOUND',
        'El archivo original ya no existe en el dispositivo.',
      );
    }

    index.videos[videoIndex] = {
      ...video,
      isDeleted: false,
      updatedAt: getCurrentDate(),
    };

    await writeIndex(index);

    return index.videos[videoIndex];
  },

  /**
   * Obtiene los videos de un evento.
   */
  async getVideosByEvent(
    eventId: ID,
  ): Promise<Video[]> {
    const result = await this.listVideos({
      filters: {
        eventId,
        isDeleted: false,
      },
      sort: {
        field: 'createdAt',
        order: 'desc',
      },
      pagination: {
        page: 1,
        limit: Number.MAX_SAFE_INTEGER,
      },
    });

    return result.videos;
  },

  /**
   * Obtiene los videos favoritos.
   */
  async getFavoriteVideos(): Promise<Video[]> {
    const result = await this.listVideos({
      filters: {
        isFavorite: true,
        isDeleted: false,
      },
      sort: {
        field: 'createdAt',
        order: 'desc',
      },
      pagination: {
        page: 1,
        limit: Number.MAX_SAFE_INTEGER,
      },
    });

    return result.videos;
  },

  /**
   * Actualiza el estado de procesamiento de un video.
   */
  async updateVideoStatus(
    id: ID,
    status: VideoStatus,
    error?: string,
  ): Promise<Video> {
    const index = await readIndex();

    const videoIndex = index.videos.findIndex(
      (video) => video.id === id,
    );

    if (videoIndex === -1) {
      throw createVideoError(
        'VIDEO_NOT_FOUND',
        'No se encontró el video solicitado.',
      );
    }

    const video = index.videos[videoIndex];

    const updatedVideo: Video = {
      ...video,
      status,
      error,
      updatedAt: getCurrentDate(),
    };

    index.videos[videoIndex] = updatedVideo;

    await writeIndex(index);

    return updatedVideo;
  },

  /**
   * Actualiza el estado de sincronización con la nube.
   */
  async updateSyncStatus(
    id: ID,
    syncStatus: SyncStatus,
    cloudUri?: string,
  ): Promise<Video> {
    const index = await readIndex();

    const videoIndex = index.videos.findIndex(
      (video) => video.id === id,
    );

    if (videoIndex === -1) {
      throw createVideoError(
        'VIDEO_NOT_FOUND',
        'No se encontró el video solicitado.',
      );
    }

    const video = index.videos[videoIndex];

    const updatedVideo: Video = {
      ...video,
      syncStatus,
      cloudUri: cloudUri ?? video.cloudUri,
      updatedAt: getCurrentDate(),
    };

    index.videos[videoIndex] = updatedVideo;

    await writeIndex(index);

    return updatedVideo;
  },

  /**
   * Obtiene estadísticas generales de los videos.
   */
  async getStatistics(
    eventId?: ID,
  ): Promise<VideoStatistics> {
    const result = await this.listVideos({
      filters: {
        eventId,
        isDeleted: false,
      },
      pagination: {
        page: 1,
        limit: Number.MAX_SAFE_INTEGER,
      },
    });

    const videos = result.videos;

    const totalDuration = videos.reduce(
      (total, video) => total + video.metadata.duration,
      0,
    );

    const totalSize = videos.reduce(
      (total, video) => total + video.metadata.size,
      0,
    );

    const favoriteCount = videos.filter(
      (video) => video.isFavorite,
    ).length;

    const uploadedCount = videos.filter(
      (video) => video.status === 'uploaded',
    ).length;

    const pendingUploadCount = videos.filter(
      (video) => video.syncStatus === 'pending',
    ).length;

    const failedCount = videos.filter(
      (video) => video.status === 'failed',
    ).length;

    return {
      totalVideos: videos.length,
      totalDuration,
      totalSize,
      favoriteCount,
      uploadedCount,
      pendingUploadCount,
      failedCount,
      averageDuration:
        videos.length > 0
          ? totalDuration / videos.length
          : 0,
      averageSize:
        videos.length > 0
          ? totalSize / videos.length
          : 0,
    };
  },

  /**
   * Comprueba si existe un video registrado.
   */
  async exists(id: ID): Promise<boolean> {
    const video = await this.getVideoById(id);

    return video !== null;
  },

  /**
   * Obtiene el número de videos registrados.
   */
  async count(eventId?: ID): Promise<number> {
    const result = await this.listVideos({
      filters: {
        eventId,
        isDeleted: false,
      },
      pagination: {
        page: 1,
        limit: Number.MAX_SAFE_INTEGER,
      },
    });

    return result.total;
  },

  /**
   * Obtiene todos los videos marcados como eliminados.
   */
  async getDeletedVideos(): Promise<Video[]> {
    const result = await this.listVideos({
      filters: {
        isDeleted: true,
      },
      pagination: {
        page: 1,
        limit: Number.MAX_SAFE_INTEGER,
      },
    });

    return result.videos;
  },

  /**
   * Elimina permanentemente todos los videos de la papelera.
   */
  async emptyTrash(): Promise<void> {
    const deletedVideos = await this.getDeletedVideos();

    for (const video of deletedVideos) {
      await this.deleteVideo(video.id, {
        permanently: true,
        deleteThumbnail: true,
      });
    }
  },

  /**
   * Obtiene la ruta del índice local.
   */
  getIndexUri,
};

export default VideoService;
