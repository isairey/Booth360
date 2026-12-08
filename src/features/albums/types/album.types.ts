
/**
 * Booth360 - Album Types
 *
 * Domain models and contracts for event albums.
 *
 * Features:
 * - Album management
 * - Event relationships
 * - Video organization
 * - Local and Google Drive storage
 * - QR code sharing
 * - Offline-first synchronization
 */

/* -------------------------------------------------------------------------- */
/*                                  ENUMS                                     */
/* -------------------------------------------------------------------------- */

export type AlbumStatus =
  | 'draft'
  | 'ready'
  | 'published'
  | 'archived';

export type AlbumVisibility =
  | 'private'
  | 'shared'
  | 'public';

export type AlbumSyncStatus =
  | 'local'
  | 'pending'
  | 'syncing'
  | 'synced'
  | 'failed';

export type AlbumStorageProvider =
  | 'local'
  | 'google-drive';

export type AlbumVideoStatus =
  | 'available'
  | 'processing'
  | 'uploading'
  | 'uploaded'
  | 'failed';

export type AlbumSortField =
  | 'name'
  | 'createdAt'
  | 'updatedAt'
  | 'videoCount'
  | 'totalDuration'
  | 'totalSize';

export type AlbumSortOrder = 'asc' | 'desc';

export type AlbumFilterStatus = 'all' | AlbumStatus;

/* -------------------------------------------------------------------------- */
/*                              QR CODE TYPES                                 */
/* -------------------------------------------------------------------------- */

export type AlbumQRStatus =
  | 'not-generated'
  | 'generated'
  | 'ready'
  | 'expired'
  | 'revoked';

export type AlbumQRContentType =
  | 'album'
  | 'video';

export interface AlbumQRCode {
  id: string;
  albumId: string;
  contentType: AlbumQRContentType;

  /**
   * Local URI of the generated QR image.
   */
  imageUri?: string;

  /**
   * Content encoded inside the QR code.
   */
  content: string;

  /**
   * Public or shared URL when the album is available online.
   */
  shareUrl?: string;

  status: AlbumQRStatus;

  generatedAt: string;
  expiresAt?: string;

  /**
   * Whether the QR can be used without an internet connection.
   * Offline QR generation does not imply remote guest access.
   */
  generatedOffline: boolean;

  metadata?: Record<string, unknown>;
}

export interface CreateAlbumQRInput {
  albumId: string;
  contentType?: AlbumQRContentType;
  imageUri?: string;
  content: string;
  shareUrl?: string;
  expiresAt?: string;
  generatedOffline?: boolean;
}

/* -------------------------------------------------------------------------- */
/*                            STORAGE TYPES                                   */
/* -------------------------------------------------------------------------- */

export interface AlbumGoogleDriveAccount {
  accountId: string;
  displayName: string;
  email: string;

  folderId?: string;
  folderUri?: string;

  isPrimary: boolean;
  connectedAt: string;
}

export interface AlbumStorage {
  provider: AlbumStorageProvider;

  /**
   * Local directory where album-related files are stored.
   */
  localDirectoryUri?: string;

  /**
   * Google Drive account selected for this album.
   */
  googleDriveAccount?: AlbumGoogleDriveAccount;

  remoteFolderId?: string;
  remoteFolderUri?: string;

  /**
   * Whether files should be uploaded automatically when online.
   */
  autoSync: boolean;

  lastSyncedAt?: string;
}

/* -------------------------------------------------------------------------- */
/*                           ALBUM VIDEO TYPES                                */
/* -------------------------------------------------------------------------- */

export interface AlbumVideo {
  id: string;
  albumId: string;
  videoId: string;

  /**
   * Position of the video inside the album.
   */
  position: number;

  status: AlbumVideoStatus;

  addedAt: string;

  /**
   * Optional custom title displayed in the album.
   */
  title?: string;

  /**
   * Optional description displayed in the album.
   */
  description?: string;

  metadata?: Record<string, unknown>;
}

export interface AddAlbumVideoInput {
  albumId: string;
  videoId: string;
  position?: number;
  title?: string;
  description?: string;
}

