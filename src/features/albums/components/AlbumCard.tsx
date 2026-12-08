
import {
    CalendarDays,
    Check,
    Cloud,
    CloudOff,
    Download,
    Film,
    FolderOpen,
    HardDrive,
    Image as ImageIcon,
    Lock,
    MoreVertical,
    QrCode,
    Share2,
    Video
} from 'lucide-react-native';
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

import type { Album } from '../types/album.types';

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface AlbumCardProps {
  album: Album;

  onPress?: (album: Album) => void;
  onMenuPress?: (album: Album) => void;
  onEditPress?: (album: Album) => void;
  onSharePress?: (album: Album) => void;
  onQRPress?: (album: Album) => void;
  onDeletePress?: (album: Album) => void;

  selected?: boolean;
  selectionMode?: boolean;

  showEvent?: boolean;
  showStatistics?: boolean;
  showSyncStatus?: boolean;
  showMenu?: boolean;
  showQRStatus?: boolean;

  compact?: boolean;

  style?: StyleProp<ViewStyle>;
  imageStyle?: StyleProp<ImageStyle>;
  testID?: string;
}

// -----------------------------------------------------------------------------
// Constants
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

const STATUS_CONFIG: Record<
  Album['status'],
  { label: string; color: string; background: string }
> = {
  draft: {
    label: 'Borrador',
    color: COLORS.secondary,
    background: COLORS.elevated,
  },
  ready: {
    label: 'Listo',
    color: COLORS.success,
    background: '#E5F5E9',
  },
  published: {
    label: 'Publicado',
    color: '#6B4CC2',
    background: '#F0EAFE',
  },
  archived: {
    label: 'Archivado',
    color: COLORS.muted,
    background: '#ECEDE9',
  },
};

const SYNC_CONFIG: Record<
  Album['syncStatus'],
  { label: string; color: string }
> = {
  local: {
    label: 'Solo local',
    color: COLORS.muted,
  },
  pending: {
    label: 'Pendiente',
    color: COLORS.warning,
  },
  syncing: {
    label: 'Sincronizando',
    color: COLORS.cyan,
  },
  synced: {
    label: 'Sincronizado',
    color: COLORS.success,
  },
  failed: {
    label: 'Error de sincronización',
    color: COLORS.error,
  },
};

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

function formatDuration(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) {
    return '0 min';
  }

  const seconds = Math.floor(totalSeconds);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  if (hours > 0) {
    return `${hours} h ${minutes} min`;
  }

  if (minutes > 0) {
    return `${minutes} min`;
  }

  return `${seconds} s`;
}

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return '0 MB';
  }

  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  );

  const value = bytes / Math.pow(1024, index);

  return `${value.toFixed(index >= 2 ? 1 : 0)} ${units[index]}`;
}

