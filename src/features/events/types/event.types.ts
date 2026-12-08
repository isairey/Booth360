
/**
 * Booth360
 *
 * Event Domain Types
 *
 * Defines the domain models, states, filters and inputs
 * used by the event management feature.
 *
 * Events organize video booth sessions and their albums.
 */

// ============================================================
// EVENT STATUS
// ============================================================

/**
 * Lifecycle status of an event.
 */
export type EventStatus =
  | 'upcoming'
  | 'active'
  | 'completed'
  | 'archived';

/**
 * Synchronization status of an event.
 */
export type EventSyncStatus =
  | 'local'
  | 'pending'
  | 'syncing'
  | 'synced'
  | 'failed';

/**
 * Event visibility.
 */
export type EventVisibility =
  | 'private'
  | 'shared'
  | 'public';

// ============================================================
// EVENT STORAGE
// ============================================================

/**
 * Storage provider assigned to an event.
 */
export type EventStorageProvider =
  | 'local'
  | 'google-drive';

/**
 * Google Drive account information assigned to an event.
 *
 * This stores account references, not authentication tokens.
 */
export interface EventGoogleDriveAccount {
  /** Google account identifier. */
  accountId: string;

  /** Display name of the account owner. */
  displayName: string;

  /** Account email address. */
  email: string;

  /** Google Drive folder identifier. */
  folderId?: string;

  /** Google Drive folder URL. */
  folderUri?: string;

  /** Whether this is the primary application account. */
  isPrimary: boolean;

  /** Date when the account was connected. */
  connectedAt: string;
}

/**
 * Event storage configuration.
 */
export interface EventStorage {
  /** Storage provider used by this event. */
  provider: EventStorageProvider;

  /** Local directory URI associated with the event. */
  localDirectoryUri?: string;

  /** Google Drive account assigned to this event. */
  googleDriveAccount?: EventGoogleDriveAccount;

  /** Remote folder identifier. */
  remoteFolderId?: string;

  /** Remote folder URI. */
  remoteFolderUri?: string;

  /** Whether automatic synchronization is enabled. */
  autoSync: boolean;

  /** Last successful synchronization date. */
  lastSyncedAt?: string;
}

// ============================================================
// EVENT LOCATION
// ============================================================

/**
 * Physical location where an event takes place.
 */
export interface EventLocation {
  /** Venue or location name. */
  name: string;

  /** Street address. */
  address?: string;

  /** City. */
  city?: string;

  /** State or region. */
  state?: string;

  /** Country. */
  country?: string;

  /** Postal code. */
  postalCode?: string;

  /** Optional latitude. */
  latitude?: number;

  /** Optional longitude. */
  longitude?: number;

  /** Additional location instructions. */
  notes?: string;
}

// ============================================================
// EVENT STATISTICS
// ============================================================

/**
 * Aggregated event statistics.
 */
export interface EventStatistics {
  /** Total number of videos associated with the event. */
  totalVideos: number;

  /** Number of videos ready for viewing. */
  readyVideos: number;

  /** Number of videos currently being processed. */
  processingVideos: number;

  /** Number of videos uploaded to cloud storage. */
  uploadedVideos: number;

  /** Number of videos waiting for synchronization. */
  pendingUploads: number;

  /** Total number of albums. */
  totalAlbums: number;

  /** Total size of local video files in bytes. */
  totalStorageSize: number;

  /** Total duration of recorded videos in seconds. */
  totalDuration: number;
}

// ============================================================
// EVENT
// ============================================================

/**
 * Main Booth360 event entity.
 */
export interface Event {
  /** Unique event identifier. */
  id: string;

  /** Event display name. */
  name: string;

  /** URL-friendly event identifier. */
  slug: string;

  /** Event description. */
  description?: string;

  /** Event cover image URI. */
  coverImageUri?: string;

  /** Event thumbnail URI. */
  thumbnailUri?: string;

  /** Current lifecycle status. */
  status: EventStatus;

  /** Event visibility. */
  visibility: EventVisibility;

  /** Event location. */
  location?: EventLocation;

  /** Event start date in ISO 8601 format. */
  startDate: string;

  /** Event end date in ISO 8601 format. */
  endDate?: string;

  /** Event creation date in ISO 8601 format. */
  createdAt: string;

  /** Last modification date in ISO 8601 format. */
  updatedAt: string;

  /** Event completion date. */
  completedAt?: string;

  /** Optional event owner identifier. */
  ownerId?: string;

  /** Optional event contact name. */
  contactName?: string;

  /** Optional contact email. */
  contactEmail?: string;

  /** Optional contact phone. */
  contactPhone?: string;

  /** Album identifiers belonging to this event. */
  albumIds: string[];

  /** Video identifiers belonging to this event. */
  videoIds: string[];

  /** Event storage configuration. */
  storage: EventStorage;

  /** Event statistics. */
  statistics: EventStatistics;

  /** Event synchronization status. */
  syncStatus: EventSyncStatus;

