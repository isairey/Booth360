
/**
 * Booth360
 *
 * useEvent Hook
 *
 * React hook for managing a single event.
 *
 * Features:
 * - Load event details
 * - Create and update event state
 * - Change event lifecycle status
 * - Associate and remove videos
 * - Associate and remove albums
 * - Update event statistics
 * - Configure event storage
 * - Manage synchronization status
 * - Soft deletion and restoration
 */

import {
    useCallback,
    useEffect,
    useRef,
    useState,
} from 'react';

import { EventService } from '../services/event.service';

import type {
    CreateEventInput,
    Event,
    EventOperationResult,
    EventStatistics,
    EventStatus,
    EventStorage,
    UpdateEventInput,
} from '../types/event.types';

// ============================================================
// TYPES
// ============================================================

export interface UseEventOptions {
  /** Identifier of the event to manage. */
  eventId?: string;

  /** Load the event automatically when the hook mounts. */
  autoLoad?: boolean;

  /** Include deleted events when loading. */
  includeDeleted?: boolean;
}

export interface UseEventReturn {
  /** Current event. */
  event: Event | null;

  /** Event loading state. */
  isLoading: boolean;

  /** Event refreshing state. */
  isRefreshing: boolean;

  /** Event updating state. */
  isUpdating: boolean;

  /** Event deleting state. */
  isDeleting: boolean;

  /** Event restoring state. */
  isRestoring: boolean;

  /** Event relationship operation state. */
  isManagingRelationships: boolean;

  /** Event storage operation state. */
  isUpdatingStorage: boolean;

  /** Event synchronization operation state. */
  isSyncing: boolean;

  /** Whether an event has been loaded. */
  isLoaded: boolean;

  /** Current error message. */
  error: string | null;

  /** Loads the event. */
  loadEvent: () => Promise<Event | null>;

  /** Reloads the event from local storage. */
  refresh: () => Promise<Event | null>;

  /** Replaces the currently selected event. */
  setEventId: (id: string | undefined) => void;

  /** Creates an event and selects it. */
  createEvent: (input: CreateEventInput) => Promise<Event>;

  /** Updates the event. */
  updateEvent: (input: UpdateEventInput) => Promise<Event>;

  /** Changes the event status. */
  updateStatus: (status: EventStatus) => Promise<Event>;

  /** Activates the event. */
  activateEvent: () => Promise<Event>;

  /** Completes the event. */
  completeEvent: () => Promise<Event>;

  /** Archives the event. */
  archiveEvent: () => Promise<Event>;

  /** Associates a video with the event. */
  addVideo: (videoId: string) => Promise<Event>;

  /** Removes a video association. */
  removeVideo: (videoId: string) => Promise<Event>;

  /** Associates an album with the event. */
  addAlbum: (albumId: string) => Promise<Event>;

  /** Removes an album association. */
  removeAlbum: (albumId: string) => Promise<Event>;

  /** Updates event statistics. */
  updateStatistics: (
    statistics: Partial<EventStatistics>,
  ) => Promise<Event>;

  /** Recalculates relationship-based statistics. */
  recalculateStatistics: () => Promise<Event>;

  /** Updates event storage configuration. */
  updateStorage: (
    storage: Partial<EventStorage>,
  ) => Promise<Event>;

  /** Marks event synchronization as pending. */
  markSyncPending: () => Promise<Event>;

  /** Marks event synchronization as running. */
  markSyncing: () => Promise<Event>;

  /** Marks event synchronization as completed. */
  markSynced: () => Promise<Event>;

  /** Marks event synchronization as failed. */
  markSyncFailed: (message: string) => Promise<Event>;

  /** Soft-deletes the event. */
  deleteEvent: () => Promise<EventOperationResult>;

  /** Restores the event. */
  restoreEvent: () => Promise<EventOperationResult>;

  /** Clears the current error. */
  clearError: () => void;

  /** Clears the selected event. */
  clearEvent: () => void;
}

// ============================================================
// ERROR UTILITIES
// ============================================================

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === 'string') {
    return error;
  }

  return 'An unexpected error occurred while managing the event.';
}

// ============================================================
// HOOK
// ============================================================

