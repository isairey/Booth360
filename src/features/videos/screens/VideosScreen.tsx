
import {
    useCallback,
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
    Check,
    Search,
    Trash2,
    Video as VideoIcon,
    X,
} from 'lucide-react-native';

import { VideoCard } from '../components/VideoCard';

import { useVideos } from '../hooks/useVideos';
import { useVideoSelection } from '../hooks/useVideoSelection';

import type { Video } from '../types/video.types';

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface VideosScreenProps {
  onVideoPress?: (video: Video) => void;
}

// -----------------------------------------------------------------------------
// Colors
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
  error: '#DC536B',
};

// -----------------------------------------------------------------------------
// Component
// -----------------------------------------------------------------------------

export function VideosScreen({
  onVideoPress,
}: VideosScreenProps) {
  // ---------------------------------------------------------------------------
  // Local state
  // ---------------------------------------------------------------------------

  const [search, setSearch] = useState('');

  // ---------------------------------------------------------------------------
  // Videos hook
  // ---------------------------------------------------------------------------

  const {
    videos,
    isLoading,
    isRefreshing,
    isLoadingMore,
    error,
    total,
    hasMore,

    searchVideos,
    refreshVideos,
    loadMore,
    toggleFavorite,
    deleteVideo,
    clearError,
  } = useVideos({
    autoLoad: true,
    limit: 20,
  });

  // ---------------------------------------------------------------------------
  // Selection hook
  // ---------------------------------------------------------------------------

  const selection = useVideoSelection({
    videos,
    maxSelection: 100,
  });

  // ---------------------------------------------------------------------------
  // Search
  // ---------------------------------------------------------------------------

  const handleSearch = useCallback(
    (value: string) => {
      setSearch(value);
      searchVideos(value);
    },
    [searchVideos],
  );

  const clearSearch = useCallback(() => {
    setSearch('');
    searchVideos('');
  }, [searchVideos]);

  // ---------------------------------------------------------------------------
  // Video actions
  // ---------------------------------------------------------------------------

  const handleVideoPress = useCallback(
    (video: Video) => {
      if (selection.isSelectionMode) {
        selection.toggleVideo(video.id);
        return;
      }

      onVideoPress?.(video);
    },
    [selection, onVideoPress],
  );

  const handleFavorite = useCallback(
    async (video: Video) => {
      await toggleFavorite(video.id);
    },
    [toggleFavorite],
  );

  const handleLongPress = useCallback(
    (video: Video) => {
      if (!selection.isSelectionMode) {
        selection.enableSelectionMode();
      }

      selection.toggleVideo(video.id);
    },
    [selection],
  );

  // ---------------------------------------------------------------------------
  // Selection actions
  // ---------------------------------------------------------------------------

  const handleSelectAll = useCallback(() => {
    if (selection.isAllSelected) {
      selection.deselectAll();
      return;
    }

    selection.selectAll();
  }, [selection]);

  const handleExitSelection = useCallback(() => {
    selection.disableSelectionMode();
  }, [selection]);

  const handleDeleteSelected = useCallback(async () => {
    const selectedIds = [...selection.selectedIds];

    if (selectedIds.length === 0) {
      return;
    }

    for (const id of selectedIds) {
      await deleteVideo(id);
    }

    selection.clearSelection();
    selection.disableSelectionMode();
  }, [selection, deleteVideo]);

  // ---------------------------------------------------------------------------
  // Pagination
  // ---------------------------------------------------------------------------

  const handleLoadMore = useCallback(() => {
    if (!isLoadingMore && hasMore) {
      void loadMore();
    }
  }, [isLoadingMore, hasMore, loadMore]);

  // ---------------------------------------------------------------------------
  // Render video
  // ---------------------------------------------------------------------------

  const renderVideo = useCallback(
    ({ item }: { item: Video }) => (
      <VideoCard
        video={item}
        selected={selection.isSelected(item.id)}
        selectionMode={selection.isSelectionMode}
        showStatus
        showSyncStatus
        showFavorite
        showMenu={false}
        onPress={() => handleVideoPress(item)}
        onFavoritePress={() => handleFavorite(item)}
        onLongPress={() => handleLongPress(item)}
      />
    ),
    [
      selection.isSelected,
      selection.isSelectionMode,
      handleVideoPress,
      handleFavorite,
      handleLongPress,
    ],
  );

  // ---------------------------------------------------------------------------
  // Header
  // ---------------------------------------------------------------------------

  const renderHeader = () => (
    <View style={styles.header}>
      <View style={styles.headerTop}>
        <View>
          <Text style={styles.eyebrow}>
            TU CONTENIDO
          </Text>

          <Text style={styles.title}>
            Mis videos
          </Text>

          <Text style={styles.subtitle}>
            Administra tus recuerdos en 360°
          </Text>
        </View>

        <View style={styles.headerIcon}>
          <VideoIcon
            size={25}
            color={COLORS.text}
          />
        </View>
      </View>

      {/* Search */}

      <View style={styles.searchContainer}>
        <Search
          size={20}
          color={COLORS.muted}
        />

        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={handleSearch}
          placeholder="Buscar videos..."
          placeholderTextColor={COLORS.muted}
          returnKeyType="search"
          autoCapitalize="none"
          autoCorrect={false}
        />

        {search.length > 0 && (
          <Pressable
            onPress={clearSearch}
            hitSlop={10}
            accessibilityLabel="Limpiar búsqueda"
          >
            <X
              size={19}
              color={COLORS.secondary}
            />
          </Pressable>
        )}
      </View>

      {/* Video count */}

      <View style={styles.libraryInfo}>
        <View>
          <Text style={styles.libraryTitle}>
            Biblioteca
          </Text>

          <Text style={styles.librarySubtitle}>
            {total} {total === 1 ? 'video' : 'videos'} guardados
          </Text>
        </View>

        <View style={styles.countBadge}>
          <Text style={styles.countText}>
            {total}
          </Text>
        </View>
      </View>
    </View>
  );

  // ---------------------------------------------------------------------------
  // Selection toolbar
  // ---------------------------------------------------------------------------

  const renderSelectionToolbar = () => {
    if (!selection.isSelectionMode) {
      return null;
    }

    return (
      <View style={styles.selectionToolbar}>
        <View style={styles.selectionInfo}>
          <Text style={styles.selectionCount}>
            {selection.selectedCount}
          </Text>

          <Text style={styles.selectionLabel}>
            seleccionados
          </Text>
        </View>

        <View style={styles.selectionActions}>
          <Pressable
            style={styles.selectionButton}
            onPress={handleSelectAll}
          >
            <Check
              size={17}
              color={COLORS.text}
            />

            <Text style={styles.selectionButtonText}>
              {selection.isAllSelected ? 'Ninguno' : 'Todos'}
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.selectionButton,
              styles.deleteButton,
            ]}
            onPress={handleDeleteSelected}
            disabled={!selection.hasSelection}
          >
            <Trash2
              size={17}
              color={COLORS.error}
            />

            <Text style={styles.deleteButtonText}>
              Eliminar
            </Text>
          </Pressable>

          <Pressable
            style={styles.closeSelectionButton}
            onPress={handleExitSelection}
            accessibilityLabel="Salir del modo selección"
          >
            <X
              size={20}
              color={COLORS.text}
            />
          </Pressable>
        </View>
      </View>
    );
  };

  // ---------------------------------------------------------------------------
  // Loading
  // ---------------------------------------------------------------------------

  const renderLoading = () => (
    <View style={styles.centerContainer}>
      <ActivityIndicator
        size="large"
        color={COLORS.primaryDark}
      />

      <Text style={styles.stateTitle}>
        Cargando videos...
      </Text>

      <Text style={styles.stateDescription}>
        Estamos preparando tu biblioteca.
      </Text>
    </View>
  );

  // ---------------------------------------------------------------------------
  // Error
  // ---------------------------------------------------------------------------

  const renderError = () => (
    <View style={styles.centerContainer}>
      <Text style={styles.errorIcon}>
        !
      </Text>

      <Text style={styles.stateTitle}>
        No pudimos cargar tus videos
      </Text>

      <Text style={styles.stateDescription}>
        {error}
      </Text>

      <Pressable
        style={styles.retryButton}
        onPress={() => {
          clearError();
          void refreshVideos();
        }}
      >
        <Text style={styles.retryButtonText}>
          Intentar nuevamente
        </Text>
      </Pressable>
    </View>
  );

  // ---------------------------------------------------------------------------
  // Empty state
  // ---------------------------------------------------------------------------

  const renderEmpty = () => (
    <View style={styles.centerContainer}>
      <View style={styles.emptyIconContainer}>
        <VideoIcon
          size={38}
          color={COLORS.secondary}
        />
      </View>

      <Text style={styles.stateTitle}>
        {search
          ? 'No encontramos resultados'
          : 'Todavía no tienes videos'}
      </Text>

      <Text style={styles.stateDescription}>
        {search
          ? 'Prueba con otro término de búsqueda.'
          : 'Tus grabaciones aparecerán aquí cuando las guardes.'}
      </Text>

      {search.length > 0 && (
        <Pressable
          style={styles.retryButton}
          onPress={clearSearch}
        >
          <Text style={styles.retryButtonText}>
            Limpiar búsqueda
          </Text>
        </Pressable>
      )}
    </View>
  );

  // ---------------------------------------------------------------------------
  // Footer
  // ---------------------------------------------------------------------------

  const renderFooter = () => {
    if (!isLoadingMore) {
      return <View style={styles.listFooter} />;
    }

    return (
      <View style={styles.footerLoading}>
        <ActivityIndicator
          color={COLORS.primaryDark}
        />

        <Text style={styles.footerLoadingText}>
          Cargando más videos...
        </Text>
      </View>
    );
  };

  // ---------------------------------------------------------------------------
  // Screen
  // ---------------------------------------------------------------------------

  return (
    <View style={styles.container}>
      {renderHeader()}

      {renderSelectionToolbar()}

      {isLoading && videos.length === 0 ? (
        renderLoading()
      ) : error && videos.length === 0 ? (
        renderError()
      ) : (
        <FlatList
          data={videos}
          keyExtractor={(item) => item.id}
          renderItem={renderVideo}
          contentContainerStyle={[
            styles.listContent,
            videos.length === 0 && styles.emptyListContent,
          ]}
          ItemSeparatorComponent={() => (
            <View style={styles.separator} />
          )}
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={renderFooter}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => void refreshVideos()}
              tintColor={COLORS.primaryDark}
              colors={[COLORS.primaryDark]}
            />
          }
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.4}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          removeClippedSubviews
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          windowSize={7}
        />
      )}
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

  header: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 16,
  },

  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 22,
  },

  eyebrow: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.8,
    color: COLORS.secondary,
    marginBottom: 6,
  },

  title: {
    fontSize: 30,
    fontWeight: '900',
    color: COLORS.text,
    letterSpacing: -1,
  },

  subtitle: {
    fontSize: 13,
    color: COLORS.muted,
    marginTop: 5,
  },

  headerIcon: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.text,
  },

  searchContainer: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 15,
    gap: 10,
  },

  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.text,
    paddingVertical: 0,
  },

  libraryInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 24,
  },

  libraryTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: COLORS.text,
  },

  librarySubtitle: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 3,
  },

  countBadge: {
    minWidth: 38,
    height: 34,
    paddingHorizontal: 10,
    borderRadius: 9,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.text,
  },

  countText: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '900',
  },

  selectionToolbar: {
    marginHorizontal: 20,
    marginBottom: 14,
    padding: 12,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  selectionInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },

  selectionCount: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.text,
  },

  selectionLabel: {
    fontSize: 11,
    color: COLORS.secondary,
  },

  selectionActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  selectionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 9,
    backgroundColor: COLORS.elevated,
    borderRadius: 8,
  },

  selectionButtonText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.text,
  },

  deleteButton: {
    backgroundColor: '#FFF0F1',
  },

  deleteButtonText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.error,
  },

  closeSelectionButton: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
  },

  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 30,
    flexGrow: 1,
  },

  emptyListContent: {
    justifyContent: 'center',
  },

  separator: {
    height: 14,
  },

  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 35,
    paddingVertical: 50,
  },

  stateTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: COLORS.text,
    textAlign: 'center',
    marginTop: 16,
  },

  stateDescription: {
    fontSize: 13,
    color: COLORS.muted,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 8,
  },

  emptyIconContainer: {
    width: 76,
    height: 76,
    backgroundColor: COLORS.primary,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: COLORS.text,
    justifyContent: 'center',
    alignItems: 'center',
  },

  errorIcon: {
    width: 54,
    height: 54,
    borderRadius: 27,
    overflow: 'hidden',
    textAlign: 'center',
    textAlignVertical: 'center',
    backgroundColor: '#FFF0F1',
    color: COLORS.error,
    fontSize: 30,
    fontWeight: '900',
  },

  retryButton: {
    marginTop: 20,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.text,
  },

  retryButtonText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '900',
  },

  listFooter: {
    height: 15,
  },

  footerLoading: {
    paddingVertical: 22,
    alignItems: 'center',
    gap: 8,
  },

  footerLoadingText: {
    color: COLORS.muted,
    fontSize: 12,
  },
});

export default VideosScreen;
