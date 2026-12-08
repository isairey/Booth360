
import * as FileSystem from 'expo-file-system/legacy';

import type {
    VideoOrientation,
} from '../../types/common.types';

/* -------------------------------------------------------------------------- */
/*                                   TYPES                                    */
/* -------------------------------------------------------------------------- */

export type VideoStorageErrorCode =
  | 'STORAGE_UNAVAILABLE'
  | 'DIRECTORY_CREATION_FAILED'
  | 'VIDEO_NOT_FOUND'
  | 'INVALID_VIDEO_URI'
  | 'SAVE_FAILED'
  | 'DELETE_FAILED'
  | 'MOVE_FAILED'
  | 'RENAME_FAILED'
  | 'LIST_FAILED'
  | 'UNKNOWN_ERROR';

export interface VideoStorageError {
  code: VideoStorageErrorCode;
  message: string;
  originalError?: unknown;
}

export interface VideoMetadata {
  id: string;
  name: string;
  uri: string;
  fileName: string;
  mimeType: string;
  size: number;
  duration: number;
  orientation: VideoOrientation;
  createdAt: string;
  modifiedAt?: string;
  eventId?: string;
  width?: number;
  height?: number;
}

export interface SaveVideoOptions {
  sourceUri: string;
  fileName?: string;
  eventId?: string;
  duration?: number;
  orientation?: VideoOrientation;
  width?: number;
  height?: number;
  overwrite?: boolean;
}

export interface ListVideosOptions {
  eventId?: string;
  sortBy?: 'name' | 'date' | 'size';
  order?: 'asc' | 'desc';
}

export interface VideoFileInfo {
  uri: string;
  exists: boolean;
  size: number;
  modificationTime?: number;
  isDirectory: boolean;
}

/* -------------------------------------------------------------------------- */
/*                                CONFIGURATION                               */
/* -------------------------------------------------------------------------- */

const VIDEO_DIRECTORY = 'videos';

const VIDEO_MIME_TYPE = 'video/mp4';

const VIDEO_EXTENSION = '.mp4';

const DEFAULT_ORIENTATION: VideoOrientation = 'portrait';

/* -------------------------------------------------------------------------- */
/*                                   HELPERS                                  */
/* -------------------------------------------------------------------------- */

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Ha ocurrido un error inesperado al gestionar el video.';
}

function createVideoStorageError(
  code: VideoStorageErrorCode,
  message: string,
  originalError?: unknown,
): VideoStorageError {
  return {
    code,
    message,
    originalError,
  };
}

function getDocumentDirectory(): string {
  const directory = FileSystem.documentDirectory;

  if (!directory) {
    throw createVideoStorageError(
      'STORAGE_UNAVAILABLE',
      'El almacenamiento local no está disponible.',
    );
  }

  return directory;
}

function sanitizeFileName(fileName: string): string {
  return fileName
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

function generateFileName(name?: string): string {
  const timestamp = new Date()
    .toISOString()
    .replace(/[:.]/g, '-');

  const baseName = name
    ? sanitizeFileName(name)
    : `booth360-${timestamp}`;

  return `${baseName || `video-${timestamp}`}${VIDEO_EXTENSION}`;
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

function getEventDirectory(eventId: string): string {
  const safeEventId = sanitizeFileName(eventId);

  if (!safeEventId) {
    throw createVideoStorageError(
      'INVALID_VIDEO_URI',
      'El identificador del evento no es válido.',
    );
  }

  return joinUri(
    getDocumentDirectory(),
    VIDEO_DIRECTORY,
    safeEventId,
  );
}

function getVideoDirectory(eventId?: string): string {
  return eventId
    ? getEventDirectory(eventId)
    : joinUri(getDocumentDirectory(), VIDEO_DIRECTORY);
}

function getFileNameFromUri(uri: string): string {
  return uri.split('/').pop() ?? 'video.mp4';
}

function getExtension(fileName: string): string {
  const extension = fileName.split('.').pop()?.toLowerCase();

  return extension ? `.${extension}` : VIDEO_EXTENSION;
}

function getMimeType(fileName: string): string {
  const extension = getExtension(fileName);

  switch (extension) {
    case '.mov':
      return 'video/quicktime';
    case '.webm':
      return 'video/webm';
    case '.m4v':
      return 'video/x-m4v';
    default:
      return VIDEO_MIME_TYPE;
  }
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
    throw createVideoStorageError(
      'DIRECTORY_CREATION_FAILED',
      `No se pudo crear el directorio: ${uri}`,
      error,
    );
  }
}

async function getFileInfo(uri: string): Promise<VideoFileInfo> {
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
    isDirectory:
      info.exists && 'isDirectory' in info
        ? info.isDirectory
        : false,
  };
}

/* -------------------------------------------------------------------------- */
/*                            VIDEO STORAGE SERVICE                           */
/* -------------------------------------------------------------------------- */

