
/**
 * Booth360
 *
 * Event Service
 *
 * Local persistence and business logic for event management.
 *
 * Features:
 * - Persistent JSON storage
 * - Event CRUD operations
 * - Event search and filtering
 * - Sorting and pagination
 * - Video and album relationships
 * - Event statistics
 * - Soft deletion and restoration
 * - Offline-first architecture
 *
 * Storage:
 * FileSystem.documentDirectory/Booth360/events/events.json
 */

import * as FileSystem from 'expo-file-system/legacy';

import {
    DEFAULT_EVENT_SORT,
    DEFAULT_EVENT_STATISTICS,
    DEFAULT_EVENT_STATUS,
    DEFAULT_EVENT_STORAGE,
    DEFAULT_EVENT_VISIBILITY,
} from '../types/event.types';

import type {
    CreateEventInput,
    Event,
    EventDeletionResult,
    EventFilters,
    EventListResult,
    EventOperationResult,
    EventQueryOptions,
    EventSort,
    EventSortField,
    EventStatistics,
    EventStorage,
    UpdateEventInput,
} from '../types/event.types';

// ============================================================
// CONSTANTS
// ============================================================

const STORAGE_DIRECTORY = 'Booth360/events/';
const STORAGE_FILE = 'events.json';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

// ============================================================
// INTERNAL TYPES
// ============================================================

interface EventStorageIndex {
  version: number;
  updatedAt: string;
  events: Event[];
}

// ============================================================
// EVENT SERVICE
// ============================================================

class EventServiceClass {
  private directoryUri: string | null = null;
  private indexUri: string | null = null;

  private initializationPromise: Promise<void> | null = null;

  /**
   * Serializes write operations to prevent concurrent
   * modifications from overwriting each other.
   */
  private operationQueue: Promise<unknown> = Promise.resolve();

  // ==========================================================
  // INITIALIZATION
  // ==========================================================

  /**
   * Initializes the local event storage.
   */
  async initialize(): Promise<void> {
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

  /**
   * Creates the storage directory and JSON index.
   */
  private async initializeStorage(): Promise<void> {
    const documentDirectory = FileSystem.documentDirectory;

    if (!documentDirectory) {
      throw new Error(
        'Booth360 could not access the application document directory.',
      );
    }

    this.directoryUri = `${documentDirectory}${STORAGE_DIRECTORY}`;
    this.indexUri = `${this.directoryUri}${STORAGE_FILE}`;

    const directoryInfo = await FileSystem.getInfoAsync(
      this.directoryUri,
    );

    if (!directoryInfo.exists) {
      await FileSystem.makeDirectoryAsync(
        this.directoryUri,
        { intermediates: true },
      );
    }

    const fileInfo = await FileSystem.getInfoAsync(
      this.indexUri,
    );

    if (!fileInfo.exists) {
      await this.writeIndex({
        version: 1,
        updatedAt: new Date().toISOString(),
        events: [],
      });
    }
  }

  /**
   * Ensures storage is initialized before accessing it.
   */
  private async ensureInitialized(): Promise<void> {
    if (!this.indexUri) {
      await this.initialize();
    }

    if (!this.indexUri) {
      throw new Error(
        'Event storage has not been initialized.',
      );
    }
  }

  // ==========================================================
  // PERSISTENCE
  // ==========================================================

  /**
   * Reads the complete event index.
   */
  private async readIndex(): Promise<EventStorageIndex> {
    await this.ensureInitialized();

    const content = await FileSystem.readAsStringAsync(
      this.indexUri!,
    );

    let parsed: unknown;

    try {
      parsed = JSON.parse(content);
    } catch {
      throw new Error(
        'The event storage file is corrupted or contains invalid JSON.',
      );
    }

    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      !('events' in parsed) ||
      !Array.isArray(parsed.events)
    ) {
      throw new Error(
        'The event storage file has an invalid structure.',
      );
    }

    const index = parsed as EventStorageIndex;

    return {
      version: index.version ?? 1,
      updatedAt: index.updatedAt ?? new Date().toISOString(),
      events: index.events,
    };
  }

  /**
   * Writes the complete event index.
   */
  private async writeIndex(
    index: EventStorageIndex,
  ): Promise<void> {
    await this.ensureInitialized();

    const content = JSON.stringify(
      {
        ...index,
        updatedAt: new Date().toISOString(),
      },
      null,
      2,
    );

    await FileSystem.writeAsStringAsync(
      this.indexUri!,
      content,
    );
  }

