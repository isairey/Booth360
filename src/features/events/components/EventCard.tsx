
/**
 * Booth360
 *
 * EventCard Component
 *
 * Displays an event summary with its cover, date,
 * location, statistics and synchronization status.
 */

import {
    memo,
    useCallback,
    useMemo,
} from 'react';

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
    CalendarDays,
    Check,
    ChevronRight,
    Clock3,
    Cloud,
    CloudCheck,
    CloudOff,
    Ellipsis,
    Image as ImageIcon,
    MapPin,
    Play,
    Video,
} from 'lucide-react-native';

import type {
    Event,
    EventStatus,
    EventSyncStatus,
} from '../types/event.types';

// ============================================================
// THEME
// ============================================================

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
  successBackground: '#E8F6ED',

  warning: '#C58A16',
  warningBackground: '#FFF5DF',

  error: '#DC536B',
  errorBackground: '#FCECEF',

  blue: '#4388CF',
  blueBackground: '#EAF2FC',
} as const;

// ============================================================
// TYPES
// ============================================================

export interface EventCardProps {
  /** Event information. */
  event: Event;

  /** Called when the card is pressed. */
  onPress?: (event: Event) => void;

  /** Called when the menu button is pressed. */
  onMenuPress?: (event: Event) => void;

  /** Called when the event is selected. */
  onSelect?: (event: Event) => void;

  /** Whether selection mode is enabled. */
  selectionMode?: boolean;

  /** Whether this event is selected. */
  selected?: boolean;

  /** Display event statistics. */
  showStatistics?: boolean;

  /** Display event location. */
  showLocation?: boolean;

  /** Display synchronization status. */
  showSyncStatus?: boolean;

  /** Display event description. */
  showDescription?: boolean;

  /** Display the menu button. */
  showMenu?: boolean;

  /** Use a compact card layout. */
  compact?: boolean;

  /** Optional custom container style. */
  style?: StyleProp<ViewStyle>;

  /** Optional custom cover image style. */
  imageStyle?: StyleProp<ImageStyle>;

  /** Optional test identifier. */
  testID?: string;
}

// ============================================================
// STATUS CONFIGURATION
// ============================================================

interface StatusConfiguration {
  label: string;
  color: string;
  background: string;
  dot: string;
}

const EVENT_STATUS_CONFIG: Record<
  EventStatus,
  StatusConfiguration
> = {
  upcoming: {
    label: 'Próximo',
    color: COLORS.blue,
    background: COLORS.blueBackground,
    dot: COLORS.blue,
  },

  active: {
    label: 'En curso',
    color: COLORS.success,
    background: COLORS.successBackground,
    dot: COLORS.success,
  },

  completed: {
    label: 'Finalizado',
    color: COLORS.secondary,
    background: COLORS.elevated,
    dot: COLORS.muted,
  },

  archived: {
    label: 'Archivado',
    color: COLORS.muted,
    background: COLORS.surfaceLight,
    dot: COLORS.muted,
  },
};

interface SyncConfiguration {
  label: string;
  color: string;
  background: string;
  icon: typeof Cloud;
}

const SYNC_STATUS_CONFIG: Record<
  EventSyncStatus,
  SyncConfiguration
> = {
  local: {
    label: 'Solo local',
    color: COLORS.secondary,
    background: COLORS.elevated,
    icon: CloudOff,
  },

  pending: {
    label: 'Pendiente',
    color: COLORS.warning,
    background: COLORS.warningBackground,
    icon: Cloud,
  },

  syncing: {
    label: 'Sincronizando',
    color: COLORS.blue,
    background: COLORS.blueBackground,
    icon: Cloud,
  },

  synced: {
    label: 'Sincronizado',
    color: COLORS.success,
    background: COLORS.successBackground,
    icon: CloudCheck,
  },

  failed: {
    label: 'Error de sincronización',
    color: COLORS.error,
    background: COLORS.errorBackground,
    icon: CloudOff,
  },
};

// ============================================================
// HELPERS
// ============================================================

/**
 * Formats an ISO date for the event card.
 */
function formatEventDate(date: string): string {
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return 'Fecha no disponible';
  }

  return new Intl.DateTimeFormat('es-MX', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(parsedDate);
}

/**
 * Formats an event time.
 */
function formatEventTime(date: string): string {
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return '';
  }

  return new Intl.DateTimeFormat('es-MX', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(parsedDate);
}

/**
 * Returns the event date range.
 */