export const VideoStorageService = {
  /**
   * Inicializa el directorio principal de videos.
   */
  async initialize(): Promise<void> {
    try {
      await ensureDirectory(
        joinUri(getDocumentDirectory(), VIDEO_DIRECTORY),
      );
    } catch (error) {
      throw createVideoStorageError(
        'STORAGE_UNAVAILABLE',
        getErrorMessage(error),
        error,
      );
    }
  },

  /**
   * Obtiene el directorio de almacenamiento de videos.
   */
  getDirectory(eventId?: string): string {
    return getVideoDirectory(eventId);
  },

  /**
   * Guarda un video en el almacenamiento local.
   */
  async saveVideo(
    options: SaveVideoOptions,
  ): Promise<VideoMetadata> {
    try {
      const {
        sourceUri,
        fileName,
        eventId,
        duration = 0,
        orientation = DEFAULT_ORIENTATION,
        width,
        height,
        overwrite = false,
      } = options;

      if (!sourceUri) {
        throw createVideoStorageError(
          'INVALID_VIDEO_URI',
          'La URI del video de origen es obligatoria.',
        );
      }

      const sourceInfo = await getFileInfo(sourceUri);

      if (!sourceInfo.exists || sourceInfo.isDirectory) {
        throw createVideoStorageError(
          'VIDEO_NOT_FOUND',
          'No se encontró el archivo de video de origen.',
        );
      }

      const directory = getVideoDirectory(eventId);

      await ensureDirectory(directory);

      let finalFileName = generateFileName(
        fileName ?? getFileNameFromUri(sourceUri),
      );

      let destinationUri = joinUri(directory, finalFileName);

      const existingFile = await FileSystem.getInfoAsync(
        destinationUri,
      );

      if (existingFile.exists && !overwrite) {
        const uniqueName = `${Date.now()}-${finalFileName}`;

        finalFileName = uniqueName;
        destinationUri = joinUri(directory, finalFileName);
      }

      if (existingFile.exists && overwrite) {
        await FileSystem.deleteAsync(destinationUri, {
          idempotent: true,
        });
      }

      await FileSystem.copyAsync({
        from: sourceUri,
        to: destinationUri,
      });

      const savedInfo = await getFileInfo(destinationUri);

      return {
        id: generateId(),
        name: finalFileName.replace(/\.[^.]+$/, ''),
        uri: destinationUri,
        fileName: finalFileName,
        mimeType: getMimeType(finalFileName),
        size: savedInfo.size,
        duration,
        orientation,
        createdAt: new Date().toISOString(),
        modifiedAt: savedInfo.modificationTime
          ? new Date(
              savedInfo.modificationTime * 1000,
            ).toISOString()
          : undefined,
        eventId,
        width,
        height,
      };
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error
      ) {
        throw error;
      }

      throw createVideoStorageError(
        'SAVE_FAILED',
        getErrorMessage(error),
        error,
      );
    }
  },

  /**
   * Obtiene información de un video guardado.
   */
  async getVideo(uri: string): Promise<VideoFileInfo> {
    try {
      const info = await getFileInfo(uri);

      if (!info.exists || info.isDirectory) {
        throw createVideoStorageError(
          'VIDEO_NOT_FOUND',
          'El video solicitado no existe.',
        );
      }

      return info;
    } catch (error) {
      throw createVideoStorageError(
        'VIDEO_NOT_FOUND',
        getErrorMessage(error),
        error,
      );
    }
  },

  /**
   * Comprueba si un video existe.
   */
  async exists(uri: string): Promise<boolean> {
    try {
      const info = await FileSystem.getInfoAsync(uri);

      return info.exists && !(
        'isDirectory' in info && info.isDirectory
      );
    } catch {
      return false;
    }
  },

  /**
   * Obtiene todos los videos almacenados.
   */
  async listVideos(
    options: ListVideosOptions = {},
  ): Promise<VideoMetadata[]> {
    try {
      const {
        eventId,
        sortBy = 'date',
        order = 'desc',
      } = options;

      const directory = getVideoDirectory(eventId);

      await ensureDirectory(directory);

      const fileNames = await FileSystem.readDirectoryAsync(
        directory,
      );

      const videos: VideoMetadata[] = [];

      for (const fileName of fileNames) {
        const uri = joinUri(directory, fileName);
        const info = await getFileInfo(uri);

        if (!info.exists || info.isDirectory) {
          continue;
        }

        const extension = getExtension(fileName);

        if (
          !['.mp4', '.mov', '.webm', '.m4v'].includes(extension)
        ) {
          continue;
        }

        videos.push({
          id: uri,
          name: fileName.replace(/\.[^.]+$/, ''),
          uri,
          fileName,
          mimeType: getMimeType(fileName),
          size: info.size,
          duration: 0,
          orientation: DEFAULT_ORIENTATION,
          createdAt: info.modificationTime
            ? new Date(
                info.modificationTime * 1000,
              ).toISOString()
            : new Date().toISOString(),
          modifiedAt: info.modificationTime
            ? new Date(
                info.modificationTime * 1000,
              ).toISOString()
            : undefined,
          eventId,
        });
      }

      videos.sort((a, b) => {
        let comparison = 0;

        switch (sortBy) {
          case 'name':
            comparison = a.name.localeCompare(b.name);
            break;

          case 'size':
            comparison = a.size - b.size;
            break;

          case 'date':
          default:
            comparison =
              new Date(a.createdAt).getTime() -
              new Date(b.createdAt).getTime();
            break;
        }

        return order === 'asc' ? comparison : -comparison;
      });

      return videos;
    } catch (error) {
      throw createVideoStorageError(
        'LIST_FAILED',
        getErrorMessage(error),
        error,
      );
    }
  },

  /**
   * Elimina un video del almacenamiento local.
   */
  async deleteVideo(uri: string): Promise<void> {
    try {
      const info = await FileSystem.getInfoAsync(uri);

      if (!info.exists) {
        return;
      }

      await FileSystem.deleteAsync(uri, {
        idempotent: true,
      });
    } catch (error) {
      throw createVideoStorageError(
        'DELETE_FAILED',
        getErrorMessage(error),
        error,
      );
    }
  },

  /**
   * Mueve un video a otro directorio.
   */
  async moveVideo(
    sourceUri: string,
    destinationEventId?: string,
  ): Promise<string> {
    try {
      const sourceInfo = await getFileInfo(sourceUri);

      if (!sourceInfo.exists || sourceInfo.isDirectory) {
        throw createVideoStorageError(
          'VIDEO_NOT_FOUND',
          'No se encontró el video que deseas mover.',
        );
      }

      const destinationDirectory = getVideoDirectory(
        destinationEventId,
      );

      await ensureDirectory(destinationDirectory);

      const fileName = getFileNameFromUri(sourceUri);

      let destinationUri = joinUri(
        destinationDirectory,
        fileName,
      );

      const existingFile = await FileSystem.getInfoAsync(
        destinationUri,
      );

      if (existingFile.exists) {
        destinationUri = joinUri(
          destinationDirectory,
          `${Date.now()}-${fileName}`,
        );
      }

      await FileSystem.moveAsync({
        from: sourceUri,
        to: destinationUri,
      });

      return destinationUri;
    } catch (error) {
      throw createVideoStorageError(
        'MOVE_FAILED',
        getErrorMessage(error),
        error,
      );
    }
  },

  /**
   * Renombra un video sin modificar su contenido.
   */
  async renameVideo(
    uri: string,
    newName: string,
  ): Promise<string> {
    try {
      if (!newName.trim()) {
        throw createVideoStorageError(
          'RENAME_FAILED',
          'El nuevo nombre no puede estar vacío.',
        );
      }

      const info = await getFileInfo(uri);

      if (!info.exists || info.isDirectory) {
        throw createVideoStorageError(
          'VIDEO_NOT_FOUND',
          'No se encontró el video que deseas renombrar.',
        );
      }

      const directory = uri.substring(
        0,
        uri.lastIndexOf('/'),
      );

      const extension = getExtension(
        getFileNameFromUri(uri),
      );

      const safeName = sanitizeFileName(newName);

      if (!safeName) {
        throw createVideoStorageError(
          'RENAME_FAILED',
          'El nombre proporcionado no es válido.',
        );
      }

      const destinationUri = joinUri(
        directory,
        `${safeName}${extension}`,
      );

      if (destinationUri === uri) {
        return uri;
      }

      const destinationInfo = await FileSystem.getInfoAsync(
        destinationUri,
      );

      if (destinationInfo.exists) {
        throw createVideoStorageError(
          'RENAME_FAILED',
          'Ya existe un video con ese nombre.',
        );
      }

      await FileSystem.moveAsync({
        from: uri,
        to: destinationUri,
      });

      return destinationUri;
    } catch (error) {
      throw createVideoStorageError(
        'RENAME_FAILED',
        getErrorMessage(error),
        error,
      );
    }
  },

  /**
   * Obtiene el tamaño de un video en bytes.
   */
  async getVideoSize(uri: string): Promise<number> {
    const info = await this.getVideo(uri);

    return info.size;
  },

  /**
   * Elimina todos los videos de un evento.
   */
  async deleteEventVideos(eventId: string): Promise<void> {
    try {
      const directory = getVideoDirectory(eventId);

      const info = await FileSystem.getInfoAsync(directory);

      if (!info.exists) {
        return;
      }

      await FileSystem.deleteAsync(directory, {
        idempotent: true,
      });
    } catch (error) {
      throw createVideoStorageError(
        'DELETE_FAILED',
        getErrorMessage(error),
        error,
      );
    }
  },

  /**
   * Obtiene el tamaño total de los videos almacenados.
   */
  async getTotalStorageSize(
    eventId?: string,
  ): Promise<number> {
    const videos = await this.listVideos({
      eventId,
      sortBy: 'date',
    });

    return videos.reduce(
      (total, video) => total + video.size,
      0,
    );
  },

  /**
   * Genera un nombre de archivo único.
   */
  generateFileName,
};

export default VideoStorageService;
