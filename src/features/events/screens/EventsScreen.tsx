
/**
 * Booth360
 *
 * EventsScreen
 *
 * Main screen for event management.
 */

import {
    useCallback,
    useEffect,
    useMemo,
    useState,
} from 'react';

import {
    ActivityIndicator,
    FlatList,
    Pressable,
    RefreshControl,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';

import {
    CalendarDays,
    ChevronLeft,
    Plus,
    Search,
    SlidersHorizontal,
    X,
} from 'lucide-react-native';

import EventCard from '../components/EventCard';
import EventForm from '../components/EventForm';

import { useEvents } from '../hooks/useEvents';

import type {
    CreateEventInput,
    Event,
    EventFilterStatus,
} from '../types/event.types';

// ============================================================
// THEME
// ============================================================

const COLORS = {
  background: '#F4F3EF',
  surface: '#FFFFFF',
  surfaceLight: '#F8F9F5',
  elevated: '#E9EDE4',

  primary: '#B2E85A',
  primaryDark: '#91C83F',

  text: '#171A15',
  secondary: '#555E50',
  muted: '#737B6E',

  border: '#E3E7DE',

  success: '#269B5D',
  warning: '#C58A16',
  error: '#DC536B',
  blue: '#4388CF',
} as const;

// ============================================================
// TYPES
// ============================================================

export interface EventsScreenProps {
  /**
   * Called when an event card is pressed.
   */
  onEventPress?: (event: Event) => void;

  /**
   * Called when the user presses the create button.
   */
  onCreateEvent?: () => void;

  /**
   * Called when the user presses an event menu.
   */
  onEventMenuPress?: (event: Event) => void;

  /**
   * Whether the create form should be shown initially.
   */
  initialCreateMode?: boolean;
}

interface FilterOption {
  value: EventFilterStatus;
  label: string;
}

// ============================================================
// FILTERS
// ============================================================

const FILTER_OPTIONS: FilterOption[] = [
  {
    value: 'all',
    label: 'Todos',
  },
  {
    value: 'upcoming',
    label: 'Próximos',
  },
  {
    value: 'active',
    label: 'En curso',
  },
  {
    value: 'completed',
    label: 'Finalizados',
  },
  {
    value: 'archived',
    label: 'Archivados',
  },
];

// ============================================================
// FILTER CHIP
// ============================================================

interface FilterChipProps {
  option: FilterOption;
  selected: boolean;
  onPress: (value: EventFilterStatus) => void;
}

function FilterChip({
  option,
  selected,
  onPress,
}: FilterChipProps) {
  return (
    <Pressable
      onPress={() => onPress(option.value)}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.filterChip,
        selected && styles.filterChipSelected,
        pressed && styles.filterChipPressed,
      ]}
    >
      <Text
        style={[
          styles.filterChipText,
          selected && styles.filterChipTextSelected,
        ]}
      >
        {option.label}
      </Text>
    </Pressable>
  );
}

// ============================================================
// EMPTY STATE
// ============================================================

interface EmptyStateProps {
  searching: boolean;
  onCreate: () => void;
  onClearSearch: () => void;
}

function EmptyState({
  searching,
  onCreate,
  onClearSearch,
}: EmptyStateProps) {
  return (
    <View style={styles.emptyState}>
      <View style={styles.emptyIcon}>
        {searching ? (
          <Search
            size={31}
            color={COLORS.secondary}
            strokeWidth={1.8}
          />
        ) : (
          <CalendarDays
            size={32}
            color={COLORS.secondary}
            strokeWidth={1.8}
          />
        )}
      </View>

      <Text style={styles.emptyTitle}>
        {searching
          ? 'No encontramos eventos'
          : 'Todavía no tienes eventos'}
      </Text>

      <Text style={styles.emptyDescription}>
        {searching
          ? 'Prueba con otro nombre o cambia los filtros.'
          : 'Crea tu primer evento y comienza a guardar tus videos 360°.'}
      </Text>

      {searching ? (
        <Pressable
          onPress={onClearSearch}
          style={styles.emptySecondaryButton}
        >
          <X
            size={16}
            color={COLORS.text}
          />

          <Text style={styles.emptySecondaryButtonText}>
            Limpiar búsqueda
          </Text>
        </Pressable>
      ) : (
        <Pressable
          onPress={onCreate}
          style={styles.emptyPrimaryButton}
        >
          <Plus
            size={17}
            color={COLORS.text}
            strokeWidth={2.5}
          />

          <Text style={styles.emptyPrimaryButtonText}>
            Crear mi primer evento
          </Text>
        </Pressable>
      )}
    </View>
  );
}

