
import * as FileSystem from 'expo-file-system/legacy';
import * as MediaLibrary from 'expo-media-library';

import type {
    CreateVideoInput,
    Video,
} from '../types/video.types';

import {
    type VideoProcessingResult
} from './video-processing.service';

import { VideoService } from './video.service';

export interface VideoExportOptions {
  title?: string;
  description?: string;
  eventId?: string;
  albumId?: string;
  tags?: string[];

  saveToGallery?: boolean;
  deleteTemporaryFile?: boolean;
}

export interface VideoExportResult {
  success: boolean;
  video: Video;
  localUri: string;
  galleryUri?: string;
  fileSize: number;
  exportedAt: string;
}

export interface VideoGalleryPermission {
  granted: boolean;
  canAskAgain: boolean;
}

export type VideoExportErrorCode =
  | 'INVALID_SOURCE'
  | 'SOURCE_NOT_FOUND'
  | 'COPY_FAILED'
  | 'VIDEO_REGISTRATION_FAILED'
  | 'GALLERY_PERMISSION_DENIED'
  | 'GALLERY_EXPORT_FAILED'
  | 'FILE_DELETE_FAILED';

export class VideoExportError extends Error {
  constructor(
    message: string,
    public readonly code: VideoExportErrorCode,
    public readonly originalError?: unknown,
  ) {
    super(message);
    this.name = 'VideoExportError';
  }
}

const EXPORT_DIRECTORY = 'Booth360/exports/';

const sanitizeFileName = (value: string): string => {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 70);
};

const generateExportFileName = (title?: string): string => {
  const baseName = sanitizeFileName(
    title || 'Booth360_Video',
  );

  const timestamp = new Date()
    .toISOString()
    .replace(/[:.]/g, '-');

  return `${baseName}_${timestamp}.mp4`;
};

class VideoExportService {
  /**
   * Inicializa el directorio de exportaciones.
   */
  async initialize(): Promise<void> {
    const rootDirectory = FileSystem.documentDirectory;

    if (!rootDirectory) {
      throw new VideoExportError(
        'El almacenamiento local no está disponible.',
        'COPY_FAILED',
      );
    }

    const directory = `${rootDirectory}${EXPORT_DIRECTORY}`;

    try {
      const info = await FileSystem.getInfoAsync(directory);

      if (!info.exists) {
        await FileSystem.makeDirectoryAsync(directory, {
          intermediates: true,
        });
      }
    } catch (error) {
      throw new VideoExportError(
        'No se pudo preparar el directorio de exportación.',
        'COPY_FAILED',
        error,
      );
    }
  }

  /**
   * Consulta los permisos de la galería.
   */
  async getGalleryPermission(): Promise<VideoGalleryPermission> {
    const permission =
      await MediaLibrary.getPermissionsAsync(
        false,
        ['video'],
      );

    return {
      granted: permission.granted,
      canAskAgain: permission.canAskAgain,
    };
  }

  /**
   * Solicita permiso para guardar videos en la galería.
   */
  async requestGalleryPermission(): Promise<boolean> {
    const current = await this.getGalleryPermission();

    if (current.granted) {
      return true;
    }

    if (!current.canAskAgain) {
      return false;
    }

    const permission =
      await MediaLibrary.requestPermissionsAsync(
        false,
        ['video'],
      );

    return permission.granted;
  }

  /**
   * Copia un video procesado al almacenamiento permanente.
   */
  async copyToExportDirectory(
    sourceUri: string,
    title?: string,
  ): Promise<{
    uri: string;
    fileName: string;
    size: number;
  }> {
    if (!sourceUri) {
      throw new VideoExportError(
        'La URI del video de origen está vacía.',
        'INVALID_SOURCE',
      );
    }

    const sourceInfo =
      await FileSystem.getInfoAsync(sourceUri);

    if (!sourceInfo.exists) {
      throw new VideoExportError(
        'No se encontró el archivo de video.',
        'SOURCE_NOT_FOUND',
      );
    }

    await this.initialize();

    const rootDirectory = FileSystem.documentDirectory;

    if (!rootDirectory) {
      throw new VideoExportError(
        'El almacenamiento local no está disponible.',
        'COPY_FAILED',
      );
    }

    const fileName = generateExportFileName(title);
    const destinationUri =
      `${rootDirectory}${EXPORT_DIRECTORY}${fileName}`;

    try {
      await FileSystem.copyAsync({
        from: sourceUri,
        to: destinationUri,
      });

      const destinationInfo =
        await FileSystem.getInfoAsync(destinationUri);

      if (!destinationInfo.exists) {
        throw new Error(
          'El archivo no apareció después de copiarse.',
        );
      }

      const size =
        'size' in destinationInfo &&
        typeof destinationInfo.size === 'number'
          ? destinationInfo.size
          : 0;

      return {
        uri: destinationUri,
        fileName,
        size,
      };
    } catch (error) {
      throw new VideoExportError(
        'No se pudo copiar el video al almacenamiento permanente.',
        'COPY_FAILED',
        error,
      );
    }
  }

