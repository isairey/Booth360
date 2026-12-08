
import {
    ArrowLeft,
    Check,
    Cloud,
    Heart,
    MoreVertical,
    Share2,
    Trash2,
    Video as VideoIcon
} from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    Share,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import VideoMetadata from '../components/VideoMetadata';
//import { VideoMetadata } from '../components/VideoMetadata';
import VideoPlayer from '../components/VideoPlayer';
import { useVideo } from '../hooks/useVideo';
import type { Video } from '../types/video.types';

interface VideoDetailsScreenProps {
  videoId: string;
  onBack?: () => void;
  onEdit?: (video: Video) => void;
  onShare?: (video: Video) => void;
  onDelete?: (video: Video) => void;
}

const COLORS: {
  background: string;
  surface: string;
  surfaceLight: string;
  elevated: string;
  primary: string;
  primaryDark: string;
  text: string;
  secondary: string;
  muted: string;
  border: string;
  success: string;
  warning: string;
  error: string;
} = {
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
function formatDate(value?: string): string {
  if (!value) return 'Fecha no disponible';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Fecha no disponible';
  }

  return date.toLocaleString('es-MX', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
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

function getStatusColor(status: Video['status']): string {
  if (status === 'ready' || status === 'uploaded') {
    return COLORS.success;
  }

  if (
    status === 'processing' ||
    status === 'editing' ||
    status === 'exporting' ||
    status === 'uploading'
  ) {
    return COLORS.warning;
  }

  if (status === 'failed') {
    return COLORS.error;
  }

  return COLORS.muted;
}

export function VideoDetailsScreen({
  videoId,
  onBack,
  onEdit,
  onShare,
  onDelete,
}: VideoDetailsScreenProps) {
  const {
    video,
    isLoading,
    isUpdating,
    isDeleting,
    error,
    isFavorite,
    isDeleted,
    toggleFavorite,
    deleteVideo,
    restoreVideo,
    loadVideo,
  } = useVideo({
    videoId,
    autoLoad: true,
  });

  const [showMoreActions, setShowMoreActions] = useState(false);
  const [isSharing, setIsSharing] = useState(false);

  useEffect(() => {
    loadVideo();
  }, [videoId, loadVideo]);

  const handleFavorite = useCallback(async () => {
    try {
      await toggleFavorite();
    } catch {
      Alert.alert(
        'No se pudo actualizar',
        'Ocurrió un error al cambiar el estado de favorito.',
      );
    }
  }, [toggleFavorite]);

  const handleShare = useCallback(async () => {
    if (!video || isSharing) return;

    try {
      setIsSharing(true);

      if (onShare) {
        onShare(video);
        return;
      }

      await Share.share({
        title: video.title,
        message: `Mira este video de Booth360: ${video.title}\n${video.uri}`,
        url: video.uri,
      });
    } catch {
      Alert.alert(
        'Error al compartir',
        'No fue posible compartir este video.',
      );
    } finally {
      setIsSharing(false);
    }
  }, [video, isSharing, onShare]);

  const handleDelete = useCallback(() => {
    if (!video) return;

    Alert.alert(
      'Eliminar video',
      `¿Estás seguro de que deseas eliminar "${video.title}"?`,
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteVideo();

              Alert.alert(
                'Video eliminado',
                'El video se movió a la papelera.',
                [
                  {
                    text: 'Aceptar',
                    onPress: () => {
                      onDelete?.(video);
                      onBack?.();
                    },
                  },
                ],
              );
            } catch {
              Alert.alert(
                'Error',
                'No se pudo eliminar el video.',
              );
            }
          },
        },
      ],
    );
  }, [video, deleteVideo, onDelete, onBack]);

  const handleRestore = useCallback(async () => {
    try {
      await restoreVideo();
      Alert.alert('Video restaurado', 'El video está disponible nuevamente.');
    } catch {
      Alert.alert('Error', 'No se pudo restaurar el video.');
    }
  }, [restoreVideo]);

  const handleEdit = useCallback(() => {
    if (!video) return;
    onEdit?.(video);
  }, [video, onEdit]);

  if (isLoading && !video) {
    return (
      <View style={styles.centered}>
        <StatusBar barStyle="dark-content" />
        <ActivityIndicator size="large" color={COLORS.primaryDark} />
        <Text style={styles.loadingText}>Cargando video...</Text>
      </View>
    );
  }

  if (!video) {
    return (
      <View style={styles.centered}>
       <StatusBar barStyle="dark-content" />

        <View style={styles.emptyIcon}>
          <VideoIcon size={34} color={COLORS.muted} />
        </View>

        <Text style={styles.emptyTitle}>Video no encontrado</Text>
        <Text style={styles.emptyDescription}>
          {error || 'Este video no está disponible o pudo haber sido eliminado.'}
        </Text>

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={onBack}
          activeOpacity={0.8}
        >
          <ArrowLeft size={18} color={COLORS.text} />
          <Text style={styles.primaryButtonText}>Volver a videos</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const statusColor = getStatusColor(video.status);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.headerButton}
          onPress={onBack}
          activeOpacity={0.7}
          accessibilityLabel="Volver"
        >
          <ArrowLeft size={22} color={COLORS.text} />
        </TouchableOpacity>

        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle}>Detalle del video</Text>
          <Text style={styles.headerSubtitle}>Booth360 · Biblioteca</Text>
        </View>

        <TouchableOpacity
          style={styles.headerButton}
          onPress={() => setShowMoreActions((previous) => !previous)}
          activeOpacity={0.7}
          accessibilityLabel="Más acciones"
        >
          <MoreVertical size={22} color={COLORS.text} />
        </TouchableOpacity>
      </View>

      {showMoreActions && (
        <View style={styles.moreActions}>
          <TouchableOpacity
            style={styles.moreActionItem}
            onPress={() => {
              setShowMoreActions(false);
              handleShare();
            }}
          >
            <Share2 size={17} color={COLORS.text} />
            <Text style={styles.moreActionText}>Compartir video</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.moreActionItem}
            onPress={() => {
              setShowMoreActions(false);
              handleDelete();
            }}
          >
            <Trash2 size={17} color={COLORS.error} />
            <Text style={[styles.moreActionText, { color: COLORS.error }]}>
              Eliminar video
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Video */}
        <View style={styles.playerContainer}>
          <VideoPlayer video={video} />
        </View>

        {/* Video information */}
        <View style={styles.titleSection}>
          <View style={styles.titleRow}>
            <View style={styles.titleContent}>
              <Text style={styles.videoTitle}>{video.title}</Text>

              <Text style={styles.videoDate}>
                {formatDate(video.createdAt)}
              </Text>
            </View>

            <TouchableOpacity
              style={[
                styles.favoriteButton,
                isFavorite && styles.favoriteButtonActive,
              ]}
              onPress={handleFavorite}
              disabled={isUpdating}
              activeOpacity={0.7}
              accessibilityLabel={
                isFavorite ? 'Quitar de favoritos' : 'Agregar a favoritos'
              }
            >
              <Heart
                size={21}
                color={isFavorite ? COLORS.error : COLORS.secondary}
                fill={isFavorite ? COLORS.error : 'transparent'}
              />
            </TouchableOpacity>
          </View>

          <View style={styles.statusRow}>
            <View
              style={[
                styles.statusDot,
                { backgroundColor: statusColor },
              ]}
            />
            <Text style={[styles.statusText, { color: statusColor }]}>
              {getStatusLabel(video.status)}
            </Text>

            {video.syncStatus === 'synced' && (
              <View style={styles.syncBadge}>
                <Cloud size={13} color={COLORS.success} />
                <Text style={styles.syncBadgeText}>Sincronizado</Text>
              </View>
            )}
          </View>

          {video.description ? (
            <Text style={styles.description}>{video.description}</Text>
          ) : null}
        </View>

        {/* Main actions */}
        <View style={styles.actionsSection}>
          <TouchableOpacity
            style={styles.primaryAction}
            onPress={handleEdit}
            activeOpacity={0.8}
            disabled={video.status === 'failed' || isDeleted}
          >
            <Text style={styles.primaryActionText}>Editar video</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryAction}
            onPress={handleShare}
            disabled={isSharing}
            activeOpacity={0.8}
          >
            {isSharing ? (
              <ActivityIndicator size="small" color={COLORS.text} />
            ) : (
              <Share2 size={18} color={COLORS.text} />
            )}
            <Text style={styles.secondaryActionText}>Compartir</Text>
          </TouchableOpacity>
        </View>

        {/* Cloud information */}
        <View style={styles.cloudCard}>
          <View style={styles.cloudIcon}>
            <Cloud size={21} color={COLORS.secondary} />
          </View>

          <View style={styles.cloudContent}>
            <Text style={styles.cloudTitle}>Almacenamiento</Text>
            <Text style={styles.cloudDescription}>
              {video.cloudUri
                ? 'Este video tiene una ubicación en la nube.'
                : 'Este video está almacenado localmente en tu dispositivo.'}
            </Text>
          </View>

          {video.cloudUri ? (
            <View style={styles.cloudStatus}>
              <Check size={15} color={COLORS.success} />
            </View>
          ) : null}
        </View>

        {/* Metadata */}
        <View style={styles.metadataSection}>
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionTitle}>Información del video</Text>
            <Text style={styles.sectionCaption}>DETALLES TÉCNICOS</Text>
          </View>

          <VideoMetadata video={video} />
        </View>

        {/* Event information */}
        {(video.eventId || video.albumId) && (
          <View style={styles.eventCard}>
            <Text style={styles.sectionTitle}>Organización</Text>

            {video.eventId && (
              <View style={styles.eventRow}>
                <Text style={styles.eventLabel}>Evento</Text>
                <Text style={styles.eventValue}>{video.eventId}</Text>
              </View>
            )}

            {video.albumId && (
              <View style={styles.eventRow}>
                <Text style={styles.eventLabel}>Álbum</Text>
                <Text style={styles.eventValue}>{video.albumId}</Text>
              </View>
            )}
          </View>
        )}

        {/* Tags */}
        {video.tags.length > 0 && (
          <View style={styles.tagsSection}>
            <Text style={styles.sectionTitle}>Etiquetas</Text>

            <View style={styles.tagsContainer}>
              {video.tags.map((tag) => (
                <View key={tag} style={styles.tag}>
                  <Text style={styles.tagText}>#{tag}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Restore */}
        {isDeleted && (
          <TouchableOpacity
            style={styles.restoreButton}
            onPress={handleRestore}
            activeOpacity={0.8}
          >
            <Text style={styles.restoreButtonText}>Restaurar video</Text>
          </TouchableOpacity>
        )}

        {/* Danger zone */}
        {!isDeleted && (
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={handleDelete}
            disabled={isDeleting}
            activeOpacity={0.7}
          >
            {isDeleting ? (
              <ActivityIndicator size="small" color={COLORS.error} />
            ) : (
              <Trash2 size={17} color={COLORS.error} />
            )}
            <Text style={styles.deleteButtonText}>Eliminar video</Text>
          </TouchableOpacity>
        )}

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Booth360 · 360° Event Video Experience
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    backgroundColor: COLORS.background,
  },
  loadingText: {
    marginTop: 14,
    color: COLORS.secondary,
    fontSize: 14,
    fontWeight: '600',
  },
  emptyIcon: {
    width: 76,
    height: 76,
    borderRadius: 22,
    backgroundColor: COLORS.elevated,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  emptyTitle: {
    color: COLORS.text,
    fontSize: 21,
    fontWeight: '800',
    marginBottom: 8,
  },
  emptyDescription: {
    color: COLORS.muted,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: 22,
  },
  primaryButton: {
    minHeight: 48,
    paddingHorizontal: 20,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  primaryButtonText: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '800',
  },
  header: {
    minHeight: 72,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleContainer: {
    flex: 1,
    marginLeft: 13,
  },
  headerTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
  },
  headerSubtitle: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 3,
  },
  moreActions: {
    position: 'absolute',
    top: 62,
    right: 16,
    zIndex: 20,
    elevation: 8,
    width: 205,
    padding: 7,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
  },
  moreActionItem: {
    minHeight: 43,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 10,
    borderRadius: 9,
  },
  moreActionText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 35,
  },
  playerContainer: {
    width: '100%',
    backgroundColor: '#111111',
    overflow: 'hidden',
  },
  titleSection: {
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 18,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  titleContent: {
    flex: 1,
  },
  videoTitle: {
    color: COLORS.text,
    fontSize: 23,
    fontWeight: '900',
    lineHeight: 29,
  },
  videoDate: {
    marginTop: 7,
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '500',
  },
  favoriteButton: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  favoriteButtonActive: {
    backgroundColor: '#FFF0F1',
    borderColor: '#F5CDD2',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    gap: 7,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '800',
  },
  syncBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginLeft: 7,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: '#EAF6E9',
  },
  syncBadgeText: {
    color: COLORS.success,
    fontSize: 10,
    fontWeight: '800',
  },
  description: {
    color: COLORS.secondary,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 15,
  },
  actionsSection: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  primaryAction: {
    flex: 1,
    minHeight: 49,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  primaryActionText: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '900',
  },
  secondaryAction: {
    minWidth: 125,
    minHeight: 49,
    paddingHorizontal: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryActionText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '800',
  },
  cloudCard: {
    marginHorizontal: 20,
    padding: 15,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cloudIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cloudContent: {
    flex: 1,
  },
  cloudTitle: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '800',
  },
  cloudDescription: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 4,
  },
  cloudStatus: {
    width: 27,
    height: 27,
    borderRadius: 14,
    backgroundColor: '#EAF6E9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  metadataSection: {
    marginTop: 27,
    paddingHorizontal: 20,
  },
  sectionHeading: {
    marginBottom: 13,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '900',
  },
  sectionCaption: {
    color: COLORS.muted,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginTop: 5,
  },
  eventCard: {
    marginHorizontal: 20,
    marginTop: 22,
    padding: 17,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  eventRow: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  eventLabel: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '600',
  },
  eventValue: {
    maxWidth: '65%',
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
  },
  tagsSection: {
    marginHorizontal: 20,
    marginTop: 22,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  tag: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 9,
    backgroundColor: COLORS.elevated,
  },
  tagText: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '700',
  },
  restoreButton: {
    marginHorizontal: 20,
    marginTop: 25,
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  restoreButtonText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '900',
  },
  deleteButton: {
    marginHorizontal: 20,
    marginTop: 25,
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#F2D5D9',
    backgroundColor: '#FFF7F7',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  deleteButtonText: {
    color: COLORS.error,
    fontSize: 13,
    fontWeight: '800',
  },
  footer: {
    alignItems: 'center',
    paddingTop: 28,
  },
  footerText: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: '600',
  },
});