  /**
   * Executes write operations sequentially.
   */
  private runExclusive<T>(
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

  // ==========================================================
  // IDENTIFIERS AND VALIDATION
  // ==========================================================

  /**
   * Generates a unique event identifier.
   */
  private generateId(): string {
    const randomPart = Math.random()
      .toString(36)
      .slice(2, 10);

    return `evt_${Date.now().toString(36)}_${randomPart}`;
  }

  /**
   * Creates a URL-friendly slug.
   */
  private generateSlug(name: string): string {
    return name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  /**
   * Generates a unique slug within the event collection.
   */
  private createUniqueSlug(
    name: string,
    events: Event[],
    excludeId?: string,
  ): string {
    const baseSlug = this.generateSlug(name) || 'evento';

    let slug = baseSlug;
    let counter = 2;

    const existingSlugs = new Set(
      events
        .filter((event) => event.id !== excludeId)
        .map((event) => event.slug),
    );

    while (existingSlugs.has(slug)) {
      slug = `${baseSlug}-${counter}`;
      counter += 1;
    }

    return slug;
  }

  /**
   * Validates an ISO-compatible date string.
   */
  private isValidDate(value: string): boolean {
    return (
      typeof value === 'string' &&
      value.trim().length > 0 &&
      !Number.isNaN(Date.parse(value))
    );
  }

  /**
   * Validates event input.
   */
  private validateEventInput(
    input: CreateEventInput | UpdateEventInput,
    currentEvent?: Event,
  ): void {
    const name = input.name ?? currentEvent?.name;

    if (name !== undefined && !name.trim()) {
      throw new Error(
        'The event name cannot be empty.',
      );
    }

    const startDate =
      input.startDate ?? currentEvent?.startDate;

    const endDate =
      input.endDate !== undefined
        ? input.endDate
        : currentEvent?.endDate;

    if (startDate && !this.isValidDate(startDate)) {
      throw new Error(
        'The event start date is invalid.',
      );
    }

    if (endDate && !this.isValidDate(endDate)) {
      throw new Error(
        'The event end date is invalid.',
      );
    }

    if (
      startDate &&
      endDate &&
      new Date(endDate).getTime() <
        new Date(startDate).getTime()
    ) {
      throw new Error(
        'The event end date cannot be earlier than its start date.',
      );
    }

    const email =
      input.contactEmail !== undefined
        ? input.contactEmail
        : currentEvent?.contactEmail;

    if (
      email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      throw new Error(
        'The event contact email is invalid.',
      );
    }
  }

  /**
   * Finds an event by its identifier.
   */
  private findEvent(
    events: Event[],
    id: string,
  ): Event {
    const event = events.find(
      (item) => item.id === id,
    );

    if (!event) {
      throw new Error(
        `Event with identifier "${id}" was not found.`,
      );
    }

    return event;
  }

  // ==========================================================
  // EVENT CREATION
  // ==========================================================

  /**
   * Creates and persists a new event.
   */
  async createEvent(
    input: CreateEventInput,
  ): Promise<Event> {
    return this.runExclusive(async () => {
      await this.ensureInitialized();

      this.validateEventInput(input);

      if (!input.name.trim()) {
        throw new Error(
          'An event name is required.',
        );
      }

      const index = await this.readIndex();
      const now = new Date().toISOString();

      const event: Event = {
        id: this.generateId(),

        name: input.name.trim(),

        slug: this.createUniqueSlug(
          input.name,
          index.events,
        ),

        description: input.description?.trim(),

        coverImageUri: input.coverImageUri,
        thumbnailUri: input.thumbnailUri,

        status: DEFAULT_EVENT_STATUS,

        visibility:
          input.visibility ?? DEFAULT_EVENT_VISIBILITY,

        location: input.location,

        startDate: input.startDate,
        endDate: input.endDate,

        createdAt: now,
        updatedAt: now,

        ownerId: input.ownerId,

        contactName: input.contactName,
        contactEmail: input.contactEmail,
        contactPhone: input.contactPhone,

        albumIds: [],
        videoIds: [],

        storage: {
          ...DEFAULT_EVENT_STORAGE,
          ...input.storage,
        },

        statistics: {
          ...DEFAULT_EVENT_STATISTICS,
        },

        syncStatus: 'local',

        tags: [...new Set(
          (input.tags ?? [])
            .map((tag) => tag.trim())
            .filter(Boolean),
        )],

        metadata: input.metadata,

        isDeleted: false,
      };

      index.events.push(event);

      await this.writeIndex(index);

      return event;
    });
  }

  // ==========================================================
  // EVENT QUERIES
  // ==========================================================

  /**
   * Gets an event by its identifier.
   *
   * Deleted events are excluded by default.
   */
  async getEventById(
    id: string,
    includeDeleted = false,
  ): Promise<Event | null> {
    const index = await this.readIndex();

    const event = index.events.find(
      (item) => item.id === id,
    );

    if (!event) {
      return null;
    }

    if (event.isDeleted && !includeDeleted) {
      return null;
    }

    return event;
  }

  /**
   * Gets an event by its slug.
   */
  async getEventBySlug(
    slug: string,
  ): Promise<Event | null> {
    const index = await this.readIndex();

    return (
      index.events.find(
        (event) =>
          event.slug === slug &&
          !event.isDeleted,
      ) ?? null
    );
  }

  /**
   * Gets all events using optional query parameters.
   */
  async getEvents(
    options: EventQueryOptions = {},
  ): Promise<EventListResult> {
    const index = await this.readIndex();

    const filters: EventFilters = options.filters ?? {};

    const sort: EventSort =
      options.sort ?? DEFAULT_EVENT_SORT;

    let events = [...index.events];

    events = this.applyFilters(events, filters);

    events = this.applySorting(events, sort);

    const total = events.length;

    const page = Math.max(
      1,
      Math.floor(options.pagination?.page ?? DEFAULT_PAGE),
    );

    const limit = Math.min(
      MAX_LIMIT,
      Math.max(
        1,
        Math.floor(
          options.pagination?.limit ?? DEFAULT_LIMIT,
        ),
      ),
    );

    const totalPages = Math.ceil(total / limit);

    const startIndex = (page - 1) * limit;

    const paginatedEvents = events.slice(
      startIndex,
      startIndex + limit,
    );

    return {
      events: paginatedEvents,

      pagination: {
        page,
        limit,
        total,
        totalPages,

        hasNextPage: page < totalPages,

        hasPreviousPage: page > 1 && total > 0,
      },
    };
  }

  /**
   * Gets every event without pagination.
   */
  async getAllEvents(
    includeDeleted = false,
  ): Promise<Event[]> {
    const index = await this.readIndex();

    return index.events.filter(
      (event) =>
        includeDeleted || !event.isDeleted,
    );
  }

  /**
   * Gets events that are currently active.
   */
  async getActiveEvents(): Promise<Event[]> {
    const index = await this.readIndex();

    return index.events.filter(
      (event) =>
        event.status === 'active' &&
        !event.isDeleted,
    );
  }

  /**
   * Gets upcoming events.
   */
  async getUpcomingEvents(): Promise<Event[]> {
    const index = await this.readIndex();

    return index.events.filter(
      (event) =>
        event.status === 'upcoming' &&
        !event.isDeleted,
    );
  }

  /**
   * Gets completed events.
   */
  async getCompletedEvents(): Promise<Event[]> {
    const index = await this.readIndex();

    return index.events.filter(
      (event) =>
        event.status === 'completed' &&
        !event.isDeleted,
    );
  }

  /**
   * Gets soft-deleted events.
   */
  async getDeletedEvents(): Promise<Event[]> {
    const index = await this.readIndex();

    return index.events.filter(
      (event) => event.isDeleted,
    );
  }

  // ==========================================================
  // FILTERING
  // ==========================================================

  /**
   * Applies event filters.
   */
  private applyFilters(
    events: Event[],
    filters: EventFilters,
  ): Event[] {
    return events.filter((event) => {
      if (!filters.includeDeleted && event.isDeleted) {
        return false;
      }

      if (
        filters.status &&
        filters.status !== 'all' &&
        event.status !== filters.status
      ) {
        return false;
      }

      if (
        filters.visibility &&
        event.visibility !== filters.visibility
      ) {
        return false;
      }

      if (
        filters.storageProvider &&
        event.storage.provider !== filters.storageProvider
      ) {
        return false;
      }

      if (
        filters.syncStatus &&
        event.syncStatus !== filters.syncStatus
      ) {
        return false;
      }

      if (filters.city) {
        const city = event.location?.city?.toLowerCase();

        if (
          !city ||
          !city.includes(filters.city.toLowerCase())
        ) {
          return false;
        }
      }

      if (filters.search) {
        const search = filters.search
          .trim()
          .toLowerCase();

        const searchableText = [
          event.name,
          event.description ?? '',
          event.slug,
          event.location?.name ?? '',
          event.location?.city ?? '',
          event.location?.state ?? '',
          ...event.tags,
        ]
          .join(' ')
          .toLowerCase();

        if (!searchableText.includes(search)) {
          return false;
        }
      }

      if (filters.startDateFrom) {
        if (
          new Date(event.startDate).getTime() <
          new Date(filters.startDateFrom).getTime()
        ) {
          return false;
        }
      }

      if (filters.startDateTo) {
        if (
          new Date(event.startDate).getTime() >
          new Date(filters.startDateTo).getTime()
        ) {
          return false;
        }
      }

      if (filters.tags?.length) {
        const eventTags = new Set(
          event.tags.map((tag) => tag.toLowerCase()),
        );

        const hasAllTags = filters.tags.every(
          (tag) => eventTags.has(tag.toLowerCase()),
        );

        if (!hasAllTags) {
          return false;
        }
      }

      return true;
    });
  }

  // ==========================================================
  // SORTING
  // ==========================================================

  /**
   * Sorts events according to the selected field.
   */
  private applySorting(
    events: Event[],
    sort: EventSort,
  ): Event[] {
    const direction = sort.order === 'asc' ? 1 : -1;

    return [...events].sort((a, b) => {
      const left = this.getSortValue(a, sort.field);
      const right = this.getSortValue(b, sort.field);

      if (typeof left === 'number' && typeof right === 'number') {
        return (left - right) * direction;
      }

      return (
        String(left).localeCompare(
          String(right),
          undefined,
          {
            numeric: true,
            sensitivity: 'base',
          },
        ) * direction
      );
    });
  }

  /**
   * Gets a sortable event value.
   */
  private getSortValue(
    event: Event,
    field: EventSortField,
  ): string | number {
    switch (field) {
      case 'name':
        return event.name;

      case 'startDate':
        return new Date(event.startDate).getTime();

      case 'endDate':
        return event.endDate
          ? new Date(event.endDate).getTime()
          : 0;

      case 'createdAt':
        return new Date(event.createdAt).getTime();

      case 'updatedAt':
        return new Date(event.updatedAt).getTime();

      case 'totalVideos':
        return event.statistics.totalVideos;

      default:
        return event.createdAt;
    }
  }

  // ==========================================================
  // EVENT UPDATES
  // ==========================================================

  /**
   * Updates an existing event.
   */
  async updateEvent(
    id: string,
    input: UpdateEventInput,
  ): Promise<Event> {
    return this.runExclusive(async () => {
      const index = await this.readIndex();

      const event = this.findEvent(index.events, id);

      if (event.isDeleted) {
        throw new Error(
          'A deleted event cannot be updated. Restore it first.',
        );
      }

      this.validateEventInput(input, event);

      const updatedEvent: Event = {
        ...event,
        ...input,

        name: input.name?.trim() ?? event.name,

        slug: input.name
          ? this.createUniqueSlug(
              input.name,
              index.events,
              id,
            )
          : event.slug,

        storage: input.storage
          ? {
              ...event.storage,
              ...input.storage,
            }
          : event.storage,

        tags: input.tags
          ? [...new Set(
              input.tags
                .map((tag) => tag.trim())
                .filter(Boolean),
            )]
          : event.tags,

        metadata: input.metadata
          ? {
              ...event.metadata,
              ...input.metadata,
            }
          : event.metadata,

        updatedAt: new Date().toISOString(),
      };

      index.events = index.events.map((item) =>
        item.id === id ? updatedEvent : item,
      );

      await this.writeIndex(index);

      return updatedEvent;
    });
  }

  /**
   * Updates the event lifecycle status.
   */
  async updateEventStatus(
    id: string,
    status: Event['status'],
  ): Promise<Event> {
    const completedAt =
      status === 'completed'
        ? new Date().toISOString()
        : undefined;

    return this.updateEvent(id, {
      status,
      ...(completedAt ? { completedAt } : {}),
    });
  }

  /**
   * Marks an event as active.
   */
  async activateEvent(id: string): Promise<Event> {
    return this.updateEventStatus(id, 'active');
  }

  /**
   * Marks an event as completed.
   */
  async completeEvent(id: string): Promise<Event> {
    return this.updateEventStatus(id, 'completed');
  }

  /**
   * Archives an event.
   */
  async archiveEvent(id: string): Promise<Event> {
    return this.updateEventStatus(id, 'archived');
  }

  // ==========================================================
  // VIDEO RELATIONSHIPS
  // ==========================================================

  /**
   * Associates a video with an event.
   */
  async addVideoToEvent(
    eventId: string,
    videoId: string,
  ): Promise<Event> {
    return this.runExclusive(async () => {
      const index = await this.readIndex();

      const event = this.findEvent(
        index.events,
        eventId,
      );

      if (event.isDeleted) {
        throw new Error(
          'Cannot add videos to a deleted event.',
        );
      }

      if (!event.videoIds.includes(videoId)) {
        event.videoIds.push(videoId);

        event.statistics.totalVideos =
          event.videoIds.length;

        event.updatedAt = new Date().toISOString();

        await this.writeIndex(index);
      }

      return event;
    });
  }

  /**
   * Removes a video association from an event.
   *
   * This does not delete the physical video file.
   */
  async removeVideoFromEvent(
    eventId: string,
    videoId: string,
  ): Promise<Event> {
    return this.runExclusive(async () => {
      const index = await this.readIndex();

      const event = this.findEvent(
        index.events,
        eventId,
      );

      event.videoIds = event.videoIds.filter(
        (id) => id !== videoId,
      );

      event.statistics.totalVideos =
        event.videoIds.length;

      event.statistics.readyVideos = Math.min(
        event.statistics.readyVideos,
        event.statistics.totalVideos,
      );

      event.statistics.uploadedVideos = Math.min(
        event.statistics.uploadedVideos,
        event.statistics.totalVideos,
      );

      event.statistics.processingVideos = Math.min(
        event.statistics.processingVideos,
        event.statistics.totalVideos,
      );

      event.statistics.pendingUploads = Math.min(
        event.statistics.pendingUploads,
        event.statistics.totalVideos,
      );

      event.updatedAt = new Date().toISOString();

      await this.writeIndex(index);

      return event;
    });
  }

  // ==========================================================
  // ALBUM RELATIONSHIPS
  // ==========================================================

  /**
   * Associates an album with an event.
   */
  async addAlbumToEvent(
    eventId: string,
    albumId: string,
  ): Promise<Event> {
    return this.runExclusive(async () => {
      const index = await this.readIndex();

      const event = this.findEvent(
        index.events,
        eventId,
      );

      if (event.isDeleted) {
        throw new Error(
          'Cannot add albums to a deleted event.',
        );
      }

      if (!event.albumIds.includes(albumId)) {
        event.albumIds.push(albumId);

        event.statistics.totalAlbums =
          event.albumIds.length;

        event.updatedAt = new Date().toISOString();

        await this.writeIndex(index);
      }

      return event;
    });
  }

  /**
   * Removes an album association from an event.
   *
   * This does not delete the album or its videos.
   */
  async removeAlbumFromEvent(
    eventId: string,
    albumId: string,
  ): Promise<Event> {
    return this.runExclusive(async () => {
      const index = await this.readIndex();

      const event = this.findEvent(
        index.events,
        eventId,
      );

      event.albumIds = event.albumIds.filter(
        (id) => id !== albumId,
      );

      event.statistics.totalAlbums =
        event.albumIds.length;

      event.updatedAt = new Date().toISOString();

      await this.writeIndex(index);

      return event;
    });
  }

  // ==========================================================
  // STATISTICS
  // ==========================================================

  /**
   * Updates event statistics.
   */
  async updateStatistics(
    eventId: string,
    statistics: Partial<EventStatistics>,
  ): Promise<Event> {
    return this.runExclusive(async () => {
      const index = await this.readIndex();

      const event = this.findEvent(
        index.events,
        eventId,
      );

      event.statistics = {
        ...event.statistics,
        ...statistics,
      };

      event.statistics.totalVideos =
        event.videoIds.length;

      event.statistics.totalAlbums =
        event.albumIds.length;

      event.updatedAt = new Date().toISOString();

      await this.writeIndex(index);

      return event;
    });
  }

  /**
   * Recalculates relationship-based statistics.
   *
   * Other video statistics remain unchanged because
   * this service does not inspect the video index.
   */
  async recalculateStatistics(
    eventId: string,
  ): Promise<Event> {
    return this.updateStatistics(eventId, {
      totalVideos: (
        await this.getEventById(eventId)
      )?.videoIds.length ?? 0,

      totalAlbums: (
        await this.getEventById(eventId)
      )?.albumIds.length ?? 0,
    });
  }

  /**
   * Gets aggregated statistics for all events.
   */
  async getGlobalStatistics(): Promise<{
    totalEvents: number;
    upcomingEvents: number;
    activeEvents: number;
    completedEvents: number;
    archivedEvents: number;
    deletedEvents: number;
    totalVideos: number;
    totalAlbums: number;
    totalStorageSize: number;
    totalDuration: number;
  }> {
    const index = await this.readIndex();

    const activeEvents = index.events.filter(
      (event) => !event.isDeleted,
    );

    const sum = (
      selector: (event: Event) => number,
    ): number =>
      activeEvents.reduce(
        (total, event) => total + selector(event),
        0,
      );

    return {
      totalEvents: activeEvents.length,

      upcomingEvents: activeEvents.filter(
        (event) => event.status === 'upcoming',
      ).length,

      activeEvents: activeEvents.filter(
        (event) => event.status === 'active',
      ).length,

      completedEvents: activeEvents.filter(
        (event) => event.status === 'completed',
      ).length,

      archivedEvents: activeEvents.filter(
        (event) => event.status === 'archived',
      ).length,

      deletedEvents: index.events.filter(
        (event) => event.isDeleted,
      ).length,

      totalVideos: sum(
        (event) => event.statistics.totalVideos,
      ),

      totalAlbums: sum(
        (event) => event.statistics.totalAlbums,
      ),

      totalStorageSize: sum(
        (event) => event.statistics.totalStorageSize,
      ),

      totalDuration: sum(
        (event) => event.statistics.totalDuration,
      ),
    };
  }

  // ==========================================================
  // STORAGE CONFIGURATION
  // ==========================================================

  /**
   * Updates the storage configuration of an event.
   */
  async updateEventStorage(
    eventId: string,
    storage: Partial<EventStorage>,
  ): Promise<Event> {
    return this.runExclusive(async () => {
      const index = await this.readIndex();

      const event = this.findEvent(
        index.events,
        eventId,
      );

      event.storage = {
        ...event.storage,
        ...storage,
      };

      event.updatedAt = new Date().toISOString();

      await this.writeIndex(index);

      return event;
    });
  }

  /**
   * Marks an event as waiting for synchronization.
   */
  async markSyncPending(
    eventId: string,
  ): Promise<Event> {
    return this.runExclusive(async () => {
      const index = await this.readIndex();

      const event = this.findEvent(
        index.events,
        eventId,
      );

      event.syncStatus = 'pending';
      event.syncError = undefined;
      event.updatedAt = new Date().toISOString();

      await this.writeIndex(index);

      return event;
    });
  }

  /**
   * Marks an event as currently synchronizing.
   */
  async markSyncing(
    eventId: string,
  ): Promise<Event> {
    return this.runExclusive(async () => {
      const index = await this.readIndex();

      const event = this.findEvent(
        index.events,
        eventId,
      );

      event.syncStatus = 'syncing';
      event.syncError = undefined;
      event.updatedAt = new Date().toISOString();

      await this.writeIndex(index);

      return event;
    });
  }

  /**
   * Marks an event as successfully synchronized.
   */
  async markSynced(
    eventId: string,
  ): Promise<Event> {
    return this.runExclusive(async () => {
      const index = await this.readIndex();

      const event = this.findEvent(
        index.events,
        eventId,
      );

      const now = new Date().toISOString();

      event.syncStatus = 'synced';
      event.syncError = undefined;

      event.storage.lastSyncedAt = now;
      event.updatedAt = now;

      await this.writeIndex(index);

      return event;
    });
  }

  /**
   * Marks an event synchronization as failed.
   */
  async markSyncFailed(
    eventId: string,
    error: string,
  ): Promise<Event> {
    return this.runExclusive(async () => {
      const index = await this.readIndex();

      const event = this.findEvent(
        index.events,
        eventId,
      );

      event.syncStatus = 'failed';
      event.syncError = error;
      event.updatedAt = new Date().toISOString();

      await this.writeIndex(index);

      return event;
    });
  }

  // ==========================================================
  // SOFT DELETION AND RESTORATION
  // ==========================================================

  /**
   * Moves an event to the trash.
   *
   * Associated videos and albums are not deleted.
   */
  async softDeleteEvent(
    eventId: string,
  ): Promise<EventDeletionResult> {
    return this.runExclusive(async () => {
      const index = await this.readIndex();

      const event = this.findEvent(
        index.events,
        eventId,
      );

      if (event.isDeleted) {
        return {
          success: true,
          eventId,
          deletedVideoCount: 0,
          deletedAlbumCount: 0,
          message: 'The event is already in the trash.',
        };
      }

      event.isDeleted = true;
      event.deletedAt = new Date().toISOString();
      event.updatedAt = new Date().toISOString();

      await this.writeIndex(index);

      return {
        success: true,
        eventId,
        deletedVideoCount: 0,
        deletedAlbumCount: 0,
        message:
          'Event moved to trash. Its videos and albums were preserved.',
      };
    });
  }

  /**
   * Restores an event from the trash.
   */
  async restoreEvent(
    eventId: string,
  ): Promise<EventOperationResult> {
    return this.runExclusive(async () => {
      const index = await this.readIndex();

      const event = this.findEvent(
        index.events,
        eventId,
      );

      if (!event.isDeleted) {
        return {
          success: true,
          eventId,
          message: 'The event is already active.',
        };
      }

      event.isDeleted = false;
      event.deletedAt = undefined;
      event.updatedAt = new Date().toISOString();

      await this.writeIndex(index);

      return {
        success: true,
        eventId,
        message: 'Event restored successfully.',
      };
    });
  }

  /**
   * Permanently deletes only the event record.
   *
   * This method intentionally does not delete associated
   * video files or album records.
   */
  async deleteEvent(
    eventId: string,
  ): Promise<EventDeletionResult> {
    return this.runExclusive(async () => {
      const index = await this.readIndex();

      this.findEvent(index.events, eventId);

      index.events = index.events.filter(
        (event) => event.id !== eventId,
      );

      await this.writeIndex(index);

      return {
        success: true,
        eventId,
        deletedVideoCount: 0,
        deletedAlbumCount: 0,
        message:
          'Event record permanently deleted. Associated videos and albums were preserved.',
      };
    });
  }

  /**
   * Permanently deletes all events in the trash.
   *
   * Associated videos and albums remain untouched.
   */
  async emptyTrash(): Promise<number> {
    return this.runExclusive(async () => {
      const index = await this.readIndex();

      const deletedCount = index.events.filter(
        (event) => event.isDeleted,
      ).length;

      index.events = index.events.filter(
        (event) => !event.isDeleted,
      );

      if (deletedCount > 0) {
        await this.writeIndex(index);
      }

      return deletedCount;
    });
  }

  // ==========================================================
  // UTILITIES
  // ==========================================================

  /**
   * Checks whether an event exists.
   */
  async eventExists(
    eventId: string,
    includeDeleted = false,
  ): Promise<boolean> {
    const event = await this.getEventById(
      eventId,
      includeDeleted,
    );

    return event !== null;
  }

  /**
   * Gets the number of events.
   */
  async countEvents(
    includeDeleted = false,
  ): Promise<number> {
    const index = await this.readIndex();

    return index.events.filter(
      (event) =>
        includeDeleted || !event.isDeleted,
    ).length;
  }

  /**
   * Gets the number of events associated with a video.
   */
  async getEventsByVideo(
    videoId: string,
  ): Promise<Event[]> {
    const index = await this.readIndex();

    return index.events.filter(
      (event) =>
        !event.isDeleted &&
        event.videoIds.includes(videoId),
    );
  }

  /**
   * Gets an event's storage index URI.
   */
  async getIndexUri(): Promise<string> {
    await this.ensureInitialized();

    return this.indexUri!;
  }

  /**
   * Clears all event records.
   *
   * This does not remove video or album files.
   */
  async clearAllEvents(): Promise<void> {
    return this.runExclusive(async () => {
      await this.writeIndex({
        version: 1,
        updatedAt: new Date().toISOString(),
        events: [],
      });
    });
  }
}

// ============================================================
// SINGLETON
// ============================================================

/**
 * Shared event service instance.
 *
 * Import this instance throughout the application.
 */
export const EventService = new EventServiceClass();

export default EventService;
