
import { useCallback, useMemo } from 'react';

import {
    ActivityIndicator,
    Image,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    View,
    type StyleProp,
    type ViewStyle
} from 'react-native';

import {
    ArrowLeft,
    CalendarDays,
    Check,
    CheckCircle2,
    Cloud,
    CloudUpload,
    Download,
    Edit3,
    ExternalLink,
    Eye,
    FolderOpen,
    Image as ImageIcon,
    Lock,
    Plus,
    QrCode,
    RefreshCw,
    Share2,
    ShieldCheck,
    Smartphone,
    Upload,
    Users,
    Video
} from 'lucide-react-native';

import { useAlbum } from '../hooks/useAlbum';

import AlbumVideoList from '../components/AlbumVideoList';

import type {
    Album,
    AlbumSyncStatus,
} from '../types/album.types';

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface AlbumDetailsScreenProps {
  albumId: string;

  onBack?: () => void;
  onEdit?: (album: Album) => void;
  onShare?: (album: Album) => void;
  onQRPress?: (album: Album) => void;
  onPublish?: (album: Album) => void;
  onUnpublish?: (album: Album) => void;

  onAddVideos?: (album: Album) => void;
  onVideoPress?: (videoId: string) => void;
  onRemoveVideo?: (videoId: string) => void;
  onMoveVideoUp?: (videoId: string) => void;
  onMoveVideoDown?: (videoId: string) => void;

  onRetry?: () => void;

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
// Helpers
// -----------------------------------------------------------------------------

function formatDate(value?: string): string {
  if (!value) {
    return 'Sin fecha';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Fecha no disponible';
  }

  return date.toLocaleDateString('es-MX', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return '0 min';
  }

  const totalMinutes = Math.floor(seconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours > 0) {
    return `${hours} h ${minutes} min`;
  }

  return `${totalMinutes} min`;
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

function getStatusLabel(status: Album['status']): string {
  const labels: Record<Album['status'], string> = {
    draft: 'Borrador',
    ready: 'Listo',
    published: 'Publicado',
    archived: 'Archivado',
  };

  return labels[status];
}

function getSyncLabel(status: AlbumSyncStatus): string {
  const labels: Record<AlbumSyncStatus, string> = {
    local: 'Solo en dispositivo',
    pending: 'Pendiente de sincronización',
    syncing: 'Sincronizando',
    synced: 'Sincronizado',
    failed: 'Error de sincronización',
  };

  return labels[status];
}

function getStorageLabel(provider: Album['storage']['provider']): string {
  return provider === 'google-drive'
    ? 'Google Drive'
    : 'Almacenamiento local';
}

function getStatusColor(status: Album['status']): string {
  const colors: Record<Album['status'], string> = {
    draft: COLORS.purple,
    ready: COLORS.cyan,
    published: COLORS.success,
    archived: COLORS.muted,
  };

  return colors[status];
}

// -----------------------------------------------------------------------------
// Small components
// -----------------------------------------------------------------------------

interface SectionTitleProps {
  title: string;
  description?: string;
  action?: string;
  onAction?: () => void;
}

function SectionTitle({
  title,
  description,
  action,
  onAction,
}: SectionTitleProps) {
  return (
    <View style={styles.sectionHeading}>
      <View style={styles.sectionHeadingContent}>
        <Text style={styles.sectionTitle}>
          {title}
        </Text>

        {description && (
          <Text style={styles.sectionDescription}>
            {description}
          </Text>
        )}
      </View>

      {action && onAction && (
        <Pressable
          onPress={onAction}
          style={styles.sectionAction}
        >
          <Text style={styles.sectionActionText}>
            {action}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

// -----------------------------------------------------------------------------
// Status badge
// -----------------------------------------------------------------------------

interface AlbumStatusBadgeProps {
  status: Album['status'];
}

function AlbumStatusBadge({
  status,
}: AlbumStatusBadgeProps) {
  const color = getStatusColor(status);

  return (
    <View
      style={[
        styles.statusBadge,
        { backgroundColor: `${color}20` },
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
          styles.statusBadgeText,
          { color },
        ]}
      >
        {getStatusLabel(status)}
      </Text>
    </View>
  );
}

// -----------------------------------------------------------------------------
// Statistic
// -----------------------------------------------------------------------------

interface DetailStatisticProps {
  label: string;
  value: string | number;
  icon: React.ComponentType<{
    size?: number;
    color?: string;
    strokeWidth?: number;
  }>;
  background: string;
}

function DetailStatistic({
  label,
  value,
  icon: Icon,
  background,
}: DetailStatisticProps) {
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

      <Text style={styles.statisticValue}>
        {value}
      </Text>

      <Text style={styles.statisticLabel}>
        {label}
      </Text>
    </View>
  );
}

// -----------------------------------------------------------------------------
// Information row
// -----------------------------------------------------------------------------

interface InformationRowProps {
  label: string;
  value: string;
  icon: React.ComponentType<{
    size?: number;
    color?: string;
    strokeWidth?: number;
  }>;
}

function InformationRow({
  label,
  value,
  icon: Icon,
}: InformationRowProps) {
  return (
    <View style={styles.informationRow}>
      <View style={styles.informationIcon}>
        <Icon
          size={16}
          color={COLORS.secondary}
        />
      </View>

      <View style={styles.informationContent}>
        <Text style={styles.informationLabel}>
          {label}
        </Text>

        <Text style={styles.informationValue}>
          {value}
        </Text>
      </View>
    </View>
  );
}

// -----------------------------------------------------------------------------
// Permission row
// -----------------------------------------------------------------------------

interface PermissionRowProps {
  title: string;
  description: string;
  enabled: boolean;
  icon: React.ComponentType<{
    size?: number;
    color?: string;
    strokeWidth?: number;
  }>;
}

function PermissionRow({
  title,
  description,
  enabled,
  icon: Icon,
}: PermissionRowProps) {
  return (
    <View style={styles.permissionRow}>
      <View style={styles.permissionIcon}>
        <Icon
          size={17}
          color={COLORS.secondary}
        />
      </View>

      <View style={styles.permissionContent}>
        <Text style={styles.permissionTitle}>
          {title}
        </Text>

        <Text style={styles.permissionDescription}>
          {description}
        </Text>
      </View>

      <View
        style={[
          styles.permissionStatus,
          enabled
            ? styles.permissionEnabled
            : styles.permissionDisabled,
        ]}
      >
        {enabled ? (
          <Check
            size={13}
            color={COLORS.success}
          />
        ) : (
          <Lock
            size={12}
            color={COLORS.muted}
          />
        )}
      </View>
    </View>
  );
}

// -----------------------------------------------------------------------------
// Main component
// -----------------------------------------------------------------------------

function AlbumDetailsScreenComponent({
  albumId,

  onBack,
  onEdit,
  onShare,
  onQRPress,
  onPublish,
  onUnpublish,

  onAddVideos,
  onVideoPress,
  onRemoveVideo,
  onMoveVideoUp,
  onMoveVideoDown,

  onRetry,

  style,
  testID,
}: AlbumDetailsScreenProps) {
  const {
    album,
    videos,
    loading,
    refreshing,
    error,
    refresh,
  } = useAlbum({
    albumId,
    autoLoad: true,
  });

  // ---------------------------------------------------------------------------
  // Data
  // ---------------------------------------------------------------------------

  const statistics = album?.statistics;

  const totalVideos = statistics?.totalVideos ?? videos.length;

  const availableVideos =
    statistics?.availableVideos ?? 0;

  const totalDuration =
    statistics?.totalDuration ?? 0;

  const totalSize =
    statistics?.totalSize ?? 0;

  const isPublished = album?.status === 'published';

  const isGoogleDrive =
    album?.storage.provider === 'google-drive';

  const qrCode = album?.qrCode;

  const qrIsAvailable =
    qrCode !== undefined &&
    qrCode.status !== 'not-generated' &&
    qrCode.status !== 'revoked';

  const qrStatusLabel = useMemo(() => {
    if (!qrCode) {
      return 'No generado';
    }

    const labels: Record<
      typeof qrCode.status,
      string
    > = {
      'not-generated': 'No generado',
      generated: 'Generado',
      ready: 'Disponible',
      expired: 'Expirado',
      revoked: 'Revocado',
    };

    return labels[qrCode.status];
  }, [qrCode]);

  // ---------------------------------------------------------------------------
  // Actions
  // ---------------------------------------------------------------------------

  const handleRefresh = useCallback(() => {
    refresh();
  }, [refresh]);

  const handleRetry = useCallback(() => {
    if (onRetry) {
      onRetry();
      return;
    }

    refresh();
  }, [onRetry, refresh]);

  const handleAddVideos = useCallback(() => {
    if (album) {
      onAddVideos?.(album);
    }
  }, [album, onAddVideos]);

  const handleEdit = useCallback(() => {
    if (album) {
      onEdit?.(album);
    }
  }, [album, onEdit]);

  const handleShare = useCallback(() => {
    if (album) {
      onShare?.(album);
    }
  }, [album, onShare]);

  const handleQR = useCallback(() => {
    if (album) {
      onQRPress?.(album);
    }
  }, [album, onQRPress]);

  const handlePublish = useCallback(() => {
    if (album) {
      if (isPublished) {
        onUnpublish?.(album);
      } else {
        onPublish?.(album);
      }
    }
  }, [
    album,
    isPublished,
    onPublish,
    onUnpublish,
  ]);

  // ---------------------------------------------------------------------------
  // Loading
  // ---------------------------------------------------------------------------

  if (loading && !album) {
    return (
      <View style={[styles.loadingScreen, style]}>
        <ActivityIndicator
          size="large"
          color={COLORS.primaryDark}
        />

        <Text style={styles.loadingText}>
          Cargando álbum...
        </Text>
      </View>
    );
  }

  // ---------------------------------------------------------------------------
  // Error
  // ---------------------------------------------------------------------------

  if (!album) {
    return (
      <View
        testID={testID}
        style={[styles.errorScreen, style]}
      >
        <View style={styles.errorIcon}>
          <ImageIcon
            size={32}
            color={COLORS.error}
          />
        </View>

        <Text style={styles.errorTitle}>
          No se pudo abrir el álbum
        </Text>

        <Text style={styles.errorDescription}>
          {error || 'El álbum no existe o no está disponible.'}
        </Text>

        <Pressable
          onPress={handleRetry}
          style={styles.retryButton}
        >
          <RefreshCw
            size={15}
            color={COLORS.text}
          />

          <Text style={styles.retryButtonText}>
            Intentar nuevamente
          </Text>
        </Pressable>

        {onBack && (
          <Pressable
            onPress={onBack}
            style={styles.backButtonSecondary}
          >
            <ArrowLeft
              size={15}
              color={COLORS.secondary}
            />

            <Text style={styles.backButtonSecondaryText}>
              Volver
            </Text>
          </Pressable>
        )}
      </View>
    );
  }

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <View
      testID={testID}
      style={[styles.container, style]}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={COLORS.primaryDark}
            colors={[COLORS.primaryDark]}
          />
        }
        contentContainerStyle={styles.scrollContent}
      >
        {/* Top navigation */}

        <View style={styles.navigation}>
          <Pressable
            onPress={onBack}
            style={styles.backButton}
            accessibilityRole="button"
            accessibilityLabel="Volver"
          >
            <ArrowLeft
              size={19}
              color={COLORS.text}
            />
          </Pressable>

          <View style={styles.navigationTitleContainer}>
            <Text style={styles.navigationEyebrow}>
              BOOTH360 / ÁLBUM
            </Text>

            <Text
              style={styles.navigationTitle}
              numberOfLines={1}
            >
              {album.name}
            </Text>
          </View>

          <Pressable
            onPress={handleEdit}
            disabled={!onEdit}
            style={styles.navigationAction}
            accessibilityRole="button"
            accessibilityLabel="Editar álbum"
          >
            <Edit3
              size={17}
              color={COLORS.text}
            />
          </Pressable>
        </View>

        {/* Cover */}

        <View style={styles.coverContainer}>
          {album.coverImageUri ? (
            <Image
              source={{ uri: album.coverImageUri }}
              style={styles.coverImage}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.coverPlaceholder}>
              <ImageIcon
                size={48}
                color={COLORS.text}
                strokeWidth={1.5}
              />

              <Text style={styles.coverPlaceholderText}>
                BOOTH360
              </Text>
            </View>
          )}

          <View style={styles.coverOverlay}>
            <AlbumStatusBadge status={album.status} />

            <View style={styles.coverActions}>
              <Pressable
                onPress={handleShare}
                disabled={!onShare}
                style={styles.coverActionButton}
                accessibilityRole="button"
                accessibilityLabel="Compartir álbum"
              >
                <Share2
                  size={17}
                  color={COLORS.text}
                />
              </Pressable>

              <Pressable
                onPress={handleQR}
                disabled={!onQRPress}
                style={styles.coverActionButton}
                accessibilityRole="button"
                accessibilityLabel="Ver código QR"
              >
                <QrCode
                  size={18}
                  color={COLORS.text}
                />
              </Pressable>
            </View>
          </View>
        </View>

        {/* Album information */}

        <View style={styles.albumInformation}>
          <View style={styles.albumTitleRow}>
            <View style={styles.albumTitleContent}>
              <Text style={styles.albumName}>
                {album.name}
              </Text>

              <Text style={styles.albumSlug}>
                /{album.slug}
              </Text>
            </View>

            <AlbumStatusBadge status={album.status} />
          </View>

          {album.description && (
            <Text style={styles.albumDescription}>
              {album.description}
            </Text>
          )}

          <View style={styles.albumDate}>
            <CalendarDays
              size={14}
              color={COLORS.muted}
            />

            <Text style={styles.albumDateText}>
              Creado el {formatDate(album.createdAt)}
            </Text>
          </View>

          {album.tags.length > 0 && (
            <View style={styles.tagsContainer}>
              {album.tags.map((tag, index) => (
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
          )}
        </View>

        {/* Main actions */}

        <View style={styles.mainActions}>
          <Pressable
            onPress={handleAddVideos}
            disabled={!onAddVideos}
            style={styles.primaryAction}
            accessibilityRole="button"
          >
            <Plus
              size={17}
              color={COLORS.text}
              strokeWidth={2.5}
            />

            <Text style={styles.primaryActionText}>
              Agregar videos
            </Text>
          </Pressable>

          <Pressable
            onPress={handlePublish}
            disabled={
              isPublished
                ? !onUnpublish
                : !onPublish
            }
            style={[
              styles.secondaryAction,
              isPublished && styles.unpublishAction,
            ]}
            accessibilityRole="button"
          >
            {isPublished ? (
              <Eye
                size={16}
                color={COLORS.text}
              />
            ) : (
              <Upload
                size={16}
                color={COLORS.text}
              />
            )}

            <Text style={styles.secondaryActionText}>
              {isPublished ? 'Despublicar' : 'Publicar'}
            </Text>
          </Pressable>
        </View>

        {/* Statistics */}

        <View style={styles.section}>
          <SectionTitle
            title="Resumen del álbum"
            description="Estadísticas de tus videos."
          />

          <View style={styles.statisticsGrid}>
            <DetailStatistic
              label="Videos"
              value={totalVideos}
              icon={Video}
              background={COLORS.primary}
            />

            <DetailStatistic
              label="Disponibles"
              value={availableVideos}
              icon={CheckCircle2}
              background="#DDF3D0"
            />

            <DetailStatistic
              label="Duración"
              value={formatDuration(totalDuration)}
              icon={CalendarDays}
              background="#E7DFFF"
            />

            <DetailStatistic
              label="Almacenamiento"
              value={formatFileSize(totalSize)}
              icon={FolderOpen}
              background="#DDF3F8"
            />
          </View>
        </View>

        {/* Videos */}

        <View style={styles.section}>
          <AlbumVideoList
            videos={videos}
            loading={loading}
            onVideoPress={(video) => {
              onVideoPress?.(video.videoId);
            }}
            onPlayPress={(video) => {
              onVideoPress?.(video.videoId);
            }}
            onRemoveVideo={
              onRemoveVideo
                ? (video) => onRemoveVideo(video.videoId)
                : undefined
            }
            onMoveUp={
              onMoveVideoUp
                ? (video) => onMoveVideoUp(video.videoId)
                : undefined
            }
            onMoveDown={
              onMoveVideoDown
                ? (video) => onMoveVideoDown(video.videoId)
                : undefined
            }
            onAddVideo={handleAddVideos}
            showHeader
            showPosition
            showStatus
            showSize
            showActions
          />
        </View>

        {/* QR section */}

        <View style={styles.section}>
          <SectionTitle
            title="Código QR"
            description="Comparte este álbum con tus invitados."
          />

          <View style={styles.qrCard}>
            <View style={styles.qrIconContainer}>
              {qrCode?.imageUri ? (
                <Image
                  source={{ uri: qrCode.imageUri }}
                  style={styles.qrImage}
                  resizeMode="contain"
                />
              ) : (
                <QrCode
                  size={39}
                  color={COLORS.text}
                  strokeWidth={1.5}
                />
              )}
            </View>

            <View style={styles.qrContent}>
              <Text style={styles.qrTitle}>
                {qrIsAvailable
                  ? 'Código QR generado'
                  : 'Todavía no hay un código QR'}
              </Text>

              <Text style={styles.qrDescription}>
                Estado: {qrStatusLabel}
              </Text>

              {qrCode?.generatedAt && (
                <Text style={styles.qrDate}>
                  Generado el {formatDate(qrCode.generatedAt)}
                </Text>
              )}
            </View>

            <Pressable
              onPress={handleQR}
              disabled={!onQRPress}
              style={styles.qrAction}
              accessibilityRole="button"
            >
              <ExternalLink
                size={16}
                color={COLORS.text}
              />
            </Pressable>
          </View>

          {qrCode?.generatedOffline && (
            <View style={styles.offlineNotice}>
              <Smartphone
                size={14}
                color={COLORS.secondary}
              />

              <Text style={styles.offlineNoticeText}>
                Este código se generó sin conexión a internet.
              </Text>
            </View>
          )}
        </View>

        {/* Guest permissions */}

        <View style={styles.section}>
          <SectionTitle
            title="Acceso de invitados"
            description="Permisos configurados para este álbum."
          />

          <View style={styles.permissionsCard}>
            <PermissionRow
              title="Acceso de invitados"
              description="Permite que otras personas consulten el álbum."
              enabled={album.allowGuestAccess}
              icon={Users}
            />

            <View style={styles.permissionDivider} />

            <PermissionRow
              title="Descargar videos"
              description="Permite descargar los videos del álbum."
              enabled={album.allowDownloads}
              icon={Download}
            />

            <View style={styles.permissionDivider} />

            <PermissionRow
              title="Visibilidad"
              description={
                album.visibility === 'public'
                  ? 'Álbum público'
                  : album.visibility === 'shared'
                    ? 'Acceso mediante enlace compartido'
                    : 'Álbum privado'
              }
              enabled={album.visibility !== 'private'}
              icon={ShieldCheck}
            />
          </View>

          {album.accessExpiresAt && (
            <View style={styles.expirationNotice}>
              <CalendarDays
                size={14}
                color={COLORS.warning}
              />

              <Text style={styles.expirationText}>
                Acceso hasta el {formatDate(album.accessExpiresAt)}
              </Text>
            </View>
          )}
        </View>

        {/* Storage and synchronization */}

        <View style={styles.section}>
          <SectionTitle
            title="Almacenamiento"
            description="Ubicación de los archivos del álbum."
          />

          <View style={styles.storageCard}>
            <View style={styles.storageHeader}>
              <View style={styles.storageIcon}>
                {isGoogleDrive ? (
                  <Cloud
                    size={21}
                    color={COLORS.text}
                  />
                ) : (
                  <Smartphone
                    size={21}
                    color={COLORS.text}
                  />
                )}
              </View>

              <View style={styles.storageContent}>
                <Text style={styles.storageTitle}>
                  {getStorageLabel(album.storage.provider)}
                </Text>

                <Text style={styles.storageDescription}>
                  {isGoogleDrive
                    ? album.storage.googleDriveAccount?.email ??
                      'Cuenta de Google Drive configurada'
                    : 'Archivos guardados en el dispositivo'}
                </Text>
              </View>
            </View>

            <View style={styles.storageDivider} />

            <InformationRow
              label="Sincronización"
              value={getSyncLabel(album.syncStatus)}
              icon={CloudUpload}
            />

            <InformationRow
              label="Sincronización automática"
              value={
                album.storage.autoSync
                  ? 'Activada'
                  : 'Desactivada'
              }
              icon={RefreshCw}
            />

            {album.storage.lastSyncedAt && (
              <InformationRow
                label="Última sincronización"
                value={formatDate(album.storage.lastSyncedAt)}
                icon={CalendarDays}
              />
            )}

            {album.syncError && (
              <View style={styles.syncError}>
                <Text style={styles.syncErrorText}>
                  {album.syncError}
                </Text>
              </View>
            )}

            {album.storage.remoteFolderUri && (
              <Text style={styles.remoteFolderText}>
                Carpeta remota configurada
              </Text>
            )}
          </View>
        </View>

        {/* Album metadata */}

        <View style={styles.section}>
          <SectionTitle
            title="Información adicional"
            description="Datos internos del álbum."
          />

          <View style={styles.metadataCard}>
            <InformationRow
              label="Identificador"
              value={album.id}
              icon={FolderOpen}
            />

            <InformationRow
              label="Fecha de creación"
              value={formatDate(album.createdAt)}
              icon={CalendarDays}
            />

            <InformationRow
              label="Última modificación"
              value={formatDate(album.updatedAt)}
              icon={Edit3}
            />

            {album.publishedAt && (
              <InformationRow
                label="Fecha de publicación"
                value={formatDate(album.publishedAt)}
                icon={CheckCircle2}
              />
            )}
          </View>
        </View>

        {/* Bottom actions */}

        <View style={styles.bottomActions}>
          <Pressable
            onPress={handleShare}
            disabled={!onShare}
            style={styles.bottomShareButton}
          >
            <Share2
              size={17}
              color={COLORS.text}
            />

            <Text style={styles.bottomShareText}>
              Compartir álbum
            </Text>
          </Pressable>

          <Pressable
            onPress={handleEdit}
            disabled={!onEdit}
            style={styles.bottomEditButton}
          >
            <Edit3
              size={17}
              color={COLORS.text}
            />

            <Text style={styles.bottomEditText}>
              Editar álbum
            </Text>
          </Pressable>
        </View>

        <Text style={styles.footerText}>
          BOOTH360 · 360° Event Video Experience
        </Text>
      </ScrollView>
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

  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 35,
  },

  // Loading

  loadingScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
    gap: 12,
  },

  loadingText: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '700',
  },

  // Error

  errorScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
    padding: 25,
    gap: 12,
  },

  errorIcon: {
    width: 65,
    height: 65,
    borderRadius: 8,
    backgroundColor: '#FFE7EA',
    alignItems: 'center',
    justifyContent: 'center',
  },

  errorTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '900',
    textAlign: 'center',
  },

  errorDescription: {
    color: COLORS.secondary,
    fontSize: 11,
    lineHeight: 17,
    textAlign: 'center',
  },

  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    borderWidth: 1,
    borderColor: COLORS.primaryDark,
    borderRadius: 5,
    paddingHorizontal: 16,
    paddingVertical: 11,
    marginTop: 5,
  },

  retryButtonText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '900',
  },

  backButtonSecondary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    padding: 10,
  },

  backButtonSecondaryText: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '700',
  },

  // Navigation

  navigation: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    marginBottom: 17,
  },

  backButton: {
    width: 39,
    height: 39,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 5,
  },

  navigationTitleContainer: {
    flex: 1,
    gap: 3,
  },

  navigationEyebrow: {
    color: COLORS.muted,
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 1.2,
  },

  navigationTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '900',
  },

  navigationAction: {
    width: 39,
    height: 39,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderWidth: 1,
    borderColor: COLORS.text,
    borderRadius: 5,
  },

  // Cover

  coverContainer: {
    height: 205,
    backgroundColor: COLORS.elevated,
    borderRadius: 7,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  coverImage: {
    width: '100%',
    height: '100%',
  },

  coverPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    gap: 8,
  },

  coverPlaceholderText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 2,
  },

  coverOverlay: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  coverActions: {
    flexDirection: 'row',
    gap: 7,
  },

  coverActionButton: {
    width: 35,
    height: 35,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.text,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Status

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 4,
  },

  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },

  statusBadgeText: {
    fontSize: 10,
    fontWeight: '900',
  },

  // Album information

  albumInformation: {
    paddingTop: 17,
    paddingBottom: 18,
    gap: 10,
  },

  albumTitleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },

  albumTitleContent: {
    flex: 1,
    gap: 4,
  },

  albumName: {
    color: COLORS.text,
    fontSize: 23,
    fontWeight: '900',
    letterSpacing: -0.6,
  },

  albumSlug: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: '600',
  },

  albumDescription: {
    color: COLORS.secondary,
    fontSize: 12,
    lineHeight: 18,
  },

  albumDate: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },

  albumDateText: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: '600',
  },

  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },

  tag: {
    backgroundColor: COLORS.elevated,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 4,
  },

  tagText: {
    color: COLORS.secondary,
    fontSize: 9,
    fontWeight: '800',
  },

  // Main actions

  mainActions: {
    flexDirection: 'row',
    gap: 9,
    marginBottom: 24,
  },

  primaryAction: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: COLORS.primary,
    borderWidth: 1,
    borderColor: COLORS.primaryDark,
    borderRadius: 5,
    paddingHorizontal: 9,
  },

  primaryActionText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '900',
  },

  secondaryAction: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 5,
    paddingHorizontal: 9,
  },

  unpublishAction: {
    backgroundColor: COLORS.elevated,
  },

  secondaryActionText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '800',
  },

  // Sections

  section: {
    marginBottom: 25,
  },

  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 13,
    gap: 10,
  },

  sectionHeadingContent: {
    flex: 1,
    gap: 4,
  },

  sectionTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '900',
  },

  sectionDescription: {
    color: COLORS.muted,
    fontSize: 10,
    lineHeight: 15,
  },

  sectionAction: {
    paddingVertical: 5,
  },

  sectionActionText: {
    color: COLORS.secondary,
    fontSize: 10,
    fontWeight: '800',
  },

  // Statistics

  statisticsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },

  statisticCard: {
    width: '48%',
    flexGrow: 1,
    minHeight: 104,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 6,
    padding: 11,
    gap: 5,
  },

  statisticIcon: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 5,
    marginBottom: 3,
  },

  statisticValue: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '900',
  },

  statisticLabel: {
    color: COLORS.muted,
    fontSize: 9,
    fontWeight: '700',
  },

  // QR

  qrCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 6,
    padding: 12,
    gap: 12,
  },

  qrIconContainer: {
    width: 64,
    height: 64,
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },

  qrImage: {
    width: '100%',
    height: '100%',
  },

  qrContent: {
    flex: 1,
    gap: 5,
  },

  qrTitle: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '900',
  },

  qrDescription: {
    color: COLORS.secondary,
    fontSize: 10,
  },

  qrDate: {
    color: COLORS.muted,
    fontSize: 9,
  },

  qrAction: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: 5,
  },

  offlineNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 9,
  },

  offlineNoticeText: {
    flex: 1,
    color: COLORS.muted,
    fontSize: 9,
  },

  // Permissions

  permissionsCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 6,
    paddingHorizontal: 12,
  },

  permissionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    gap: 10,
  },

  permissionIcon: {
    width: 32,
    height: 32,
    backgroundColor: COLORS.elevated,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },

  permissionContent: {
    flex: 1,
    gap: 3,
  },

  permissionTitle: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '900',
  },

  permissionDescription: {
    color: COLORS.muted,
    fontSize: 9,
    lineHeight: 14,
  },

  permissionStatus: {
    width: 25,
    height: 25,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },

  permissionEnabled: {
    backgroundColor: '#E5F5E9',
  },

  permissionDisabled: {
    backgroundColor: COLORS.elevated,
  },

  permissionDivider: {
    height: 1,
    backgroundColor: COLORS.border,
  },

  expirationNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 9,
  },

  expirationText: {
    color: COLORS.warning,
    fontSize: 10,
    fontWeight: '700',
  },

  // Storage

  storageCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 6,
    padding: 13,
    gap: 12,
  },

  storageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  storageIcon: {
    width: 40,
    height: 40,
    backgroundColor: COLORS.primary,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },

  storageContent: {
    flex: 1,
    gap: 4,
  },

  storageTitle: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '900',
  },

  storageDescription: {
    color: COLORS.muted,
    fontSize: 10,
  },

  storageDivider: {
    height: 1,
    backgroundColor: COLORS.border,
  },

  // Information

  informationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  informationIcon: {
    width: 28,
    height: 28,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },

  informationContent: {
    flex: 1,
    gap: 3,
  },

  informationLabel: {
    color: COLORS.muted,
    fontSize: 9,
    fontWeight: '700',
  },

  informationValue: {
    color: COLORS.text,
    fontSize: 10,
    fontWeight: '800',
  },

  metadataCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 6,
    padding: 13,
    gap: 13,
  },

  syncError: {
    backgroundColor: '#FFF0F1',
    borderRadius: 4,
    padding: 9,
  },

  syncErrorText: {
    color: COLORS.error,
    fontSize: 10,
    lineHeight: 15,
  },

  remoteFolderText: {
    color: COLORS.success,
    fontSize: 9,
    fontWeight: '700',
  },

  // Bottom actions

  bottomActions: {
    flexDirection: 'row',
    gap: 9,
    marginTop: 3,
  },

  bottomShareButton: {
    flex: 1,
    minHeight: 43,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: COLORS.primary,
    borderWidth: 1,
    borderColor: COLORS.primaryDark,
    borderRadius: 5,
  },

  bottomShareText: {
    color: COLORS.text,
    fontSize: 10,
    fontWeight: '900',
  },

  bottomEditButton: {
    flex: 1,
    minHeight: 43,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 5,
  },

  bottomEditText: {
    color: COLORS.text,
    fontSize: 10,
    fontWeight: '800',
  },

  footerText: {
    color: COLORS.muted,
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 1,
    textAlign: 'center',
    marginTop: 25,
  },
});

// -----------------------------------------------------------------------------
// Export
// -----------------------------------------------------------------------------

export const AlbumDetailsScreen = AlbumDetailsScreenComponent;

export default AlbumDetailsScreen;
