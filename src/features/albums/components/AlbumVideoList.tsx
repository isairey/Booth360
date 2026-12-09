
import { memo, useCallback } from 'react';

import {
    ActivityIndicator,
    Pressable,
    StyleSheet,
    Text,
    View,
    type StyleProp,
    type ViewStyle
} from 'react-native';

import {
    AlertCircle,
    Film,
    Plus,
    RefreshCw,
    Video,
} from 'lucide-react-native';

import type { AlbumVideo } from '../types/album.types';

import AlbumVideoItem from './AlbumVideoItem';

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface AlbumVideoListProps {
  videos: AlbumVideo[];

  loading?: boolean;
  refreshing?: boolean;
  error?: string | null;

  onVideoPress?: (video: AlbumVideo) => void;
  onPlayPress?: (video: AlbumVideo) => void;
  onRemoveVideo?: (video: AlbumVideo) => void;

  onMoveUp?: (video: AlbumVideo) => void;
  onMoveDown?: (video: AlbumVideo) => void;

  onRetry?: () => void;
  onAddVideo?: () => void;

  onRefresh?: () => void;

  title?: string;
  description?: string;

  showHeader?: boolean;
  showPosition?: boolean;
  showStatus?: boolean;
  showSize?: boolean;
  showActions?: boolean;
  showAddButton?: boolean;
  showEmptyState?: boolean;

  compact?: boolean;
  disabled?: boolean;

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
};

// -----------------------------------------------------------------------------
// Empty state
// -----------------------------------------------------------------------------

interface EmptyStateProps {
  onAddVideo?: () => void;
  showAddButton: boolean;
  disabled: boolean;
}

function EmptyState({
  onAddVideo,
  showAddButton,
  disabled,
}: EmptyStateProps) {
  return (
    <View style={styles.emptyContainer}>
      <View style={styles.emptyIconContainer}>
        <Film
          size={34}
          color={COLORS.text}
          strokeWidth={1.7}
        />
      </View>

      <Text style={styles.emptyTitle}>
        Este álbum está vacío
      </Text>

      <Text style={styles.emptyDescription}>
        Agrega videos de tus grabaciones 360° para comenzar a
        construir la galería de este evento.
      </Text>

      {showAddButton && onAddVideo && (
        <Pressable
          onPress={onAddVideo}
          disabled={disabled}
          style={({ pressed }) => [
            styles.addVideoButton,
            pressed && styles.buttonPressed,
            disabled && styles.buttonDisabled,
          ]}
          accessibilityRole="button"
        >
          <Plus
            size={17}
            color={COLORS.text}
            strokeWidth={2.5}
          />

          <Text style={styles.addVideoButtonText}>
            Agregar videos
          </Text>
        </Pressable>
      )}
    </View>
  );
}

// -----------------------------------------------------------------------------
// Loading state
// -----------------------------------------------------------------------------

function LoadingState() {
  return (
    <View style={styles.loadingContainer}>
      <ActivityIndicator
        size="large"
        color={COLORS.primaryDark}
      />

      <Text style={styles.loadingText}>
        Cargando videos...
      </Text>
    </View>
  );
}

// -----------------------------------------------------------------------------
// Error state
// -----------------------------------------------------------------------------

interface ErrorStateProps {
  message: string;
  onRetry?: () => void;
  disabled: boolean;
}

function ErrorState({
  message,
  onRetry,
  disabled,
}: ErrorStateProps) {
  return (
    <View style={styles.errorContainer}>
      <View style={styles.errorIconContainer}>
        <AlertCircle
          size={25}
          color={COLORS.error}
        />
      </View>

      <Text style={styles.errorTitle}>
        No se pudieron cargar los videos
      </Text>

      <Text style={styles.errorDescription}>
        {message}
      </Text>

      {onRetry && (
        <Pressable
          onPress={onRetry}
          disabled={disabled}
          style={({ pressed }) => [
            styles.retryButton,
            pressed && styles.buttonPressed,
            disabled && styles.buttonDisabled,
          ]}
          accessibilityRole="button"
        >
          <RefreshCw
            size={15}
            color={COLORS.text}
          />

          <Text style={styles.retryButtonText}>
            Intentar nuevamente
          </Text>
        </Pressable>
      )}
    </View>
  );
}

