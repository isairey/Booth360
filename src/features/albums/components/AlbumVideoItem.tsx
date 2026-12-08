
import { memo, useMemo } from 'react';

import {
    Image,
    Pressable,
    StyleSheet,
    Text,
    View,
    type ImageStyle,
    type StyleProp,
    type ViewStyle,
} from 'react-native';

import {
    AlertCircle,
    ArrowDown,
    ArrowUp,
    Check,
    Clock3,
    Film,
    GripVertical,
    MoreVertical,
    Play,
    RefreshCw,
    Trash2,
    UploadCloud,
    Video
} from 'lucide-react-native';

import type {
    AlbumVideo,
    AlbumVideoStatus,
} from '../types/album.types';

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface AlbumVideoItemProps {
  video: AlbumVideo;

  index?: number;
  totalVideos?: number;

  onPress?: (video: AlbumVideo) => void;
  onPlayPress?: (video: AlbumVideo) => void;
  onRemovePress?: (video: AlbumVideo) => void;
  onMoveUp?: (video: AlbumVideo) => void;
  onMoveDown?: (video: AlbumVideo) => void;
  onMenuPress?: (video: AlbumVideo) => void;
  onRetryPress?: (video: AlbumVideo) => void;

  selected?: boolean;
  selectionMode?: boolean;

  showPosition?: boolean;
  showStatus?: boolean;
  showSize?: boolean;
  showActions?: boolean;

  compact?: boolean;
  disabled?: boolean;

  style?: StyleProp<ViewStyle>;
  thumbnailStyle?: StyleProp<ImageStyle>;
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
// Status configuration
// -----------------------------------------------------------------------------

interface StatusConfig {
  label: string;
  color: string;
  background: string;
}

const STATUS_CONFIG: Record<AlbumVideoStatus, StatusConfig> = {
  available: {
    label: 'Disponible',
    color: COLORS.success,
    background: '#E5F5E9',
  },
  processing: {
    label: 'Procesando',
    color: '#A97813',
    background: '#FFF4D9',
  },
  uploading: {
    label: 'Subiendo',
    color: '#2683A6',
    background: '#E5F5FC',
  },
  uploaded: {
    label: 'Subido',
    color: COLORS.success,
    background: '#E5F5E9',
  },
  failed: {
    label: 'Error',
    color: COLORS.error,
    background: '#FFF0F1',
  },
};

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

function formatDuration(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) {
    return '00:00';
  }

  const seconds = Math.floor(totalSeconds);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;

  if (hours > 0) {
    return [
      String(hours).padStart(2, '0'),
      String(minutes).padStart(2, '0'),
      String(remainingSeconds).padStart(2, '0'),
    ].join(':');
  }

  return [
    String(minutes).padStart(2, '0'),
    String(remainingSeconds).padStart(2, '0'),
  ].join(':');
}

function formatFileSize(bytes?: number): string {
  if (
    bytes === undefined ||
    !Number.isFinite(bytes) ||
    bytes <= 0
  ) {
    return 'Tamaño desconocido';
  }

  const units = ['B', 'KB', 'MB', 'GB', 'TB'];

  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  );

  const value = bytes / Math.pow(1024, index);

  return `${value.toFixed(index >= 2 ? 1 : 0)} ${units[index]}`;
}

function getVideoTitle(video: AlbumVideo): string {
  if (video.title?.trim()) {
    return video.title.trim();
  }

  return `Video ${video.position + 1}`;
}

function getVideoDescription(video: AlbumVideo): string | undefined {
  return video.description?.trim() || undefined;
}

function getStatusIcon(status: AlbumVideoStatus) {
  switch (status) {
    case 'available':
    case 'uploaded':
      return Check;

    case 'processing':
      return RefreshCw;

    case 'uploading':
      return UploadCloud;

    case 'failed':
      return AlertCircle;

    default:
      return Film;
  }
}

// -----------------------------------------------------------------------------
// Status badge
// -----------------------------------------------------------------------------

interface StatusBadgeProps {
  status: AlbumVideoStatus;
}

function StatusBadge({ status }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status];
  const Icon = getStatusIcon(status);

  return (
    <View
      style={[
        styles.statusBadge,
        { backgroundColor: config.background },
      ]}
    >
      <Icon
        size={11}
        color={config.color}
        strokeWidth={2.5}
      />

      <Text
        style={[
          styles.statusText,
          { color: config.color },
        ]}
      >
        {config.label}
      </Text>
    </View>
  );
}

// -----------------------------------------------------------------------------
// Thumbnail
// -----------------------------------------------------------------------------

interface VideoThumbnailProps {
  uri?: string;
  duration: number;
  compact: boolean;
  imageStyle?: StyleProp<ImageStyle>;
  onPlayPress?: () => void;
}