function formatDate(date: string): string {
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return 'Fecha no disponible';
  }

  return parsedDate.toLocaleDateString('es-MX', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function getEventName(album: Album): string {
  const metadata = album.metadata;

  if (
    metadata &&
    typeof metadata.eventName === 'string' &&
    metadata.eventName.trim().length > 0
  ) {
    return metadata.eventName;
  }

  return 'Evento';
}

// -----------------------------------------------------------------------------
// Subcomponents
// -----------------------------------------------------------------------------

interface StatusBadgeProps {
  status: Album['status'];
}

function StatusBadge({ status }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status];

  return (
    <View
      style={[
        styles.statusBadge,
        { backgroundColor: config.background },
      ]}
    >
      <View
        style={[
          styles.statusDot,
          { backgroundColor: config.color },
        ]}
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

interface SyncIndicatorProps {
  status: Album['syncStatus'];
}

function SyncIndicator({ status }: SyncIndicatorProps) {
  const config = SYNC_CONFIG[status];

  const Icon = status === 'synced'
    ? Check
    : status === 'failed'
      ? CloudOff
      : Cloud;

  return (
    <View style={styles.syncContainer}>
      <Icon
        size={13}
        color={config.color}
        strokeWidth={2.2}
      />

      <Text
        style={[
          styles.syncText,
          { color: config.color },
        ]}
        numberOfLines={1}
      >
        {config.label}
      </Text>
    </View>
  );
}

interface StatisticItemProps {
  icon: React.ComponentType<{
    size?: number;
    color?: string;
    strokeWidth?: number;
  }>;
  value: string;
  label: string;
}

function StatisticItem({
  icon: Icon,
  value,
  label,
}: StatisticItemProps) {
  return (
    <View style={styles.statisticItem}>
      <View style={styles.statisticIcon}>
        <Icon
          size={15}
          color={COLORS.secondary}
          strokeWidth={2}
        />
      </View>

      <View style={styles.statisticTextContainer}>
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
// AlbumCard
// -----------------------------------------------------------------------------

function AlbumCardComponent({
  album,
  onPress,
  onMenuPress,
  onEditPress,
  onSharePress,
  onQRPress,
  onDeletePress,

  selected = false,
  selectionMode = false,

  showEvent = true,
  showStatistics = true,
  showSyncStatus = true,
  showMenu = true,
  showQRStatus = true,

  compact = false,

  style,
  imageStyle,
  testID,
}: AlbumCardProps) {
  const status = STATUS_CONFIG[album.status];

  const eventName = useMemo(
    () => getEventName(album),
    [album.metadata],
  );

  const formattedDate = useMemo(
    () => formatDate(album.createdAt),
    [album.createdAt],
  );

  const formattedDuration = useMemo(
    () => formatDuration(album.statistics.totalDuration),
    [album.statistics.totalDuration],
  );

  const formattedSize = useMemo(
    () => formatFileSize(album.statistics.totalSize),
    [album.statistics.totalSize],
  );

  const videoCount = album.statistics.totalVideos;

  const hasQRCode =
    album.qrCode !== undefined &&
    album.qrCode.status !== 'not-generated' &&
    album.qrCode.status !== 'revoked';

  const handlePress = () => {
    onPress?.(album);
  };

  const handleMenuPress = () => {
    onMenuPress?.(album);
  };

  return (
    <Pressable
      testID={testID}
      onPress={handlePress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityLabel={`Álbum ${album.name}, ${videoCount} videos, estado ${status.label}`}
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.card,
        compact && styles.compactCard,
        selected && styles.selectedCard,
        pressed && styles.cardPressed,
        style,
      ]}
    >
      {/* ------------------------------------------------------------------ */}
      {/* Cover                                                              */}
      {/* ------------------------------------------------------------------ */}

      <View style={styles.coverContainer}>
        {album.coverImageUri || album.thumbnailUri ? (
          <Image
            source={{
              uri: album.coverImageUri ?? album.thumbnailUri,
            }}
            style={[
              styles.coverImage,
              compact && styles.compactCoverImage,
              imageStyle,
            ]}
            resizeMode="cover"
          />
        ) : (
          <View
            style={[
              styles.coverPlaceholder,
              compact && styles.compactCoverImage,
            ]}
          >
            <View style={styles.placeholderIcon}>
              <ImageIcon
                size={30}
                color={COLORS.text}
                strokeWidth={1.8}
              />
            </View>

            <Text style={styles.placeholderTitle}>
              Booth360
            </Text>

            <Text style={styles.placeholderSubtitle}>
              EVENT ALBUM
            </Text>

            <View style={styles.placeholderDecoration}>
              <View style={styles.placeholderCircle} />
              <View style={styles.placeholderSquare} />
            </View>
          </View>
        )}

        {/* Status */}

        <View style={styles.coverTopRow}>
          <StatusBadge status={album.status} />

          {showMenu && (
            <Pressable
              onPress={(event) => {
                event.stopPropagation();
                handleMenuPress();
              }}
              disabled={!onMenuPress}
              accessibilityRole="button"
              accessibilityLabel="Más opciones del álbum"
              hitSlop={8}
              style={styles.menuButton}
            >
              <MoreVertical
                size={19}
                color={COLORS.text}
                strokeWidth={2.2}
              />
            </Pressable>
          )}
        </View>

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
                size={15}
                color={COLORS.text}
                strokeWidth={3}
              />
            )}
          </View>
        )}

        {/* QR indicator */}

        {showQRStatus && hasQRCode && (
          <View style={styles.qrIndicator}>
            <QrCode
              size={14}
              color={COLORS.text}
              strokeWidth={2.3}
            />

            <Text style={styles.qrIndicatorText}>
              QR
            </Text>
          </View>
        )}

        {/* Video count */}

        <View style={styles.videoCountBadge}>
          <Video
            size={14}
            color={COLORS.text}
            strokeWidth={2.2}
          />

          <Text style={styles.videoCountText}>
            {videoCount}
          </Text>
        </View>
      </View>

      {/* ------------------------------------------------------------------ */}
      {/* Content                                                            */}
      {/* ------------------------------------------------------------------ */}

      <View style={styles.content}>
        {/* Event */}

        {showEvent && (
          <View style={styles.eventRow}>
            <FolderOpen
              size={13}
              color={COLORS.muted}
              strokeWidth={2}
            />

            <Text
              style={styles.eventText}
              numberOfLines={1}
            >
              {eventName}
            </Text>
          </View>
        )}

        {/* Title */}

        <Text
          style={styles.albumName}
          numberOfLines={2}
        >
          {album.name}
        </Text>

        {/* Description */}

        {!compact && album.description && (
          <Text
            style={styles.description}
            numberOfLines={2}
          >
            {album.description}
          </Text>
        )}

        {/* Date */}

        <View style={styles.dateRow}>
          <CalendarDays
            size={13}
            color={COLORS.muted}
            strokeWidth={2}
          />

          <Text style={styles.dateText}>
            {formattedDate}
          </Text>
        </View>

        {/* Statistics */}

        {showStatistics && (
          <View style={styles.statisticsContainer}>
            <StatisticItem
              icon={Film}
              value={String(videoCount)}
              label="Videos"
            />

            <View style={styles.statisticDivider} />

            <StatisticItem
              icon={CalendarDays}
              value={formattedDuration}
              label="Duración"
            />

            {!compact && (
              <>
                <View style={styles.statisticDivider} />

                <StatisticItem
                  icon={HardDrive}
                  value={formattedSize}
                  label="Espacio"
                />
              </>
            )}
          </View>
        )}

        {/* Footer */}

        <View style={styles.footer}>
          {showSyncStatus ? (
            <SyncIndicator status={album.syncStatus} />
          ) : (
            <View />
          )}

          {album.allowGuestAccess ? (
            <View style={styles.accessIndicator}>
              <Share2
                size={13}
                color={COLORS.success}
                strokeWidth={2}
              />

              <Text style={styles.accessText}>
                Compartido
              </Text>
            </View>
          ) : (
            <View style={styles.accessIndicator}>
              <Lock
                size={13}
                color={COLORS.muted}
                strokeWidth={2}
              />

              <Text style={styles.privateText}>
                Privado
              </Text>
            </View>
          )}
        </View>

        {/* Actions */}

        {(onEditPress || onSharePress || onQRPress || onDeletePress) && (
          <View style={styles.actions}>
            {onEditPress && (
              <Pressable
                onPress={() => onEditPress(album)}
                style={styles.secondaryAction}
                accessibilityRole="button"
              >
                <Text style={styles.secondaryActionText}>
                  Editar
                </Text>
              </Pressable>
            )}

            {onQRPress && (
              <Pressable
                onPress={() => onQRPress(album)}
                style={styles.iconAction}
                accessibilityRole="button"
                accessibilityLabel="Ver código QR"
              >
                <QrCode
                  size={17}
                  color={COLORS.text}
                />
              </Pressable>
            )}

            {onSharePress && (
              <Pressable
                onPress={() => onSharePress(album)}
                style={styles.iconAction}
                accessibilityRole="button"
                accessibilityLabel="Compartir álbum"
              >
                <Share2
                  size={17}
                  color={COLORS.text}
                />
              </Pressable>
            )}

            {onDeletePress && (
              <Pressable
                onPress={() => onDeletePress(album)}
                style={styles.iconAction}
                accessibilityRole="button"
                accessibilityLabel="Eliminar álbum"
              >
                <Download
                  size={17}
                  color={COLORS.error}
                />
              </Pressable>
            )}
          </View>
        )}
      </View>
    </Pressable>
  );
}