// -----------------------------------------------------------------------------
// Component
// -----------------------------------------------------------------------------

function AlbumVideoListComponent({
  videos,

  loading = false,
  refreshing = false,
  error = null,

  onVideoPress,
  onPlayPress,
  onRemoveVideo,

  onMoveUp,
  onMoveDown,

  onRetry,
  onAddVideo,
  onRefresh,

  title = 'Videos del álbum',
  description,

  showHeader = true,
  showPosition = true,
  showStatus = true,
  showSize = true,
  showActions = true,
  showAddButton = true,
  showEmptyState = true,

  compact = false,
  disabled = false,

  style,
  testID,
}: AlbumVideoListProps) {
  const totalVideos = videos.length;

  const handleMoveUp = useCallback(
    (video: AlbumVideo) => {
      if (!disabled) {
        onMoveUp?.(video);
      }
    },
    [disabled, onMoveUp],
  );

  const handleMoveDown = useCallback(
    (video: AlbumVideo) => {
      if (!disabled) {
        onMoveDown?.(video);
      }
    },
    [disabled, onMoveDown],
  );

  const handleRemove = useCallback(
    (video: AlbumVideo) => {
      if (!disabled) {
        onRemoveVideo?.(video);
      }
    },
    [disabled, onRemoveVideo],
  );

  const handleRefresh = useCallback(() => {
    if (!disabled) {
      onRefresh?.();
    }
  }, [disabled, onRefresh]);

  const isEmpty = totalVideos === 0;

  return (
    <View
      testID={testID}
      style={[styles.container, style]}
    >
      {/* Header */}

      {showHeader && (
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <View style={styles.headerTitleRow}>
              <View style={styles.headerIcon}>
                <Video
                  size={18}
                  color={COLORS.text}
                  strokeWidth={2}
                />
              </View>

              <Text style={styles.headerTitle}>
                {title}
              </Text>

              <View style={styles.countBadge}>
                <Text style={styles.countText}>
                  {totalVideos}
                </Text>
              </View>
            </View>

            {description && (
              <Text style={styles.headerDescription}>
                {description}
              </Text>
            )}
          </View>

          {onRefresh && !isEmpty && (
            <Pressable
              onPress={handleRefresh}
              disabled={disabled || refreshing}
              style={styles.refreshButton}
              accessibilityRole="button"
              accessibilityLabel="Actualizar videos"
            >
              {refreshing ? (
                <ActivityIndicator
                  size="small"
                  color={COLORS.text}
                />
              ) : (
                <RefreshCw
                  size={17}
                  color={COLORS.text}
                />
              )}
            </Pressable>
          )}
        </View>
      )}

      {/* Add video action */}

      {showAddButton && onAddVideo && !isEmpty && (
        <Pressable
          onPress={onAddVideo}
          disabled={disabled}
          style={({ pressed }) => [
            styles.addButton,
            pressed && styles.buttonPressed,
            disabled && styles.buttonDisabled,
          ]}
          accessibilityRole="button"
        >
          <Plus
            size={16}
            color={COLORS.text}
            strokeWidth={2.5}
          />

          <Text style={styles.addButtonText}>
            Agregar video
          </Text>
        </Pressable>
      )}

      {/* Loading */}

      {loading && isEmpty && (
        <LoadingState />
      )}

      {/* Error */}

      {!loading && error && (
        <ErrorState
          message={error}
          onRetry={onRetry}
          disabled={disabled}
        />
      )}

      {/* Empty */}

      {!loading && !error && isEmpty && showEmptyState && (
        <EmptyState
          onAddVideo={onAddVideo}
          showAddButton={showAddButton}
          disabled={disabled}
        />
      )}

      {/* Video list */}

      {!isEmpty && (
        <View style={styles.listContainer}>
          {videos.map((video, index) => (
            <AlbumVideoItem
              key={video.id}
              video={video}
              index={index}
              totalVideos={totalVideos}
              onPress={onVideoPress}
              onPlayPress={onPlayPress}
              onRemovePress={
                onRemoveVideo ? handleRemove : undefined
              }
              onMoveUp={
                onMoveUp ? handleMoveUp : undefined
              }
              onMoveDown={
                onMoveDown ? handleMoveDown : undefined
              }
              showPosition={showPosition}
              showStatus={showStatus}
              showSize={showSize}
              showActions={showActions}
              compact={compact}
              disabled={disabled}
            />
          ))}
        </View>
      )}

      {/* Footer */}

      {!isEmpty && !loading && !error && (
        <View style={styles.footer}>
          <View style={styles.footerIndicator} />

          <Text style={styles.footerText}>
            {totalVideos === 1
              ? '1 video en este álbum'
              : `${totalVideos} videos en este álbum`}
          </Text>
        </View>
      )}
    </View>
  );
}