// ============================================================
// ERROR STATE
// ============================================================

interface ErrorStateProps {
  message: string;
  onRetry: () => void;
}

function ErrorState({
  message,
  onRetry,
}: ErrorStateProps) {
  return (
    <View style={styles.errorState}>
      <View style={styles.errorIcon}>
        <X
          size={25}
          color={COLORS.error}
          strokeWidth={2.5}
        />
      </View>

      <Text style={styles.errorTitle}>
        No pudimos cargar los eventos
      </Text>

      <Text style={styles.errorDescription}>
        {message}
      </Text>

      <Pressable
        onPress={onRetry}
        style={styles.retryButton}
      >
        <Text style={styles.retryButtonText}>
          Intentar nuevamente
        </Text>
      </Pressable>
    </View>
  );
}

// ============================================================
// MAIN SCREEN
// ============================================================

export default function EventsScreen({
  onEventPress,
  onCreateEvent,
  onEventMenuPress,
  initialCreateMode = false,
}: EventsScreenProps) {
  // ----------------------------------------------------------
  // HOOK
  // ----------------------------------------------------------

  const {
    events,
    pagination,
    search,
    error,
    loadEvents,
    refresh,
    loadMore,
    searchEvents,
    setFilters,
    createEvent,
    clearError,
  } = useEvents({
    autoLoad: false,
    pageSize: 20,
  });

  // ----------------------------------------------------------
  // LOCAL STATE
  // ----------------------------------------------------------

  const [createMode, setCreateMode] = useState(
    initialCreateMode,
  );

  const [selectedStatus, setSelectedStatus] =
    useState<EventFilterStatus>('all');

  const [searchValue, setSearchValue] = useState(
    search ?? '',
  );

  const [isInitialLoading, setIsInitialLoading] =
    useState(true);

  const [isRefreshing, setIsRefreshing] =
    useState(false);

  const [isLoadingMore, setIsLoadingMore] =
    useState(false);

  const [isCreating, setIsCreating] =
    useState(false);

  const [screenError, setScreenError] =
    useState<string | null>(null);

  // ----------------------------------------------------------
  // INITIAL LOAD
  // ----------------------------------------------------------

  useEffect(() => {
    let active = true;

    const initialize = async () => {
      setIsInitialLoading(true);

      try {
        await loadEvents();
      } catch {
        if (active) {
          setScreenError(
            'Ocurrió un problema al consultar tus eventos.',
          );
        }
      } finally {
        if (active) {
          setIsInitialLoading(false);
        }
      }
    };

    void initialize();

    return () => {
      active = false;
    };
  }, [loadEvents]);

  // ----------------------------------------------------------
  // DERIVED VALUES
  // ----------------------------------------------------------

  const totalEvents = pagination?.total ?? events.length;

  const hasMoreEvents =
    pagination?.hasNextPage ?? false;

  const isSearching = searchValue.trim().length > 0;

  const visibleEvents = useMemo(
    () => events,
    [events],
  );

  // ----------------------------------------------------------
  // FILTER HANDLER
  // ----------------------------------------------------------

  const handleFilterChange = useCallback(
    async (status: EventFilterStatus) => {
      setSelectedStatus(status);
      setIsInitialLoading(true);
      setScreenError(null);

      try {
        setFilters({
          status,
        });
      } catch {
        setScreenError(
          'No fue posible aplicar el filtro.',
        );
      } finally {
        setIsInitialLoading(false);
      }
    },
    [setFilters],
  );

  // ----------------------------------------------------------
  // SEARCH HANDLER
  // ----------------------------------------------------------

  const handleSearchChange = useCallback(
    (value: string) => {
      setSearchValue(value);
      searchEvents(value);
    },
    [searchEvents],
  );

  const handleClearSearch = useCallback(() => {
    setSearchValue('');
    searchEvents('');
  }, [searchEvents]);

  // ----------------------------------------------------------
  // REFRESH
  // ----------------------------------------------------------

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    setScreenError(null);

    try {
      await refresh();
    } catch {
      setScreenError(
        'No fue posible actualizar los eventos.',
      );
    } finally {
      setIsRefreshing(false);
    }
  }, [refresh]);

  // ----------------------------------------------------------
  // LOAD MORE
  // ----------------------------------------------------------

  const handleLoadMore = useCallback(async () => {
    if (
      isLoadingMore ||
      isInitialLoading ||
      isRefreshing ||
      !hasMoreEvents
    ) {
      return;
    }

    setIsLoadingMore(true);

    try {
      await loadMore();
    } catch {
      setScreenError(
        'No fue posible cargar más eventos.',
      );
    } finally {
      setIsLoadingMore(false);
    }
  }, [
    hasMoreEvents,
    isInitialLoading,
    isLoadingMore,
    isRefreshing,
    loadMore,
  ]);

  // ----------------------------------------------------------
  // CREATE EVENT
  // ----------------------------------------------------------

  const handleOpenCreate = useCallback(() => {
    clearError?.();
    setScreenError(null);

    if (onCreateEvent) {
      onCreateEvent();
      return;
    }

    setCreateMode(true);
  }, [clearError, onCreateEvent]);

  const handleCloseCreate = useCallback(() => {
    setCreateMode(false);
  }, []);

  const handleCreateEvent = useCallback(
    async (
      values: CreateEventInput,
    ) => {
      setIsCreating(true);
      setScreenError(null);

      try {
        await createEvent(values);

        setCreateMode(false);
        setSelectedStatus('all');
        setSearchValue('');

        await searchEvents('');
        await setFilters({
          status: 'all',
        });

        await refresh();
      } catch (creationError) {
        const message =
          creationError instanceof Error
            ? creationError.message
            : 'No fue posible crear el evento.';

        setScreenError(message);
        throw creationError;
      } finally {
        setIsCreating(false);
      }
    },
    [
      createEvent,
      refresh,
      searchEvents,
      setFilters,
    ],
  );

  // ----------------------------------------------------------
  // EVENT PRESS
  // ----------------------------------------------------------

  const handleEventPress = useCallback(
    (event: Event) => {
      onEventPress?.(event);
    },
    [onEventPress],
  );

  // ----------------------------------------------------------
  // CREATE FORM
  // ----------------------------------------------------------

  if (createMode) {
    return (
      <View style={styles.screen}>
        <View style={styles.formHeader}>
          <Pressable
            onPress={handleCloseCreate}
            style={styles.backButton}
            accessibilityRole="button"
            accessibilityLabel="Volver a eventos"
          >
            <ChevronLeft
              size={22}
              color={COLORS.text}
            />
          </Pressable>

          <View style={styles.formHeaderContent}>
            <Text style={styles.formEyebrow}>
              BOOTH360 / EVENTOS
            </Text>

            <Text style={styles.formTitle}>
              Crear evento
            </Text>
          </View>
        </View>

        <EventForm
          loading={isCreating}
          onCancel={handleCloseCreate}
          onSubmit={async (values) => {
            await handleCreateEvent(
              values as CreateEventInput,
            );
          }}
        />
      </View>
    );
  }

  // ----------------------------------------------------------
  // RENDER
  // ----------------------------------------------------------

  return (
    <View style={styles.screen}>
      <FlatList
        data={visibleEvents}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <EventCard
            event={item}
            onPress={handleEventPress}
            onMenuPress={onEventMenuPress}
            showMenu={Boolean(onEventMenuPress)}
            showStatistics
            showLocation
            showSyncStatus
            showDescription
            style={styles.eventCard}
          />
        )}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"

        // ----------------------------------------------------
        // REFRESH
        // ----------------------------------------------------

        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={COLORS.primaryDark}
            colors={[COLORS.primaryDark]}
          />
        }

        // ----------------------------------------------------
        // HEADER
        // ----------------------------------------------------

        ListHeaderComponent={
          <View style={styles.headerContainer}>
            {/* Heading */}

            <View style={styles.headingRow}>
              <View style={styles.headingContent}>
                <Text style={styles.eyebrow}>
                  BOOTH360 / ADMINISTRACIÓN
                </Text>

                <Text style={styles.title}>
                  Mis eventos
                </Text>

                <Text style={styles.subtitle}>
                  Administra tus experiencias 360°.
                </Text>
              </View>

              <Pressable
                onPress={handleOpenCreate}
                style={({ pressed }) => [
                  styles.createButton,
                  pressed && styles.buttonPressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel="Crear evento"
              >
                <Plus
                  size={19}
                  color={COLORS.text}
                  strokeWidth={2.7}
                />

                <Text style={styles.createButtonText}>
                  Crear
                </Text>
              </Pressable>
            </View>

            {/* Summary */}

            <View style={styles.summaryCard}>
              <View style={styles.summaryMain}>
                <Text style={styles.summaryLabel}>
                  EVENTOS REGISTRADOS
                </Text>

                <Text style={styles.summaryValue}>
                  {totalEvents}
                </Text>

                <Text style={styles.summaryDescription}>
                  Experiencias administradas en Booth360
                </Text>
              </View>

              <View style={styles.summaryDecoration}>
                <View style={styles.summaryCircle}>
                  <CalendarDays
                    size={27}
                    color={COLORS.text}
                    strokeWidth={1.9}
                  />
                </View>
              </View>

              <View style={styles.summaryAccent} />
            </View>

            {/* Search */}

            <View style={styles.searchContainer}>
              <Search
                size={19}
                color={COLORS.muted}
                strokeWidth={2}
              />

              <TextInput
                value={searchValue}
                onChangeText={handleSearchChange}
                placeholder="Buscar eventos..."
                placeholderTextColor={COLORS.muted}
                style={styles.searchInput}
                returnKeyType="search"
                autoCapitalize="none"
                clearButtonMode="never"
              />

              {searchValue.length > 0 && (
                <Pressable
                  onPress={handleClearSearch}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel="Limpiar búsqueda"
                >
                  <X
                    size={18}
                    color={COLORS.muted}
                  />
                </Pressable>
              )}
            </View>

            {/* Filters heading */}

            <View style={styles.filterHeading}>
              <View style={styles.filterTitleRow}>
                <SlidersHorizontal
                  size={16}
                  color={COLORS.secondary}
                />

                <Text style={styles.filterTitle}>
                  Filtrar eventos
                </Text>
              </View>

              <Text style={styles.filterCount}>
                {events.length} resultados
              </Text>
            </View>

            {/* Filter chips */}

            <FlatList
              horizontal
              data={FILTER_OPTIONS}
              keyExtractor={(item) => item.value}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filtersList}
              renderItem={({ item }) => (
                <FilterChip
                  option={item}
                  selected={selectedStatus === item.value}
                  onPress={handleFilterChange}
                />
              )}
            />

            {/* Events heading */}

            <View style={styles.eventsHeading}>
              <View>
                <Text style={styles.eventsTitle}>
                  Tus eventos
                </Text>

                <Text style={styles.eventsSubtitle}>
                  Consulta y administra tus proyectos.
                </Text>
              </View>

              <View style={styles.eventsCountBadge}>
                <Text style={styles.eventsCountText}>
                  {totalEvents}
                </Text>
              </View>
            </View>
          </View>
        }

        // ----------------------------------------------------
        // EMPTY STATE
        // ----------------------------------------------------

        ListEmptyComponent={
          isInitialLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator
                size="large"
                color={COLORS.primaryDark}
              />

              <Text style={styles.loadingText}>
                Cargando eventos...
              </Text>
            </View>
          ) : screenError ? (
            <ErrorState
              message={screenError}
              onRetry={handleRefresh}
            />
          ) : (
            <EmptyState
              searching={isSearching}
              onCreate={handleOpenCreate}
              onClearSearch={handleClearSearch}
            />
          )
        }

        // ----------------------------------------------------
        // FOOTER
        // ----------------------------------------------------

        ListFooterComponent={
          <View style={styles.listFooter}>
            {isLoadingMore && (
              <View style={styles.loadingMore}>
                <ActivityIndicator
                  size="small"
                  color={COLORS.primaryDark}
                />

                <Text style={styles.loadingMoreText}>
                  Cargando más eventos...
                </Text>
              </View>
            )}

            {!isLoadingMore &&
              hasMoreEvents &&
              visibleEvents.length > 0 && (
                <Pressable
                  onPress={handleLoadMore}
                  style={styles.loadMoreButton}
                >
                  <Text style={styles.loadMoreText}>
                    Cargar más eventos
                  </Text>
                </Pressable>
              )}

            {screenError && visibleEvents.length > 0 && (
              <Text style={styles.inlineError}>
                {screenError}
              </Text>
            )}

            {visibleEvents.length > 0 && !hasMoreEvents && (
              <Text style={styles.endOfListText}>
                Has llegado al final de tus eventos.
              </Text>
            )}
          </View>
        }

        // ----------------------------------------------------
        // PAGINATION
        // ----------------------------------------------------

        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.35}

        // ----------------------------------------------------
        // PERFORMANCE
        // ----------------------------------------------------

        initialNumToRender={6}
        maxToRenderPerBatch={6}
        windowSize={7}
        removeClippedSubviews
      />
    </View>
  );
}

