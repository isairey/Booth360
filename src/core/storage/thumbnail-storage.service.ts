
import * as FileSystem from 'expo-file-system/legacy';
import * as VideoThumbnails from 'expo-video-thumbnails';

/* -------------------------------------------------------------------------- */
/*                                    TYPES                                   */
/* -------------------------------------------------------------------------- */

export type ThumbnailStorageErrorCode =
  | 'STORAGE_UNAVAILABLE'
  | 'DIRECTORY_CREATION_FAILED'
  | 'VIDEO_NOT_FOUND'
  | 'THUMBNAIL_GENERATION_FAILED'
  | 'THUMBNAIL_NOT_FOUND'
  | 'SAVE_FAILED'
  | 'DELETE_FAILED'
  | 'UNKNOWN_ERROR';

export interface ThumbnailStorageError {
  code: ThumbnailStorageErrorCode;
  message: string;
  originalError?: unknown;
}

export interface ThumbnailMetadata {
  id: string;
  videoUri: string;
  uri: string;
  fileName: string;
  width: number;
  height: number;
  createdAt: string;
  eventId?: string;
  time: number;
}

export interface GenerateThumbnailOptions {
  videoUri: string;
  videoId?: string;
  eventId?: string;
  time?: number;
  quality?: number;
  width?: number;
  overwrite?: boolean;
}

export interface ThumbnailInfo {
  uri: string;
  exists: boolean;
  size: number;
  modificationTime?: number;
}

/* -------------------------------------------------------------------------- */
/*                                 CONSTANTS                                  */
/* -------------------------------------------------------------------------- */

const THUMBNAIL_DIRECTORY = 'thumbnails';

const DEFAULT_TIME = 1000;
const DEFAULT_QUALITY = 0.8;
const DEFAULT_WIDTH = 640;

const THUMBNAIL_EXTENSION = '.jpg';

/* -------------------------------------------------------------------------- */
/*                                   HELPERS                                  */
/* -------------------------------------------------------------------------- */

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Ha ocurrido un error al gestionar la miniatura.';
}

function createThumbnailError(
  code: ThumbnailStorageErrorCode,
  message: string,
  originalError?: unknown,
): ThumbnailStorageError {
  return {
    code,
    message,
    originalError,
  };
}

function getDocumentDirectory(): string {
  const directory = FileSystem.documentDirectory;

  if (!directory) {
    throw createThumbnailError(
      'STORAGE_UNAVAILABLE',
      'El almacenamiento local no está disponible.',
    );
  }

  return directory;
}

function sanitizeFileName(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .replace(/\.[^.]+$/, '')
    .toLowerCase();
}

function generateId(): string {
  return `${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 10)}`;
}

function joinUri(...parts: string[]): string {
  return parts
    .map((part, index) => {
      if (index === 0) {
        return part.replace(/\/+$/, '');
      }

      return part.replace(/^\/+|\/+$/g, '');
    })
    .join('/');
}

function getThumbnailDirectory(eventId?: string): string {
  const root = joinUri(
    getDocumentDirectory(),
    THUMBNAIL_DIRECTORY,
  );

  if (!eventId) {
    return root;
  }

  const safeEventId = sanitizeFileName(eventId);

  if (!safeEventId) {
    throw createThumbnailError(
      'SAVE_FAILED',
      'El identificador del evento no es válido.',
    );
  }

  return joinUri(root, safeEventId);
}

function generateThumbnailFileName(
  videoId?: string,
): string {
  const safeId = videoId
    ? sanitizeFileName(videoId)
    : generateId();

  return `${safeId || generateId()}${THUMBNAIL_EXTENSION}`;
}

async function ensureDirectory(uri: string): Promise<void> {
  try {
    const info = await FileSystem.getInfoAsync(uri);

    if (!info.exists) {
      await FileSystem.makeDirectoryAsync(uri, {
        intermediates: true,
      });
    }
  } catch (error) {
    throw createThumbnailError(
      'DIRECTORY_CREATION_FAILED',
      `No se pudo crear el directorio: ${uri}`,
      error,
    );
  }
}