export interface UpdateAlbumVideoInput {
  position?: number;
  title?: string;
  description?: string;
  status?: AlbumVideoStatus;
}

export interface ReorderAlbumVideosInput {
  albumId: string;
  videoIds: string[];
}

/* -------------------------------------------------------------------------- */
/*                           ALBUM STATISTICS                                 */
/* -------------------------------------------------------------------------- */

export interface AlbumStatistics {
  totalVideos: number;

  availableVideos: number;
  processingVideos: number;
  uploadingVideos: number;
  uploadedVideos: number;
  failedVideos: number;

  totalDuration: number;
  totalSize: number;

  /**
   * Number of videos successfully uploaded to remote storage.
   */
  remoteVideoCount: number;

  /**
   * Number of videos waiting for synchronization.
   */
  pendingUploads: number;

  lastVideoAddedAt?: string;
}

export const DEFAULT_ALBUM_STATISTICS: AlbumStatistics = {
  totalVideos: 0,

  availableVideos: 0,
  processingVideos: 0,
  uploadingVideos: 0,
  uploadedVideos: 0,
  failedVideos: 0,

  totalDuration: 0,
  totalSize: 0,

  remoteVideoCount: 0,
  pendingUploads: 0,

  lastVideoAddedAt: undefined,
};

/* -------------------------------------------------------------------------- */
/*                              ALBUM MODEL                                   */
/* -------------------------------------------------------------------------- */

export interface Album {
  id: string;

  /**
   * Parent event identifier.
   */
  eventId: string;

  name: string;
  slug: string;

  description?: string;

  coverImageUri?: string;
  thumbnailUri?: string;

  status: AlbumStatus;
  visibility: AlbumVisibility;

  /**
   * Videos are referenced by their IDs.
   * Detailed associations are stored separately.
   */
  videoIds: string[];

  /**
   * Statistics are cached and recalculated by AlbumService.
   */
  statistics: AlbumStatistics;

  storage: AlbumStorage;

  /**
   * QR code used to share the complete album.
   */
  qrCode?: AlbumQRCode;

  /**
   * Whether guests can download the videos.
   */
  allowDownloads: boolean;

  /**
   * Whether guests can view the album.
   */
  allowGuestAccess: boolean;

  /**
   * Whether the album has been published.
   */
  publishedAt?: string;

  /**
   * Optional expiration date for guest access.
   */
  accessExpiresAt?: string;

  createdAt: string;
  updatedAt: string;

  syncStatus: AlbumSyncStatus;
  syncError?: string;

  tags: string[];

  metadata?: Record<string, unknown>;

  isDeleted: boolean;
  deletedAt?: string;
}

/* -------------------------------------------------------------------------- */
/*                           CREATE / UPDATE                                 */
/* -------------------------------------------------------------------------- */

export interface CreateAlbumInput {
  eventId: string;

  name: string;
  description?: string;

  coverImageUri?: string;
  thumbnailUri?: string;

  visibility?: AlbumVisibility;

  videoIds?: string[];

  storage?: Partial<AlbumStorage>;

  allowDownloads?: boolean;
  allowGuestAccess?: boolean;

  accessExpiresAt?: string;

  tags?: string[];

  metadata?: Record<string, unknown>;
}

export interface UpdateAlbumInput {
  name?: string;
  description?: string;

  coverImageUri?: string;
  thumbnailUri?: string;

  status?: AlbumStatus;
  visibility?: AlbumVisibility;

  allowDownloads?: boolean;
  allowGuestAccess?: boolean;

  publishedAt?: string;
  accessExpiresAt?: string;

  storage?: Partial<AlbumStorage>;

  tags?: string[];

  metadata?: Record<string, unknown>;
}

/* -------------------------------------------------------------------------- */
/*                               FILTERS                                      */
/* -------------------------------------------------------------------------- */

export interface AlbumFilters {
  search?: string;

  eventId?: string;

  status?: AlbumFilterStatus;
  visibility?: AlbumVisibility;

  storageProvider?: AlbumStorageProvider;
  syncStatus?: AlbumSyncStatus;

  tags?: string[];

  createdAtFrom?: string;
  createdAtTo?: string;

