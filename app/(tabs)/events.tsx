
import {
    CalendarDays,
    ChevronRight,
    Clock3,
    FolderOpen,
    Plus,
    Search,
    Sparkles,
    Video,
    X,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import {
    Alert,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const COLORS = {
  background: '#101210',
  surface: '#1C211C',
  surfaceElevated: '#252A25',
  primary: '#B2E85A',
  secondary: '#A788F6',
  accent: '#69DDF3',
  text: '#F5F7F2',
  textSecondary: '#B8C0B4',
  textTertiary: '#879084',
  border: '#303730',
  error: '#F77F98',
};

type EventCategory =
  | 'Boda'
  | 'Cumpleaños'
  | 'Graduación'
  | 'Corporativo'
  | 'Otro';

interface EventItem {
  id: string;
  name: string;
  category: EventCategory;
  date: Date;
  location: string;
  videoCount: number;
  createdAt: Date;
}

const CATEGORIES: EventCategory[] = [
  'Boda',
  'Cumpleaños',
  'Graduación',
  'Corporativo',
  'Otro',
];

const CATEGORY_COLORS: Record<EventCategory, string> = {
  Boda: '#A788F6',
  Cumpleaños: '#F77F98',
  Graduación: '#69DDF3',
  Corporativo: '#B2E85A',
  Otro: '#F2C75C',
};

type EventFilter = 'Todos' | 'Próximos' | 'Finalizados';

const FILTERS: EventFilter[] = [
  'Todos',
  'Próximos',
  'Finalizados',
];

function formatDate(date: Date) {
  return date.toLocaleDateString('es-MX', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

function formatShortDate(date: Date) {
  return {
    day: date.toLocaleDateString('es-MX', {
      day: '2-digit',
    }),
    month: date
      .toLocaleDateString('es-MX', {
        month: 'short',
      })
      .replace('.', '')
      .toUpperCase(),
  };
}

function isUpcoming(date: Date) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const eventDate = new Date(date);
  eventDate.setHours(0, 0, 0, 0);

  return eventDate >= today;
}

export default function EventsScreen() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [search, setSearch] = useState('');
  const [selectedFilter, setSelectedFilter] =
    useState<EventFilter>('Todos');

  const [modalVisible, setModalVisible] = useState(false);

  const [eventName, setEventName] = useState('');
  const [eventLocation, setEventLocation] = useState('');
  const [eventCategory, setEventCategory] =
    useState<EventCategory>('Otro');
  const [eventDate, setEventDate] = useState(
    new Date().toISOString().slice(0, 10)
  );

  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      const matchesSearch =
        event.name.toLowerCase().includes(search.toLowerCase()) ||
        event.location.toLowerCase().includes(search.toLowerCase());

      const matchesFilter =
        selectedFilter === 'Todos' ||
        (selectedFilter === 'Próximos' && isUpcoming(event.date)) ||
        (selectedFilter === 'Finalizados' && !isUpcoming(event.date));

      return matchesSearch && matchesFilter;
    });
  }, [events, search, selectedFilter]);

  const upcomingCount = events.filter((event) =>
    isUpcoming(event.date)
  ).length;

  const totalVideos = events.reduce(
    (total, event) => total + event.videoCount,
    0
  );

  const resetForm = () => {
    setEventName('');
    setEventLocation('');
    setEventCategory('Otro');
    setEventDate(new Date().toISOString().slice(0, 10));
  };

  const openCreateModal = () => {
    resetForm();
    setModalVisible(true);
  };

  const createEvent = () => {
    const trimmedName = eventName.trim();
    const trimmedLocation = eventLocation.trim();

    if (!trimmedName) {
      Alert.alert(
        'Nombre requerido',
        'Escribe un nombre para identificar el evento.'
      );
      return;
    }

    // Evitar fechas inválidas.
    const parsedDate = new Date(`${eventDate}T12:00:00`);

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(eventDate) ||
      Number.isNaN(parsedDate.getTime()) ||
      parsedDate.toISOString().slice(0, 10) !== eventDate
    ) {
      Alert.alert(
        'Fecha inválida',
        'Introduce una fecha válida con el formato AAAA-MM-DD.'
      );
      return;
    }

    const newEvent: EventItem = {
      id: `${Date.now()}`,
      name: trimmedName,
      category: eventCategory,
      date: parsedDate,
      location: trimmedLocation || 'Ubicación no especificada',
      videoCount: 0,
      createdAt: new Date(),
    };

    setEvents((current) => [newEvent, ...current]);
    setModalVisible(false);
    resetForm();
  };

  const openEvent = (event: EventItem) => {
    Alert.alert(
      event.name,
      `Categoría: ${event.category}\nFecha: ${formatDate(
        event.date
      )}\nUbicación: ${event.location}\nVideos: ${
        event.videoCount
      }\n\nLa pantalla de detalles se conectará en el siguiente módulo.`
    );
  };

  const renderEventCard = (event: EventItem) => {
    const date = formatShortDate(event.date);
    const categoryColor = CATEGORY_COLORS[event.category];

    return (
      <Pressable
        key={event.id}
        style={({ pressed }) => [
          styles.eventCard,
          pressed && styles.cardPressed,
        ]}
        onPress={() => openEvent(event)}
      >
        <View
          style={[
            styles.eventAccent,
            { backgroundColor: categoryColor },
          ]}
        />

        <View style={styles.eventCardContent}>
          <View style={styles.eventCardTop}>
            <View style={styles.eventDate}>
              <Text style={styles.eventDateDay}>
                {date.day}
              </Text>
              <Text style={styles.eventDateMonth}>
                {date.month}
              </Text>
            </View>

            <View style={styles.eventMainInfo}>
              <View style={styles.categoryRow}>
                <View
                  style={[
                    styles.categoryDot,
                    { backgroundColor: categoryColor },
                  ]}
                />
                <Text
                  style={[
                    styles.categoryText,
                    { color: categoryColor },
                  ]}
                >
                  {event.category}
                </Text>
              </View>

              <Text
                style={styles.eventName}
                numberOfLines={1}
              >
                {event.name}
              </Text>

              <Text
                style={styles.eventLocation}
                numberOfLines={1}
              >
                {event.location}
              </Text>
            </View>

            <ChevronRight
              size={20}
              color={COLORS.textTertiary}
            />
          </View>

          <View style={styles.eventDivider} />

          <View style={styles.eventCardFooter}>
            <View style={styles.eventMetadata}>
              <Video
                size={14}
                color={COLORS.textSecondary}
              />
              <Text style={styles.eventMetadataText}>
                {event.videoCount}{' '}
                {event.videoCount === 1 ? 'video' : 'videos'}
              </Text>
            </View>

            <View style={styles.eventMetadata}>
              <Clock3
                size={14}
                color={COLORS.textSecondary}
              />
              <Text style={styles.eventMetadataText}>
                {isUpcoming(event.date)
                  ? 'Próximo evento'
                  : 'Finalizado'}
              </Text>
            </View>
          </View>
        </View>
      </Pressable>
    );
  };

  return (
    <SafeAreaView
      style={styles.container}
      edges={['top']}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Encabezado */}
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>
              ORGANIZACIÓN
            </Text>
            <Text style={styles.title}>
              Mis eventos
              <Text style={styles.titleDot}>.</Text>
            </Text>
            <Text style={styles.subtitle}>
              Cada momento merece su propio espacio.
            </Text>
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.addButton,
              pressed && styles.buttonPressed,
            ]}
            onPress={openCreateModal}
            accessibilityRole="button"
            accessibilityLabel="Crear evento"
          >
            <Plus size={23} color="#17200D" />
          </Pressable>
        </View>

        {/* Resumen */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <View
              style={[
                styles.statIcon,
                { backgroundColor: 'rgba(178,232,90,0.12)' },
              ]}
            >
              <CalendarDays
                size={19}
                color={COLORS.primary}
              />
            </View>
            <Text style={styles.statValue}>
              {events.length}
            </Text>
            <Text style={styles.statLabel}>
              Eventos
            </Text>
          </View>

          <View style={styles.statCard}>
            <View
              style={[
                styles.statIcon,
                { backgroundColor: 'rgba(167,136,246,0.12)' },
              ]}
            >
              <Clock3
                size={19}
                color={COLORS.secondary}
              />
            </View>
            <Text style={styles.statValue}>
              {upcomingCount}
            </Text>
            <Text style={styles.statLabel}>
              Próximos
            </Text>
          </View>

          <View style={styles.statCard}>
            <View
              style={[
                styles.statIcon,
                { backgroundColor: 'rgba(105,221,243,0.12)' },
              ]}
            >
              <Video
                size={19}
                color={COLORS.accent}
              />
            </View>
            <Text style={styles.statValue}>
              {totalVideos}
            </Text>
            <Text style={styles.statLabel}>
              Videos
            </Text>
          </View>
        </View>

        {/* Acceso rápido */}
        <Pressable
          style={({ pressed }) => [
            styles.promoCard,
            pressed && styles.cardPressed,
          ]}
          onPress={openCreateModal}
        >
          <View style={styles.promoIcon}>
            <Sparkles
              size={24}
              color="#17200D"
            />
          </View>

          <View style={styles.promoContent}>
            <Text style={styles.promoTitle}>
              Un nuevo evento comienza aquí
            </Text>
            <Text style={styles.promoDescription}>
              Crea un espacio para organizar tus videos 360°.
            </Text>
          </View>

          <ChevronRight
            size={21}
            color="#17200D"
          />
        </Pressable>

        {/* Buscador */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            Tus eventos
          </Text>
          <Text style={styles.sectionCount}>
            {events.length} en total
          </Text>
        </View>

        <View style={styles.searchContainer}>
          <Search
            size={19}
            color={COLORS.textTertiary}
          />

          <TextInput
            style={styles.searchInput}
            placeholder="Buscar evento o ubicación..."
            placeholderTextColor={COLORS.textTertiary}
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
          />

          {search.length > 0 && (
            <Pressable onPress={() => setSearch('')}>
              <X
                size={18}
                color={COLORS.textSecondary}
              />
            </Pressable>
          )}
        </View>

        {/* Filtros */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filters}
        >
          {FILTERS.map((filter) => {
            const active = selectedFilter === filter;

            return (
              <Pressable
                key={filter}
                onPress={() => setSelectedFilter(filter)}
                style={[
                  styles.filterButton,
                  active && styles.filterButtonActive,
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    active && styles.filterTextActive,
                  ]}
                >
                  {filter}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Lista de eventos */}
        <View style={styles.eventsList}>
          {filteredEvents.length > 0 ? (
            filteredEvents.map(renderEventCard)
          ) : (
            <View style={styles.emptyState}>
              <View style={styles.emptyIcon}>
                <FolderOpen
                  size={35}
                  color={COLORS.primary}
                  strokeWidth={1.6}
                />
              </View>

              <Text style={styles.emptyTitle}>
                {search.length > 0
                  ? 'No encontramos resultados'
                  : selectedFilter !== 'Todos'
                    ? 'No hay eventos en esta categoría'
                    : 'Todavía no tienes eventos'}
              </Text>

              <Text style={styles.emptyDescription}>
                {search.length > 0
                  ? 'Intenta buscar con otro nombre o ubicación.'
                  : selectedFilter !== 'Todos'
                    ? 'Prueba con otro filtro para ver tus eventos.'
                    : 'Crea tu primer evento y comienza a organizar tus grabaciones 360°.'}
              </Text>

              {events.length === 0 && (
                <Pressable
                  style={styles.emptyButton}
                  onPress={openCreateModal}
                >
                  <Plus size={17} color="#17200D" />
                  <Text style={styles.emptyButtonText}>
                    Crear mi primer evento
                  </Text>
                </Pressable>
              )}

              {search.length > 0 && (
                <Pressable
                  onPress={() => setSearch('')}
                  style={styles.clearSearchButton}
                >
                  <Text style={styles.clearSearchText}>
                    Limpiar búsqueda
                  </Text>
                </Pressable>
              )}
            </View>
          )}
        </View>

        {/* Nota inferior */}
        <View style={styles.footerNote}>
          <View style={styles.footerNoteDot} />
          <Text style={styles.footerNoteText}>
            Tus eventos estarán disponibles sin conexión
            cuando implementemos el almacenamiento local.
          </Text>
        </View>
      </ScrollView>

      {/* Modal para crear evento */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHandle} />

            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalEyebrow}>
                  NUEVA EXPERIENCIA
                </Text>
                <Text style={styles.modalTitle}>
                  Crear evento
                </Text>
              </View>

              <Pressable
                style={styles.closeButton}
                onPress={() => setModalVisible(false)}
              >
                <X
                  size={21}
                  color={COLORS.textSecondary}
                />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={styles.inputLabel}>
                Nombre del evento *
              </Text>

              <TextInput
                style={styles.input}
                placeholder="Ej. Boda de Ana y Carlos"
                placeholderTextColor={COLORS.textTertiary}
                value={eventName}
                onChangeText={setEventName}
                maxLength={70}
              />

              <Text style={styles.inputLabel}>
                Categoría
              </Text>

              <View style={styles.categoryGrid}>
                {CATEGORIES.map((category) => {
                  const active = eventCategory === category;
                  const color = CATEGORY_COLORS[category];

                  return (
                    <Pressable
                      key={category}
                      style={[
                        styles.categoryOption,
                        active && {
                          borderColor: color,
                          backgroundColor: `${color}18`,
                        },
                      ]}
                      onPress={() => setEventCategory(category)}
                    >
                      <View
                        style={[
                          styles.categoryOptionDot,
                          { backgroundColor: color },
                        ]}
                      />
                      <Text
                        style={[
                          styles.categoryOptionText,
                          active && { color },
                        ]}
                      >
                        {category}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.inputLabel}>
                Fecha del evento
              </Text>

              <TextInput
                style={styles.input}
                placeholder="AAAA-MM-DD"
                placeholderTextColor={COLORS.textTertiary}
                value={eventDate}
                onChangeText={setEventDate}
                keyboardType="numbers-and-punctuation"
                maxLength={10}
              />

              <Text style={styles.inputHint}>
                Formato: año-mes-día. Ejemplo: 2026-12-25.
              </Text>

              <Text style={styles.inputLabel}>
                Ubicación
              </Text>

              <TextInput
                style={styles.input}
                placeholder="Ej. Salón de eventos, Oaxaca"
                placeholderTextColor={COLORS.textTertiary}
                value={eventLocation}
                onChangeText={setEventLocation}
                maxLength={100}
              />

              <Pressable
                style={({ pressed }) => [
                  styles.createButton,
                  pressed && styles.buttonPressed,
                ]}
                onPress={createEvent}
              >
                <Plus size={19} color="#17200D" />
                <Text style={styles.createButtonText}>
                  Crear evento
                </Text>
              </Pressable>

              <Pressable
                style={styles.cancelButton}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>
                  Cancelar
                </Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  scrollContent: {
    paddingHorizontal: 21,
    paddingTop: 17,
    paddingBottom: 110,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 25,
  },

  eyebrow: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 2,
    marginBottom: 7,
  },

  title: {
    color: COLORS.text,
    fontSize: 31,
    fontWeight: '900',
    letterSpacing: -1.2,
  },

  titleDot: {
    color: COLORS.primary,
  },

  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 6,
  },

  addButton: {
    width: 49,
    height: 49,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  buttonPressed: {
    opacity: 0.75,
    transform: [{ scale: 0.97 }],
  },

  statsContainer: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },

  statCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 12,
  },

  statIcon: {
    width: 35,
    height: 35,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },

  statValue: {
    color: COLORS.text,
    fontSize: 23,
    fontWeight: '900',
  },

  statLabel: {
    color: COLORS.textTertiary,
    fontSize: 10,
    fontWeight: '700',
    marginTop: 4,
  },

  promoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: 15,
    padding: 15,
    marginBottom: 29,
  },

  promoIcon: {
    width: 43,
    height: 43,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.38)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  promoContent: {
    flex: 1,
  },

  promoTitle: {
    color: '#17200D',
    fontSize: 13,
    fontWeight: '900',
  },

  promoDescription: {
    color: '#34451F',
    fontSize: 10,
    lineHeight: 15,
    marginTop: 4,
  },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },

  sectionTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '900',
  },

  sectionCount: {
    color: COLORS.textTertiary,
    fontSize: 11,
    fontWeight: '600',
  },

  searchContainer: {
    height: 49,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    gap: 10,
  },

  searchInput: {
    flex: 1,
    color: COLORS.text,
    fontSize: 12,
    paddingVertical: 0,
  },

  filters: {
    gap: 9,
    paddingVertical: 17,
  },

  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 9,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  filterButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },

  filterText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },

  filterTextActive: {
    color: '#17200D',
    fontWeight: '900',
  },

  eventsList: {
    gap: 13,
  },

  eventCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    overflow: 'hidden',
  },

  cardPressed: {
    opacity: 0.8,
  },

  eventAccent: {
    width: 4,
  },

  eventCardContent: {
    flex: 1,
    padding: 14,
  },

  eventCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  eventDate: {
    width: 49,
    height: 55,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceElevated,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  eventDateDay: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '900',
  },

  eventDateMonth: {
    color: COLORS.primary,
    fontSize: 9,
    fontWeight: '900',
    marginTop: 1,
  },

  eventMainInfo: {
    flex: 1,
  },

  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 5,
  },

  categoryDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },

  categoryText: {
    fontSize: 9,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },

  eventName: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '900',
  },

  eventLocation: {
    color: COLORS.textTertiary,
    fontSize: 10,
    marginTop: 4,
  },

  eventDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginTop: 13,
    marginBottom: 11,
  },

  eventCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  eventMetadata: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  eventMetadataText: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: '600',
  },

  emptyState: {
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 15,
    paddingHorizontal: 22,
    paddingVertical: 30,
    marginTop: 4,
  },

  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 22,
    backgroundColor: 'rgba(178,232,90,0.09)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 17,
  },

  emptyTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '900',
    textAlign: 'center',
  },

  emptyDescription: {
    color: COLORS.textSecondary,
    fontSize: 12,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 9,
    maxWidth: 260,
  },

  emptyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingHorizontal: 17,
    paddingVertical: 12,
    marginTop: 21,
  },

  emptyButtonText: {
    color: '#17200D',
    fontSize: 11,
    fontWeight: '900',
  },

  clearSearchButton: {
    padding: 12,
    marginTop: 10,
  },

  clearSearchText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '800',
  },

  footerNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginTop: 23,
    paddingHorizontal: 4,
  },

  footerNoteDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
  },

  footerNoteText: {
    flex: 1,
    color: COLORS.textTertiary,
    fontSize: 10,
    lineHeight: 15,
  },

  // Modal
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.72)',
  },

  modalContainer: {
    maxHeight: '90%',
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 30,
  },

  modalHandle: {
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.textTertiary,
    alignSelf: 'center',
    marginBottom: 23,
  },

  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 25,
  },

  modalEyebrow: {
    color: COLORS.primary,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.8,
    marginBottom: 6,
  },

  modalTitle: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: '900',
  },

  closeButton: {
    width: 39,
    height: 39,
    borderRadius: 11,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  inputLabel: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 9,
    marginTop: 17,
  },

  input: {
    height: 49,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    paddingHorizontal: 14,
    color: COLORS.text,
    fontSize: 12,
  },

  inputHint: {
    color: COLORS.textTertiary,
    fontSize: 10,
    marginTop: 7,
  },

  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },

  categoryOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 9,
    paddingHorizontal: 11,
    paddingVertical: 10,
  },

  categoryOptionDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },

  categoryOptionText: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: '700',
  },

  createButton: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    marginTop: 27,
  },

  createButtonText: {
    color: '#17200D',
    fontSize: 13,
    fontWeight: '900',
  },

  cancelButton: {
    alignItems: 'center',
    paddingVertical: 15,
  },

  cancelButtonText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
});