export function useEvent(
  options: UseEventOptions = {},
): UseEventReturn {
  const {
    eventId: initialEventId,
    autoLoad = true,
    includeDeleted = false,
  } = options;

  // ----------------------------------------------------------
  // STATE
  // ----------------------------------------------------------

  const [eventId, setEventIdState] = useState<
    string | undefined
  >(initialEventId);

  const [event, setEvent] = useState<Event | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);

  const [isManagingRelationships, setIsManagingRelationships] =
    useState(false);

  const [isUpdatingStorage, setIsUpdatingStorage] =
    useState(false);

  const [isSyncing, setIsSyncing] = useState(false);

  const [isLoaded, setIsLoaded] = useState(false);

  const [error, setError] = useState<string | null>(null);

  // ----------------------------------------------------------
  // REFS
  // ----------------------------------------------------------

  const mountedRef = useRef(true);

  const requestIdRef = useRef(0);

  const eventIdRef = useRef(eventId);

  // ----------------------------------------------------------
  // EVENT ID MANAGEMENT
  // ----------------------------------------------------------

  const setEventId = useCallback(
    (id: string | undefined): void => {
      eventIdRef.current = id;

      setEventIdState(id);

      setEvent(null);
      setIsLoaded(false);
      setError(null);

      requestIdRef.current += 1;
    },
    [],
  );

  // ----------------------------------------------------------
  // INTERNAL EVENT UPDATE
  // ----------------------------------------------------------

  /**
   * Executes an operation and updates the current event.
   */
  const executeEventOperation = useCallback(
    async (
      operation: (id: string) => Promise<Event>,
    ): Promise<Event> => {
      const currentId = eventIdRef.current;

      if (!currentId) {
        throw new Error(
          'No event has been selected.',
        );
      }

      setError(null);

      try {
        const updatedEvent = await operation(currentId);

        if (
          mountedRef.current &&
          eventIdRef.current === currentId
        ) {
          setEvent(updatedEvent);
        }

        return updatedEvent;
      } catch (err) {
        const message = getErrorMessage(err);

        if (mountedRef.current) {
          setError(message);
        }

        throw err;
      }
    },
    [],
  );

  // ----------------------------------------------------------
  // LOAD EVENT
  // ----------------------------------------------------------

  const loadEvent = useCallback(
    async (): Promise<Event | null> => {
      const currentId = eventIdRef.current;

      if (!currentId) {
        setEvent(null);
        setIsLoaded(false);
        return null;
      }

      const requestId = ++requestIdRef.current;

      setIsLoading(true);
      setError(null);

      try {
        const result = await EventService.getEventById(
          currentId,
          includeDeleted,
        );

        if (
          !mountedRef.current ||
          requestId !== requestIdRef.current
        ) {
          return null;
        }

        setEvent(result);
        setIsLoaded(true);

        return result;
      } catch (err) {
        if (
          mountedRef.current &&
          requestId === requestIdRef.current
        ) {
          setError(getErrorMessage(err));
        }

        return null;
      } finally {
        if (
          mountedRef.current &&
          requestId === requestIdRef.current
        ) {
          setIsLoading(false);
        }
      }
    },
    [includeDeleted],
  );

  // ----------------------------------------------------------
  // REFRESH EVENT
  // ----------------------------------------------------------

  const refresh = useCallback(
    async (): Promise<Event | null> => {
      const currentId = eventIdRef.current;

      if (!currentId) {
        return null;
      }

      const requestId = ++requestIdRef.current;

      setIsRefreshing(true);
      setError(null);

      try {
        const result = await EventService.getEventById(
          currentId,
          includeDeleted,
        );

        if (
          !mountedRef.current ||
          requestId !== requestIdRef.current
        ) {
          return null;
        }

        setEvent(result);
        setIsLoaded(true);

        return result;
      } catch (err) {
        if (
          mountedRef.current &&
          requestId === requestIdRef.current
        ) {
          setError(getErrorMessage(err));
        }

        return null;
      } finally {
        if (
          mountedRef.current &&
          requestId === requestIdRef.current
        ) {
          setIsRefreshing(false);
        }
      }
    },
    [includeDeleted],
  );

  // ----------------------------------------------------------
  // CREATE EVENT
  // ----------------------------------------------------------

  const createEvent = useCallback(
    async (input: CreateEventInput): Promise<Event> => {
      setIsUpdating(true);
      setError(null);

      try {
        const createdEvent =
          await EventService.createEvent(input);

        if (mountedRef.current) {
          eventIdRef.current = createdEvent.id;

          setEventIdState(createdEvent.id);
          setEvent(createdEvent);
          setIsLoaded(true);
        }

        return createdEvent;
      } catch (err) {
        const message = getErrorMessage(err);

        if (mountedRef.current) {
          setError(message);
        }

        throw err;
      } finally {
        if (mountedRef.current) {
          setIsUpdating(false);
        }
      }
    },
    [],
  );

  // ----------------------------------------------------------
  // UPDATE EVENT
  // ----------------------------------------------------------

  const updateEvent = useCallback(
    async (input: UpdateEventInput): Promise<Event> => {
      setIsUpdating(true);

      try {
        return await executeEventOperation(
          (id) => EventService.updateEvent(id, input),
        );
      } finally {
        if (mountedRef.current) {
          setIsUpdating(false);
        }
      }
    },
    [executeEventOperation],
  );

  // ----------------------------------------------------------
  // EVENT STATUS
  // ----------------------------------------------------------

  const updateStatus = useCallback(
    async (status: EventStatus): Promise<Event> => {
      setIsUpdating(true);

      try {
        return await executeEventOperation(
          (id) =>
            EventService.updateEventStatus(id, status),
        );
      } finally {
        if (mountedRef.current) {
          setIsUpdating(false);
        }
      }
    },
    [executeEventOperation],
  );

  const activateEvent = useCallback(
    async (): Promise<Event> => {
      setIsUpdating(true);

      try {
        return await executeEventOperation(
          (id) => EventService.activateEvent(id),
        );
      } finally {
        if (mountedRef.current) {
          setIsUpdating(false);
        }
      }
    },
    [executeEventOperation],
  );

  const completeEvent = useCallback(
    async (): Promise<Event> => {
      setIsUpdating(true);

      try {
        return await executeEventOperation(
          (id) => EventService.completeEvent(id),
        );
      } finally {
        if (mountedRef.current) {
          setIsUpdating(false);
        }
      }
    },
    [executeEventOperation],
  );

  const archiveEvent = useCallback(
    async (): Promise<Event> => {
      setIsUpdating(true);

      try {
        return await executeEventOperation(
          (id) => EventService.archiveEvent(id),
        );
      } finally {
        if (mountedRef.current) {
          setIsUpdating(false);
        }
      }
    },
    [executeEventOperation],
  );

  // ----------------------------------------------------------
  // VIDEO RELATIONSHIPS
  // ----------------------------------------------------------

  const addVideo = useCallback(
    async (videoId: string): Promise<Event> => {
      setIsManagingRelationships(true);

      try {
        return await executeEventOperation(
          (id) =>
            EventService.addVideoToEvent(id, videoId),
        );
      } finally {
        if (mountedRef.current) {
          setIsManagingRelationships(false);
        }
      }
    },
    [executeEventOperation],
  );

  const removeVideo = useCallback(
    async (videoId: string): Promise<Event> => {
      setIsManagingRelationships(true);

      try {
        return await executeEventOperation(
          (id) =>
            EventService.removeVideoFromEvent(id, videoId),
        );
      } finally {
        if (mountedRef.current) {
          setIsManagingRelationships(false);
        }
      }
    },
    [executeEventOperation],
  );

  // ----------------------------------------------------------
  // ALBUM RELATIONSHIPS
  // ----------------------------------------------------------

  const addAlbum = useCallback(
    async (albumId: string): Promise<Event> => {
      setIsManagingRelationships(true);

      try {
        return await executeEventOperation(
          (id) =>
            EventService.addAlbumToEvent(id, albumId),
        );
      } finally {
        if (mountedRef.current) {
          setIsManagingRelationships(false);
        }
      }
    },
    [executeEventOperation],
  );

  const removeAlbum = useCallback(
    async (albumId: string): Promise<Event> => {
      setIsManagingRelationships(true);

      try {
        return await executeEventOperation(
          (id) =>
            EventService.removeAlbumFromEvent(id, albumId),
        );
      } finally {
        if (mountedRef.current) {
          setIsManagingRelationships(false);
        }
      }
    },
    [executeEventOperation],
  );

  // ----------------------------------------------------------
  // STATISTICS
  // ----------------------------------------------------------

  const updateStatistics = useCallback(
    async (
      statistics: Partial<EventStatistics>,
    ): Promise<Event> => {
      return executeEventOperation(
        (id) =>
          EventService.updateStatistics(id, statistics),
      );
    },
    [executeEventOperation],
  );

  const recalculateStatistics = useCallback(
    async (): Promise<Event> => {
      return executeEventOperation(
        (id) =>
          EventService.recalculateStatistics(id),
      );
    },
    [executeEventOperation],
  );

  // ----------------------------------------------------------
  // STORAGE CONFIGURATION
  // ----------------------------------------------------------

  const updateStorage = useCallback(
    async (
      storage: Partial<EventStorage>,
    ): Promise<Event> => {
      setIsUpdatingStorage(true);

      try {
        return await executeEventOperation(
          (id) =>
            EventService.updateEventStorage(id, storage),
        );
      } finally {
        if (mountedRef.current) {
          setIsUpdatingStorage(false);
        }
      }
    },
    [executeEventOperation],
  );

  // ----------------------------------------------------------
  // SYNCHRONIZATION
  // ----------------------------------------------------------

  const markSyncPending = useCallback(
    async (): Promise<Event> => {
      return executeEventOperation(
        (id) => EventService.markSyncPending(id),
      );
    },
    [executeEventOperation],
  );

  const markSyncing = useCallback(
    async (): Promise<Event> => {
      setIsSyncing(true);

      try {
        return await executeEventOperation(
          (id) => EventService.markSyncing(id),
        );
      } finally {
        if (mountedRef.current) {
          setIsSyncing(false);
        }
      }
    },
    [executeEventOperation],
  );

  const markSynced = useCallback(
    async (): Promise<Event> => {
      setIsSyncing(true);

      try {
        return await executeEventOperation(
          (id) => EventService.markSynced(id),
        );
      } finally {
        if (mountedRef.current) {
          setIsSyncing(false);
        }
      }
    },
    [executeEventOperation],
  );

  const markSyncFailed = useCallback(
    async (message: string): Promise<Event> => {
      setIsSyncing(false);

      return executeEventOperation(
        (id) =>
          EventService.markSyncFailed(id, message),
      );
    },
    [executeEventOperation],
  );

  // ----------------------------------------------------------
  // SOFT DELETE
  // ----------------------------------------------------------

  const deleteEvent = useCallback(
    async (): Promise<EventOperationResult> => {
      const currentId = eventIdRef.current;

      if (!currentId) {
        throw new Error(
          'No event has been selected.',
        );
      }

      setIsDeleting(true);
      setError(null);

      try {
        const result =
          await EventService.softDeleteEvent(currentId);

        if (
          mountedRef.current &&
          eventIdRef.current === currentId
        ) {
          setEvent(null);
          setIsLoaded(false);
        }

        return result;
      } catch (err) {
        const message = getErrorMessage(err);

        if (mountedRef.current) {
          setError(message);
        }

        throw err;
      } finally {
        if (mountedRef.current) {
          setIsDeleting(false);
        }
      }
    },
    [],
  );

  // ----------------------------------------------------------
  // RESTORE
  // ----------------------------------------------------------

  const restoreEvent = useCallback(
    async (): Promise<EventOperationResult> => {
      const currentId = eventIdRef.current;

      if (!currentId) {
        throw new Error(
          'No event has been selected.',
        );
      }

      setIsRestoring(true);
      setError(null);

      try {
        const result =
          await EventService.restoreEvent(currentId);

        if (mountedRef.current) {
          const restoredEvent =
            await EventService.getEventById(
              currentId,
              true,
            );

          if (eventIdRef.current === currentId) {
            setEvent(restoredEvent);
            setIsLoaded(true);
          }
        }

        return result;
      } catch (err) {
        const message = getErrorMessage(err);

        if (mountedRef.current) {
          setError(message);
        }

        throw err;
      } finally {
        if (mountedRef.current) {
          setIsRestoring(false);
        }
      }
    },
    [],
  );

  // ----------------------------------------------------------
  // ERROR MANAGEMENT
  // ----------------------------------------------------------

  const clearError = useCallback((): void => {
    setError(null);
  }, []);

  // ----------------------------------------------------------
  // CLEAR EVENT
  // ----------------------------------------------------------

  const clearEvent = useCallback((): void => {
    requestIdRef.current += 1;

    setEvent(null);
    setIsLoaded(false);
    setError(null);
  }, []);

  // ----------------------------------------------------------
  // LIFECYCLE
  // ----------------------------------------------------------

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      requestIdRef.current += 1;
    };
  }, []);

  useEffect(() => {
    eventIdRef.current = eventId;
  }, [eventId]);

  useEffect(() => {
    if (autoLoad && eventId) {
      void loadEvent();
    }
  }, [
    autoLoad,
    eventId,
    loadEvent,
  ]);

  // ----------------------------------------------------------
  // RETURN
  // ----------------------------------------------------------

  return {
    event,

    isLoading,
    isRefreshing,
    isUpdating,
    isDeleting,
    isRestoring,

    isManagingRelationships,
    isUpdatingStorage,
    isSyncing,

    isLoaded,
    error,

    loadEvent,
    refresh,

    setEventId,

    createEvent,
    updateEvent,

    updateStatus,
    activateEvent,
    completeEvent,
    archiveEvent,

    addVideo,
    removeVideo,

    addAlbum,
    removeAlbum,

    updateStatistics,
    recalculateStatistics,

    updateStorage,

    markSyncPending,
    markSyncing,
    markSynced,
    markSyncFailed,

    deleteEvent,
    restoreEvent,

    clearError,
    clearEvent,
  };
}

export default useEvent;
