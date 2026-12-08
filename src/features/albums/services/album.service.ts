
/**
 * Booth360 - Album Service
 *
 * Local-first persistence and business logic for event albums.
 *
 * Responsibilities:
 * - Album CRUD operations
 * - Local JSON persistence
 * - Event relationships
 * - Video associations and ordering
 * - Album statistics
 * - Storage configuration
 * - Synchronization states
 * - QR code metadata
 *
 * Google Drive uploads and QR image generation are handled by
 * their respective infrastructure services.
 */

import * as FileSystem from 'expo-file-system/legacy';

import { EventService } from '../../events/services/event.service';

import type {
    AddAlbumVideoInput,
    Album,
    AlbumFilters,
    AlbumListResult,
    AlbumOperationResult,
    AlbumPagination,
    AlbumPublishResult,
    AlbumQRCode,
    AlbumSort,
    AlbumStatistics,
    AlbumStorage,
    AlbumSyncOptions,
    AlbumSyncResult,
    AlbumVideo,
    CreateAlbumInput,
    ReorderAlbumVideosInput,
    UpdateAlbumInput,
    UpdateAlbumVideoInput,
} from '../types/album.types';

import {
    ALBUM_LIMITS,
    DEFAULT_ALBUM_SORT,
    DEFAULT_ALBUM_STATISTICS,
    DEFAULT_ALBUM_STATUS,
    DEFAULT_ALBUM_STORAGE,
    DEFAULT_ALBUM_SYNC_STATUS,
    DEFAULT_ALBUM_VISIBILITY,
} from '../types/album.types';

/* -------------------------------------------------------------------------- */
/*                                  CONSTANTS                                 */
/* -------------------------------------------------------------------------- */

const ROOT_DIRECTORY = 'Booth360';
const ALBUMS_DIRECTORY = `${ROOT_DIRECTORY}/albums`;
const INDEX_FILE = 'albums.json';

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 20;

const INDEX_VERSION = 1;

/* -------------------------------------------------------------------------- */
/*                              INTERNAL TYPES                                */
/* -------------------------------------------------------------------------- */

interface AlbumIndex {
  version: number;
  updatedAt: string;
  albums: Album[];
  albumVideos: Record<string, AlbumVideo[]>;
}

interface AlbumQueryResult {
  albums: Album[];
  pagination: AlbumPagination;
}

/* -------------------------------------------------------------------------- */
/*                              HELPER FUNCTIONS                              */
/* -------------------------------------------------------------------------- */

function createId(): string {
  return `album_${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 10)}`;
}

