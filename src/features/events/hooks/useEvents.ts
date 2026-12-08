
/**
 * Booth360
 *
 * useEvents Hook
 *
 * React hook for managing the event collection.
 *
 * Features:
 * - Load and refresh events
 * - Search and filtering
 * - Sorting and pagination
 * - Create, update and delete events
 * - Restore deleted events
 * - Loading and error states
 * - Offline-first local persistence
 */

import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';

import { EventService } from '../services/event.service';

import {
    DEFAULT_EVENT_FILTERS,
    DEFAULT_EVENT_SORT,
} from '../types/event.types';

import type {
    CreateEventInput,
    Event,
    EventFilters,
    EventOperationResult,
    EventPagination,
    EventQueryOptions,
    EventSort,
    UpdateEventInput,
} from '../types/event.types';

// ============================================================
// TYPES
// ============================================================

export interface UseEventsOptions {
  /** Load events automatically when the hook mounts. */
  autoLoad?: boolean;

  /** Initial filters. */
  initialFilters?: EventFilters;

  /** Initial sorting configuration. */
  initialSort?: EventSort;

  /** Number of events per page. */
  pageSize?: number;

  /** Include deleted events in the collection. */
  includeDeleted?: boolean;
}

export interface UseEventsReturn {
  /** Current event collection. */
  events: Event[];

  /** Event pagination metadata. */
  pagination: EventPagination;

  /** Current filters. */
  filters: EventFilters;

  /** Current sorting configuration. */
  sort: EventSort;

  /** Current search query. */
  search: string;

  /** Initial loading state. */
  isLoading: boolean;

  /** Refreshing state. */
  isRefreshing: boolean;

  /** Loading next page state. */
  isLoadingMore: boolean;

  /** Creating event state. */
  isCreating: boolean;

  /** Updating event state. */
  isUpdating: boolean;

  /** Deleting event state. */
  isDeleting: boolean;

  /** Restoring event state. */
  isRestoring: boolean;

  /** Whether another page is available. */
  hasMore: boolean;

  /** Whether the collection is empty. */
  isEmpty: boolean;

  /** Current error message. */
  error: string | null;

  /** Loads the first page. */
  loadEvents: () => Promise<void>;

  /** Reloads the collection from the beginning. */
  refresh: () => Promise<void>;

  /** Loads the next page. */
  loadMore: () => Promise<void>;

  /** Updates the search query. */
  searchEvents: (query: string) => void;

  /** Updates the filters. */
  setFilters: (filters: Partial<EventFilters>) => void;

  /** Replaces all filters. */
  replaceFilters: (filters: EventFilters) => void;

  /** Resets filters to defaults. */
  resetFilters: () => void;

  /** Updates sorting. */
  setSort: (sort: EventSort) => void;

  /** Changes sorting direction. */
  toggleSortOrder: () => void;

  /** Creates a new event. */
  createEvent: (input: CreateEventInput) => Promise<Event>;

  /** Updates an existing event. */
  updateEvent: (
    id: string,
    input: UpdateEventInput,
  ) => Promise<Event>;

  /** Deletes an event using soft deletion. */
  deleteEvent: (
    id: string,
  ) => Promise<EventOperationResult>;

  /** Restores a deleted event. */
  restoreEvent: (
    id: string,
  ) => Promise<EventOperationResult>;

  /** Permanently deletes an event record. */
  permanentlyDeleteEvent: (
    id: string,
  ) => Promise<EventOperationResult>;

  /** Gets an event from the current collection. */
  getEvent: (id: string) => Event | undefined;

  /** Clears the current error. */
  clearError: () => void;

  /** Reloads events after external changes. */
  invalidate: () => Promise<void>;
}

// ============================================================
// CONSTANTS
// ============================================================

const DEFAULT_PAGE_SIZE = 20;

const EMPTY_PAGINATION: EventPagination = {
  page: 1,
  limit: DEFAULT_PAGE_SIZE,
  total: 0,
  totalPages: 0,
  hasNextPage: false,
  hasPreviousPage: false,
};

// ============================================================
// ERROR UTILITIES
// ============================================================

/**
 * Converts an unknown error into a readable message.
 */
function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === 'string') {
    return error;
  }

  return 'An unexpected error occurred while managing events.';
}

