
import * as FileSystem from 'expo-file-system/legacy';

/**
 * Booth360 - File Storage Service
 *
 * Servicio centralizado para administrar archivos locales.
 *
 * Responsabilidades:
 * - Crear directorios.
 * - Copiar y mover archivos.
 * - Eliminar archivos.
 * - Consultar información de archivos.
 * - Listar contenido de directorios.
 * - Gestionar rutas locales.
 * - Comprobar la existencia de archivos.
 *
 * No requiere conexión a Internet.
 */

export type FileStorageErrorCode =
  | 'INVALID_URI'
  | 'FILE_NOT_FOUND'
  | 'DIRECTORY_NOT_FOUND'
  | 'DIRECTORY_CREATION_FAILED'
  | 'FILE_COPY_FAILED'
  | 'FILE_MOVE_FAILED'
  | 'FILE_DELETE_FAILED'
  | 'FILE_READ_FAILED'
  | 'FILE_ALREADY_EXISTS'
  | 'STORAGE_UNAVAILABLE'
  | 'UNKNOWN_ERROR';

export interface FileStorageError {
  code: FileStorageErrorCode;
  message: string;
  uri?: string;
  originalError?: unknown;
}

export interface FileInfo {
  uri: string;
  exists: boolean;
  isDirectory: boolean;
  size: number;
  modificationTime?: number;
  md5?: string | null;
}

export interface DirectoryEntry {
  name: string;
  uri: string;
  isDirectory: boolean;
  size: number;
}

export interface CopyFileOptions {
  overwrite?: boolean;
  createDestinationDirectory?: boolean;
}

export interface MoveFileOptions {
  overwrite?: boolean;
  createDestinationDirectory?: boolean;
}

export interface CreateDirectoryOptions {
  intermediates?: boolean;
  idempotent?: boolean;
}

export interface ListDirectoryOptions {
  recursive?: boolean;
  includeDirectories?: boolean;
  includeFiles?: boolean;
}

const DIRECTORY_NAMES = {
  root: 'Booth360',
  videos: 'videos',
  photos: 'photos',
  thumbnails: 'thumbnails',
  events: 'events',
  temporary: 'temporary',
  exports: 'exports',
} as const;

const ROOT_DIRECTORY = FileSystem.documentDirectory
  ? `${FileSystem.documentDirectory}${DIRECTORY_NAMES.root}/`
  : null;

const CACHE_DIRECTORY = FileSystem.cacheDirectory;

function normalizeUri(uri: string): string {
  return uri.replace(/\/+/g, '/').replace(/\/$/, '');
}

function joinUri(...segments: string[]): string {
  const [first, ...rest] = segments;

  if (!first) {
    throw new Error('No se proporcionó una URI base.');
  }

  return normalizeUri(
    `${first}/${rest
      .filter(Boolean)
      .map((segment) => segment.replace(/^\/+|\/+$/g, ''))
      .join('/')}`,
  );
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Ha ocurrido un error desconocido al gestionar el archivo.';
}

function createStorageError(
  code: FileStorageErrorCode,
  message: string,
  uri?: string,
  originalError?: unknown,
): FileStorageError {
  return {
    code,
    message,
    uri,
    originalError,
  };
}

function sanitizeFileName(fileName: string): string {
  return fileName
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '_')
    .replace(/\s+/g, '_');
}

function getFileName(uri: string): string {
  const normalized = normalizeUri(uri);
  return normalized.split('/').pop() ?? '';
}

async function requireStorageDirectory(): Promise<string> {
  if (!ROOT_DIRECTORY) {
    throw createStorageError(
      'STORAGE_UNAVAILABLE',
      'El directorio de almacenamiento del dispositivo no está disponible.',
    );
  }

  return ROOT_DIRECTORY;
}

async function getFileInfoInternal(
  uri: string,
): Promise<FileInfo> {
  const info = await FileSystem.getInfoAsync(uri);

  return {
    uri: info.uri,
    exists: info.exists,
    isDirectory:
      info.exists && 'isDirectory' in info
        ? info.isDirectory
        : false,
    size:
      info.exists && 'size' in info
        ? info.size ?? 0
        : 0,
    modificationTime:
      info.exists && 'modificationTime' in info
        ? info.modificationTime
        : undefined,
    md5: null,
  };
}

async function ensureDirectory(
  uri: string,
  options: CreateDirectoryOptions = {},
): Promise<void> {
  const info = await FileSystem.getInfoAsync(uri);

  if (info.exists) {
    if (!('isDirectory' in info) || !info.isDirectory) {
      throw createStorageError(
        'DIRECTORY_CREATION_FAILED',
        'La ruta indicada existe, pero no es un directorio.',
        uri,
      );
    }

    return;
  }

  await FileSystem.makeDirectoryAsync(uri, {
    intermediates: options.intermediates ?? true,
  });
}

