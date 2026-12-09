
import { useCallback, useMemo, useState } from 'react';

import {
    ActivityIndicator,
    FlatList,
    Pressable,
    RefreshControl,
    StyleSheet,
    Text,
    TextInput,
    View,
    type ListRenderItemInfo,
    type StyleProp,
    type ViewStyle,
} from 'react-native';

import {
    Archive,
    ArrowDownUp,
    CheckCircle2,
    ChevronDown,
    Filter,
    FolderOpen,
    Images,
    Plus,
    Search,
    SlidersHorizontal,
    X
} from 'lucide-react-native';

import { useAlbums } from '../hooks/useAlbums';

import AlbumCard from '../components/AlbumCard';

import type {
    Album,
    AlbumFilterStatus,
} from '../types/album.types';

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface AlbumsScreenProps {
  eventId?: string;

  onAlbumPress?: (album: Album) => void;
  onCreateAlbum?: () => void;

  onAlbumMenuPress?: (album: Album) => void;
  onAlbumEditPress?: (album: Album) => void;
  onAlbumSharePress?: (album: Album) => void;
  onAlbumQRPress?: (album: Album) => void;
  onAlbumDeletePress?: (album: Album) => void;

  title?: string;
  description?: string;

  showHeader?: boolean;
  showStatistics?: boolean;
  showFilters?: boolean;
  showSearch?: boolean;

  style?: StyleProp<ViewStyle>;
  testID?: string;
}

// -----------------------------------------------------------------------------
// Theme
// -----------------------------------------------------------------------------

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

  purple: '#A788F6',
  cyan: '#69DDF3',
};

// -----------------------------------------------------------------------------
// Filters
// -----------------------------------------------------------------------------

interface FilterOption {
  label: string;
  value: AlbumFilterStatus;
}

const FILTER_OPTIONS: FilterOption[] = [
  { label: 'Todos', value: 'all' },
  { label: 'Borradores', value: 'draft' },
  { label: 'Listos', value: 'ready' },
  { label: 'Publicados', value: 'published' },
  { label: 'Archivados', value: 'archived' },
];

// -----------------------------------------------------------------------------
// Statistics
// -----------------------------------------------------------------------------

interface StatisticCardProps {
  label: string;
  value: number;
  icon: React.ComponentType<{
    size?: number;
    color?: string;
    strokeWidth?: number;
  }>;
  background: string;
}

function StatisticCard({
  label,
  value,
  icon: Icon,
  background,
}: StatisticCardProps) {
  return (
    <View style={styles.statisticCard}>
      <View
        style={[
          styles.statisticIcon,
          { backgroundColor: background },
        ]}
      >
        <Icon
          size={18}
          color={COLORS.text}
          strokeWidth={2}
        />
      </View>

      <View style={styles.statisticContent}>
        <Text style={styles.statisticValue}>
          {value}
        </Text>

        <Text style={styles.statisticLabel}>
          {label}
        </Text>
      </View>
    </View>
  );
}

// -----------------------------------------------------------------------------
// Filter chip
// -----------------------------------------------------------------------------

interface FilterChipProps {
  option: FilterOption;
  selected: boolean;
  onPress: (value: AlbumFilterStatus) => void;
}