function formatEventDateRange(event: Event): string {
  const startDate = formatEventDate(event.startDate);

  if (!event.endDate) {
    return startDate;
  }

  const endDate = formatEventDate(event.endDate);

  if (startDate === endDate) {
    return startDate;
  }

  return `${startDate} – ${endDate}`;
}

/**
 * Returns a readable event location.
 */
function getEventLocation(event: Event): string | null {
  const location = event.location;

  if (!location) {
    return null;
  }

  const parts = [
    location.name,
    location.city,
    location.state,
  ].filter(Boolean);

  return parts.length > 0
    ? parts.join(', ')
    : null;
}

/**
 * Returns a short description.
 */
function getEventDescription(event: Event): string {
  return (
    event.description?.trim() ||
    'Sin descripción disponible.'
  );
}

// ============================================================
// SUBCOMPONENTS
// ============================================================

interface EventStatusBadgeProps {
  status: EventStatus;
}

function EventStatusBadge({
  status,
}: EventStatusBadgeProps) {
  const configuration = EVENT_STATUS_CONFIG[status];

  return (
    <View
      style={[
        styles.statusBadge,
        { backgroundColor: configuration.background },
      ]}
    >
      <View
        style={[
          styles.statusDot,
          { backgroundColor: configuration.dot },
        ]}
      />

      <Text
        style={[
          styles.statusText,
          { color: configuration.color },
        ]}
      >
        {configuration.label}
      </Text>
    </View>
  );
}

interface EventSyncBadgeProps {
  status: EventSyncStatus;
}

function EventSyncBadge({
  status,
}: EventSyncBadgeProps) {
  const configuration = SYNC_STATUS_CONFIG[status];
  const Icon = configuration.icon;

  return (
    <View
      style={[
        styles.syncBadge,
        { backgroundColor: configuration.background },
      ]}
    >
      <Icon
        size={12}
        color={configuration.color}
        strokeWidth={2.2}
      />

      <Text
        style={[
          styles.syncText,
          { color: configuration.color },
        ]}
        numberOfLines={1}
      >
        {configuration.label}
      </Text>
    </View>
  );
}

interface EventStatisticProps {
  icon: typeof Video;
  value: number;
  label: string;
}