// ============================================================
// STYLES
// ============================================================

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  listContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 35,
    flexGrow: 1,
  },

  headerContainer: {
    gap: 19,
    marginBottom: 20,
  },

  // ----------------------------------------------------------
  // HEADING
  // ----------------------------------------------------------

  headingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },

  headingContent: {
    flex: 1,
  },

  eyebrow: {
    color: COLORS.muted,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.5,
    marginBottom: 7,
  },

  title: {
    color: COLORS.text,
    fontSize: 29,
    fontWeight: '900',
    letterSpacing: -1,
  },

  subtitle: {
    color: COLORS.secondary,
    fontSize: 12,
    marginTop: 5,
  },

  createButton: {
    minHeight: 43,
    paddingHorizontal: 14,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.primaryDark,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },

  createButtonText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '900',
  },

  buttonPressed: {
    opacity: 0.75,
  },

  // ----------------------------------------------------------
  // SUMMARY
  // ----------------------------------------------------------

  summaryCard: {
    minHeight: 128,
    padding: 17,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    overflow: 'hidden',
    flexDirection: 'row',
    justifyContent: 'space-between',
    position: 'relative',
  },

  summaryMain: {
    flex: 1,
    justifyContent: 'center',
    zIndex: 1,
  },

  summaryLabel: {
    color: 'rgba(23,26,21,0.68)',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.2,
  },

  summaryValue: {
    color: COLORS.text,
    fontSize: 37,
    fontWeight: '900',
    lineHeight: 43,
    marginTop: 5,
  },

  summaryDescription: {
    color: 'rgba(23,26,21,0.72)',
    fontSize: 10,
    fontWeight: '600',
    marginTop: 3,
  },

  summaryDecoration: {
    width: 95,
    justifyContent: 'center',
    alignItems: 'center',
  },

  summaryCircle: {
    width: 64,
    height: 64,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.65)',
    borderWidth: 1,
    borderColor: 'rgba(23,26,21,0.10)',
    justifyContent: 'center',
    alignItems: 'center',
    transform: [
      {
        rotate: '8deg',
      },
    ],
  },

  summaryAccent: {
    position: 'absolute',
    width: 130,
    height: 130,
    borderRadius: 65,
    borderWidth: 19,
    borderColor: 'rgba(255,255,255,0.13)',
    right: -40,
    bottom: -88,
  },

  // ----------------------------------------------------------
  // SEARCH
  // ----------------------------------------------------------

  searchContainer: {
    height: 49,
    paddingHorizontal: 13,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  searchInput: {
    flex: 1,
    height: '100%',
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '500',
    paddingVertical: 0,
  },

  // ----------------------------------------------------------
  // FILTERS
  // ----------------------------------------------------------

  filterHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  filterTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },

  filterTitle: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '900',
  },

  filterCount: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: '600',
  },

  filtersList: {
    gap: 8,
    paddingRight: 16,
  },

  filterChip: {
    minHeight: 35,
    paddingHorizontal: 14,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },

  filterChipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primaryDark,
  },

  filterChipPressed: {
    opacity: 0.75,
  },

  filterChipText: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '700',
  },

  filterChipTextSelected: {
    color: COLORS.text,
    fontWeight: '900',
  },

  // ----------------------------------------------------------
  // EVENTS HEADING
  // ----------------------------------------------------------

  eventsHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 3,
  },

  eventsTitle: {
    color: COLORS.text,
    fontSize: 19,
    fontWeight: '900',
    letterSpacing: -0.4,
  },

  eventsSubtitle: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 4,
  },

  eventsCountBadge: {
    minWidth: 30,
    height: 28,
    paddingHorizontal: 8,
    borderRadius: 7,
    backgroundColor: COLORS.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },

  eventsCountText: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '900',
  },

  // ----------------------------------------------------------
  // EVENT CARDS
  // ----------------------------------------------------------

  eventCard: {
    marginBottom: 15,
  },

  // ----------------------------------------------------------
  // LOADING
  // ----------------------------------------------------------

  loadingContainer: {
    minHeight: 180,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },

  loadingText: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '600',
  },

  loadingMore: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 9,
    paddingVertical: 17,
  },

  loadingMoreText: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: '600',
  },

  // ----------------------------------------------------------
  // EMPTY STATE
  // ----------------------------------------------------------

  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingVertical: 40,
  },

  emptyIcon: {
    width: 70,
    height: 70,
    borderRadius: 19,
    backgroundColor: COLORS.elevated,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 17,
  },

  emptyTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '900',
    textAlign: 'center',
  },

  emptyDescription: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 8,
    maxWidth: 260,
  },

  emptyPrimaryButton: {
    minHeight: 43,
    paddingHorizontal: 15,
    borderRadius: 8,
    backgroundColor: COLORS.primary,
    borderWidth: 1,
    borderColor: COLORS.primaryDark,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 19,
  },

  emptyPrimaryButtonText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '900',
  },

  emptySecondaryButton: {
    minHeight: 40,
    paddingHorizontal: 13,
    borderRadius: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 17,
  },

  emptySecondaryButtonText: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '800',
  },

  // ----------------------------------------------------------
  // ERROR
  // ----------------------------------------------------------

  errorState: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 35,
  },

  errorIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#FCECEF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },

  errorTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '900',
    textAlign: 'center',
  },

  errorDescription: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 17,
    textAlign: 'center',
    marginTop: 7,
  },

  retryButton: {
    minHeight: 40,
    paddingHorizontal: 15,
    borderRadius: 8,
    backgroundColor: COLORS.primary,
    borderWidth: 1,
    borderColor: COLORS.primaryDark,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 16,
  },

  retryButtonText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '900',
  },

  // ----------------------------------------------------------
  // FOOTER
  // ----------------------------------------------------------

  listFooter: {
    alignItems: 'center',
    paddingBottom: 10,
  },

  loadMoreButton: {
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    marginTop: 5,
  },

  loadMoreText: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '800',
  },

  endOfListText: {
    color: COLORS.muted,
    fontSize: 10,
    paddingVertical: 15,
  },

  inlineError: {
    color: COLORS.error,
    fontSize: 10,
    fontWeight: '600',
    paddingVertical: 10,
  },

  // ----------------------------------------------------------
  // FORM HEADER
  // ----------------------------------------------------------

  formHeader: {
    minHeight: 75,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  backButton: {
    width: 39,
    height: 39,
    borderRadius: 9,
    backgroundColor: COLORS.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },

  formHeaderContent: {
    flex: 1,
  },

  formEyebrow: {
    color: COLORS.muted,
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 1.2,
  },

  formTitle: {
    color: COLORS.text,
    fontSize: 19,
    fontWeight: '900',
    marginTop: 3,
  },
});