function createVideoAssociationId(): string {
  return `album_video_${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 9)}`;
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function createSlug(value: string): string {
  return normalizeText(value)
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function isValidDate(value: string): boolean {
  return !Number.isNaN(new Date(value).getTime());
}

function createDefaultStatistics(
  videoCount = 0,
): AlbumStatistics {
  return {
    ...DEFAULT_ALBUM_STATISTICS,
    totalVideos: videoCount,
    availableVideos: videoCount,
  };
}

function createDefaultIndex(): AlbumIndex {
  return {
    version: INDEX_VERSION,
    updatedAt: new Date().toISOString(),
    albums: [],
    albumVideos: {},
  };
}

function createPagination(
  total: number,
  page: number,
  limit: number,
): AlbumPagination {
  const totalPages = Math.ceil(total / limit);

  return {
    page,
    limit,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
  };
}

function compareValues(
  first: unknown,
  second: unknown,
): number {
  if (first === second) return 0;

  if (first === undefined || first === null) return -1;
  if (second === undefined || second === null) return 1;

  if (typeof first === 'number' && typeof second === 'number') {
    return first - second;
  }

  return String(first).localeCompare(String(second), 'es', {
    numeric: true,
    sensitivity: 'base',
  });
}

/* -------------------------------------------------------------------------- */
/*                              ALBUM SERVICE                                 */
/* -------------------------------------------------------------------------- */

class AlbumServiceClass {
  private index: AlbumIndex | null = null;

  private initialized = false;

  private initializationPromise: Promise<void> | null = null;

  private operationQueue: Promise<void> = Promise.resolve();

  private indexUri: string | null = null;

  /* ------------------------------------------------------------------------ */
  /*                              INITIALIZATION                              */
  /* ------------------------------------------------------------------------ */

  private async ensureInitialized(): Promise<void> {
    if (this.initialized) return;

    if (this.initializationPromise) {
      return this.initializationPromise;
    }

    this.initializationPromise = this.initializeStorage();

    try {
      await this.initializationPromise;
    } catch (error) {
      this.initializationPromise = null;
      throw error;
    }
  }

  private async initializeStorage(): Promise<void> {
    const documentDirectory = FileSystem.documentDirectory;

    if (!documentDirectory) {
      throw new Error(
        'El directorio de almacenamiento de Booth360 no está disponible.',
      );
    }

    const rootUri = `${documentDirectory}${ROOT_DIRECTORY}/`;
    const albumsUri = `${documentDirectory}${ALBUMS_DIRECTORY}/`;
    const indexUri = `${albumsUri}${INDEX_FILE}`;

    await FileSystem.makeDirectoryAsync(rootUri, {
      intermediates: true,
    });

    await FileSystem.makeDirectoryAsync(albumsUri, {
      intermediates: true,
    });

    const indexInfo = await FileSystem.getInfoAsync(indexUri);

    if (indexInfo.exists) {
      const content = await FileSystem.readAsStringAsync(indexUri);

      try {
        const parsed = JSON.parse(content) as Partial<AlbumIndex>;

        this.index = {
          version: INDEX_VERSION,
          updatedAt: parsed.updatedAt || new Date().toISOString(),
          albums: Array.isArray(parsed.albums) ? parsed.albums : [],
          albumVideos:
            parsed.albumVideos &&
            typeof parsed.albumVideos === 'object'
              ? parsed.albumVideos
              : {},
        };
      } catch {
        throw new Error(
          'No se pudo leer el índice de álbumes. El archivo puede estar dañado.',
        );
      }
    } else {
      this.index = createDefaultIndex();
      this.indexUri = indexUri;

      await this.writeIndex();
    }

    this.indexUri = indexUri;
    this.initialized = true;
  }

  /* ------------------------------------------------------------------------ */
  /*                             OPERATION QUEUE                              */
  /* ------------------------------------------------------------------------ */

  private enqueue<T>(
    operation: () => Promise<T>,
  ): Promise<T> {
    const result = this.operationQueue.then(
      operation,
      operation,
    );

    this.operationQueue = result.then(
      () => undefined,
      () => undefined,
    );

    return result;
  }

  /* ------------------------------------------------------------------------ */
  /*                              INDEX HELPERS                               */
  /* ------------------------------------------------------------------------ */

  private getIndex(): AlbumIndex {
    if (!this.index) {
      throw new Error(
        'El servicio de álbumes no ha sido inicializado.',
      );
    }

    return this.index;
  }

  private async writeIndex(): Promise<void> {
    const index = this.getIndex();

    if (!this.indexUri) {
      throw new Error(
        'No se ha configurado la ubicación del índice de álbumes.',
      );
    }

    index.updatedAt = new Date().toISOString();

    await FileSystem.writeAsStringAsync(
      this.indexUri,
      JSON.stringify(index, null, 2),
    );
  }

  private findAlbum(
    albumId: string,
    includeDeleted = false,
  ): Album | undefined {
    return this.getIndex().albums.find(
      (album) =>
        album.id === albumId &&
        (includeDeleted || !album.isDeleted),
    );
  }

  private getVideoAssociations(
    albumId: string,
  ): AlbumVideo[] {
    return this.getIndex().albumVideos[albumId] || [];
  }

  private ensureUniqueSlug(
    name: string,
    currentAlbumId?: string,
  ): string {
    const index = this.getIndex();
    const baseSlug = createSlug(name) || 'album';

    let slug = baseSlug;
    let counter = 1;

    while (
      index.albums.some(
        (album) =>
          album.id !== currentAlbumId &&
          !album.isDeleted &&
          album.slug === slug,
      )
    ) {
      slug = `${baseSlug}-${counter}`;
      counter += 1;
    }

    return slug;
  }

  private validateAlbumName(name: string): void {
    const normalizedName = name.trim();

    if (
      normalizedName.length < ALBUM_LIMITS.MIN_NAME_LENGTH
    ) {
      throw new Error(
        `El nombre debe tener al menos ${ALBUM_LIMITS.MIN_NAME_LENGTH} caracteres.`,
      );
    }

    if (
      normalizedName.length > ALBUM_LIMITS.MAX_NAME_LENGTH
    ) {
      throw new Error(
        `El nombre no puede superar ${ALBUM_LIMITS.MAX_NAME_LENGTH} caracteres.`,
      );
    }
  }

  private createAlbumStatistics(
    albumId: string,
    previous?: AlbumStatistics,
  ): AlbumStatistics {
    const associations = this.getVideoAssociations(albumId);

    const statistics = createDefaultStatistics(
      associations.length,
    );

    statistics.availableVideos = associations.filter(
      (item) => item.status === 'available',
    ).length;

    statistics.processingVideos = associations.filter(
      (item) => item.status === 'processing',
    ).length;

    statistics.uploadingVideos = associations.filter(
      (item) => item.status === 'uploading',
    ).length;

    statistics.uploadedVideos = associations.filter(
      (item) => item.status === 'uploaded',
    ).length;

    statistics.failedVideos = associations.filter(
      (item) => item.status === 'failed',
    ).length;

    statistics.pendingUploads = associations.filter(
      (item) =>
        item.status === 'available' ||
        item.status === 'uploading' ||
        item.status === 'failed',
    ).length;

    statistics.remoteVideoCount = statistics.uploadedVideos;

    statistics.totalDuration = previous?.totalDuration || 0;
    statistics.totalSize = previous?.totalSize || 0;

    statistics.lastVideoAddedAt =
      associations.length > 0
        ? associations
            .map((item) => item.addedAt)
            .sort()
            .at(-1)
        : undefined;

    return statistics;
  }

  private async ensureEventExists(
    eventId: string,
  ): Promise<void> {
    if (!eventId?.trim()) {
      throw new Error(
        'El álbum debe estar asociado a un evento válido.',
      );
    }

    const event = await EventService.getEventById(eventId);

    if (!event) {
      throw new Error(
        'No se encontró el evento al que pertenece el álbum.',
      );
    }
  }

  private async attachAlbumToEvent(
    eventId: string,
    albumId: string,
  ): Promise<void> {
    await EventService.addAlbumToEvent(eventId, albumId);
  }

  private async detachAlbumFromEvent(
    eventId: string,
    albumId: string,
  ): Promise<void> {
    await EventService.removeAlbumFromEvent(eventId, albumId);
  }

  private async getAlbumOrThrow(
    albumId: string,
    includeDeleted = false,
  ): Promise<Album> {
    const album = this.findAlbum(albumId, includeDeleted);

    if (!album) {
      throw new Error('No se encontró el álbum solicitado.');
    }

    return album;
  }

  /* ------------------------------------------------------------------------ */
  /*                              CREATE ALBUM                                */
  /* ------------------------------------------------------------------------ */

  async createAlbum(
    input: CreateAlbumInput,
  ): Promise<Album> {
    await this.ensureInitialized();

    return this.enqueue(async () => {
      this.validateAlbumName(input.name);

      await this.ensureEventExists(input.eventId);

      const index = this.getIndex();

      const videoIds = [...new Set(input.videoIds || [])];

      if (videoIds.length > ALBUM_LIMITS.MAX_VIDEOS) {
        throw new Error(
          `Un álbum no puede superar ${ALBUM_LIMITS.MAX_VIDEOS} videos.`,
        );
      }

      const now = new Date().toISOString();
      const albumId = createId();

      const storage: AlbumStorage = {
        ...DEFAULT_ALBUM_STORAGE,
        ...input.storage,
      };

      const album: Album = {
        id: albumId,
        eventId: input.eventId,

        name: input.name.trim(),
        slug: this.ensureUniqueSlug(input.name),

        description: input.description?.trim(),

        coverImageUri: input.coverImageUri,
        thumbnailUri: input.thumbnailUri,

        status: DEFAULT_ALBUM_STATUS,
        visibility:
          input.visibility || DEFAULT_ALBUM_VISIBILITY,

        videoIds,

        statistics: createDefaultStatistics(videoIds.length),

        storage,

        allowDownloads: input.allowDownloads ?? true,
        allowGuestAccess: input.allowGuestAccess ?? false,

        accessExpiresAt: input.accessExpiresAt,

        createdAt: now,
        updatedAt: now,

        syncStatus: DEFAULT_ALBUM_SYNC_STATUS,

        tags: [...new Set(
          (input.tags || [])
            .map((tag) => tag.trim())
            .filter(Boolean),
        )],

        metadata: input.metadata,

        isDeleted: false,
      };

      const associations: AlbumVideo[] = videoIds.map(
        (videoId, position) => ({
          id: createVideoAssociationId(),
          albumId,
          videoId,
          position,
          status: 'available',
          addedAt: now,
        }),
      );

      index.albums.push(album);
      index.albumVideos[albumId] = associations;

      album.statistics = this.createAlbumStatistics(albumId);

      try {
        await this.writeIndex();
        await this.attachAlbumToEvent(input.eventId, albumId);
      } catch (error) {
        index.albums = index.albums.filter(
          (item) => item.id !== albumId,
        );

        delete index.albumVideos[albumId];

        await this.writeIndex();

        throw error;
      }

      return clone(album);
    });
  }

  /* ------------------------------------------------------------------------ */
  /*                                READ ALBUM                                */
  /* ------------------------------------------------------------------------ */

  async getAlbumById(
    albumId: string,
    includeDeleted = false,
  ): Promise<Album | null> {
    await this.ensureInitialized();

    const album = this.findAlbum(albumId, includeDeleted);

    return album ? clone(album) : null;
  }

  async getAlbumBySlug(
    eventId: string,
    slug: string,
  ): Promise<Album | null> {
    await this.ensureInitialized();

    const album = this.getIndex().albums.find(
      (item) =>
        item.eventId === eventId &&
        item.slug === slug &&
        !item.isDeleted,
    );

    return album ? clone(album) : null;
  }

  async getAllAlbums(
    includeDeleted = false,
  ): Promise<Album[]> {
    await this.ensureInitialized();

    const albums = this.getIndex().albums.filter(
      (album) => includeDeleted || !album.isDeleted,
    );

    return clone(albums);
  }

  async getAlbumsByEvent(
    eventId: string,
    includeDeleted = false,
  ): Promise<Album[]> {
    await this.ensureInitialized();

    const albums = this.getIndex().albums.filter(
      (album) =>
        album.eventId === eventId &&
        (includeDeleted || !album.isDeleted),
    );

    return clone(albums);
  }

  async getPublishedAlbums(
    eventId?: string,
  ): Promise<Album[]> {
    await this.ensureInitialized();

    const albums = this.getIndex().albums.filter(
      (album) =>
        !album.isDeleted &&
        album.status === 'published' &&
        (!eventId || album.eventId === eventId),
    );

    return clone(albums);
  }

  async getDeletedAlbums(): Promise<Album[]> {
    await this.ensureInitialized();

    return clone(
      this.getIndex().albums.filter((album) => album.isDeleted),
    );
  }

  /* ------------------------------------------------------------------------ */
  /*                              LIST / FILTER                               */
  /* ------------------------------------------------------------------------ */

  async getAlbums(
    options: import('../types/album.types').AlbumQueryOptions = {},
  ): Promise<AlbumListResult> {
    await this.ensureInitialized();

    const filters: AlbumFilters = options.filters || {};

    const sort: AlbumSort = {
      ...DEFAULT_ALBUM_SORT,
      ...options.sort,
    };

    const page = Math.max(
      1,
      options.pagination?.page || DEFAULT_PAGE,
    );

    const limit = Math.min(
      ALBUM_LIMITS.MAX_PAGE_SIZE,
      Math.max(
        1,
        options.pagination?.limit || DEFAULT_PAGE_SIZE,
      ),
    );

    let albums = this.getIndex().albums.filter((album) => {
      if (!filters.includeDeleted && album.isDeleted) {
        return false;
      }

      if (
        filters.eventId &&
        album.eventId !== filters.eventId
      ) {
        return false;
      }

      if (
        filters.status &&
        filters.status !== 'all' &&
        album.status !== filters.status
      ) {
        return false;
      }

      if (
        filters.visibility &&
        album.visibility !== filters.visibility
      ) {
        return false;
      }

      if (
        filters.storageProvider &&
        album.storage.provider !== filters.storageProvider
      ) {
        return false;
      }

      if (
        filters.syncStatus &&
        album.syncStatus !== filters.syncStatus
      ) {
        return false;
      }

      if (
        filters.createdAtFrom &&
        album.createdAt < filters.createdAtFrom
      ) {
        return false;
      }

      if (
        filters.createdAtTo &&
        album.createdAt > filters.createdAtTo
      ) {
        return false;
      }

      if (filters.tags?.length) {
        const albumTags = album.tags.map(normalizeText);

        const hasMatchingTag = filters.tags.some((tag) =>
          albumTags.includes(normalizeText(tag)),
        );

        if (!hasMatchingTag) return false;
      }

      if (filters.search?.trim()) {
        const search = normalizeText(filters.search);

        const searchableText = normalizeText(
          [
            album.name,
            album.description || '',
            album.slug,
            ...album.tags,
          ].join(' '),
        );

        if (!searchableText.includes(search)) {
          return false;
        }
      }

      return true;
    });

    albums = albums.sort((first, second) => {
      const field = sort.field;

      let firstValue: unknown;
      let secondValue: unknown;

      switch (field) {
        case 'videoCount':
          firstValue = first.statistics.totalVideos;
          secondValue = second.statistics.totalVideos;
          break;

        case 'totalDuration':
          firstValue = first.statistics.totalDuration;
          secondValue = second.statistics.totalDuration;
          break;

        case 'totalSize':
          firstValue = first.statistics.totalSize;
          secondValue = second.statistics.totalSize;
          break;

        default:
          firstValue = first[field];
          secondValue = second[field];
      }

      const comparison = compareValues(firstValue, secondValue);

      return sort.order === 'asc'
        ? comparison
        : -comparison;
    });

    const total = albums.length;
    const start = (page - 1) * limit;

    const paginatedAlbums = albums.slice(start, start + limit);

    return {
      albums: clone(paginatedAlbums),
      pagination: createPagination(total, page, limit),
    };
  }

  /* ------------------------------------------------------------------------ */
  /*                              UPDATE ALBUM                                */
  /* ------------------------------------------------------------------------ */

  async updateAlbum(
    albumId: string,
    input: UpdateAlbumInput,
  ): Promise<Album> {
    await this.ensureInitialized();

    return this.enqueue(async () => {
      const album = await this.getAlbumOrThrow(albumId);

      if (input.name !== undefined) {
        this.validateAlbumName(input.name);
      }

      if (
        input.accessExpiresAt &&
        !isValidDate(input.accessExpiresAt)
      ) {
        throw new Error(
          'La fecha de expiración del acceso no es válida.',
        );
      }

      const updatedAlbum: Album = {
        ...album,
        ...input,

        name: input.name?.trim() ?? album.name,

        slug:
          input.name !== undefined
            ? this.ensureUniqueSlug(input.name, albumId)
            : album.slug,

        description:
          input.description !== undefined
            ? input.description.trim()
            : album.description,

        storage: input.storage
          ? {
              ...album.storage,
              ...input.storage,
            }
          : album.storage,

        tags:
          input.tags !== undefined
            ? [...new Set(
                input.tags
                  .map((tag) => tag.trim())
                  .filter(Boolean),
              )]
            : album.tags,

        metadata: input.metadata
          ? {
              ...album.metadata,
              ...input.metadata,
            }
          : album.metadata,

        updatedAt: new Date().toISOString(),
      };

      const index = this.getIndex();

      index.albums = index.albums.map((item) =>
        item.id === albumId ? updatedAlbum : item,
      );

      await this.writeIndex();

      return clone(updatedAlbum);
    });
  }

  async updateAlbumStatus(
    albumId: string,
    status: Album['status'],
  ): Promise<Album> {
    return this.updateAlbum(albumId, { status });
  }

  async archiveAlbum(albumId: string): Promise<Album> {
    return this.updateAlbumStatus(albumId, 'archived');
  }

  async restoreAlbumStatus(albumId: string): Promise<Album> {
    return this.updateAlbumStatus(albumId, 'ready');
  }

  /* ------------------------------------------------------------------------ */
  /*                              DELETE ALBUM                                */
  /* ------------------------------------------------------------------------ */

  async deleteAlbum(
    albumId: string,
  ): Promise<AlbumOperationResult> {
    await this.ensureInitialized();

    return this.enqueue(async () => {
      const album = await this.getAlbumOrThrow(albumId);

      const index = this.getIndex();

      const updatedAlbum: Album = {
        ...album,
        isDeleted: true,
        deletedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      index.albums = index.albums.map((item) =>
        item.id === albumId ? updatedAlbum : item,
      );

      try {
        await this.writeIndex();
        await this.detachAlbumFromEvent(album.eventId, albumId);
      } catch (error) {
        index.albums = index.albums.map((item) =>
          item.id === albumId ? album : item,
        );

        await this.writeIndex();

        throw error;
      }

      return {
        success: true,
        albumId,
        message: 'El álbum se movió a la papelera.',
      };
    });
  }

  async restoreAlbum(
    albumId: string,
  ): Promise<Album> {
    await this.ensureInitialized();

    return this.enqueue(async () => {
      const album = await this.getAlbumOrThrow(
        albumId,
        true,
      );

      if (!album.isDeleted) {
        return clone(album);
      }

      await this.ensureEventExists(album.eventId);

      const restoredAlbum: Album = {
        ...album,
        isDeleted: false,
        deletedAt: undefined,
        updatedAt: new Date().toISOString(),
      };

      const index = this.getIndex();

      index.albums = index.albums.map((item) =>
        item.id === albumId ? restoredAlbum : item,
      );

      try {
        await this.writeIndex();
        await this.attachAlbumToEvent(
          album.eventId,
          albumId,
        );
      } catch (error) {
        index.albums = index.albums.map((item) =>
          item.id === albumId ? album : item,
        );

        await this.writeIndex();

        throw error;
      }

      return clone(restoredAlbum);
    });
  }

  async permanentlyDeleteAlbum(
    albumId: string,
  ): Promise<AlbumOperationResult> {
    await this.ensureInitialized();

    return this.enqueue(async () => {
      const album = await this.getAlbumOrThrow(
        albumId,
        true,
      );

      const index = this.getIndex();

      index.albums = index.albums.filter(
        (item) => item.id !== albumId,
      );

      delete index.albumVideos[albumId];

      await this.writeIndex();

      if (!album.isDeleted) {
        await this.detachAlbumFromEvent(
          album.eventId,
          albumId,
        );
      }

      return {
        success: true,
        albumId,
        message: 'El registro del álbum se eliminó permanentemente.',
      };
    });
  }

  async emptyTrash(): Promise<number> {
    await this.ensureInitialized();

    return this.enqueue(async () => {
      const index = this.getIndex();

      const deletedAlbums = index.albums.filter(
        (album) => album.isDeleted,
      );

      for (const album of deletedAlbums) {
        delete index.albumVideos[album.id];
      }

      index.albums = index.albums.filter(
        (album) => !album.isDeleted,
      );

      await this.writeIndex();

      return deletedAlbums.length;
    });
  }

  /* ------------------------------------------------------------------------ */
  /*                           ALBUM VIDEO MANAGEMENT                        */
  /* ------------------------------------------------------------------------ */

  async getAlbumVideos(
    albumId: string,
  ): Promise<AlbumVideo[]> {
    await this.ensureInitialized();

    await this.getAlbumOrThrow(albumId);

    const associations = this.getVideoAssociations(albumId);

    return clone(
      [...associations].sort(
        (first, second) => first.position - second.position,
      ),
    );
  }

  async addVideoToAlbum(
    input: AddAlbumVideoInput,
  ): Promise<AlbumVideo> {
    await this.ensureInitialized();

    return this.enqueue(async () => {
      const album = await this.getAlbumOrThrow(input.albumId);

      if (!input.videoId?.trim()) {
        throw new Error(
          'Debes proporcionar un identificador de video válido.',
        );
      }

      const index = this.getIndex();
      const associations = this.getVideoAssociations(
        input.albumId,
      );

      if (
        associations.some(
          (item) => item.videoId === input.videoId,
        )
      ) {
        throw new Error(
          'Este video ya forma parte del álbum.',
        );
      }

      if (associations.length >= ALBUM_LIMITS.MAX_VIDEOS) {
        throw new Error(
          `El álbum alcanzó el límite de ${ALBUM_LIMITS.MAX_VIDEOS} videos.`,
        );
      }

      const now = new Date().toISOString();

      const association: AlbumVideo = {
        id: createVideoAssociationId(),
        albumId: input.albumId,
        videoId: input.videoId,
        position: input.position ?? associations.length,
        status: 'available',
        addedAt: now,
        title: input.title,
        description: input.description,
      };

      const updatedAssociations = [
        ...associations,
        association,
      ].sort((first, second) => first.position - second.position);

      updatedAssociations.forEach((item, position) => {
        item.position = position;
      });

      index.albumVideos[input.albumId] = updatedAssociations;

      const updatedAlbum: Album = {
        ...album,
        videoIds: updatedAssociations.map(
          (item) => item.videoId,
        ),
        statistics: this.createAlbumStatistics(
          input.albumId,
          album.statistics,
        ),
        updatedAt: now,
        syncStatus: 'pending',
      };

      index.albums = index.albums.map((item) =>
        item.id === input.albumId ? updatedAlbum : item,
      );

      await this.writeIndex();

      return clone(association);
    });
  }

  async removeVideoFromAlbum(
    albumId: string,
    videoId: string,
  ): Promise<AlbumOperationResult> {
    await this.ensureInitialized();

    return this.enqueue(async () => {
      const album = await this.getAlbumOrThrow(albumId);

      const index = this.getIndex();

      const associations = this.getVideoAssociations(albumId);

      const exists = associations.some(
        (item) => item.videoId === videoId,
      );

      if (!exists) {
        return {
          success: false,
          albumId,
          error: 'El video no pertenece a este álbum.',
        };
      }

      const updatedAssociations = associations
        .filter((item) => item.videoId !== videoId)
        .sort((first, second) => first.position - second.position);

      updatedAssociations.forEach((item, position) => {
        item.position = position;
      });

      index.albumVideos[albumId] = updatedAssociations;

      const updatedAlbum: Album = {
        ...album,
        videoIds: updatedAssociations.map(
          (item) => item.videoId,
        ),
        statistics: this.createAlbumStatistics(
          albumId,
          album.statistics,
        ),
        updatedAt: new Date().toISOString(),
        syncStatus: 'pending',
      };

      index.albums = index.albums.map((item) =>
        item.id === albumId ? updatedAlbum : item,
      );

      await this.writeIndex();

      return {
        success: true,
        albumId,
        message: 'El video se eliminó del álbum.',
      };
    });
  }

  async updateAlbumVideo(
    albumId: string,
    videoId: string,
    input: UpdateAlbumVideoInput,
  ): Promise<AlbumVideo> {
    await this.ensureInitialized();

    return this.enqueue(async () => {
      await this.getAlbumOrThrow(albumId);

      const index = this.getIndex();
      const associations = this.getVideoAssociations(albumId);

      const association = associations.find(
        (item) => item.videoId === videoId,
      );

      if (!association) {
        throw new Error(
          'No se encontró el video dentro del álbum.',
        );
      }

      const updatedAssociation: AlbumVideo = {
        ...association,
        ...input,
      };

      index.albumVideos[albumId] = associations.map(
        (item) =>
          item.videoId === videoId
            ? updatedAssociation
            : item,
      );

      const album = await this.getAlbumOrThrow(albumId);

      const updatedAlbum: Album = {
        ...album,
        statistics: this.createAlbumStatistics(
          albumId,
          album.statistics,
        ),
        updatedAt: new Date().toISOString(),
      };

      index.albums = index.albums.map((item) =>
        item.id === albumId ? updatedAlbum : item,
      );

      await this.writeIndex();

      return clone(updatedAssociation);
    });
  }

  async reorderAlbumVideos(
    input: ReorderAlbumVideosInput,
  ): Promise<AlbumVideo[]> {
    await this.ensureInitialized();

    return this.enqueue(async () => {
      const album = await this.getAlbumOrThrow(input.albumId);

      const associations = this.getVideoAssociations(
        input.albumId,
      );

      const currentIds = new Set(
        associations.map((item) => item.videoId),
      );

      const requestedIds = new Set(input.videoIds);

      if (
        requestedIds.size !== input.videoIds.length ||
        requestedIds.size !== currentIds.size ||
        input.videoIds.some((id) => !currentIds.has(id))
      ) {
        throw new Error(
          'La lista debe contener exactamente los videos actuales del álbum, sin duplicados.',
        );
      }

      const associationMap = new Map(
        associations.map((item) => [item.videoId, item]),
      );

      const reordered = input.videoIds.map(
        (videoId, position) => ({
          ...associationMap.get(videoId)!,
          position,
        }),
      );

      const index = this.getIndex();

      index.albumVideos[input.albumId] = reordered;

      const updatedAlbum: Album = {
        ...album,
        videoIds: input.videoIds,
        updatedAt: new Date().toISOString(),
      };

      index.albums = index.albums.map((item) =>
        item.id === input.albumId ? updatedAlbum : item,
      );

      await this.writeIndex();

      return clone(reordered);
    });
  }

  /* ------------------------------------------------------------------------ */
  /*                             ALBUM STATISTICS                             */
  /* ------------------------------------------------------------------------ */

  async updateStatistics(
    albumId: string,
    statistics: Partial<AlbumStatistics>,
  ): Promise<Album> {
    await this.ensureInitialized();

    return this.enqueue(async () => {
      const album = await this.getAlbumOrThrow(albumId);

      const updatedAlbum: Album = {
        ...album,
        statistics: {
          ...album.statistics,
          ...statistics,
        },
        updatedAt: new Date().toISOString(),
      };

      const index = this.getIndex();

      index.albums = index.albums.map((item) =>
        item.id === albumId ? updatedAlbum : item,
      );

      await this.writeIndex();

      return clone(updatedAlbum);
    });
  }

  async recalculateStatistics(
    albumId: string,
  ): Promise<AlbumStatistics> {
    await this.ensureInitialized();

    return this.enqueue(async () => {
      const album = await this.getAlbumOrThrow(albumId);

      const statistics = this.createAlbumStatistics(
        albumId,
        album.statistics,
      );

      const index = this.getIndex();

      index.albums = index.albums.map((item) =>
        item.id === albumId
          ? {
              ...item,
              statistics,
              updatedAt: new Date().toISOString(),
            }
          : item,
      );

      await this.writeIndex();

      return clone(statistics);
    });
  }

  async getGlobalStatistics(): Promise<{
    totalAlbums: number;
    publishedAlbums: number;
    draftAlbums: number;
    archivedAlbums: number;
    totalVideos: number;
    totalSize: number;
    deletedAlbums: number;
  }> {
    await this.ensureInitialized();

    const albums = this.getIndex().albums;

    const activeAlbums = albums.filter(
      (album) => !album.isDeleted,
    );

    return {
      totalAlbums: activeAlbums.length,

      publishedAlbums: activeAlbums.filter(
        (album) => album.status === 'published',
      ).length,

      draftAlbums: activeAlbums.filter(
        (album) => album.status === 'draft',
      ).length,

      archivedAlbums: activeAlbums.filter(
        (album) => album.status === 'archived',
      ).length,

      totalVideos: activeAlbums.reduce(
        (total, album) =>
          total + album.statistics.totalVideos,
        0,
      ),

      totalSize: activeAlbums.reduce(
        (total, album) =>
          total + album.statistics.totalSize,
        0,
      ),

      deletedAlbums: albums.filter(
        (album) => album.isDeleted,
      ).length,
    };
  }

  /* ------------------------------------------------------------------------ */
  /*                              STORAGE                                     */
  /* ------------------------------------------------------------------------ */

  async updateAlbumStorage(
    albumId: string,
    storage: Partial<AlbumStorage>,
  ): Promise<Album> {
    await this.ensureInitialized();

    return this.enqueue(async () => {
      const album = await this.getAlbumOrThrow(albumId);

      const updatedAlbum: Album = {
        ...album,
        storage: {
          ...album.storage,
          ...storage,
        },
        updatedAt: new Date().toISOString(),
      };

      const index = this.getIndex();

      index.albums = index.albums.map((item) =>
        item.id === albumId ? updatedAlbum : item,
      );

      await this.writeIndex();

      return clone(updatedAlbum);
    });
  }

  /* ------------------------------------------------------------------------ */
  /*                              SYNCHRONIZATION                             */
  /* ------------------------------------------------------------------------ */

  async markSyncPending(albumId: string): Promise<Album> {
    return this.updateSyncStatus(albumId, 'pending');
  }

  async markSyncing(albumId: string): Promise<Album> {
    return this.updateSyncStatus(albumId, 'syncing');
  }

  async markSynced(
    albumId: string,
    lastSyncedAt = new Date().toISOString(),
  ): Promise<Album> {
    await this.ensureInitialized();

    return this.enqueue(async () => {
      const album = await this.getAlbumOrThrow(albumId);

      const updatedAlbum: Album = {
        ...album,
        syncStatus: 'synced',
        syncError: undefined,
        storage: {
          ...album.storage,
          lastSyncedAt,
        },
        updatedAt: new Date().toISOString(),
      };

      const index = this.getIndex();

      index.albums = index.albums.map((item) =>
        item.id === albumId ? updatedAlbum : item,
      );

      await this.writeIndex();

      return clone(updatedAlbum);
    });
  }

  async markSyncFailed(
    albumId: string,
    error: string,
  ): Promise<Album> {
    await this.ensureInitialized();

    return this.enqueue(async () => {
      const album = await this.getAlbumOrThrow(albumId);

      const updatedAlbum: Album = {
        ...album,
        syncStatus: 'failed',
        syncError: error,
        updatedAt: new Date().toISOString(),
      };

      const index = this.getIndex();

      index.albums = index.albums.map((item) =>
        item.id === albumId ? updatedAlbum : item,
      );

      await this.writeIndex();

      return clone(updatedAlbum);
    });
  }

  private async updateSyncStatus(
    albumId: string,
    status: Album['syncStatus'],
  ): Promise<Album> {
    await this.ensureInitialized();

    return this.enqueue(async () => {
      const album = await this.getAlbumOrThrow(albumId);

      const updatedAlbum: Album = {
        ...album,
        syncStatus: status,
        syncError:
          status === 'pending' || status === 'syncing'
            ? undefined
            : album.syncError,
        updatedAt: new Date().toISOString(),
      };

      const index = this.getIndex();

      index.albums = index.albums.map((item) =>
        item.id === albumId ? updatedAlbum : item,
      );

      await this.writeIndex();

      return clone(updatedAlbum);
    });
  }

  /**
   * Returns the current sync configuration.
   *
   * Actual upload execution belongs to the Google Drive service.
   */
  async getSyncOptions(
    albumId: string,
  ): Promise<AlbumSyncOptions> {
    await this.ensureInitialized();

    const album = await this.getAlbumOrThrow(albumId);

    return {
      uploadVideos: album.storage.provider === 'google-drive',
      uploadCover: album.storage.provider === 'google-drive',
      generateQRCode: true,
    };
  }

  /**
   * Records the result returned by the future sync coordinator.
   * This method does not upload files itself.
   */
  async applySyncResult(
    result: AlbumSyncResult,
  ): Promise<Album> {
    await this.ensureInitialized();

    return this.enqueue(async () => {
      const album = await this.getAlbumOrThrow(
        result.albumId,
      );

      const now = result.syncedAt || new Date().toISOString();

      const updatedAlbum: Album = {
        ...album,

        syncStatus: result.success ? 'synced' : 'failed',

        syncError: result.success
          ? undefined
          : result.error || 'Error de sincronización.',

        storage: {
          ...album.storage,
          remoteFolderId:
            result.remoteFolderId ||
            album.storage.remoteFolderId,
          remoteFolderUri:
            result.remoteFolderUri ||
            album.storage.remoteFolderUri,
          lastSyncedAt: result.success
            ? now
            : album.storage.lastSyncedAt,
        },

        updatedAt: now,
      };

      const index = this.getIndex();

      index.albums = index.albums.map((item) =>
        item.id === result.albumId ? updatedAlbum : item,
      );

      await this.writeIndex();

      return clone(updatedAlbum);
    });
  }

  /* ------------------------------------------------------------------------ */
  /*                              QR CODE                                     */
  /* ------------------------------------------------------------------------ */

  async setAlbumQRCode(
    albumId: string,
    qrCode: AlbumQRCode,
  ): Promise<Album> {
    await this.ensureInitialized();

    return this.enqueue(async () => {
      const album = await this.getAlbumOrThrow(albumId);

      if (qrCode.albumId !== albumId) {
        throw new Error(
          'El código QR no pertenece al álbum indicado.',
        );
      }

      const updatedAlbum: Album = {
        ...album,
        qrCode: clone(qrCode),
        updatedAt: new Date().toISOString(),
      };

      const index = this.getIndex();

      index.albums = index.albums.map((item) =>
        item.id === albumId ? updatedAlbum : item,
      );

      await this.writeIndex();

      return clone(updatedAlbum);
    });
  }

  async removeAlbumQRCode(
    albumId: string,
  ): Promise<Album> {
    await this.ensureInitialized();

    return this.enqueue(async () => {
      const album = await this.getAlbumOrThrow(albumId);

      const updatedAlbum: Album = {
        ...album,
        qrCode: undefined,
        updatedAt: new Date().toISOString(),
      };

      const index = this.getIndex();

      index.albums = index.albums.map((item) =>
        item.id === albumId ? updatedAlbum : item,
      );

      await this.writeIndex();

      return clone(updatedAlbum);
    });
  }

  /* ------------------------------------------------------------------------ */
  /*                              PUBLISHING                                  */
  /* ------------------------------------------------------------------------ */

  /**
   * Registers an album as published after an external publishing service
   * has created an accessible guest URL.
   *
   * This method does not create public links or change Drive permissions.
   */
  async publishAlbum(
    albumId: string,
    shareUrl: string,
    qrCode?: AlbumQRCode,
  ): Promise<AlbumPublishResult> {
    await this.ensureInitialized();

    return this.enqueue(async () => {
      const album = await this.getAlbumOrThrow(albumId);

      if (!shareUrl?.trim()) {
        throw new Error(
          'Se necesita una URL de acceso para publicar el álbum.',
        );
      }

      if (qrCode && qrCode.albumId !== albumId) {
        throw new Error(
          'El código QR no corresponde a este álbum.',
        );
      }

      const publishedAt = new Date().toISOString();

      const updatedAlbum: Album = {
        ...album,

        status: 'published',
        visibility: 'shared',

        allowGuestAccess: true,

        publishedAt,

        qrCode: qrCode
          ? {
              ...qrCode,
              shareUrl,
            }
          : album.qrCode,

        updatedAt: publishedAt,
      };

      const index = this.getIndex();

      index.albums = index.albums.map((item) =>
        item.id === albumId ? updatedAlbum : item,
      );

      await this.writeIndex();

      return {
        success: true,
        albumId,
        message: 'El álbum quedó registrado como publicado.',
        shareUrl,
        qrCode: updatedAlbum.qrCode,
        publishedAt,
      };
    });
  }

  async unpublishAlbum(
    albumId: string,
  ): Promise<Album> {
    await this.ensureInitialized();

    return this.enqueue(async () => {
      const album = await this.getAlbumOrThrow(albumId);

      const updatedAlbum: Album = {
        ...album,

        status: 'ready',
        visibility: 'private',
        allowGuestAccess: false,

        publishedAt: undefined,

        qrCode: album.qrCode
          ? {
              ...album.qrCode,
              status: 'revoked',
            }
          : undefined,

        updatedAt: new Date().toISOString(),
      };

      const index = this.getIndex();

      index.albums = index.albums.map((item) =>
        item.id === albumId ? updatedAlbum : item,
      );

      await this.writeIndex();

      return clone(updatedAlbum);
    });
  }

  /* ------------------------------------------------------------------------ */
  /*                              RELATIONSHIPS                               */
  /* ------------------------------------------------------------------------ */

  async getAlbumsByVideo(
    videoId: string,
  ): Promise<Album[]> {
    await this.ensureInitialized();

    const index = this.getIndex();

    const albums = index.albums.filter(
      (album) =>
        !album.isDeleted &&
        (index.albumVideos[album.id] || []).some(
          (item) => item.videoId === videoId,
        ),
    );

    return clone(albums);
  }

  async albumContainsVideo(
    albumId: string,
    videoId: string,
  ): Promise<boolean> {
    await this.ensureInitialized();

    const album = this.findAlbum(albumId);

    if (!album) return false;

    return this.getVideoAssociations(albumId).some(
      (item) => item.videoId === videoId,
    );
  }

  async eventHasAlbums(eventId: string): Promise<boolean> {
    const albums = await this.getAlbumsByEvent(eventId);

    return albums.length > 0;
  }

  /* ------------------------------------------------------------------------ */
  /*                              UTILITIES                                   */
  /* ------------------------------------------------------------------------ */

  async albumExists(albumId: string): Promise<boolean> {
    await this.ensureInitialized();

    return Boolean(this.findAlbum(albumId));
  }

  async countAlbums(
    includeDeleted = false,
  ): Promise<number> {
    await this.ensureInitialized();

    return this.getIndex().albums.filter(
      (album) => includeDeleted || !album.isDeleted,
    ).length;
  }

  async countAlbumsByEvent(
    eventId: string,
  ): Promise<number> {
    const albums = await this.getAlbumsByEvent(eventId);

    return albums.length;
  }

  getIndexUri(): string | null {
    return this.indexUri;
  }

  /**
   * Waits for pending writes to finish.
   */
  async waitForPendingOperations(): Promise<void> {
    await this.operationQueue;
  }

  /**
   * Removes all album records.
   *
   * Intended for development and testing only.
   */
  async clearAllAlbums(): Promise<void> {
    await this.ensureInitialized();

    return this.enqueue(async () => {
      const index = this.getIndex();

      index.albums = [];
      index.albumVideos = {};

      await this.writeIndex();
    });
  }
}

/* -------------------------------------------------------------------------- */
/*                              SINGLETON                                     */
/* -------------------------------------------------------------------------- */

export const AlbumService = new AlbumServiceClass();

export default AlbumService;