  /**
   * Guarda un video en la galería del dispositivo.
   */
  async saveToGallery(
    videoUri: string,
  ): Promise<string> {
    const permission =
      await this.requestGalleryPermission();

    if (!permission) {
      throw new VideoExportError(
        'No se concedieron permisos para guardar videos en la galería.',
        'GALLERY_PERMISSION_DENIED',
      );
    }

    try {
      const asset = await MediaLibrary.createAssetAsync(
        videoUri,
      );

      return asset.uri;
    } catch (error) {
      throw new VideoExportError(
        'No se pudo guardar el video en la galería.',
        'GALLERY_EXPORT_FAILED',
        error,
      );
    }
  }

  /**
   * Registra un video exportado en la biblioteca de Booth360.
   */
  async registerVideo(
    result: VideoProcessingResult,
    options: VideoExportOptions = {},
  ): Promise<Video> {
    const sourceInfo =
      await FileSystem.getInfoAsync(result.outputUri);

    if (!sourceInfo.exists) {
      throw new VideoExportError(
        'El archivo procesado ya no existe.',
        'SOURCE_NOT_FOUND',
      );
    }

    const exported = await this.copyToExportDirectory(
      result.outputUri,
      options.title,
    );

    const input: CreateVideoInput = {
      title: options.title || exported.fileName.replace(/\.mp4$/i, ''),
      description: options.description,
      uri: exported.uri,
      source: 'editor',
      eventId: options.eventId,
      albumId: options.albumId,
      tags: options.tags ?? ['booth360', 'edited'],
      metadata: {
        title: options.title || exported.fileName,
        description: options.description,
        fileName: exported.fileName,
        format: 'mp4',
        mimeType: 'video/mp4',
        size: exported.size,
        duration: result.duration,
        dimensions: {
          width: 0,
          height: 0,
        },
        frameRate: 30,
       resolution: '1080p',
        orientation: 'portrait',
        hasAudio: true,
      },
    };

    try {
      return await VideoService.createVideo(input);
    } catch (error) {
      // Evita dejar un archivo huérfano si falla el registro.
      try {
        await FileSystem.deleteAsync(exported.uri, {
          idempotent: true,
        });
      } catch {
        // El error principal es el fallo de registro.
      }

      throw new VideoExportError(
        'El video se guardó, pero no pudo registrarse en la biblioteca.',
        'VIDEO_REGISTRATION_FAILED',
        error,
      );
    }
  }

  /**
   * Flujo completo de exportación:
   * 1. Copia al almacenamiento permanente.
   * 2. Registra el video.
   * 3. Opcionalmente lo guarda en la galería.
   */
  async exportVideo(
    result: VideoProcessingResult,
    options: VideoExportOptions = {},
  ): Promise<VideoExportResult> {
    const video = await this.registerVideo(result, options);

    let galleryUri: string | undefined;

    if (options.saveToGallery) {
      galleryUri = await this.saveToGallery(video.localUri || video.uri);
    }

    if (options.deleteTemporaryFile) {
      await this.deleteTemporaryFile(result.outputUri);
    }

    return {
      success: true,
      video,
      localUri: video.localUri || video.uri,
      galleryUri,
      fileSize: video.metadata.size,
      exportedAt: new Date().toISOString(),
    };
  }

  /**
   * Elimina un archivo temporal después de exportarlo.
   */
  async deleteTemporaryFile(uri: string): Promise<void> {
    try {
      const info = await FileSystem.getInfoAsync(uri);

      if (info.exists) {
        await FileSystem.deleteAsync(uri, {
          idempotent: true,
        });
      }
    } catch (error) {
      throw new VideoExportError(
        'No se pudo eliminar el archivo temporal.',
        'FILE_DELETE_FAILED',
        error,
      );
    }
  }

  /**
   * Elimina un archivo exportado del almacenamiento local.
   */
  async deleteExportedFile(uri: string): Promise<void> {
    try {
      const info = await FileSystem.getInfoAsync(uri);

      if (info.exists) {
        await FileSystem.deleteAsync(uri, {
          idempotent: true,
        });
      }
    } catch (error) {
      throw new VideoExportError(
        'No se pudo eliminar el video exportado.',
        'FILE_DELETE_FAILED',
        error,
      );
    }
  }

  /**
   * Lista los archivos exportados.
   */
  async listExports(): Promise<string[]> {
    await this.initialize();

    const rootDirectory = FileSystem.documentDirectory;

    if (!rootDirectory) {
      return [];
    }

    const directory =
      `${rootDirectory}${EXPORT_DIRECTORY}`;

    try {
      return await FileSystem.readDirectoryAsync(directory);
    } catch {
      return [];
    }
  }

  /**
   * Obtiene el tamaño total de los videos exportados.
   */
  async getExportsSize(): Promise<number> {
    const files = await this.listExports();
    const rootDirectory = FileSystem.documentDirectory;

    if (!rootDirectory) {
      return 0;
    }

    let totalSize = 0;

    for (const fileName of files) {
      const uri =
        `${rootDirectory}${EXPORT_DIRECTORY}${fileName}`;

      const info = await FileSystem.getInfoAsync(uri);

      if (
        info.exists &&
        'size' in info &&
        typeof info.size === 'number'
      ) {
        totalSize += info.size;
      }
    }

    return totalSize;
  }
}

export const videoExportService = new VideoExportService();

export default videoExportService;