  includeDeleted?: boolean;
}

export interface AlbumSort {
  field: AlbumSortField;
  order: AlbumSortOrder;
}

export interface AlbumPagination {
  page: number;
  limit: number;

  total: number;
  totalPages: number;

  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface AlbumQueryOptions {
  filters?: AlbumFilters;
  sort?: AlbumSort;

  pagination?: {
    page?: number;
    limit?: number;
  };
}

export interface AlbumListResult {
  albums: Album[];
  pagination: AlbumPagination;
}

/* -------------------------------------------------------------------------- */
/*                             OPERATION RESULTS                              */
/* -------------------------------------------------------------------------- */

export interface AlbumOperationResult {
  success: boolean;

  albumId?: string;
  message?: string;
  error?: string;
}

export interface AlbumDeletionResult extends AlbumOperationResult {
  deletedVideoCount: number;
  removedFromEvent: boolean;
}

export interface AlbumVideoOperationResult extends AlbumOperationResult {
  videoId?: string;
}

export interface AlbumExportResult {
  albumId: string;

  uri: string;
  fileName: string;

  size: number;
  exportedAt: string;
}

export interface AlbumPublishResult extends AlbumOperationResult {
  shareUrl?: string;
  qrCode?: AlbumQRCode;
  publishedAt?: string;
}

/* -------------------------------------------------------------------------- */
/*                           SYNC TYPES                                       */
/* -------------------------------------------------------------------------- */

export interface AlbumSyncResult {
  albumId: string;

  success: boolean;

  uploadedVideos: number;
  failedVideos: number;
  pendingVideos: number;

  remoteFolderId?: string;
  remoteFolderUri?: string;

  syncedAt?: string;
  error?: string;
}

export interface AlbumSyncOptions {
  force?: boolean;
  uploadVideos?: boolean;
  uploadCover?: boolean;
  generateQRCode?: boolean;
}

/* -------------------------------------------------------------------------- */
/*                             DEFAULT VALUES                                 */
/* -------------------------------------------------------------------------- */

export const DEFAULT_ALBUM_STORAGE: AlbumStorage = {
  provider: 'local',
  autoSync: false,
};

export const DEFAULT_ALBUM_FILTERS: AlbumFilters = {
  search: '',
  status: 'all',
  includeDeleted: false,
};

export const DEFAULT_ALBUM_SORT: AlbumSort = {
  field: 'createdAt',
  order: 'desc',
};

export const DEFAULT_ALBUM_VISIBILITY: AlbumVisibility = 'private';

export const DEFAULT_ALBUM_STATUS: AlbumStatus = 'draft';

export const DEFAULT_ALBUM_SYNC_STATUS: AlbumSyncStatus = 'local';

/* -------------------------------------------------------------------------- */
/*                            VALIDATION CONSTANTS                            */
/* -------------------------------------------------------------------------- */

export const ALBUM_LIMITS = {
  MIN_NAME_LENGTH: 3,
  MAX_NAME_LENGTH: 100,

  MAX_DESCRIPTION_LENGTH: 1000,

  MAX_TAGS: 20,

  MAX_VIDEOS: 500,

  MAX_PAGE_SIZE: 100,
} as const;

/* -------------------------------------------------------------------------- */
/*                              TYPE GUARDS                                   */
/* -------------------------------------------------------------------------- */

export function isAlbumStatus(value: unknown): value is AlbumStatus {
  return (
    value === 'draft' ||
    value === 'ready' ||
    value === 'published' ||
    value === 'archived'
  );
}

export function isAlbumVisibility(
  value: unknown,
): value is AlbumVisibility {
  return (
    value === 'private' ||
    value === 'shared' ||
    value === 'public'
  );
}

export function isAlbumSyncStatus(
  value: unknown,
): value is AlbumSyncStatus {
  return (
    value === 'local' ||
    value === 'pending' ||
    value === 'syncing' ||
    value === 'synced' ||
    value === 'failed'
  );
}

export function isAlbumStorageProvider(
  value: unknown,
): value is AlbumStorageProvider {
  return value === 'local' || value === 'google-drive';
}
