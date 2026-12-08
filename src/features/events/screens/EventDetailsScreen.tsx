
import {
    ArrowLeft,
    CalendarDays,
    CheckCircle2,
    Clock3,
    Cloud,
    CloudOff,
    Edit3,
    FolderOpen,
    HardDrive,
    Images,
    MapPin,
    MoreVertical,
    RefreshCw,
    Trash2,
    Video,
    Wifi
} from 'lucide-react-native';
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
} from 'react-native';

import { useEvent } from '../hooks/useEvent';
import type {
    Event,
    EventStatus,
    EventSyncStatus,
} from '../types/event.types';

interface EventDetailsScreenProps {
  eventId: string;
  onBack?: () => void;
  onEdit?: (event: Event) => void;
  onDelete?: (event: Event) => void;
  onVideoPress?: (event: Event) => void;
  onAlbumPress?: (event: Event) => void;
  onMorePress?: (event: Event) => void;
}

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

const STATUS_CONFIG: Record<
  EventStatus,
  { label: string; color: string; background: string }
> = {
  upcoming: {
    label: 'Próximo',
    color: '#8A6413',
    background: '#FFF2D3',
  },
  active: {
    label: 'En curso',
    color: '#247B4B',
    background: '#E2F5E9',
  },
  completed: {
    label: 'Finalizado',
    color: '#526047',
    background: '#E9EDE4',
  },
  archived: {
    label: 'Archivado',
    color: '#737B6E',
    background: '#ECEDEA',
  },
};

const SYNC_CONFIG: Record<
  EventSyncStatus,
  { label: string; color: string }