// -----------------------------------------------------------------------------
// Styles
// -----------------------------------------------------------------------------

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },

  // Header

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
    gap: 12,
  },

  headerContent: {
    flex: 1,
    gap: 6,
  },

  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  headerIcon: {
    width: 32,
    height: 32,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '900',
  },

  countBadge: {
    minWidth: 24,
    height: 24,
    paddingHorizontal: 6,
    borderRadius: 4,
    backgroundColor: COLORS.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },

  countText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '900',
  },

  headerDescription: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 16,
  },

  refreshButton: {
    width: 35,
    height: 35,
    borderRadius: 5,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Add button

  addButton: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    borderWidth: 1,
    borderColor: COLORS.primaryDark,
    borderRadius: 5,
    marginBottom: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },

  addButtonText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '900',
  },

  buttonPressed: {
    opacity: 0.8,
  },

  buttonDisabled: {
    opacity: 0.45,
  },

  // List

  listContainer: {
    width: '100%',
  },

  // Empty state

  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
    borderRadius: 7,
    paddingHorizontal: 24,
    paddingVertical: 30,
    gap: 10,
  },

  emptyIconContainer: {
    width: 65,
    height: 65,
    borderRadius: 8,
    backgroundColor: COLORS.primary,
    borderWidth: 1,
    borderColor: COLORS.text,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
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

  addVideoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    borderWidth: 1,
    borderColor: COLORS.primaryDark,
    borderRadius: 5,
    paddingHorizontal: 18,
    paddingVertical: 11,
    marginTop: 7,
  },

  addVideoButtonText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '900',
  },

  // Loading

  loadingContainer: {
    minHeight: 150,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },

  loadingText: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '700',
  },

  // Error

  errorContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF7F7',
    borderWidth: 1,
    borderColor: '#F5D5D9',
    borderRadius: 7,
    padding: 22,
    gap: 9,
  },

  errorIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 6,
    backgroundColor: '#FFE7EA',
    alignItems: 'center',
    justifyContent: 'center',
  },

  errorTitle: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'center',
  },

  errorDescription: {
    color: COLORS.secondary,
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
  },

  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 5,
    paddingHorizontal: 14,
    paddingVertical: 9,
    marginTop: 5,
  },

  retryButtonText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '800',
  },

  // Footer

  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 5,
    paddingTop: 11,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },

  footerIndicator: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.success,
  },

  footerText: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: '700',
  },
});

// -----------------------------------------------------------------------------
// Export
// -----------------------------------------------------------------------------

export const AlbumVideoList = memo(AlbumVideoListComponent);

export default AlbumVideoList;