function EventStatistic({
  icon: Icon,
  value,
  label,
}: EventStatisticProps) {
  return (
    <View style={styles.statisticItem}>
      <View style={styles.statisticIcon}>
        <Icon
          size={15}
          color={COLORS.secondary}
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

// ============================================================
// MAIN COMPONENT
// ============================================================

function EventCardComponent({
  event,
  onPress,
  onMenuPress,
  onSelect,
  selectionMode = false,
  selected = false,
  showStatistics = true,
  showLocation = true,
  showSyncStatus = true,
  showDescription = true,
  showMenu = true,
  compact = false,
  style,
  imageStyle,
  testID,
}: EventCardProps) {
  // ----------------------------------------------------------
  // DERIVED VALUES
  // ----------------------------------------------------------

  const location = useMemo(
    () => getEventLocation(event),
    [event.location],
  );

  const dateRange = useMemo(
    () => formatEventDateRange(event),
    [event.startDate, event.endDate],
  );

  const eventTime = useMemo(
    () => formatEventTime(event.startDate),
    [event.startDate],
  );

  const hasCover = Boolean(event.coverImageUri);

  const videoCount = event.statistics.totalVideos;

  const albumCount = event.statistics.totalAlbums;

  // ----------------------------------------------------------
  // HANDLERS
  // ----------------------------------------------------------

  const handlePress = useCallback(() => {
    if (selectionMode) {
      onSelect?.(event);
      return;
    }

    onPress?.(event);
  }, [
    event,
    onPress,
    onSelect,
    selectionMode,
  ]);

  const handleMenuPress = useCallback(() => {
    onMenuPress?.(event);
  }, [event, onMenuPress]);

  // ----------------------------------------------------------
  // RENDER
  // ----------------------------------------------------------

  return (
    <Pressable
      testID={testID}
      onPress={handlePress}
      disabled={!onPress && !onSelect}
      accessibilityRole="button"
      accessibilityLabel={`Evento ${event.name}, ${EVENT_STATUS_CONFIG[event.status].label}`}
      accessibilityState={{
        selected,
      }}
      style={({ pressed }) => [
        styles.card,
        compact && styles.compactCard,
        selected && styles.selectedCard,
        pressed && styles.pressedCard,
        style,
      ]}
    >
      {/* ================================================ */}
      {/* COVER */}
      {/* ================================================ */}

      <View
        style={[
          styles.coverContainer,
          compact && styles.compactCoverContainer,
        ]}
      >
        {hasCover ? (
          <Image
            source={{
              uri: event.coverImageUri,
            }}
            style={[
              styles.coverImage,
              imageStyle,
            ]}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.coverPlaceholder}>
            <View style={styles.placeholderIcon}>
              <ImageIcon
                size={32}
                color={COLORS.secondary}
                strokeWidth={1.7}
              />
            </View>

            <Text style={styles.placeholderTitle}>
              Booth360
            </Text>

            <Text style={styles.placeholderSubtitle}>
              Event Experience
            </Text>

            <View style={styles.placeholderDecoration}>
              <View style={styles.decorationCircle} />
              <View style={styles.decorationCircleSmall} />
            </View>
          </View>
        )}

        {/* Cover overlay */}

        <View style={styles.coverOverlay} />

        {/* Event status */}

        <View style={styles.coverTopLeft}>
          <EventStatusBadge status={event.status} />
        </View>

        {/* Selection indicator */}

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

        {/* Menu */}

        {!selectionMode && showMenu && onMenuPress && (
          <Pressable
            onPress={handleMenuPress}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Opciones del evento"
            style={({ pressed }) => [
              styles.menuButton,
              pressed && styles.menuButtonPressed,
            ]}
          >
            <Ellipsis
              size={21}
              color={COLORS.text}
              strokeWidth={2.5}
            />
          </Pressable>
        )}

        {/* Event name over cover */}

        <View style={styles.coverBottom}>
          <Text
            style={styles.coverEventName}
            numberOfLines={2}
          >
            {event.name}
          </Text>

          <View style={styles.coverDateRow}>
            <CalendarDays
              size={13}
              color="#FFFFFF"
              strokeWidth={2}
            />

            <Text
              style={styles.coverDateText}
              numberOfLines={1}
            >
              {dateRange}
            </Text>
          </View>
        </View>
      </View>

      {/* ================================================ */}
      {/* CONTENT */}
      {/* ================================================ */}

      <View style={styles.content}>
        {/* Description */}

        {showDescription && (
          <Text
            style={styles.description}
            numberOfLines={2}
          >
            {getEventDescription(event)}
          </Text>
        )}

        {/* Location */}

        {showLocation && location && (
          <View style={styles.infoRow}>
            <MapPin
              size={15}
              color={COLORS.muted}
              strokeWidth={2}
            />

            <Text
              style={styles.infoText}
              numberOfLines={1}
            >
              {location}
            </Text>
          </View>
        )}

        {/* Time */}

        <View style={styles.infoRow}>
          <Clock3
            size={15}
            color={COLORS.muted}
            strokeWidth={2}
          />

          <Text style={styles.infoText}>
            {eventTime}
          </Text>
        </View>

        {/* ============================================ */}
        {/* STATISTICS */}
        {/* ============================================ */}

        {showStatistics && (
          <View style={styles.statisticsContainer}>
            <View style={styles.statisticsDivider} />

            <View style={styles.statistics}>
              <EventStatistic
                icon={Video}
                value={videoCount}
                label={
                  videoCount === 1 ? 'Video' : 'Videos'
                }
              />

              <View style={styles.statisticSeparator} />

              <EventStatistic
                icon={ImageIcon}
                value={albumCount}
                label={
                  albumCount === 1 ? 'Álbum' : 'Álbumes'
                }
              />

              <View style={styles.statisticSeparator} />

              <View style={styles.storageIndicator}>
                <View style={styles.storageIcon}>
                  <Play
                    size={14}
                    color={COLORS.primaryDark}
                    fill={COLORS.primaryDark}
                  />
                </View>

                <Text style={styles.storageText}>
                  360°
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* ============================================ */}
        {/* FOOTER */}
        {/* ============================================ */}

        <View style={styles.footer}>
          {showSyncStatus && (
            <EventSyncBadge status={event.syncStatus} />
          )}

          <View style={styles.footerAction}>
            <Text style={styles.openText}>
              Ver evento
            </Text>

            <View style={styles.openIcon}>
              <ChevronRight
                size={16}
                color={COLORS.text}
                strokeWidth={2.5}
              />
            </View>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

// ============================================================
// STYLES
// ============================================================





const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',

    shadowColor: '#171A15',
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.045,
    shadowRadius: 8,
    elevation: 2,
  },

  compactCard: {
    borderRadius: 10,
  },

  selectedCard: {
    borderColor: COLORS.primaryDark,
    borderWidth: 2,
  },

  pressedCard: {
    opacity: 0.94,
    transform: [
      {
        scale: 0.992,
      },
    ],
  },

  // ----------------------------------------------------------
  // COVER
  // ----------------------------------------------------------

  coverContainer: {
    height: 190,
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: COLORS.elevated,
  },

  compactCoverContainer: {
    height: 145,
  },

  coverImage: {
  position: 'absolute',
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
  width: '100%',
  height: '100%',
},

 coverPlaceholder: {
  position: 'absolute',
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
  justifyContent: 'center',
  alignItems: 'center',
  backgroundColor: COLORS.primary,
  overflow: 'hidden',
},

  placeholderIcon: {
    width: 58,
    height: 58,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.68)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(23,26,21,0.12)',
  },

  placeholderTitle: {
    marginTop: 9,
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 1.5,
  },

  placeholderSubtitle: {
    marginTop: 2,
    color: 'rgba(23,26,21,0.65)',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },

  placeholderDecoration: {
  position: 'absolute',
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
  pointerEvents: 'none',
},

  decorationCircle: {
    position: 'absolute',
    width: 125,
    height: 125,
    borderRadius: 63,
    borderWidth: 16,
    borderColor: 'rgba(255,255,255,0.15)',
    right: -42,
    top: -48,
  },

  decorationCircleSmall: {
    position: 'absolute',
    width: 75,
    height: 75,
    borderRadius: 38,
    borderWidth: 11,
    borderColor: 'rgba(23,26,21,0.07)',
    left: -24,
    bottom: -30,
  },

  coverOverlay: {
  position: 'absolute',
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
  backgroundColor: 'rgba(0,0,0,0.04)',
},

  coverTopLeft: {
    position: 'absolute',
    top: 12,
    left: 12,
  },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },

  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },

  statusText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.2,
  },

  selectionIndicator: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 25,
    height: 25,
    borderRadius: 7,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  selectionIndicatorActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primaryDark,
  },

  menuButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.94)',
    borderWidth: 1,
    borderColor: 'rgba(23,26,21,0.08)',
  },

  menuButtonPressed: {
    backgroundColor: COLORS.primary,
  },

  coverBottom: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 13,
  },

  coverEventName: {
    color: '#FFFFFF',
    fontSize: 21,
    lineHeight: 26,
    fontWeight: '900',
    letterSpacing: -0.5,

    textShadowColor: 'rgba(0,0,0,0.35)',
    textShadowOffset: {
      width: 0,
      height: 1,
    },
    textShadowRadius: 4,
  },

  coverDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 7,
  },

  coverDateText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',

    textShadowColor: 'rgba(0,0,0,0.4)',
    textShadowRadius: 3,
  },

  // ----------------------------------------------------------
  // CONTENT
  // ----------------------------------------------------------

  content: {
    paddingHorizontal: 15,
    paddingTop: 13,
    paddingBottom: 13,
  },

  description: {
    color: COLORS.secondary,
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 10,
  },

  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 5,
    minHeight: 19,
  },

  infoText: {
    flex: 1,
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: '600',
  },

  // ----------------------------------------------------------
  // STATISTICS
  // ----------------------------------------------------------

  statisticsContainer: {
    marginTop: 12,
  },

  statisticsDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginBottom: 11,
  },

  statistics: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  statisticItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },

  statisticIcon: {
    width: 26,
    height: 26,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceLight,
  },

  statisticValue: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '900',
  },

  statisticLabel: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: '600',
  },

  statisticSeparator: {
    width: 1,
    height: 20,
    backgroundColor: COLORS.border,
  },

  storageIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },

  storageIcon: {
    width: 25,
    height: 25,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F0F8E6',
  },

  storageText: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '900',
  },

  // ----------------------------------------------------------
  // FOOTER
  // ----------------------------------------------------------

  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    minHeight: 32,
  },

  syncBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
    maxWidth: '65%',
  },

  syncText: {
    fontSize: 9,
    fontWeight: '800',
  },

  footerAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },

  openText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '800',
  },

  openIcon: {
    width: 21,
    height: 21,
    borderRadius: 6,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

// ============================================================
// EXPORT
// ============================================================

export const EventCard = memo(EventCardComponent);

export default EventCard;