// -----------------------------------------------------------------------------
// Styles
// -----------------------------------------------------------------------------

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 16,
  },

  compactCard: {
    marginBottom: 10,
  },

  selectedCard: {
    borderColor: COLORS.primaryDark,
    borderWidth: 2,
  },

  cardPressed: {
    opacity: 0.94,
    transform: [{ scale: 0.99 }],
  },

  // Cover

  coverContainer: {
    height: 180,
    backgroundColor: COLORS.elevated,
    position: 'relative',
    overflow: 'hidden',
  },

  coverImage: {
    width: '100%',
    height: '100%',
  },

  compactCoverImage: {
    height: 135,
  },

  coverPlaceholder: {
    height: '100%',
    width: '100%',
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },

  placeholderIcon: {
    width: 58,
    height: 58,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: COLORS.text,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },

  placeholderTitle: {
    fontSize: 19,
    fontWeight: '900',
    color: COLORS.text,
    letterSpacing: -0.7,
  },

  placeholderSubtitle: {
    fontSize: 9,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: 3,
    marginTop: 3,
  },

  placeholderDecoration: {
    position: 'absolute',
    right: -20,
    bottom: -25,
    flexDirection: 'row',
    gap: 12,
    transform: [{ rotate: '-20deg' }],
  },

  placeholderCircle: {
    width: 90,
    height: 90,
    borderWidth: 3,
    borderColor: 'rgba(23, 26, 21, 0.16)',
    borderRadius: 45,
  },

  placeholderSquare: {
    width: 70,
    height: 70,
    borderWidth: 3,
    borderColor: 'rgba(23, 26, 21, 0.16)',
  },

  coverTopRow: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 5,
  },

  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },

  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },

  menuButton: {
    width: 34,
    height: 34,
    backgroundColor: COLORS.surface,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  selectionIndicator: {
    position: 'absolute',
    top: 55,
    right: 12,
    width: 23,
    height: 23,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: COLORS.text,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },

  selectionIndicatorActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.text,
  },

  qrIndicator: {
    position: 'absolute',
    left: 12,
    bottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
    borderWidth: 1,
    borderColor: COLORS.text,
  },

  qrIndicatorText: {
    fontSize: 10,
    fontWeight: '900',
    color: COLORS.text,
  },

  videoCountBadge: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 5,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.text,
  },

  videoCountText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '900',
  },

  // Content

  content: {
    padding: 15,
  },

  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 7,
  },

  eventText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.muted,
  },

  albumName: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: -0.5,
    lineHeight: 23,
  },

  description: {
    marginTop: 6,
    fontSize: 12,
    color: COLORS.secondary,
    lineHeight: 18,
  },

  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 11,
  },

  dateText: {
    fontSize: 11,
    color: COLORS.muted,
    fontWeight: '600',
  },

  // Statistics

  statisticsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 15,
    paddingVertical: 12,
    paddingHorizontal: 8,
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 6,
  },

  statisticItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },

  statisticIcon: {
    width: 28,
    height: 28,
    borderRadius: 5,
    backgroundColor: COLORS.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },

  statisticTextContainer: {
    flexShrink: 1,
  },

  statisticValue: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.text,
  },

  statisticLabel: {
    fontSize: 9,
    color: COLORS.muted,
    marginTop: 2,
  },

  statisticDivider: {
    width: 1,
    height: 27,
    backgroundColor: COLORS.border,
    marginHorizontal: 3,
  },

  // Footer

  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 11,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },

  syncContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexShrink: 1,
  },

  syncText: {
    fontSize: 10,
    fontWeight: '700',
  },

  accessIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },

  accessText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.success,
  },

  privateText: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.muted,
  },

  // Actions

  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 13,
  },

  secondaryAction: {
    flex: 1,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 5,
  },

  secondaryActionText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.text,
  },

  iconAction: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 5,
  },
});

export const AlbumCard = memo(AlbumCardComponent);

export default AlbumCard;
