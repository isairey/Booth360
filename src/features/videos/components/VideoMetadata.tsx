
import { memo, useMemo } from 'react';

import {
    StyleSheet,
    Text,
    View,
    type ViewStyle,
} from 'react-native';

import {
    CalendarDays,
    Camera,
    Clock3,
    Cloud,
    FileVideo,
    HardDrive,
    Monitor,
    Smartphone,
    Tag,
} from 'lucide-react-native';

import type { Video } from '../types/video.types';

// ======================================================
// TYPES
// ======================================================

interface VideoMetadataProps {
  video: Video;
  showTitle?: boolean;
  showDescription?: boolean;
  showTechnicalInfo?: boolean;
  showSyncStatus?: boolean;
  compact?: boolean;
  style?: ViewStyle;
}

// ======================================================
// CONSTANTS
// ======================================================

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

// ======================================================
// HELPERS
// ======================================================

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return '00:00';
  }

  const totalSeconds = Math.floor(seconds);

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const remainingSeconds = totalSeconds % 60;

  const formattedMinutes = String(minutes).padStart(2, '0');
  const formattedSeconds = String(remainingSeconds).padStart(2, '0');

  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${formattedMinutes}:${formattedSeconds}`;
  }

  return `${formattedMinutes}:${formattedSeconds}`;
}

function formatFileSize(bytes?: number): string {
  if (
    bytes === undefined ||
    !Number.isFinite(bytes) ||
    bytes < 0
  ) {
    return 'No disponible';
  }

  if (bytes === 0) {
    return '0 Bytes';
  }

  const units = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  );

  const value = bytes / Math.pow(1024, index);

  return `${value.toFixed(index >= 2 ? 2 : 1)} ${units[index]}`;
}

function formatDate(date?: string): string {
  if (!date) return 'No disponible';

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return 'Fecha no disponible';
  }

  return parsedDate.toLocaleDateString('es-MX', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

function formatDateTime(date?: string): string {
  if (!date) return 'No disponible';

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return 'Fecha no disponible';
  }

  return parsedDate.toLocaleString('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatFormat(format?: string): string {
  if (!format) return 'Desconocido';

  return format.toUpperCase().replace('.', '');
}

function formatResolution(
  width?: number,
  height?: number,
): string {
  if (!width || !height) {
    return 'No disponible';
  }

  return `${width} × ${height}`;
}

function getResolutionLabel(
  width?: number,
  height?: number,
): string {
  if (!width || !height) return 'Desconocida';

  const maxDimension = Math.max(width, height);

  if (maxDimension >= 3840) return '4K Ultra HD';
  if (maxDimension >= 2560) return '2K / QHD';
  if (maxDimension >= 1920) return 'Full HD';
  if (maxDimension >= 1280) return 'HD';

  return 'Resolución estándar';
}

function getStatusLabel(status: Video['status']): string {
  const labels: Record<Video['status'], string> = {
    recording: 'Grabando',
    processing: 'Procesando',
    ready: 'Disponible',
    editing: 'En edición',
    exporting: 'Exportando',
    uploading: 'Subiendo',
    uploaded: 'Subido',
    failed: 'Error',
  };

  return labels[status] ?? 'Desconocido';
}

function getStatusColor(
  status: Video['status'],
): string {
  const colors: Record<Video['status'], string> = {
    recording: COLORS.error,
    processing: COLORS.warning,
    ready: COLORS.success,
    editing: COLORS.primaryDark,
    exporting: COLORS.warning,
    uploading: COLORS.warning,
    uploaded: COLORS.success,
    failed: COLORS.error,
  };

  return colors[status] ?? COLORS.muted;
}

function getSyncLabel(syncStatus: Video['syncStatus']): string {
  const labels: Record<string, string> = {
    synced: 'Sincronizado',
    pending: 'Pendiente',
    syncing: 'Sincronizando',
    failed: 'Error de sincronización',
    offline: 'Disponible sin conexión',
  };

  return labels[String(syncStatus)] ?? 'Estado desconocido';
}

function getSyncColor(syncStatus: Video['syncStatus']): string {
  const colors: Record<string, string> = {
    synced: COLORS.success,
    pending: COLORS.warning,
    syncing: COLORS.warning,
    failed: COLORS.error,
    offline: COLORS.secondary,
  };

  return colors[String(syncStatus)] ?? COLORS.muted;
}

// ======================================================
// SUBCOMPONENTS
// ======================================================

interface MetadataItemProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  compact?: boolean;
}

function MetadataItem({
  icon,
  label,
  value,
  compact = false,
}: MetadataItemProps) {
  return (
    <View
      style={[
        styles.metadataItem,
        compact && styles.metadataItemCompact,
      ]}
    >
      <View style={styles.metadataIcon}>
        {icon}
      </View>

      <View style={styles.metadataContent}>
        <Text style={styles.metadataLabel}>
          {label}
        </Text>

        <Text
          style={styles.metadataValue}
          numberOfLines={2}
        >
          {value}
        </Text>
      </View>
    </View>
  );
}

interface StatusBadgeProps {
  label: string;
  color: string;
}

function StatusBadge({
  label,
  color,
}: StatusBadgeProps) {
  return (
    <View
      style={[
        styles.statusBadge,
        {
          backgroundColor: `${color}18`,
          borderColor: `${color}40`,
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
        {label}
      </Text>
    </View>
  );
}

// ======================================================
// COMPONENT
// ======================================================

function VideoMetadata({
  video,
  showTitle = true,
  showDescription = true,
  showTechnicalInfo = true,
  showSyncStatus = true,
  compact = false,
  style,
}: VideoMetadataProps) {
  const metadata = video.metadata;

  const resolution = useMemo(
    () =>
      formatResolution(
        metadata?.dimensions?.width,
        metadata?.dimensions?.height,
      ),
    [
      metadata?.dimensions?.width,
      metadata?.dimensions?.height,
    ],
  );

  const resolutionLabel = useMemo(
    () =>
      getResolutionLabel(
        metadata?.dimensions?.width,
        metadata?.dimensions?.height,
      ),
    [
      metadata?.dimensions?.width,
      metadata?.dimensions?.height,
    ],
  );

  const statusColor = getStatusColor(video.status);
  const syncColor = getSyncColor(video.syncStatus);

  return (
    <View
      style={[
        styles.container,
        compact && styles.containerCompact,
        style,
      ]}
    >
      {/* HEADER */}

      {showTitle && (
        <View style={styles.header}>
          <View style={styles.headerIcon}>
            <FileVideo
              size={20}
              color={COLORS.text}
            />
          </View>

          <View style={styles.headerContent}>
            <Text
              style={styles.title}
              numberOfLines={2}
            >
              {video.title || 'Video sin título'}
            </Text>

            <Text style={styles.subtitle}>
              Información del video
            </Text>
          </View>
        </View>
      )}

      {/* DESCRIPTION */}

      {showDescription && video.description ? (
        <Text style={styles.description}>
          {video.description}
        </Text>
      ) : null}

      {/* STATUS */}

      <View style={styles.statusContainer}>
        <StatusBadge
          label={getStatusLabel(video.status)}
          color={statusColor}
        />

        {showSyncStatus && (
          <StatusBadge
            label={getSyncLabel(video.syncStatus)}
            color={syncColor}
          />
        )}
      </View>

      {/* BASIC INFORMATION */}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          INFORMACIÓN GENERAL
        </Text>

        <View style={styles.metadataGrid}>
          <MetadataItem
            icon={
              <Clock3
                size={17}
                color={COLORS.secondary}
              />
            }
            label="Duración"
            value={formatDuration(metadata?.duration ?? 0)}
            compact={compact}
          />

          <MetadataItem
            icon={
              <HardDrive
                size={17}
                color={COLORS.secondary}
              />
            }
            label="Tamaño"
            value={formatFileSize(metadata?.size)}
            compact={compact}
          />

          <MetadataItem
            icon={
              <CalendarDays
                size={17}
                color={COLORS.secondary}
              />
            }
            label="Fecha de creación"
            value={formatDate(video.createdAt)}
            compact={compact}
          />

          <MetadataItem
            icon={
              <Tag
                size={17}
                color={COLORS.secondary}
              />
            }
            label="Formato"
            value={formatFormat(metadata?.format)}
            compact={compact}
          />
        </View>
      </View>

      {/* TECHNICAL INFORMATION */}

      {showTechnicalInfo && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            INFORMACIÓN TÉCNICA
          </Text>

          <View style={styles.metadataGrid}>
            <MetadataItem
              icon={
                <Monitor
                  size={17}
                  color={COLORS.secondary}
                />
              }
              label="Resolución"
              value={resolution}
              compact={compact}
            />

            <MetadataItem
              icon={
                <FileVideo
                  size={17}
                  color={COLORS.secondary}
                />
              }
              label="Calidad"
              value={resolutionLabel}
              compact={compact}
            />

            <MetadataItem
              icon={
                <Smartphone
                  size={17}
                  color={COLORS.secondary}
                />
              }
              label="Orientación"
              value={
                metadata?.orientation === 'landscape'
                  ? 'Horizontal'
                  : metadata?.orientation === 'portrait'
                    ? 'Vertical'
                    : 'No disponible'
              }
              compact={compact}
            />

            <MetadataItem
              icon={
                <Camera
                  size={17}
                  color={COLORS.secondary}
                />
              }
              label="Cámara"
              value={
                video.camera?.facing === 'front'
                  ? 'Frontal'
                  : video.camera?.facing === 'back'
                    ? 'Trasera'
                    : 'No disponible'
              }
              compact={compact}
            />
          </View>
        </View>
      )}

      {/* RECORDING INFORMATION */}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          DETALLES DE GRABACIÓN
        </Text>

        <View style={styles.detailsList}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>
              Fecha y hora
            </Text>

            <Text style={styles.detailValue}>
              {formatDateTime(
                video.recordedAt || video.createdAt,
              )}
            </Text>
          </View>

          {video.eventId ? (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>
                Evento
              </Text>

              <Text
                style={styles.detailValue}
                numberOfLines={1}
              >
                {video.eventId}
              </Text>
            </View>
          ) : null}

          {video.albumId ? (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>
                Álbum
              </Text>

              <Text
                style={styles.detailValue}
                numberOfLines={1}
              >
                {video.albumId}
              </Text>
            </View>
          ) : null}

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>
              Favorito
            </Text>

            <Text style={styles.detailValue}>
              {video.isFavorite ? 'Sí' : 'No'}
            </Text>
          </View>
        </View>
      </View>

      {/* TAGS */}

      {video.tags && video.tags.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            ETIQUETAS
          </Text>

          <View style={styles.tagsContainer}>
            {video.tags.map((tag, index) => (
              <View
                key={`${tag}-${index}`}
                style={styles.tag}
              >
                <Text style={styles.tagText}>
                  #{tag}
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* CLOUD INFORMATION */}

      {video.cloudUri ? (
        <View style={styles.cloudContainer}>
          <Cloud
            size={18}
            color={COLORS.success}
          />

          <View style={styles.cloudContent}>
            <Text style={styles.cloudTitle}>
              Archivo en la nube
            </Text>

            <Text
              style={styles.cloudSubtitle}
              numberOfLines={1}
            >
              Video con ubicación remota disponible
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

// ======================================================
// STYLES
// ======================================================

const styles = StyleSheet.create({
  container: {
    width: '100%',
    padding: 18,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 20,
  },

  containerCompact: {
    padding: 12,
    gap: 14,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  headerIcon: {
    width: 42,
    height: 42,
    borderRadius: 9,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },

  headerContent: {
    flex: 1,
    gap: 3,
  },

  title: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
  },

  subtitle: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: '500',
  },

  description: {
    color: COLORS.secondary,
    fontSize: 13,
    lineHeight: 20,
  },

  statusContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 7,
    borderWidth: 1,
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

  section: {
    gap: 12,
  },

  sectionTitle: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
  },

  metadataGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },

  metadataItem: {
    width: '48%',
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    padding: 10,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  metadataItemCompact: {
    minHeight: 58,
    padding: 8,
  },

  metadataIcon: {
    width: 30,
    height: 30,
    borderRadius: 7,
    backgroundColor: COLORS.elevated,
    justifyContent: 'center',
    alignItems: 'center',
  },

  metadataContent: {
    flex: 1,
    gap: 4,
  },

  metadataLabel: {
    color: COLORS.muted,
    fontSize: 9,
    fontWeight: '600',
  },

  metadataValue: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '800',
  },

  detailsList: {
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 9,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    minHeight: 40,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },

  detailLabel: {
    flex: 1,
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '500',
  },

  detailValue: {
    flex: 1,
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'right',
  },

  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },

  tag: {
    backgroundColor: `${COLORS.primary}35`,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },

  tagText: {
    color: COLORS.text,
    fontSize: 10,
    fontWeight: '700',
  },

  cloudContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    backgroundColor: '#269B5D12',
    borderWidth: 1,
    borderColor: '#269B5D35',
    borderRadius: 9,
  },

  cloudContent: {
    flex: 1,
    gap: 3,
  },

  cloudTitle: {
    color: COLORS.success,
    fontSize: 11,
    fontWeight: '800',
  },

  cloudSubtitle: {
    color: COLORS.secondary,
    fontSize: 10,
  },
});

export default memo(VideoMetadata);