> = {
  local: {
    label: 'Solo en este dispositivo',
    color: COLORS.muted,
  },
  pending: {
    label: 'Pendiente de sincronización',
    color: COLORS.warning,
  },
  syncing: {
    label: 'Sincronizando',
    color: COLORS.primaryDark,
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

function formatDate(value?: string): string {
  if (!value) return 'Sin fecha';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return 'Fecha no disponible';

  return new Intl.DateTimeFormat('es-MX', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

function formatTime(value?: string): string {
  if (!value) return '';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '';

  return new Intl.DateTimeFormat('es-MX', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function formatStorage(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 MB';

  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  );

  const value = bytes / Math.pow(1024, index);

  return `${value.toFixed(index >= 2 ? 1 : 0)} ${units[index]}`;
}

function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return '0 min';

  const totalMinutes = Math.floor(seconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours > 0) return `${hours} h ${minutes} min`;

  return `${totalMinutes} min`;
}

function DetailSection({
  title,
  children,
  action,
}: {
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {action}
      </View>

      {children}
    </View>
  );
}

function InfoRow({
  icon,
  label,
  value,
  valueColor,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  valueColor?: string;
}) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoIcon}>{icon}</View>

      <View style={styles.infoContent}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={[styles.infoValue, valueColor ? { color: valueColor } : null]}>
          {value}
        </Text>
      </View>
    </View>
  );
}

function StatCard({
  icon,
  value,
  label,
  accent,
}: {
  icon: React.ReactNode;
  value: string | number;
  label: string;
  accent?: string;
}) {
  return (
    <View style={styles.statCard}>
      <View style={[styles.statIcon, accent ? { backgroundColor: accent } : null]}>
        {icon}
      </View>

      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function ActionButton({
  icon,
  label,
  onPress,
  variant = 'secondary',
  disabled = false,
}: {
  icon: React.ReactNode;
  label: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={!onPress || disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.actionButton,
        variant === 'primary' && styles.actionButtonPrimary,
        variant === 'danger' && styles.actionButtonDanger,
        pressed && styles.pressed,
        (!onPress || disabled) && styles.disabled,
      ]}
    >
      {icon}
      <Text
        style={[
          styles.actionButtonText,
          variant === 'primary' && styles.actionButtonTextPrimary,
          variant === 'danger' && styles.actionButtonTextDanger,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export default function EventDetailsScreen({
  eventId,
  onBack,
  onEdit,
  onDelete,
  onVideoPress,
  onAlbumPress,
  onMorePress,
}: EventDetailsScreenProps) {
  const {
    event,
    isLoading,
    isRefreshing,
    error,
    refresh,
  } = useEvent({
    eventId,
    autoLoad: true,
  });

  const statusConfig = useMemo(
    () => (event ? STATUS_CONFIG[event.status] : null),
    [event],
  );

  const syncConfig = useMemo(
    () => (event ? SYNC_CONFIG[event.syncStatus] : null),
    [event],
  );

  const locationText = useMemo(() => {
    if (!event?.location) return 'Ubicación no especificada';

    const { name, address, city, state, country } = event.location;

    return [name, address, city, state, country]
      .filter(Boolean)
      .join(', ') || 'Ubicación no especificada';
  }, [event?.location]);

  const storageLabel = useMemo(() => {
    if (!event) return '';

    return event.storage.provider === 'google-drive'
      ? 'Google Drive'
      : 'Almacenamiento local';
  }, [event]);

  const handleRefresh = useCallback(() => {
    void refresh();
  }, [refresh]);

  if (isLoading && !event) {
    return (
      <View style={styles.centerState}>
        <ActivityIndicator size="large" color={COLORS.primaryDark} />
        <Text style={styles.stateTitle}>Cargando evento...</Text>
        <Text style={styles.stateDescription}>
          Estamos preparando la información del evento.
        </Text>
      </View>
    );
  }

  if (!event) {
    return (
      <View style={styles.centerState}>
        <View style={styles.stateIcon}>
          <FolderOpen size={34} color={COLORS.muted} />
        </View>

        <Text style={styles.stateTitle}>No encontramos el evento</Text>
        <Text style={styles.stateDescription}>
          {error || 'Es posible que el evento haya sido eliminado o no exista.'}
        </Text>

        <View style={styles.stateActions}>
          <ActionButton
            icon={<RefreshCw size={17} color={COLORS.text} />}
            label="Reintentar"
            onPress={handleRefresh}
          />

          <ActionButton
            icon={<ArrowLeft size={17} color={COLORS.text} />}
            label="Volver"
            onPress={onBack}
          />
        </View>
      </View>
    );
  }

  const statistics = event.statistics;

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Volver"
          onPress={onBack}
          style={styles.iconButton}
        >
          <ArrowLeft size={21} color={COLORS.text} />
        </Pressable>

        <Text style={styles.topBarTitle}>Detalle del evento</Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Más opciones"
          onPress={() => onMorePress?.(event)}
          style={styles.iconButton}
        >
          <MoreVertical size={21} color={COLORS.text} />
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={Boolean(isRefreshing)}
            onRefresh={handleRefresh}
            tintColor={COLORS.primaryDark}
            colors={[COLORS.primaryDark]}
          />
        }
      >
        <View style={styles.heroCard}>
          <View style={styles.coverContainer}>
            {event.coverImageUri || event.thumbnailUri ? (
              <Image
                source={{
                  uri: event.coverImageUri || event.thumbnailUri,
                }}
                style={styles.coverImage}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.coverPlaceholder}>
                <View style={styles.coverDecorationOne} />
                <View style={styles.coverDecorationTwo} />
                <View style={styles.coverIcon}>
                  <Video size={42} color={COLORS.text} strokeWidth={1.8} />
                </View>
                <Text style={styles.coverPlaceholderText}>BOOTH360</Text>
                <Text style={styles.coverPlaceholderSubtext}>
                  EVENT EXPERIENCE
                </Text>
              </View>
            )}

            {statusConfig && (
              <View
                style={[
                  styles.statusBadge,
                  { backgroundColor: statusConfig.background },
                ]}
              >
                <View
                  style={[
                    styles.statusDot,
                    { backgroundColor: statusConfig.color },
                  ]}
                />
                <Text
                  style={[
                    styles.statusText,
                    { color: statusConfig.color },
                  ]}
                >
                  {statusConfig.label}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.heroContent}>
            <Text style={styles.eventEyebrow}>EVENTO BOOTH360</Text>

            <Text style={styles.eventName}>{event.name}</Text>

            {event.description ? (
              <Text style={styles.eventDescription}>
                {event.description}
              </Text>
            ) : (
              <Text style={styles.emptyDescription}>
                Este evento todavía no tiene una descripción.
              </Text>
            )}

            <View style={styles.heroMeta}>
              <CalendarDays size={16} color={COLORS.muted} />
              <Text style={styles.heroMetaText}>
                {formatDate(event.startDate)}
              </Text>
            </View>

            {event.location?.name ? (
              <View style={styles.heroMeta}>
                <MapPin size={16} color={COLORS.muted} />
                <Text style={styles.heroMetaText} numberOfLines={1}>
                  {event.location.name}
                </Text>
              </View>
            ) : null}
          </View>

          <View style={styles.heroActions}>
            <ActionButton
              icon={<Edit3 size={17} color={COLORS.text} />}
              label="Editar evento"
              onPress={() => onEdit?.(event)}
              variant="primary"
            />

            <ActionButton
              icon={<Trash2 size={17} color={COLORS.error} />}
              label="Eliminar"
              onPress={() => onDelete?.(event)}
              variant="danger"
            />
          </View>
        </View>

        <DetailSection title="Resumen del evento">
          <View style={styles.statsGrid}>
            <StatCard
              icon={<Video size={20} color={COLORS.text} />}
              value={statistics.totalVideos}
              label="Videos"
              accent={COLORS.primary}
            />

            <StatCard
              icon={<Images size={20} color={COLORS.text} />}
              value={statistics.totalAlbums}
              label="Álbumes"
              accent="#D9CCFF"
            />

            <StatCard
              icon={<HardDrive size={20} color={COLORS.text} />}
              value={formatStorage(statistics.totalStorageSize)}
              label="Espacio usado"
              accent="#BDECF4"
            />

            <StatCard
              icon={<Clock3 size={20} color={COLORS.text} />}
              value={formatDuration(statistics.totalDuration)}
              label="Duración"
              accent="#FFE3A8"
            />
          </View>

          <View style={styles.progressCard}>
            <View style={styles.progressHeader}>
              <Text style={styles.progressTitle}>Procesamiento de videos</Text>
              <Text style={styles.progressValue}>
                {statistics.totalVideos > 0
                  ? `${Math.round(
                      (statistics.readyVideos / statistics.totalVideos) * 100,
                    )}%`
                  : '0%'}
              </Text>
            </View>

            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${
                      statistics.totalVideos > 0
                        ? Math.min(
                            100,
                            (statistics.readyVideos / statistics.totalVideos) *
                              100,
                          )
                        : 0
                    }%`,
                  },
                ]}
              />
            </View>

            <View style={styles.progressLegend}>
              <Text style={styles.progressLegendText}>
                {statistics.readyVideos} listos
              </Text>
              <Text style={styles.progressLegendText}>
                {statistics.processingVideos} procesando
              </Text>
            </View>
          </View>
        </DetailSection>

        <DetailSection
          title="Contenido del evento"
          action={
            <Text style={styles.sectionCount}>
              {event.videoIds.length + event.albumIds.length} elementos
            </Text>
          }
        >
          <Pressable
            accessibilityRole="button"
            onPress={() => onVideoPress?.(event)}
            style={({ pressed }) => [
              styles.contentRow,
              pressed && styles.pressed,
            ]}
          >
            <View style={[styles.contentIcon, styles.videoContentIcon]}>
              <Video size={22} color={COLORS.text} />
            </View>

            <View style={styles.contentInfo}>
              <Text style={styles.contentTitle}>Videos del evento</Text>
              <Text style={styles.contentDescription}>
                Grabaciones y videos procesados
              </Text>
            </View>

            <View style={styles.contentCount}>
              <Text style={styles.contentCountText}>
                {event.videoIds.length}
              </Text>
            </View>
          </Pressable>

          <View style={styles.rowDivider} />

          <Pressable
            accessibilityRole="button"
            onPress={() => onAlbumPress?.(event)}
            style={({ pressed }) => [
              styles.contentRow,
              pressed && styles.pressed,
            ]}
          >
            <View style={[styles.contentIcon, styles.albumContentIcon]}>
              <Images size={22} color={COLORS.text} />
            </View>

            <View style={styles.contentInfo}>
              <Text style={styles.contentTitle}>Álbumes</Text>
              <Text style={styles.contentDescription}>
                Colecciones de videos para compartir
              </Text>
            </View>

            <View style={styles.contentCount}>
              <Text style={styles.contentCountText}>
                {event.albumIds.length}
              </Text>
            </View>
          </Pressable>
        </DetailSection>

        <DetailSection title="Información general">
          <View style={styles.infoCard}>
            <InfoRow
              icon={<CalendarDays size={19} color={COLORS.secondary} />}
              label="Fecha de inicio"
              value={`${formatDate(event.startDate)}${
                formatTime(event.startDate)
                  ? ` · ${formatTime(event.startDate)}`
                  : ''
              }`}
            />

            <View style={styles.rowDivider} />

            <InfoRow
              icon={<CalendarDays size={19} color={COLORS.secondary} />}
              label="Fecha de finalización"
              value={
                event.endDate
                  ? `${formatDate(event.endDate)}${
                      formatTime(event.endDate)
                        ? ` · ${formatTime(event.endDate)}`
                        : ''
                    }`
                  : 'No definida'
              }
            />

            <View style={styles.rowDivider} />

            <InfoRow
              icon={<MapPin size={19} color={COLORS.secondary} />}
              label="Ubicación"
              value={locationText}
            />

            {event.contactName ? (
              <>
                <View style={styles.rowDivider} />
                <InfoRow
                  icon={<Wifi size={19} color={COLORS.secondary} />}
                  label="Contacto"
                  value={event.contactName}
                />
              </>
            ) : null}

            {event.contactEmail ? (
              <>
                <View style={styles.rowDivider} />
                <InfoRow
                  icon={<Cloud size={19} color={COLORS.secondary} />}
                  label="Correo de contacto"
                  value={event.contactEmail}
                />
              </>
            ) : null}
          </View>
        </DetailSection>

        <DetailSection title="Almacenamiento y sincronización">
          <View style={styles.storageCard}>
            <View style={styles.storageHeader}>
              <View style={styles.storageIcon}>
                {event.storage.provider === 'google-drive' ? (
                  <Cloud size={23} color={COLORS.text} />
                ) : (
                  <HardDrive size={23} color={COLORS.text} />
                )}
              </View>

              <View style={styles.storageInfo}>
                <Text style={styles.storageTitle}>{storageLabel}</Text>
                <Text style={styles.storageSubtitle}>
                  {event.storage.autoSync
                    ? 'Sincronización automática activada'
                    : 'Sincronización automática desactivada'}
                </Text>
              </View>

              <View
                style={[
                  styles.storageStatus,
                  {
                    backgroundColor:
                      event.storage.autoSync
                        ? '#E2F5E9'
                        : COLORS.elevated,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.storageStatusText,
                    {
                      color: event.storage.autoSync
                        ? COLORS.success
                        : COLORS.muted,
                    },
                  ]}
                >
                  {event.storage.autoSync ? 'Auto' : 'Manual'}
                </Text>
              </View>
            </View>

            <View style={styles.rowDivider} />

            <View style={styles.syncRow}>
              {event.syncStatus === 'synced' ? (
                <CheckCircle2 size={17} color={COLORS.success} />
              ) : event.syncStatus === 'failed' ? (
                <CloudOff size={17} color={COLORS.error} />
              ) : (
                <Cloud size={17} color={syncConfig?.color || COLORS.muted} />
              )}

              <Text
                style={[
                  styles.syncText,
                  { color: syncConfig?.color || COLORS.muted },
                ]}
              >
                {syncConfig?.label || 'Estado desconocido'}
              </Text>
            </View>

            {event.storage.lastSyncedAt ? (
              <Text style={styles.lastSyncedText}>
                Última sincronización: {formatDate(event.storage.lastSyncedAt)}
              </Text>
            ) : null}

            {event.storage.googleDriveAccount?.email ? (
              <Text style={styles.driveAccountText}>
                Cuenta: {event.storage.googleDriveAccount.email}
              </Text>
            ) : null}

            {event.syncError ? (
              <View style={styles.syncError}>
                <Text style={styles.syncErrorText}>{event.syncError}</Text>
              </View>
            ) : null}
          </View>
        </DetailSection>

        {event.tags.length > 0 ? (
          <DetailSection title="Etiquetas">
            <View style={styles.tagsContainer}>
              {event.tags.map((tag) => (
                <View key={tag} style={styles.tag}>
                  <Text style={styles.tagText}>#{tag}</Text>
                </View>
              ))}
            </View>
          </DetailSection>
        ) : null}

        <View style={styles.footer}>
          <Text style={styles.footerBrand}>BOOTH360</Text>
          <Text style={styles.footerText}>
            Creado el {formatDate(event.createdAt)}
          </Text>
          <Text style={styles.footerText}>
            ID: {event.id}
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

  topBar: {
    minHeight: 58,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },

  topBarTitle: {
    flex: 1,
    marginHorizontal: 12,
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
  },

  iconButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  scrollContent: {
    padding: 16,
    paddingBottom: 40,
    gap: 22,
  },

  heroCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },

  coverContainer: {
    height: 190,
    backgroundColor: COLORS.elevated,
    position: 'relative',
    overflow: 'hidden',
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
    overflow: 'hidden',
  },

  coverDecorationOne: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    borderWidth: 24,
    borderColor: 'rgba(23, 26, 21, 0.08)',
    top: -90,
    right: -30,
  },

  coverDecorationTwo: {
    position: 'absolute',
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: 'rgba(255,255,255,0.18)',
    bottom: -70,
    left: -25,
  },

  coverIcon: {
    width: 72,
    height: 72,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: COLORS.text,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.24)',
    transform: [{ rotate: '-5deg' }],
  },

  coverPlaceholderText: {
    marginTop: 12,
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: 3,
    color: COLORS.text,
  },

  coverPlaceholderSubtext: {
    marginTop: 3,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 2,
    color: COLORS.secondary,
  },

  statusBadge: {
    position: 'absolute',
    top: 13,
    left: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: 'rgba(23,26,21,0.08)',
  },

  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },

  statusText: {
    fontSize: 11,
    fontWeight: '800',
  },

  heroContent: {
    padding: 18,
  },

  eventEyebrow: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.7,
    color: COLORS.primaryDark,
    marginBottom: 7,
  },

  eventName: {
    fontSize: 25,
    lineHeight: 31,
    fontWeight: '900',
    color: COLORS.text,
  },

  eventDescription: {
    marginTop: 9,
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.secondary,
  },

  emptyDescription: {
    marginTop: 9,
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.muted,
    fontStyle: 'italic',
  },

  heroMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 13,
  },

  heroMetaText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.secondary,
  },

  heroActions: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 18,
    paddingBottom: 18,
  },

  actionButton: {
    minHeight: 43,
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 12,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceLight,
  },

  actionButtonPrimary: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.text,
    borderBottomWidth: 3,
  },

  actionButtonDanger: {
    backgroundColor: COLORS.surface,
    borderColor: '#F2D6DA',
  },

  actionButtonText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.text,
  },

  actionButtonTextPrimary: {
    color: COLORS.text,
  },

  actionButtonTextDanger: {
    color: COLORS.error,
  },

  section: {
    gap: 12,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: COLORS.text,
  },

  sectionCount: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.muted,
  },

  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },

  statCard: {
    width: '48%',
    flexGrow: 1,
    minHeight: 115,
    padding: 13,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },

  statIcon: {
    width: 36,
    height: 36,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },

  statValue: {
    fontSize: 21,
    fontWeight: '900',
    color: COLORS.text,
  },

  statLabel: {
    marginTop: 3,
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.muted,
  },

  progressCard: {
    padding: 15,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    gap: 11,
  },

  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  progressTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.text,
  },

  progressValue: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.primaryDark,
  },

  progressTrack: {
    height: 9,
    borderRadius: 5,
    overflow: 'hidden',
    backgroundColor: COLORS.elevated,
  },

  progressFill: {
    height: '100%',
    borderRadius: 5,
    backgroundColor: COLORS.primaryDark,
  },

  progressLegend: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  progressLegendText: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.muted,
  },

  contentRow: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 12,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  contentIcon: {
    width: 44,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },

  videoContentIcon: {
    backgroundColor: COLORS.primary,
  },

  albumContentIcon: {
    backgroundColor: '#D9CCFF',
  },

  contentInfo: {
    flex: 1,
    gap: 4,
  },

  contentTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
  },

  contentDescription: {
    fontSize: 10,
    color: COLORS.muted,
  },

  contentCount: {
    minWidth: 32,
    height: 32,
    paddingHorizontal: 7,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  contentCountText: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.text,
  },

  rowDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 2,
  },

  infoCard: {
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },

  infoRow: {
    minHeight: 66,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },

  infoIcon: {
    width: 37,
    height: 37,
    borderRadius: 9,
    backgroundColor: COLORS.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  infoContent: {
    flex: 1,
    gap: 4,
  },

  infoLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.muted,
  },

  infoValue: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '700',
    color: COLORS.text,
  },

  storageCard: {
    padding: 15,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },

  storageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingBottom: 13,
  },

  storageIcon: {
    width: 43,
    height: 43,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  storageInfo: {
    flex: 1,
    gap: 4,
  },

  storageTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.text,
  },

  storageSubtitle: {
    fontSize: 10,
    color: COLORS.muted,
  },

  storageStatus: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 6,
  },

  storageStatusText: {
    fontSize: 10,
    fontWeight: '800',
  },

  syncRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 13,
  },

  syncText: {
    fontSize: 11,
    fontWeight: '800',
  },

  lastSyncedText: {
    marginTop: 9,
    fontSize: 10,
    color: COLORS.muted,
  },

  driveAccountText: {
    marginTop: 7,
    fontSize: 10,
    color: COLORS.secondary,
  },

  syncError: {
    marginTop: 11,
    padding: 10,
    borderRadius: 7,
    backgroundColor: '#FFF0F1',
  },

  syncErrorText: {
    fontSize: 11,
    lineHeight: 16,
    color: COLORS.error,
  },

  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },

  tag: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 7,
    backgroundColor: COLORS.primary,
    borderWidth: 1,
    borderColor: COLORS.text,
  },

  tagText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.text,
  },

  footer: {
    alignItems: 'center',
    gap: 5,
    paddingTop: 8,
  },

  footerBrand: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 2,
    color: COLORS.text,
  },

  footerText: {
    fontSize: 10,
    color: COLORS.muted,
  },

  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    backgroundColor: COLORS.background,
  },

  stateIcon: {
    width: 72,
    height: 72,
    borderRadius: 16,
    backgroundColor: COLORS.elevated,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 17,
  },

  stateTitle: {
    marginTop: 15,
    fontSize: 17,
    fontWeight: '900',
    color: COLORS.text,
    textAlign: 'center',
  },

  stateDescription: {
    maxWidth: 280,
    marginTop: 8,
    fontSize: 12,
    lineHeight: 19,
    color: COLORS.muted,
    textAlign: 'center',
  },

  stateActions: {
    width: '100%',
    maxWidth: 300,
    flexDirection: 'row',
    gap: 10,
    marginTop: 22,
  },

  pressed: {
    opacity: 0.75,
  },

  disabled: {
    opacity: 0.5,
  },
});