async function getParentDirectory(uri: string): Promise<string> {
  const normalized = normalizeUri(uri);
  const lastSlash = normalized.lastIndexOf('/');

  if (lastSlash <= 0) {
    throw createStorageError(
      'INVALID_URI',
      'No se pudo determinar el directorio de destino.',
      uri,
    );
  }

  return normalized.substring(0, lastSlash);
}

const FileStorageService = {
  /**
   * Obtiene el directorio principal de Booth360.
   */
  async getRootDirectory(): Promise<string> {
    return requireStorageDirectory();
  },

  /**
   * Obtiene el directorio de caché del dispositivo.
   */
  getCacheDirectory(): string | null {
    return CACHE_DIRECTORY;
  },

  /**
   * Obtiene la ruta de un directorio administrado.
   */
  async getDirectory(
    name: keyof typeof DIRECTORY_NAMES,
  ): Promise<string> {
    const root = await requireStorageDirectory();

    if (name === 'root') {
      return root;
    }

    return joinUri(root, DIRECTORY_NAMES[name]) + '/';
  },

  /**
   * Inicializa la estructura de directorios de Booth360.
   */
  async initialize(): Promise<void> {
    const root = await requireStorageDirectory();

    await ensureDirectory(root);

    const directories = [
      'videos',
      'photos',
      'thumbnails',
      'events',
      'temporary',
      'exports',
    ] as const;

    for (const directory of directories) {
      await ensureDirectory(
        joinUri(root, directory),
      );
    }
  },

  /**
   * Crea un directorio.
   */
  async createDirectory(
    uri: string,
    options: CreateDirectoryOptions = {},
  ): Promise<string> {
    try {
      await ensureDirectory(uri, options);
      return uri;
    } catch (error) {
      throw createStorageError(
        'DIRECTORY_CREATION_FAILED',
        getErrorMessage(error),
        uri,
        error,
      );
    }
  },

  /**
   * Crea un directorio dentro de la estructura de Booth360.
   */
  async createAppDirectory(
    name: string,
  ): Promise<string> {
    const root = await requireStorageDirectory();
    const safeName = sanitizeFileName(name);

    if (!safeName) {
      throw createStorageError(
        'INVALID_URI',
        'El nombre del directorio no es válido.',
      );
    }

    const uri = joinUri(root, safeName);

    await ensureDirectory(uri);

    return `${uri}/`;
  },

  /**
   * Comprueba si un archivo o directorio existe.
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
   * Obtiene información de un archivo.
   */
  async getFileInfo(uri: string): Promise<FileInfo> {
    try {
      return await getFileInfoInternal(uri);
    } catch (error) {
      throw createStorageError(
        'FILE_READ_FAILED',
        getErrorMessage(error),
        uri,
        error,
      );
    }
  },

  /**
   * Obtiene información de un directorio.
   */
  async getDirectoryInfo(uri: string): Promise<FileInfo> {
    return this.getFileInfo(uri);
  },

  /**
   * Copia un archivo.
   */
  async copyFile(
    sourceUri: string,
    destinationUri: string,
    options: CopyFileOptions = {},
  ): Promise<string> {
    try {
      const sourceInfo = await getFileInfoInternal(sourceUri);

      if (!sourceInfo.exists || sourceInfo.isDirectory) {
        throw createStorageError(
          'FILE_NOT_FOUND',
          'El archivo de origen no existe o no es un archivo válido.',
          sourceUri,
        );
      }

      const destinationInfo =
        await getFileInfoInternal(destinationUri);

      if (destinationInfo.exists && !options.overwrite) {
        throw createStorageError(
          'FILE_ALREADY_EXISTS',
          'Ya existe un archivo en la ubicación de destino.',
          destinationUri,
        );
      }

      if (options.createDestinationDirectory) {
        const parent = await getParentDirectory(destinationUri);
        await ensureDirectory(parent);
      }

      if (destinationInfo.exists && options.overwrite) {
        await FileSystem.deleteAsync(destinationUri, {
          idempotent: true,
        });
      }

      await FileSystem.copyAsync({
        from: sourceUri,
        to: destinationUri,
      });

      return destinationUri;
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'FILE_ALREADY_EXISTS'
      ) {
        throw error;
      }

      throw createStorageError(
        'FILE_COPY_FAILED',
        getErrorMessage(error),
        destinationUri,
        error,
      );
    }
  },

  /**
   * Mueve un archivo.
   */
  async moveFile(
    sourceUri: string,
    destinationUri: string,
    options: MoveFileOptions = {},
  ): Promise<string> {
    try {
      const sourceInfo = await getFileInfoInternal(sourceUri);

      if (!sourceInfo.exists || sourceInfo.isDirectory) {
        throw createStorageError(
          'FILE_NOT_FOUND',
          'El archivo de origen no existe.',
          sourceUri,
        );
      }

      const destinationInfo =
        await getFileInfoInternal(destinationUri);

      if (destinationInfo.exists && !options.overwrite) {
        throw createStorageError(
          'FILE_ALREADY_EXISTS',
          'Ya existe un archivo en la ubicación de destino.',
          destinationUri,
        );
      }

      if (options.createDestinationDirectory) {
        const parent = await getParentDirectory(destinationUri);
        await ensureDirectory(parent);
      }

      if (destinationInfo.exists && options.overwrite) {
        await FileSystem.deleteAsync(destinationUri, {
          idempotent: true,
        });
      }

      await FileSystem.moveAsync({
        from: sourceUri,
        to: destinationUri,
      });

      return destinationUri;
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'FILE_ALREADY_EXISTS'
      ) {
        throw error;
      }

      throw createStorageError(
        'FILE_MOVE_FAILED',
        getErrorMessage(error),
        destinationUri,
        error,
      );
    }
  },

  /**
   * Elimina un archivo.
   */
  async deleteFile(uri: string): Promise<void> {
    try {
      const info = await FileSystem.getInfoAsync(uri);

      if (!info.exists) {
        return;
      }

      if ('isDirectory' in info && info.isDirectory) {
        throw createStorageError(
          'FILE_DELETE_FAILED',
          'La ruta indicada es un directorio, no un archivo.',
          uri,
        );
      }

      await FileSystem.deleteAsync(uri, {
        idempotent: true,
      });
    } catch (error) {
      throw createStorageError(
        'FILE_DELETE_FAILED',
        getErrorMessage(error),
        uri,
        error,
      );
    }
  },

  /**
   * Elimina un directorio y su contenido.
   */
  async deleteDirectory(uri: string): Promise<void> {
    try {
      await FileSystem.deleteAsync(uri, {
        idempotent: true,
      });
    } catch (error) {
      throw createStorageError(
        'FILE_DELETE_FAILED',
        getErrorMessage(error),
        uri,
        error,
      );
    }
  },

  /**
   * Lista los archivos de un directorio.
   */
  async listDirectory(
    uri: string,
    options: ListDirectoryOptions = {},
  ): Promise<DirectoryEntry[]> {
    try {
      const directoryInfo = await getFileInfoInternal(uri);

      if (!directoryInfo.exists || !directoryInfo.isDirectory) {
        throw createStorageError(
          'DIRECTORY_NOT_FOUND',
          'El directorio no existe.',
          uri,
        );
      }

      const names = await FileSystem.readDirectoryAsync(uri);

      const entries: DirectoryEntry[] = [];

      for (const name of names) {
        const entryUri = joinUri(uri, name);
        const info = await getFileInfoInternal(entryUri);

        if (
          info.isDirectory &&
          options.includeDirectories === false
        ) {
          continue;
        }

        if (
          !info.isDirectory &&
          options.includeFiles === false
        ) {
          continue;
        }

        entries.push({
          name,
          uri: entryUri,
          isDirectory: info.isDirectory,
          size: info.size,
        });

        if (info.isDirectory && options.recursive) {
          const children = await this.listDirectory(
            entryUri,
            options,
          );

          entries.push(...children);
        }
      }

      return entries;
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'DIRECTORY_NOT_FOUND'
      ) {
        throw error;
      }

      throw createStorageError(
        'FILE_READ_FAILED',
        getErrorMessage(error),
        uri,
        error,
      );
    }
  },

  /**
   * Genera una ruta para un archivo nuevo.
   */
  async generateFileUri(
    directory: keyof typeof DIRECTORY_NAMES,
    fileName: string,
  ): Promise<string> {
    const safeName = sanitizeFileName(fileName);

    if (!safeName) {
      throw createStorageError(
        'INVALID_URI',
        'El nombre del archivo no es válido.',
      );
    }

    const directoryUri = await this.getDirectory(directory);

    return joinUri(directoryUri, safeName);
  },

  /**
   * Obtiene el tamaño de un archivo.
   */
  async getFileSize(uri: string): Promise<number> {
    const info = await getFileInfoInternal(uri);

    if (!info.exists) {
      throw createStorageError(
        'FILE_NOT_FOUND',
        'No se encontró el archivo.',
        uri,
      );
    }

    return info.size;
  },

  /**
   * Limpia los archivos temporales de Booth360.
   */
  async clearTemporaryFiles(): Promise<void> {
    const temporaryDirectory = await this.getDirectory('temporary');

    const files = await this.listDirectory(
      temporaryDirectory,
      {
        recursive: true,
      },
    );

    for (const file of files) {
      if (!file.isDirectory) {
        await this.deleteFile(file.uri);
      }
    }
  },

  /**
   * Obtiene el nombre de un archivo a partir de su URI.
   */
  getFileName,

  /**
   * Sanitiza un nombre de archivo.
   */
  sanitizeFileName,
};

export default FileStorageService;