function VideoThumbnail({
  uri,
  duration,
  compact,
  imageStyle,
  onPlayPress,
}: VideoThumbnailProps) {
  return (
    <View
      style={[
        styles.thumbnailContainer,
        compact && styles.thumbnailCompact,
      ]}
    >
      {uri ? (
        <Image
          source={{ uri }}
          style={[styles.thumbnail, imageStyle]}
          resizeMode="cover"
        />
      ) : (
        <View style={styles.thumbnailPlaceholder}>
          <Film
            size={27}
            color={COLORS.text}
            strokeWidth={1.8}
          />

          <Text style={styles.thumbnailPlaceholderText}>
            BOOTH360
          </Text>
        </View>
      )}

      <Pressable
        onPress={onPlayPress}
        disabled={!onPlayPress}
        accessibilityRole="button"
        accessibilityLabel="Reproducir video"
        style={styles.playButton}
      >
        <Play
          size={17}
          color={COLORS.text}
          fill={COLORS.text}
        />
      </Pressable>

      <View style={styles.durationBadge}>
        <Clock3
          size={10}
          color={COLORS.surface}
        />

        <Text style={styles.durationText}>
          {formatDuration(duration)}
        </Text>
      </View>
    </View>
  );
}

// -----------------------------------------------------------------------------
// Component
// -----------------------------------------------------------------------------

