
import { memo, useCallback, useMemo } from 'react';

import {
    Image,
    Pressable,
    StyleSheet,
    Text,
    View,
    type StyleProp,
    type ViewStyle,
} from 'react-native';

import {
    Check,
    Cloud,
    CloudCheck,
    CloudUpload,
    Ellipsis,
    Heart,
    Play,
    Video as VideoIcon,
} from 'lucide-react-native';

import type { Video } from '../types/video.types';

/* -------------------------------------------------------------------------- */
/*                                    TYPES                                   */
/* -------------------------------------------------------------------------- */

export interface VideoCardProps {
  video: Video;

  onPress?: (video: Video) => void;
  onFavoritePress?: (video: Video) => void;
  onMenuPress?: (video: Video) => void;
  onLongPress?: (video: Video) => void;

  selected?: boolean;
  selectionMode?: boolean;

  showEvent?: boolean;
  showStatus?: boolean;
  showSyncStatus?: boolean;
  showFavorite?: boolean;
  showMenu?: boolean;

  compact?: boolean;

  style?: StyleProp<ViewStyle>;
}

/* -------------------------------------------------------------------------- */
/*                                   THEME                                    */
/* -------------------------------------------------------------------------- */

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

  white: '#FFFFFF',
};

/* -------------------------------------------------------------------------- */
/*                                   HELPERS                                  */
/* -------------------------------------------------------------------------- */

function formatDuration(duration: number): string {
  const totalSeconds = Math.max(
    0,
    Math.floor(duration),
  );

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor(
    (totalSeconds % 3600) / 60,
  );
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return [
      hours.toString().padStart(2, '0'),
      minutes.toString().padStart(2, '0'),
      seconds.toString().padStart(2, '0'),
    ].join(':');
  }

  return [
    minutes.toString().padStart(2, '0'),
    seconds.toString().padStart(2, '0'),
  ].join(':');
}