  /** Remote synchronization error, if any. */
  syncError?: string;

  /** Custom event tags. */
  tags: string[];

  /** Additional event metadata. */
  metadata?: Record<string, unknown>;

  /** Soft deletion flag. */
  isDeleted: boolean;

  /** Date when the event was deleted. */
  deletedAt?: string;
}

// ============================================================
// EVENT INPUTS
// ============================================================

/**
 * Input used to create a new event.
 */
export interface CreateEventInput {
  name: string;

  description?: string;

  coverImageUri?: string;

  thumbnailUri?: string;

  visibility?: EventVisibility;

  location?: EventLocation;

  startDate: string;

  endDate?: string;

  ownerId?: string;

  contactName?: string;

  contactEmail?: string;

  contactPhone?: string;

  storage?: Partial<EventStorage>;

  tags?: string[];

  metadata?: Record<string, unknown>;
}

/**
 * Input used to update an existing event.
 */
export interface UpdateEventInput {
  name?: string;

  description?: string;

  coverImageUri?: string;

  thumbnailUri?: string;

  status?: EventStatus;

  visibility?: EventVisibility;

  location?: EventLocation;

  startDate?: string;

  endDate?: string;

  completedAt?: string;

  ownerId?: string;

  contactName?: string;

  contactEmail?: string;

  contactPhone?: string;

  storage?: Partial<EventStorage>;

  tags?: string[];

  metadata?: Record<string, unknown>;
}

// ============================================================
// EVENT FILTERS
// ============================================================

/**
 * Available event status filters.
 */
export type EventFilterStatus =
  | 'all'
  | EventStatus;

/**
 * Event search and filtering options.
 */
export interface EventFilters {
  /** Search by event name or description. */
  search?: string;

  /** Filter by event status. */
  status?: EventFilterStatus;

  /** Filter by visibility. */
  visibility?: EventVisibility;

  /** Filter by storage provider. */
  storageProvider?: EventStorageProvider;

  /** Filter by synchronization status. */
  syncStatus?: EventSyncStatus;

  /** Filter by city. */
  city?: string;

  /** Filter events starting after this date. */
  startDateFrom?: string;

  /** Filter events starting before this date. */
  startDateTo?: string;

  /** Filter by tags. */
  tags?: string[];

  /** Include soft-deleted events. */
  includeDeleted?: boolean;
}

// ============================================================
// EVENT SORTING
// ============================================================

/**
 * Supported event sorting fields.
 */
export type EventSortField =
  | 'name'
  | 'startDate'
  | 'endDate'
  | 'createdAt'
  | 'updatedAt'
  | 'totalVideos';

/**
 * Sorting order.
 */
export type SortOrder =
  | 'asc'
  | 'desc';

/**
 * Event sorting configuration.
 */
export interface EventSort {
  field: EventSortField;
  order: SortOrder;
}

// ============================================================
// EVENT PAGINATION
// ============================================================

/**
 * Event pagination metadata.
 */
export interface EventPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

/**
 * Event query options.
 */
export interface EventQueryOptions {
  filters?: EventFilters;
  sort?: EventSort;

  pagination?: {
    page?: number;
    limit?: number;
  };
}

/**
 * Event list result.
 */
export interface EventListResult {
  events: Event[];
  pagination: EventPagination;
}

// ============================================================
// EVENT ACTION RESULTS
// ============================================================

/**
 * Result of an event operation.
 */
export interface EventOperationResult {
  success: boolean;
  eventId?: string;
  message?: string;
  error?: string;
}

/**
 * Event deletion result.
 */
export interface EventDeletionResult
  extends EventOperationResult {
  deletedVideoCount: number;
  deletedAlbumCount: number;
}

/**
 * Event export result.
 */
export interface EventExportResult {
  eventId: string;
  uri: string;
  fileName: string;
  size: number;
  exportedAt: string;
}

// ============================================================
// EVENT CONSTANTS
// ============================================================

/**
 * Default event statistics.
 */
export const DEFAULT_EVENT_STATISTICS: EventStatistics = {
  totalVideos: 0,
  readyVideos: 0,
  processingVideos: 0,
  uploadedVideos: 0,
  pendingUploads: 0,
  totalAlbums: 0,
  totalStorageSize: 0,
  totalDuration: 0,
};

/**
 * Default event storage configuration.
 */
export const DEFAULT_EVENT_STORAGE: EventStorage = {
  provider: 'local',
  autoSync: false,
};

/**
 * Default event filters.
 */
export const DEFAULT_EVENT_FILTERS: EventFilters = {
  status: 'all',
  includeDeleted: false,
};

/**
 * Default event sorting.
 */
export const DEFAULT_EVENT_SORT: EventSort = {
  field: 'startDate',
  order: 'desc',
};

/**
 * Default event visibility.
 */
export const DEFAULT_EVENT_VISIBILITY: EventVisibility = 'private';

/**
 * Default event status.
 */
export const DEFAULT_EVENT_STATUS: EventStatus = 'upcoming';