function AlbumVideoItemComponent({
  video,

  index,
  totalVideos,

  onPress,
  onPlayPress,
  onRemovePress,
  onMoveUp,
  onMoveDown,
  onMenuPress,
  onRetryPress,

  selected = false,
  selectionMode = false,

  showPosition = true,
  showStatus = true,
  showSize = true,
  showActions = true,

  compact = false,
  disabled = false,

  style,
  thumbnailStyle,
  testID,
}: AlbumVideoItemProps) {
  const title = useMemo(
    () => getVideoTitle(video),
    [video.title, video.position],
  );

  const description = useMemo(
    () => getVideoDescription(video),
    [video.description],
  );


const metadata = video.metadata as Record<string, unknown> | undefined;

const duration =
  typeof metadata?.['duration'] === 'number'
    ? metadata['duration']
    : 0;

const thumbnailUri =
  typeof metadata?.['thumbnailUri'] === 'string'
    ? metadata['thumbnailUri']
    : undefined;




 const fileSize = useMemo(() => {
  const metadata = video.metadata;

  if (!metadata || typeof metadata !== 'object') {
    return 'Tamaño desconocido';
  }

  const size = metadata['size'];

  return typeof size === 'number'
    ? formatFileSize(size)
    : 'Tamaño desconocido';
}, [video.metadata]);

  const canMoveUp =
    index !== undefined && index > 0;

  const canMoveDown =
    index !== undefined &&
    totalVideos !== undefined &&
    index < totalVideos - 1;

  const handlePress = () => {
    if (!disabled) {
      onPress?.(video);
    }
  };

  const handlePlay = () => {
    if (!disabled) {
      onPlayPress?.(video);
    }
  };

  return (
    <Pressable
      testID={testID}
      onPress={handlePress}
      disabled={disabled || !onPress}
      accessibilityRole="button"
     accessibilityLabel={`${title}, ${formatDuration(duration)}`}
      accessibilityState={{
        selected,
        disabled,
      }}
      style={({ pressed }) => [
        styles.container,
        compact && styles.containerCompact,
        selected && styles.containerSelected,
        pressed && styles.containerPressed,
        disabled && styles.containerDisabled,
        style,
      ]}
    >
      {/* Position */}

      {showPosition && (
        <View style={styles.positionContainer}>
          <Text style={styles.positionText}>
            {String(
              index !== undefined
                ? index + 1
                : video.position + 1,
            ).padStart(2, '0')}
          </Text>

          {showActions && (
            <GripVertical
              size={15}
              color={COLORS.muted}
            />
          )}
        </View>
      )}

      {/* Thumbnail */}

      <VideoThumbnail
  uri={thumbnailUri}
  duration={duration}
  compact={compact}
  imageStyle={thumbnailStyle}
  onPlayPress={onPlayPress ? handlePlay : undefined}
/>

      {/* Information */}

      <View style={styles.content}>
        <View style={styles.titleRow}>
          <Text
            style={styles.title}
            numberOfLines={1}
          >
            {title}
          </Text>

          {selectionMode && (
            <View
              style={[
                styles.selectionIndicator,
                selected && styles.selectionIndicatorActive,
              ]}
            >
              {selected && (
                <Check
                  size={12}
                  color={COLORS.text}
                  strokeWidth={3}
                />
              )}
            </View>
          )}
        </View>

        {!compact && description && (
          <Text
            style={styles.description}
            numberOfLines={2}
          >
            {description}
          </Text>
        )}

        <View style={styles.metadataRow}>
          <Video
            size={12}
            color={COLORS.muted}
          />

          <Text style={styles.metadataText}>
            Video 360°
          </Text>

          {showSize && (
            <>
              <View style={styles.metadataDot} />

              <Text
                style={styles.metadataText}
                numberOfLines={1}
              >
                {fileSize}
              </Text>
            </>
          )}
        </View>

        {showStatus && (
          <View style={styles.statusRow}>
            <StatusBadge status={video.status} />
          </View>
        )}

        {video.status === 'failed' && onRetryPress && (
          <Pressable
            onPress={() => onRetryPress(video)}
            style={styles.retryButton}
            accessibilityRole="button"
          >
            <RefreshCw
              size={12}
              color={COLORS.error}
            />

            <Text style={styles.retryText}>
              Reintentar
            </Text>
          </Pressable>
        )}
      </View>

      {/* Actions */}

      {showActions && (
        <View style={styles.actions}>
          {onMoveUp && (
            <Pressable
              onPress={() => onMoveUp(video)}
              disabled={!canMoveUp || disabled}
              style={[
                styles.actionButton,
                !canMoveUp && styles.actionDisabled,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Mover video arriba"
            >
              <ArrowUp
                size={15}
                color={canMoveUp ? COLORS.text : COLORS.border}
              />
            </Pressable>
          )}

          {onMoveDown && (
            <Pressable
              onPress={() => onMoveDown(video)}
              disabled={!canMoveDown || disabled}
              style={[
                styles.actionButton,
                !canMoveDown && styles.actionDisabled,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Mover video abajo"
            >
              <ArrowDown
                size={15}
                color={canMoveDown ? COLORS.text : COLORS.border}
              />
            </Pressable>
          )}

          {onMenuPress && (
            <Pressable
              onPress={() => onMenuPress(video)}
              disabled={disabled}
              style={styles.actionButton}
              accessibilityRole="button"
              accessibilityLabel="Más opciones del video"
            >
              <MoreVertical
                size={16}
                color={COLORS.secondary}
              />
            </Pressable>
          )}

          {onRemovePress && (
            <Pressable
              onPress={() => onRemovePress(video)}
              disabled={disabled}
              style={[styles.actionButton, styles.removeButton]}
              accessibilityRole="button"
              accessibilityLabel="Quitar video del álbum"
            >
              <Trash2
                size={15}
                color={COLORS.error}
              />
            </Pressable>
          )}
        </View>
      )}
    </Pressable>
  );
}

// -----------------------------------------------------------------------------
// Styles
// -----------------------------------------------------------------------------

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 7,
    padding: 10,
    marginBottom: 10,
    gap: 10,
  },

  containerCompact: {
    padding: 8,
    gap: 8,
  },

  containerSelected: {
    borderColor: COLORS.primaryDark,
    borderWidth: 1.5,
    backgroundColor: '#F7FBEF',
  },

  containerPressed: {
    opacity: 0.9,
  },

  containerDisabled: {
    opacity: 0.5,
  },

  // Position

  positionContainer: {
    width: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },

  positionText: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.secondary,
  },

  // Thumbnail

  thumbnailContainer: {
    width: 105,
    height: 78,
    backgroundColor: COLORS.elevated,
    borderRadius: 5,
    overflow: 'hidden',
    position: 'relative',
  },

  thumbnailCompact: {
    width: 82,
    height: 62,
  },

  thumbnail: {
    width: '100%',
    height: '100%',
  },

  thumbnailPlaceholder: {
    flex: 1,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },

  thumbnailPlaceholderText: {
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 1.5,
    color: COLORS.text,
  },

  playButton: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 30,
    height: 30,
    marginLeft: -15,
    marginTop: -15,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    borderWidth: 1,
    borderColor: COLORS.text,
    alignItems: 'center',
    justifyContent: 'center',
  },

  durationBadge: {
    position: 'absolute',
    bottom: 5,
    right: 5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(23, 26, 21, 0.85)',
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 3,
  },

  durationText: {
    color: COLORS.surface,
    fontSize: 9,
    fontWeight: '800',
  },

  // Content

  content: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
    gap: 6,
  },

  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },

  title: {
    flex: 1,
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '900',
  },

  description: {
    color: COLORS.secondary,
    fontSize: 10,
    lineHeight: 14,
  },

  metadataRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },

  metadataText: {
    color: COLORS.muted,
    fontSize: 9,
    fontWeight: '600',
    flexShrink: 1,
  },

  metadataDot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: COLORS.muted,
  },

  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 4,
  },

  statusText: {
    fontSize: 9,
    fontWeight: '800',
  },

  selectionIndicator: {
    width: 19,
    height: 19,
    borderWidth: 1.5,
    borderColor: COLORS.muted,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
  },

  selectionIndicatorActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primaryDark,
  },

  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    paddingVertical: 3,
  },

  retryText: {
    fontSize: 10,
    color: COLORS.error,
    fontWeight: '800',
  },

  // Actions

  actions: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },

  actionButton: {
    width: 29,
    height: 29,
    borderRadius: 5,
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  actionDisabled: {
    opacity: 0.45,
  },

  removeButton: {
    backgroundColor: '#FFF0F1',
    borderColor: '#F5C9CF',
  },
});

// -----------------------------------------------------------------------------
// Export
// -----------------------------------------------------------------------------

export const AlbumVideoItem = memo(AlbumVideoItemComponent);

export default AlbumVideoItem;