async function getThumbnailInfo(
  uri: string,
): Promise<ThumbnailInfo> {
  const info = await FileSystem.getInfoAsync(uri);

  return {
    uri: info.uri,
    exists: info.exists,
    size:
      info.exists && 'size' in info
        ? info.size ?? 0
        : 0,
    modificationTime:
      info.exists && 'modificationTime' in info
        ? info.modificationTime
        : undefined,
  };
}

/* -------------------------------------------------------------------------- */
/*                         THUMBNAIL STORAGE SERVICE                          */
/* -------------------------------------------------------------------------- */

export const ThumbnailStorageService = {
  /**
   * Inicializa el directorio de miniaturas.
   */
  async initialize(): Promise<void> {
    try {
      await ensureDirectory(
        getThumbnailDirectory(),
      );
    } catch (error) {
      throw createThumbnailError(
        'STORAGE_UNAVAILABLE',
        getErrorMessage(error),
        error,
      );
    }
  },

  /**
   * Obtiene el directorio de miniaturas.
   */
  getDirectory(eventId?: string): string {
    return getThumbnailDirectory(eventId);
  },

  /**
   * Genera una miniatura a partir de un video.
   */
  async generateThumbnail(
    options: GenerateThumbnailOptions,
  ): Promise<ThumbnailMetadata> {
    try {
      const {
        videoUri,
        videoId,
        eventId,
        time = DEFAULT_TIME,
        quality = DEFAULT_QUALITY,
        width = DEFAULT_WIDTH,
        overwrite = false,
      } = options;

      if (!videoUri) {
        throw createThumbnailError(
          'VIDEO_NOT_FOUND',
          'La URI del video es obligatoria.',
        );
      }

      if (time < 0) {
        throw createThumbnailError(
          'THUMBNAIL_GENERATION_FAILED',
          'El tiempo del fotograma no puede ser negativo.',
        );
      }

      if (quality < 0 || quality > 1) {
        throw createThumbnailError(
          'THUMBNAIL_GENERATION_FAILED',
          'La calidad debe estar entre 0 y 1.',
        );
      }

      if (width <= 0) {
        throw createThumbnailError(
          'THUMBNAIL_GENERATION_FAILED',
          'El ancho de la miniatura debe ser mayor que cero.',
        );
      }

      const videoInfo = await FileSystem.getInfoAsync(
        videoUri,
      );

      if (
        !videoInfo.exists ||
        ('isDirectory' in videoInfo && videoInfo.isDirectory)
      ) {
        throw createThumbnailError(
          'VIDEO_NOT_FOUND',
          'No se encontró el video para generar su miniatura.',
        );
      }

      const directory = getThumbnailDirectory(eventId);

      await ensureDirectory(directory);

      const fileName = generateThumbnailFileName(
        videoId ?? videoUri.split('/').pop(),
      );

      const destinationUri = joinUri(
        directory,
        fileName,
      );

      const existing = await FileSystem.getInfoAsync(
        destinationUri,
      );

      if (existing.exists && !overwrite) {
        throw createThumbnailError(
          'SAVE_FAILED',
          'Ya existe una miniatura para este video.',
        );
      }

      if (existing.exists && overwrite) {
        await FileSystem.deleteAsync(destinationUri, {
          idempotent: true,
        });
      }

      const result = await VideoThumbnails.getThumbnailAsync(
        videoUri,
        {
          time,
          quality,
        },
      );

      if (!result.uri) {
        throw createThumbnailError(
          'THUMBNAIL_GENERATION_FAILED',
          'No se pudo obtener la imagen del video.',
        );
      }

      await FileSystem.copyAsync({
        from: result.uri,
        to: destinationUri,
      });

      const savedInfo = await getThumbnailInfo(
        destinationUri,
      );

      return {
        id: generateId(),
        videoUri,
        uri: destinationUri,
        fileName,
        width: result.width,
        height: result.height,
        createdAt: new Date().toISOString(),
        eventId,
        time,
      };
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error
      ) {
        throw error;
      }

      throw createThumbnailError(
        'THUMBNAIL_GENERATION_FAILED',
        getErrorMessage(error),
        error,
      );
    }
  },

  /**
   * Guarda una imagen existente como miniatura.
   */
  async saveThumbnail(
    sourceUri: string,
    fileName?: string,
    eventId?: string,
  ): Promise<string> {
    try {
      const sourceInfo = await FileSystem.getInfoAsync(
        sourceUri,
      );

      if (!sourceInfo.exists) {
        throw createThumbnailError(
          'THUMBNAIL_NOT_FOUND',
          'No se encontró la imagen de origen.',
        );
      }

      const directory = getThumbnailDirectory(eventId);

      await ensureDirectory(directory);

      const safeName = fileName
        ? sanitizeFileName(fileName)
        : generateId();

      const destinationUri = joinUri(
        directory,
        `${safeName || generateId()}${THUMBNAIL_EXTENSION}`,
      );

      await FileSystem.copyAsync({
        from: sourceUri,
        to: destinationUri,
      });

      return destinationUri;
    } catch (error) {
      throw createThumbnailError(
        'SAVE_FAILED',
        getErrorMessage(error),
        error,
      );
    }
  },

  /**
   * Obtiene información de una miniatura.
   */
  async getThumbnail(
    uri: string,
  ): Promise<ThumbnailInfo> {
    try {
      const info = await getThumbnailInfo(uri);

      if (!info.exists) {
        throw createThumbnailError(
          'THUMBNAIL_NOT_FOUND',
          'La miniatura solicitada no existe.',
        );
      }

      return info;
    } catch (error) {
      throw createThumbnailError(
        'THUMBNAIL_NOT_FOUND',
        getErrorMessage(error),
        error,
      );
    }
  },

  /**
   * Comprueba si una miniatura existe.
   */
  async exists(uri: string): Promise<boolean> {
    try {
      const info = await FileSystem.getInfoAsync(uri);

      return info.exists;
    } catch {
      return false;
    }
  },

  /**
   * Obtiene todas las miniaturas de un evento.
   */
  async listThumbnails(
    eventId?: string,
  ): Promise<ThumbnailInfo[]> {
    try {
      const directory = getThumbnailDirectory(eventId);

      await ensureDirectory(directory);

      const fileNames = await FileSystem.readDirectoryAsync(
        directory,
      );

      const thumbnails: ThumbnailInfo[] = [];

      for (const fileName of fileNames) {
        if (!/\.(jpg|jpeg|png|webp)$/i.test(fileName)) {
          continue;
        }

        const uri = joinUri(directory, fileName);
        const info = await getThumbnailInfo(uri);

        if (info.exists) {
          thumbnails.push(info);
        }
      }

      return thumbnails;
    } catch (error) {
      throw createThumbnailError(
        'UNKNOWN_ERROR',
        getErrorMessage(error),
        error,
      );
    }
  },

  /**
   * Elimina una miniatura.
   */
  async deleteThumbnail(uri: string): Promise<void> {
    try {
      await FileSystem.deleteAsync(uri, {
        idempotent: true,
      });
    } catch (error) {
      throw createThumbnailError(
        'DELETE_FAILED',
        getErrorMessage(error),
        error,
      );
    }
  },

  /**
   * Elimina todas las miniaturas de un evento.
   */
  async deleteEventThumbnails(
    eventId: string,
  ): Promise<void> {
    try {
      const directory = getThumbnailDirectory(eventId);

      const info = await FileSystem.getInfoAsync(directory);

      if (!info.exists) {
        return;
      }

      await FileSystem.deleteAsync(directory, {
        idempotent: true,
      });
    } catch (error) {
      throw createThumbnailError(
        'DELETE_FAILED',
        getErrorMessage(error),
        error,
      );
    }
  },

  /**
   * Obtiene el tamaño total de las miniaturas de un evento.
   */
  async getTotalStorageSize(
    eventId?: string,
  ): Promise<number> {
    const thumbnails = await this.listThumbnails(eventId);

    return thumbnails.reduce(
      (total, thumbnail) => total + thumbnail.size,
      0,
    );
  },

  /**
   * Genera el nombre de una miniatura.
   */
  generateFileName: generateThumbnailFileName,
};

export default ThumbnailStorageService;