function FilterChip({
  option,
  selected,
  onPress,
}: FilterChipProps) {
  return (
    <Pressable
      onPress={() => onPress(option.value)}
      style={[
        styles.filterChip,
        selected && styles.filterChipSelected,
      ]}
      accessibilityRole="button"
      accessibilityState={{ selected }}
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

// -----------------------------------------------------------------------------
// Empty state
// -----------------------------------------------------------------------------

interface EmptyStateProps {
  hasSearch: boolean;
  hasFilter: boolean;
  onCreateAlbum?: () => void;
  onClearFilters: () => void;
}

function EmptyState({
  hasSearch,
  hasFilter,
  onCreateAlbum,
  onClearFilters,
}: EmptyStateProps) {
  const filtered = hasSearch || hasFilter;

  return (
    <View style={styles.emptyContainer}>
      <View style={styles.emptyIconContainer}>
        {filtered ? (
          <Search
            size={34}
            color={COLORS.text}
            strokeWidth={1.8}
          />
        ) : (
          <Images
            size={34}
            color={COLORS.text}
            strokeWidth={1.8}
          />
        )}
      </View>

      <Text style={styles.emptyTitle}>
        {filtered
          ? 'No encontramos álbumes'
          : 'Todavía no tienes álbumes'}
      </Text>

      <Text style={styles.emptyDescription}>
        {filtered
          ? 'Prueba con otra búsqueda o modifica los filtros para encontrar tus álbumes.'
          : 'Crea un álbum para organizar los videos 360° de tus eventos y compartirlos con tus invitados.'}
      </Text>

      {filtered ? (
        <Pressable
          onPress={onClearFilters}
          style={styles.emptySecondaryButton}
        >
          <X
            size={15}
            color={COLORS.text}
          />

          <Text style={styles.emptySecondaryButtonText}>
            Limpiar filtros
          </Text>
        </Pressable>
      ) : (
        onCreateAlbum && (
          <Pressable
            onPress={onCreateAlbum}
            style={styles.emptyPrimaryButton}
          >
            <Plus
              size={17}
              color={COLORS.text}
              strokeWidth={2.5}
            />

            <Text style={styles.emptyPrimaryButtonText}>
              Crear mi primer álbum
            </Text>
          </Pressable>
        )
      )}
    </View>
  );
}

// -----------------------------------------------------------------------------
// Error state
// -----------------------------------------------------------------------------

interface ErrorStateProps {
  message: string;
  onRetry: () => void;
}

function ErrorState({
  message,
  onRetry,
}: ErrorStateProps) {
  return (
    <View style={styles.errorContainer}>
      <Text style={styles.errorTitle}>
        No se pudieron cargar los álbumes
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

// -----------------------------------------------------------------------------
// Main component
// -----------------------------------------------------------------------------

function AlbumsScreenComponent({
  eventId,

  onAlbumPress,
  onCreateAlbum,

  onAlbumMenuPress,
  onAlbumEditPress,
  onAlbumSharePress,
  onAlbumQRPress,
  onAlbumDeletePress,

  title = 'Mis álbumes',
  description = 'Organiza y comparte los mejores momentos de tus eventos.',

  showHeader = true,
  showStatistics = true,
  showFilters = true,
  showSearch = true,

  style,
  testID,
}: AlbumsScreenProps) {
  const initialFilters = useMemo(
    () => ({
      eventId,
      status: 'all' as AlbumFilterStatus,
      includeDeleted: false,
    }),
    [eventId],
  );

  const {
    albums,
    pagination,
    filters,
    loading,
    refreshing,
    loadingMore,
    error,
    isEmpty,
    hasMore,
    loadAlbums,
    refresh,
    loadMore,
    searchAlbums,
    setFilters,
  } = useAlbums({
    autoLoad: true,
    initialFilters,
    pageSize: 12,
  });

  const [selectedStatus, setSelectedStatus] =
    useState<AlbumFilterStatus>('all');

  const [searchText, setSearchText] = useState('');

  const [showFilterPanel, setShowFilterPanel] =
    useState(false);

  // ---------------------------------------------------------------------------
  // Statistics
  // ---------------------------------------------------------------------------

  const statistics = useMemo(() => {
    return {
      total: pagination?.total ?? albums.length,

      published: albums.filter(
        (album) => album.status === 'published',
      ).length,

      drafts: albums.filter(
        (album) => album.status === 'draft',
      ).length,

      archived: albums.filter(
        (album) => album.status === 'archived',
      ).length,
    };
  }, [albums, pagination?.total]);

  // ---------------------------------------------------------------------------
  // Search
  // ---------------------------------------------------------------------------

  const handleSearch = useCallback(
    (value: string) => {
      setSearchText(value);
      searchAlbums(value);
    },
    [searchAlbums],
  );

  const clearSearch = useCallback(() => {
    setSearchText('');
    searchAlbums('');
  }, [searchAlbums]);

  // ---------------------------------------------------------------------------
  // Filters
  // ---------------------------------------------------------------------------

  const handleStatusChange = useCallback(
    (status: AlbumFilterStatus) => {
      setSelectedStatus(status);
      setFilters({ status });
    },
    [setFilters],
  );

  const clearFilters = useCallback(() => {
    setSearchText('');
    setSelectedStatus('all');

    searchAlbums('');

    setFilters({
      status: 'all',
    });
  }, [searchAlbums, setFilters]);

  const hasActiveFilters =
    selectedStatus !== 'all' ||
    searchText.trim().length > 0;

  // ---------------------------------------------------------------------------
  // Refresh and pagination
  // ---------------------------------------------------------------------------

  const handleRefresh = useCallback(() => {
    refresh();
  }, [refresh]);

  const handleLoadMore = useCallback(() => {
    if (
      !loading &&
      !loadingMore &&
      hasMore &&
      !error
    ) {
      loadMore();
    }
  }, [
    loading,
    loadingMore,
    hasMore,
    error,
    loadMore,
  ]);

  const handleRetry = useCallback(() => {
    loadAlbums();
  }, [loadAlbums]);

  // ---------------------------------------------------------------------------
  // Album rendering
  // ---------------------------------------------------------------------------

  const renderAlbum = useCallback(
    ({ item }: ListRenderItemInfo<Album>) => {
      return (
        <AlbumCard
          album={item}
          onPress={() => onAlbumPress?.(item)}
          onMenuPress={
            onAlbumMenuPress
              ? () => onAlbumMenuPress(item)
              : undefined
          }
          onEditPress={
            onAlbumEditPress
              ? () => onAlbumEditPress(item)
              : undefined
          }
          onSharePress={
            onAlbumSharePress
              ? () => onAlbumSharePress(item)
              : undefined
          }
          onQRPress={
            onAlbumQRPress
              ? () => onAlbumQRPress(item)
              : undefined
          }
          onDeletePress={
            onAlbumDeletePress
              ? () => onAlbumDeletePress(item)
              : undefined
          }
          showStatistics
          showSyncStatus
          showQRStatus
          showMenu={Boolean(
            onAlbumMenuPress ||
            onAlbumEditPress ||
            onAlbumSharePress ||
            onAlbumQRPress ||
            onAlbumDeletePress,
          )}
        />
      );
    },
    [
      onAlbumPress,
      onAlbumMenuPress,
      onAlbumEditPress,
      onAlbumSharePress,
      onAlbumQRPress,
      onAlbumDeletePress,
    ],
  );

  // ---------------------------------------------------------------------------
  // List header
  // ---------------------------------------------------------------------------

  const ListHeader = (
    <View>
      {/* Page heading */}

      {showHeader && (
        <View style={styles.pageHeader}>
          <View style={styles.headingContent}>
            <View style={styles.eyebrow}>
              <View style={styles.eyebrowDot} />

              <Text style={styles.eyebrowText}>
                BOOTH360 / GALERÍA
              </Text>
            </View>

            <Text style={styles.pageTitle}>
              {title}
            </Text>

            <Text style={styles.pageDescription}>
              {description}
            </Text>
          </View>

          {onCreateAlbum && (
            <Pressable
              onPress={onCreateAlbum}
              style={({ pressed }) => [
                styles.createButton,
                pressed && styles.buttonPressed,
              ]}
              accessibilityRole="button"
            >
              <Plus
                size={19}
                color={COLORS.text}
                strokeWidth={2.8}
              />
            </Pressable>
          )}
        </View>
      )}

      {/* Statistics */}

      {showStatistics && (
        <View style={styles.statisticsGrid}>
          <StatisticCard
            label="Álbumes"
            value={statistics.total}
            icon={FolderOpen}
            background={COLORS.primary}
          />

          <StatisticCard
            label="Publicados"
            value={statistics.published}
            icon={CheckCircle2}
            background="#DDF3D0"
          />

          <StatisticCard
            label="Borradores"
            value={statistics.drafts}
            icon={Images}
            background="#E7DFFF"
          />

          <StatisticCard
            label="Archivados"
            value={statistics.archived}
            icon={Archive}
            background="#FBE9BD"
          />
        </View>
      )}

      {/* Search */}

      {showSearch && (
        <View style={styles.searchContainer}>
          <Search
            size={18}
            color={COLORS.muted}
          />

          <TextInput
            value={searchText}
            onChangeText={handleSearch}
            placeholder="Buscar álbumes..."
            placeholderTextColor={COLORS.muted}
            style={styles.searchInput}
            returnKeyType="search"
            autoCapitalize="none"
            autoCorrect={false}
            accessibilityLabel="Buscar álbumes"
          />

          {searchText.length > 0 && (
            <Pressable
              onPress={clearSearch}
              style={styles.clearSearchButton}
              accessibilityRole="button"
              accessibilityLabel="Limpiar búsqueda"
            >
              <X
                size={16}
                color={COLORS.secondary}
              />
            </Pressable>
          )}

          <View style={styles.searchDivider} />

          <Pressable
            onPress={() => setShowFilterPanel((value) => !value)}
            style={[
              styles.filterToggle,
              showFilterPanel && styles.filterToggleActive,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Mostrar filtros"
          >
            <SlidersHorizontal
              size={17}
              color={COLORS.text}
            />
          </Pressable>
        </View>
      )}

      {/* Filters */}

      {showFilters && (
        <View style={styles.filtersSection}>
          <View style={styles.filtersHeading}>
            <View style={styles.filtersTitleRow}>
              <Filter
                size={15}
                color={COLORS.secondary}
              />

              <Text style={styles.filtersTitle}>
                Filtrar por estado
              </Text>
            </View>

            {hasActiveFilters && (
              <Pressable onPress={clearFilters}>
                <Text style={styles.clearFiltersText}>
                  Limpiar
                </Text>
              </Pressable>
            )}
          </View>

          <View style={styles.filtersContainer}>
            {FILTER_OPTIONS.map((option) => (
              <FilterChip
                key={option.value}
                option={option}
                selected={selectedStatus === option.value}
                onPress={handleStatusChange}
              />
            ))}
          </View>
        </View>
      )}

      {/* Active filter panel */}

      {showFilterPanel && (
        <View style={styles.filterPanel}>
          <View style={styles.filterPanelHeader}>
            <Text style={styles.filterPanelTitle}>
              Opciones de búsqueda
            </Text>

            <Pressable
              onPress={() => setShowFilterPanel(false)}
            >
              <X
                size={17}
                color={COLORS.secondary}
              />
            </Pressable>
          </View>

          <Text style={styles.filterPanelDescription}>
            Actualmente puedes filtrar los álbumes por su estado.
            Próximamente se agregarán filtros por fecha y evento.
          </Text>

          <Pressable
            onPress={clearFilters}
            style={styles.filterPanelAction}
          >
            <Text style={styles.filterPanelActionText}>
              Restablecer búsqueda y filtros
            </Text>
          </Pressable>
        </View>
      )}

      {/* Results heading */}

      <View style={styles.resultsHeader}>
        <View>
          <Text style={styles.resultsTitle}>
            Tus álbumes
          </Text>

          <Text style={styles.resultsDescription}>
            {pagination?.total ?? albums.length}{' '}
            {(pagination?.total ?? albums.length) === 1
              ? 'resultado'
              : 'resultados'}
          </Text>
        </View>

        <View style={styles.sortIndicator}>
          <ArrowDownUp
            size={13}
            color={COLORS.muted}
          />

          <Text style={styles.sortText}>
            Recientes
          </Text>

          <ChevronDown
            size={13}
            color={COLORS.muted}
          />
        </View>
      </View>
    </View>
  );

  // ---------------------------------------------------------------------------
  // Footer
  // ---------------------------------------------------------------------------

  const ListFooter = (
    <View style={styles.listFooter}>
      {loadingMore ? (
        <View style={styles.loadingMore}>
          <ActivityIndicator
            size="small"
            color={COLORS.primaryDark}
          />

          <Text style={styles.loadingMoreText}>
            Cargando más álbumes...
          </Text>
        </View>
      ) : hasMore && albums.length > 0 ? (
        <Pressable
          onPress={handleLoadMore}
          style={styles.loadMoreButton}
        >
          <Text style={styles.loadMoreText}>
            Cargar más álbumes
          </Text>
        </Pressable>
      ) : albums.length > 0 ? (
        <Text style={styles.endOfListText}>
          Has llegado al final de tus álbumes
        </Text>
      ) : null}
    </View>
  );

  // ---------------------------------------------------------------------------
  // Empty component
  // ---------------------------------------------------------------------------

  const ListEmpty = (
    <View>
      {loading ? (
        <View style={styles.initialLoading}>
          <ActivityIndicator
            size="large"
            color={COLORS.primaryDark}
          />

          <Text style={styles.initialLoadingText}>
            Cargando tus álbumes...
          </Text>
        </View>
      ) : error ? (
        <ErrorState
          message={String(error)}
          onRetry={handleRetry}
        />
      ) : (
        <EmptyState
          hasSearch={searchText.trim().length > 0}
          hasFilter={selectedStatus !== 'all'}
          onCreateAlbum={onCreateAlbum}
          onClearFilters={clearFilters}
        />
      )}
    </View>
  );

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <View
      testID={testID}
      style={[styles.container, style]}
    >
      <FlatList
        data={albums}
        keyExtractor={(item) => item.id}
        renderItem={renderAlbum}
        ListHeaderComponent={ListHeader}
        ListEmptyComponent={ListEmpty}
        ListFooterComponent={ListFooter}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.35}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={COLORS.primaryDark}
            colors={[COLORS.primaryDark]}
          />
        }
      />
    </View>
  );
}

// -----------------------------------------------------------------------------
// Styles
// -----------------------------------------------------------------------------

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  listContent: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 35,
    flexGrow: 1,
  },

  // Header

  pageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 22,
    gap: 12,
  },

  headingContent: {
    flex: 1,
    gap: 7,
  },

  eyebrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },

  eyebrowDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.primaryDark,
  },

  eyebrowText: {
    color: COLORS.secondary,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.5,
  },

  pageTitle: {
    color: COLORS.text,
    fontSize: 27,
    fontWeight: '900',
    letterSpacing: -1,
  },

  pageDescription: {
    maxWidth: 280,
    color: COLORS.secondary,
    fontSize: 11,
    lineHeight: 17,
  },

  createButton: {
    width: 44,
    height: 44,
    backgroundColor: COLORS.primary,
    borderWidth: 1,
    borderColor: COLORS.text,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },

  buttonPressed: {
    opacity: 0.75,
  },

  // Statistics

  statisticsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
    marginBottom: 22,
  },

  statisticCard: {
    width: '48%',
    flexGrow: 1,
    minHeight: 75,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 6,
    padding: 11,
    gap: 10,
  },

  statisticIcon: {
    width: 35,
    height: 35,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },

  statisticContent: {
    flex: 1,
    gap: 2,
  },

  statisticValue: {
    color: COLORS.text,
    fontSize: 19,
    fontWeight: '900',
  },

  statisticLabel: {
    color: COLORS.muted,
    fontSize: 9,
    fontWeight: '700',
  },

  // Search

  searchContainer: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 6,
    paddingHorizontal: 12,
    gap: 9,
    marginBottom: 18,
  },

  searchInput: {
    flex: 1,
    minWidth: 0,
    color: COLORS.text,
    fontSize: 12,
    paddingVertical: 0,
  },

  clearSearchButton: {
    width: 25,
    height: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },

  searchDivider: {
    width: 1,
    height: 23,
    backgroundColor: COLORS.border,
  },

  filterToggle: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 4,
  },

  filterToggleActive: {
    backgroundColor: COLORS.primary,
  },

  // Filters

  filtersSection: {
    marginBottom: 20,
    gap: 11,
  },

  filtersHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  filtersTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },

  filtersTitle: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '900',
  },

  clearFiltersText: {
    color: COLORS.secondary,
    fontSize: 10,
    fontWeight: '800',
    textDecorationLine: 'underline',
  },

  filtersContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },

  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 4,
  },

  filterChipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primaryDark,
  },

  filterChipText: {
    color: COLORS.secondary,
    fontSize: 10,
    fontWeight: '800',
  },

  filterChipTextSelected: {
    color: COLORS.text,
  },

  // Filter panel

  filterPanel: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 6,
    padding: 14,
    marginBottom: 18,
    gap: 10,
  },

  filterPanelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  filterPanelTitle: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '900',
  },

  filterPanelDescription: {
    color: COLORS.secondary,
    fontSize: 10,
    lineHeight: 16,
  },

  filterPanelAction: {
    alignSelf: 'flex-start',
    paddingVertical: 5,
  },

  filterPanelActionText: {
    color: COLORS.secondary,
    fontSize: 10,
    fontWeight: '800',
    textDecorationLine: 'underline',
  },

  // Results

  resultsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },

  resultsTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '900',
  },

  resultsDescription: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 3,
  },

  sortIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },

  sortText: {
    color: COLORS.secondary,
    fontSize: 10,
    fontWeight: '700',
  },

  // Empty

  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
    borderRadius: 7,
    paddingHorizontal: 22,
    paddingVertical: 35,
    gap: 11,
  },

  emptyIconContainer: {
    width: 68,
    height: 68,
    backgroundColor: COLORS.primary,
    borderWidth: 1,
    borderColor: COLORS.text,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },

  emptyTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '900',
    textAlign: 'center',
  },

  emptyDescription: {
    maxWidth: 290,
    color: COLORS.secondary,
    fontSize: 11,
    lineHeight: 17,
    textAlign: 'center',
  },

  emptyPrimaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    borderWidth: 1,
    borderColor: COLORS.primaryDark,
    borderRadius: 5,
    paddingHorizontal: 17,
    paddingVertical: 11,
    marginTop: 5,
  },

  emptyPrimaryButtonText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '900',
  },

  emptySecondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: COLORS.elevated,
    borderRadius: 5,
    paddingHorizontal: 15,
    paddingVertical: 10,
    marginTop: 5,
  },

  emptySecondaryButtonText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '800',
  },

  // Loading

  initialLoading: {
    minHeight: 190,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },

  initialLoadingText: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '700',
  },

  // Error

  errorContainer: {
    backgroundColor: '#FFF7F7',
    borderWidth: 1,
    borderColor: '#F5D5D9',
    borderRadius: 6,
    padding: 20,
    alignItems: 'center',
    gap: 10,
  },

  errorTitle: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'center',
  },

  errorDescription: {
    color: COLORS.secondary,
    fontSize: 10,
    textAlign: 'center',
    lineHeight: 16,
  },

  retryButton: {
    backgroundColor: COLORS.primary,
    borderWidth: 1,
    borderColor: COLORS.primaryDark,
    borderRadius: 5,
    paddingHorizontal: 15,
    paddingVertical: 9,
  },

  retryButtonText: {
    color: COLORS.text,
    fontSize: 10,
    fontWeight: '900',
  },

  // Footer

  listFooter: {
    minHeight: 45,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },

  loadingMore: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },

  loadingMoreText: {
    color: COLORS.secondary,
    fontSize: 10,
    fontWeight: '700',
  },

  loadMoreButton: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 5,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },

  loadMoreText: {
    color: COLORS.text,
    fontSize: 10,
    fontWeight: '800',
  },

  endOfListText: {
    color: COLORS.muted,
    fontSize: 9,
    fontWeight: '600',
  },
});

// -----------------------------------------------------------------------------
// Export
// -----------------------------------------------------------------------------

export const AlbumsScreen = AlbumsScreenComponent;

export default AlbumsScreen;