function formatDate(date: string): string {
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return 'Fecha desconocida';
  }

  return parsedDate.toLocaleDateString('es-MX', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function getStatusLabel(status: Video['status']): string {
  const labels: Record<Video['status'], string> = {
    recording: 'Grabando',
    processing: 'Procesando',
    ready: 'Disponible',
    editing: 'Editando',
    exporting: 'Exportando',
    uploading: 'Subiendo',
    uploaded: 'En la nube',
    failed: 'Error',
  };

  return labels[status];
}

function getStatusColor(
  status: Video['status'],
): string {
  switch (status) {
    case 'ready':
    case 'uploaded':
      return COLORS.success;

    case 'recording':
    case 'processing':
    case 'editing':
    case 'exporting':
    case 'uploading':
      return COLORS.warning;

    case 'failed':
      return COLORS.error;

    default:
      return COLORS.muted;
  }
}

/* -------------------------------------------------------------------------- */
/*                               SUBCOMPONENTS                                */
/* -------------------------------------------------------------------------- */

interface StatusBadgeProps {
  status: Video['status'];
}

function StatusBadge({ status }: StatusBadgeProps) {
  const color = getStatusColor(status);

  return (
    <View
      style={[
        styles.statusBadge,
        {
          backgroundColor: `${color}18`,
          borderColor: `${color}45`,
        },
      ]}
    >
      <View
        style={[
          styles.statusDot,
          { backgroundColor: color },
        ]}
      />

      <Text
        style={[
          styles.statusText,
          { color },
        ]}
      >
        {getStatusLabel(status)}
      </Text>
    </View>
  );
}

interface SyncIndicatorProps {
  syncStatus: Video['syncStatus'];
}

function SyncIndicator({ syncStatus }: SyncIndicatorProps) {
  const normalizedStatus = String(syncStatus);

  if (normalizedStatus === 'synced') {
    return (
      <View style={styles.syncIndicator}>
        <CloudCheck
          size={14}
          color={COLORS.success}
          strokeWidth={2.2}
        />

        <Text style={styles.syncSuccessText}>
          Sincronizado
        </Text>
      </View>
    );
  }

  if (
    normalizedStatus === 'uploading' ||
    normalizedStatus === 'syncing'
  ) {
    return (
      <View style={styles.syncIndicator}>
        <CloudUpload
          size={14}
          color={COLORS.warning}
          strokeWidth={2.2}
        />

        <Text style={styles.syncPendingText}>
          Subiendo
        </Text>
      </View>
    );
  }

  if (normalizedStatus === 'failed') {
    return (
      <View style={styles.syncIndicator}>
        <Cloud
          size={14}
          color={COLORS.error}
          strokeWidth={2.2}
        />

        <Text style={styles.syncErrorText}>
          Error de sincronización
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.syncIndicator}>
      <Cloud
        size={14}
        color={COLORS.muted}
        strokeWidth={2}
      />

      <Text style={styles.syncDefaultText}>
        Pendiente
      </Text>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*                                  COMPONENT                                 */
/* -------------------------------------------------------------------------- */

function VideoCardComponent({
  video,

  onPress,
  onFavoritePress,
  onMenuPress,
  onLongPress,

  selected = false,
  selectionMode = false,

  showEvent = true,
  showStatus = true,
  showSyncStatus = true,
  showFavorite = true,
  showMenu = true,

  compact = false,

  style,
}: VideoCardProps) {
  const thumbnailUri = useMemo(
    () => video.thumbnailUri ?? video.thumbnail?.uri,
    [video.thumbnailUri, video.thumbnail?.uri],
  );

  const duration = useMemo(
    () => formatDuration(video.metadata.duration),
    [video.metadata.duration],
  );

  const date = useMemo(
    () => formatDate(video.recordedAt ?? video.createdAt),
    [video.recordedAt, video.createdAt],
  );

  const hasEvent = Boolean(video.eventId);

  const handlePress = useCallback(() => {
    onPress?.(video);
  }, [onPress, video]);

  const handleLongPress = useCallback(() => {
    onLongPress?.(video);
  }, [onLongPress, video]);

  const handleFavorite = useCallback(() => {
    onFavoritePress?.(video);
  }, [onFavoritePress, video]);

  const handleMenu = useCallback(() => {
    onMenuPress?.(video);
  }, [onMenuPress, video]);

  return (
    <Pressable
      onPress={handlePress}
      onLongPress={handleLongPress}
      accessibilityRole="button"
      accessibilityLabel={`Video ${video.title}, duración ${duration}`}
      accessibilityState={{
        selected,
      }}
      style={({ pressed }) => [
        styles.card,
        compact && styles.compactCard,
        selected && styles.selectedCard,
        pressed && styles.cardPressed,
        style,
      ]}
    >
      {/* ------------------------------------------------------------------ */}
      {/*                              THUMBNAIL                             */}
      {/* ------------------------------------------------------------------ */}

      <View
        style={[
          styles.thumbnailContainer,
          compact && styles.compactThumbnail,
        ]}
      >
        {thumbnailUri ? (
          <Image
            source={{ uri: thumbnailUri }}
            style={styles.thumbnail}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.thumbnailPlaceholder}>
            <VideoIcon
              size={34}
              color={COLORS.muted}
              strokeWidth={1.6}
            />

            <Text style={styles.placeholderText}>
              Sin miniatura
            </Text>
          </View>
        )}

        {/* Overlay */}

        <View style={styles.thumbnailOverlay} />

        {/* Play button */}

        {!selectionMode && (
          <View style={styles.playButton}>
            <Play
              size={19}
              color={COLORS.text}
              fill={COLORS.text}
              strokeWidth={1.5}
            />
          </View>
        )}

        {/* Selection */}

        {selectionMode && (
          <View
            style={[
              styles.selectionIndicator,
              selected && styles.selectionIndicatorActive,
            ]}
          >
            {selected && (
              <Check
                size={17}
                color={COLORS.text}
                strokeWidth={3}
              />
            )}
          </View>
        )}

        {/* Duration */}

        <View style={styles.durationBadge}>
          <Text style={styles.durationText}>
            {duration}
          </Text>
        </View>

        {/* Favorite */}

        {showFavorite && !selectionMode && (
          <Pressable
            onPress={handleFavorite}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={
              video.isFavorite
                ? 'Quitar de favoritos'
                : 'Agregar a favoritos'
            }
            style={styles.favoriteButton}
          >
            <Heart
              size={18}
              color={
                video.isFavorite
                  ? COLORS.error
                  : COLORS.white
              }
              fill={
                video.isFavorite
                  ? COLORS.error
                  : 'transparent'
              }
              strokeWidth={2.2}
            />
          </Pressable>
        )}

        {/* Status */}

        {showStatus && (
          <View style={styles.statusPosition}>
            <StatusBadge status={video.status} />
          </View>
        )}
      </View>

      {/* ------------------------------------------------------------------ */}
      {/*                               CONTENT                              */}
      {/* ------------------------------------------------------------------ */}

      <View style={styles.content}>
        <View style={styles.titleRow}>
          <View style={styles.titleContainer}>
            <Text
              numberOfLines={1}
              style={styles.title}
            >
              {video.title}
            </Text>

            {video.description && !compact && (
              <Text
                numberOfLines={1}
                style={styles.description}
              >
                {video.description}
              </Text>
            )}
          </View>

          {showMenu && !selectionMode && (
            <Pressable
              onPress={handleMenu}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Más opciones del video"
              style={styles.menuButton}
            >
              <Ellipsis
                size={21}
                color={COLORS.secondary}
              />
            </Pressable>
          )}
        </View>

        {/* Metadata */}

        <View style={styles.metadataRow}>
          <Text style={styles.dateText}>
            {date}
          </Text>

          <View style={styles.metadataDivider} />

          <Text style={styles.sizeText}>
            {formatFileSize(video.metadata.size)}
          </Text>
        </View>

        {/* Event */}

        {showEvent && hasEvent && !compact && (
          <View style={styles.eventContainer}>
            <Text style={styles.eventLabel}>
              EVENTO
            </Text>

            <Text
              numberOfLines={1}
              style={styles.eventName}
            >
              {video.eventId}
            </Text>
          </View>
        )}

        {/* Sync */}

        {showSyncStatus && !compact && (
          <View style={styles.syncContainer}>
            <SyncIndicator syncStatus={video.syncStatus} />

            {video.metadata.resolution && (
              <Text style={styles.resolutionText}>
                {video.metadata.resolution}
              </Text>
            )}
          </View>
        )}
      </View>
    </Pressable>
  );
}

/* -------------------------------------------------------------------------- */
/*                                   HELPERS                                  */
/* -------------------------------------------------------------------------- */

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return '0 MB';
  }

  const megabytes = bytes / (1024 * 1024);

  if (megabytes < 1) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  if (megabytes >= 1024) {
    return `${(megabytes / 1024).toFixed(2)} GB`;
  }

  return `${megabytes.toFixed(1)} MB`;
}