// ============================================================
// HOOK
// ============================================================

export function useEvents(
  options: UseEventsOptions = {},
): UseEventsReturn {
  const {
    autoLoad = true,
    initialFilters,
    initialSort,
    pageSize = DEFAULT_PAGE_SIZE,
    includeDeleted = false,
  } = options;

  // ----------------------------------------------------------
  // STATE
  // ----------------------------------------------------------

  const [events, setEvents] = useState<Event[]>([]);

  const [pagination, setPagination] =
    useState<EventPagination>({
      ...EMPTY_PAGINATION,
      limit: pageSize,
    });

  const [filters, setFiltersState] = useState<EventFilters>(
    () => ({
      ...DEFAULT_EVENT_FILTERS,
      ...initialFilters,
      includeDeleted:
        initialFilters?.includeDeleted ?? includeDeleted,
    }),
  );

  const [sort, setSortState] = useState<EventSort>(
    () => ({
      ...DEFAULT_EVENT_SORT,
      ...initialSort,
    }),
  );

  const [search, setSearch] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const [isCreating, setIsCreating] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);

  const [error, setError] = useState<string | null>(null);

  // ----------------------------------------------------------
  // REFS
  // ----------------------------------------------------------

  const mountedRef = useRef(true);

  const requestIdRef = useRef(0);

  const loadingMoreRef = useRef(false);

  const operationCountRef = useRef(0);

  // ----------------------------------------------------------
  // DERIVED STATE
  // ----------------------------------------------------------

  const hasMore = pagination.hasNextPage;

  const isEmpty = events.length === 0 && !isLoading;

  // ----------------------------------------------------------
  // OPERATION TRACKING
  // ----------------------------------------------------------

  const beginOperation = useCallback(() => {
    operationCountRef.current += 1;

    if (mountedRef.current) {
      setIsUpdating(true);
    }
  }, []);

  const endOperation = useCallback(() => {
    operationCountRef.current = Math.max(
      0,
      operationCountRef.current - 1,
    );

    if (
      mountedRef.current &&
      operationCountRef.current === 0
    ) {
      setIsUpdating(false);
    }
  }, []);

  // ----------------------------------------------------------
  // QUERY OPTIONS
  // ----------------------------------------------------------

  const createQueryOptions = useCallback(
    (
      page: number,
      queryFilters: EventFilters,
      querySort: EventSort,
    ): EventQueryOptions => ({
      filters: {
        ...queryFilters,
        search: search.trim() || undefined,
      },

      sort: querySort,

      pagination: {
        page,
        limit: pageSize,
      },
    }),
    [pageSize, search],
  );

  // ----------------------------------------------------------
  // LOAD EVENTS
  // ----------------------------------------------------------

  const loadEvents = useCallback(async (): Promise<void> => {
    const requestId = ++requestIdRef.current;

    if (mountedRef.current) {
      setIsLoading(true);
      setError(null);
    }

    try {
      const queryOptions = createQueryOptions(
        1,
        filters,
        sort,
      );

      const result = await EventService.getEvents(
        queryOptions,
      );

      if (
        !mountedRef.current ||
        requestId !== requestIdRef.current
      ) {
        return;
      }

      setEvents(result.events);
      setPagination(result.pagination);
    } catch (err) {
      if (
        mountedRef.current &&
        requestId === requestIdRef.current
      ) {
        setError(getErrorMessage(err));
      }
    } finally {
      if (
        mountedRef.current &&
        requestId === requestIdRef.current
      ) {
        setIsLoading(false);
      }
    }
  }, [
    createQueryOptions,
    filters,
    sort,
  ]);

  // ----------------------------------------------------------
  // REFRESH
  // ----------------------------------------------------------

  const refresh = useCallback(async (): Promise<void> => {
    const requestId = ++requestIdRef.current;

    setIsRefreshing(true);
    setError(null);

    try {
      const result = await EventService.getEvents(
        createQueryOptions(1, filters, sort),
      );

      if (
        !mountedRef.current ||
        requestId !== requestIdRef.current
      ) {
        return;
      }

      setEvents(result.events);
      setPagination(result.pagination);
    } catch (err) {
      if (
        mountedRef.current &&
        requestId === requestIdRef.current
      ) {
        setError(getErrorMessage(err));
      }
    } finally {
      if (
        mountedRef.current &&
        requestId === requestIdRef.current
      ) {
        setIsRefreshing(false);
      }
    }
  }, [
    createQueryOptions,
    filters,
    sort,
  ]);

  // ----------------------------------------------------------
  // LOAD MORE
  // ----------------------------------------------------------

  const loadMore = useCallback(async (): Promise<void> => {
    if (
      loadingMoreRef.current ||
      isLoading ||
      isRefreshing ||
      !pagination.hasNextPage
    ) {
      return;
    }

    const nextPage = pagination.page + 1;

    const requestId = requestIdRef.current;

    loadingMoreRef.current = true;
    setIsLoadingMore(true);

    try {
      const result = await EventService.getEvents(
        createQueryOptions(
          nextPage,
          filters,
          sort,
        ),
      );

      if (
        !mountedRef.current ||
        requestId !== requestIdRef.current
      ) {
        return;
      }

      setEvents((previous) => {
        const existingIds = new Set(
          previous.map((event) => event.id),
        );

        const newEvents = result.events.filter(
          (event) => !existingIds.has(event.id),
        );

        return [...previous, ...newEvents];
      });

      setPagination(result.pagination);
    } catch (err) {
      if (mountedRef.current) {
        setError(getErrorMessage(err));
      }
    } finally {
      loadingMoreRef.current = false;

      if (mountedRef.current) {
        setIsLoadingMore(false);
      }
    }
  }, [
    createQueryOptions,
    filters,
    isLoading,
    isRefreshing,
    pagination.hasNextPage,
    pagination.page,
    sort,
  ]);

  // ----------------------------------------------------------
  // SEARCH
  // ----------------------------------------------------------

  const searchEvents = useCallback(
    (query: string): void => {
      setSearch(query);
    },
    [],
  );

  // ----------------------------------------------------------
  // FILTERS
  // ----------------------------------------------------------

  const setFilters = useCallback(
    (nextFilters: Partial<EventFilters>): void => {
      setFiltersState((previous) => ({
        ...previous,
        ...nextFilters,
      }));
    },
    [],
  );

  const replaceFilters = useCallback(
    (nextFilters: EventFilters): void => {
      setFiltersState(nextFilters);
    },
    [],
  );

  const resetFilters = useCallback((): void => {
    setFiltersState({
      ...DEFAULT_EVENT_FILTERS,
      includeDeleted,
    });

    setSearch('');
  }, [includeDeleted]);

  // ----------------------------------------------------------
  // SORTING
  // ----------------------------------------------------------

  const setSort = useCallback(
    (nextSort: EventSort): void => {
      setSortState(nextSort);
    },
    [],
  );

  const toggleSortOrder = useCallback((): void => {
    setSortState((previous) => ({
      ...previous,
      order: previous.order === 'asc' ? 'desc' : 'asc',
    }));
  }, []);

  // ----------------------------------------------------------
  // CREATE EVENT
  // ----------------------------------------------------------

  const createEvent = useCallback(
    async (input: CreateEventInput): Promise<Event> => {
      setIsCreating(true);
      setError(null);

      try {
        const createdEvent =
          await EventService.createEvent(input);

        if (mountedRef.current) {
          setEvents((previous) => {
            const updated = [
              createdEvent,
              ...previous,
            ];

            return updated.slice(0, pageSize);
          });

          setPagination((previous) => ({
            ...previous,
            total: previous.total + 1,
          }));
        }

        await refresh();

        return createdEvent;
      } catch (err) {
        const message = getErrorMessage(err);

        if (mountedRef.current) {
          setError(message);
        }

        throw err;
      } finally {
        if (mountedRef.current) {
          setIsCreating(false);
        }
      }
    },
    [pageSize, refresh],
  );

  // ----------------------------------------------------------
  // UPDATE EVENT
  // ----------------------------------------------------------

  const updateEvent = useCallback(
    async (
      id: string,
      input: UpdateEventInput,
    ): Promise<Event> => {
      beginOperation();
      setError(null);

      try {
        const updatedEvent =
          await EventService.updateEvent(id, input);

        if (mountedRef.current) {
          setEvents((previous) =>
            previous.map((event) =>
              event.id === id
                ? updatedEvent
                : event,
            ),
          );
        }

        await refresh();

        return updatedEvent;
      } catch (err) {
        const message = getErrorMessage(err);

        if (mountedRef.current) {
          setError(message);
        }

        throw err;
      } finally {
        endOperation();
      }
    },
    [
      beginOperation,
      endOperation,
      refresh,
    ],
  );

  // ----------------------------------------------------------
  // DELETE EVENT
  // ----------------------------------------------------------

  const deleteEvent = useCallback(
    async (
      id: string,
    ): Promise<EventOperationResult> => {
      setIsDeleting(true);
      setError(null);

      try {
        const result =
          await EventService.softDeleteEvent(id);

        if (mountedRef.current) {
          setEvents((previous) =>
            previous.filter(
              (event) => event.id !== id,
            ),
          );

          setPagination((previous) => ({
            ...previous,
            total: Math.max(0, previous.total - 1),
          }));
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
  // RESTORE EVENT
  // ----------------------------------------------------------

  const restoreEvent = useCallback(
    async (
      id: string,
    ): Promise<EventOperationResult> => {
      setIsRestoring(true);
      setError(null);

      try {
        const result =
          await EventService.restoreEvent(id);

        await refresh();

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
    [refresh],
  );

  // ----------------------------------------------------------
  // PERMANENT DELETE
  // ----------------------------------------------------------

  const permanentlyDeleteEvent = useCallback(
    async (
      id: string,
    ): Promise<EventOperationResult> => {
      setIsDeleting(true);
      setError(null);

      try {
        const result =
          await EventService.deleteEvent(id);

        if (mountedRef.current) {
          setEvents((previous) =>
            previous.filter(
              (event) => event.id !== id,
            ),
          );

          setPagination((previous) => ({
            ...previous,
            total: Math.max(0, previous.total - 1),
          }));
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
  // GET EVENT
  // ----------------------------------------------------------

  const getEvent = useCallback(
    (id: string): Event | undefined => {
      return events.find(
        (event) => event.id === id,
      );
    },
    [events],
  );

  // ----------------------------------------------------------
  // ERROR MANAGEMENT
  // ----------------------------------------------------------

  const clearError = useCallback((): void => {
    setError(null);
  }, []);

  // ----------------------------------------------------------
  // INVALIDATE
  // ----------------------------------------------------------

  const invalidate = useCallback(async (): Promise<void> => {
    await refresh();
  }, [refresh]);

  // ----------------------------------------------------------
  // AUTOMATIC LOADING
  // ----------------------------------------------------------

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      requestIdRef.current += 1;
    };
  }, []);

  useEffect(() => {
    if (autoLoad) {
      void loadEvents();
    }
  }, [autoLoad, loadEvents]);

  // ----------------------------------------------------------
  // RETURN
  // ----------------------------------------------------------

  return useMemo(
    () => ({
      events,
      pagination,

      filters,
      sort,
      search,

      isLoading,
      isRefreshing,
      isLoadingMore,

      isCreating,
      isUpdating,
      isDeleting,
      isRestoring,

      hasMore,
      isEmpty,

      error,

      loadEvents,
      refresh,
      loadMore,

      searchEvents,

      setFilters,
      replaceFilters,
      resetFilters,

      setSort,
      toggleSortOrder,

      createEvent,
      updateEvent,
      deleteEvent,
      restoreEvent,
      permanentlyDeleteEvent,

      getEvent,

      clearError,
      invalidate,
    }),
    [
      events,
      pagination,
      filters,
      sort,
      search,

      isLoading,
      isRefreshing,
      isLoadingMore,

      isCreating,
      isUpdating,
      isDeleting,
      isRestoring,

      hasMore,
      isEmpty,

      error,

      loadEvents,
      refresh,
      loadMore,

      searchEvents,

      setFilters,
      replaceFilters,
      resetFilters,

      setSort,
      toggleSortOrder,

      createEvent,
      updateEvent,
      deleteEvent,
      restoreEvent,
      permanentlyDeleteEvent,

      getEvent,

      clearError,
      invalidate,
    ],
  );
}

export default useEvents;