/* -------------------------------------------------------------------------- */
/*                                   STYLES                                  */
/* -------------------------------------------------------------------------- */

const absoluteFill = {
  position: 'absolute' as const,
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
};


const styles = StyleSheet.create({
  card: {
    width: '100%',
    backgroundColor: COLORS.surface,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },

  compactCard: {
    borderRadius: 10,
  },

  selectedCard: {
    borderColor: COLORS.primaryDark,
    borderWidth: 2,
  },

  cardPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },

  /* Thumbnail */

  thumbnailContainer: {
    width: '100%',
    height: 190,
    backgroundColor: COLORS.elevated,
    position: 'relative',
    overflow: 'hidden',
  },

  compactThumbnail: {
    height: 125,
  },

  thumbnail: {
    width: '100%',
    height: '100%',
  },

  thumbnailPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.surfaceLight,
  },

  placeholderText: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: '600',
  },

  thumbnailOverlay: {
    ...absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.10)',
  },

  playButton: {
    position: 'absolute',
    alignSelf: 'center',
    top: '50%',
    marginTop: -23,
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
  },

  durationBadge: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    paddingHorizontal: 9,
    paddingVertical: 5,
    backgroundColor: 'rgba(17,26,21,0.82)',
    borderRadius: 6,
  },

  durationText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },

  favoriteButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 35,
    height: 35,
    borderRadius: 11,
    backgroundColor: 'rgba(17,26,21,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  selectionIndicator: {
    position: 'absolute',
    top: 10,
    left: 10,
    width: 27,
    height: 27,
    borderRadius: 8,
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  selectionIndicatorActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primaryDark,
  },

  /* Status */

  statusPosition: {
    position: 'absolute',
    top: 10,
    left: 10,
  },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1,
  },

  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },

  statusText: {
    fontSize: 9,
    fontWeight: '800',
  },

  /* Content */

  content: {
    padding: 13,
    gap: 10,
  },

  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  titleContainer: {
    flex: 1,
    gap: 4,
  },

  title: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.3,
  },

  description: {
    color: COLORS.secondary,
    fontSize: 11,
    lineHeight: 16,
  },

  menuButton: {
    width: 31,
    height: 31,
    borderRadius: 9,
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Metadata */

  metadataRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  dateText: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '600',
  },

  metadataDivider: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: COLORS.muted,
  },

  sizeText: {
    color: COLORS.muted,
    fontSize: 11,
  },

  /* Event */

  eventContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingTop: 9,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },

  eventLabel: {
    color: COLORS.muted,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.7,
  },

  eventName: {
    flex: 1,
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '700',
  },

  /* Sync */

  syncContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },

  syncIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },

  syncSuccessText: {
    color: COLORS.success,
    fontSize: 10,
    fontWeight: '700',
  },

  syncPendingText: {
    color: COLORS.warning,
    fontSize: 10,
    fontWeight: '700',
  },

  syncErrorText: {
    color: COLORS.error,
    fontSize: 10,
    fontWeight: '700',
  },

  syncDefaultText: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: '600',
  },

  resolutionText: {
    color: COLORS.secondary,
    fontSize: 10,
    fontWeight: '800',
  },
});

/* -------------------------------------------------------------------------- */
/*                                    EXPORT                                  */
/* -------------------------------------------------------------------------- */

export const VideoCard = memo(VideoCardComponent);

export default VideoCard;
