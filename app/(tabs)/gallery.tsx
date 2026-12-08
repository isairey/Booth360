
import { useCallback, useMemo, useState } from 'react';

import {
    ActivityIndicator,
    FlatList,
    Modal,
    Pressable,
    RefreshControl,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';

import type { Asset } from 'expo-media-library/legacy';
import * as MediaLibrary from 'expo-media-library/legacy';

import { VideoView, useVideoPlayer } from 'expo-video';

import { useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
    CalendarDays,
    Film,
    Images,
    Play,
    RefreshCw,
    Search,
    Video,
    X,
} from 'lucide-react-native';

const COLORS = {
  background: '#101210',
  surface: '#1C211C',
  surfaceLight: '#252B25',
  border: '#303730',
  primary: '#B2E85A',
  white: '#F5F7F2',
  secondary: '#B8C0B4',
  muted: '#879084',
  error: '#F77F98',
};

type GalleryFilter = 'all' | 'recent';

const PAGE_SIZE = 100;

/**
 * Obtiene un nombre legible a partir de la URI.
 * No depende de la propiedad filename de MediaLibrary.
 */
function getVideoName(uri: string): string {
  const fileName = uri.split('/').pop()?.split('?')[0];

  if (!fileName) {
    return 'Video sin nombre';
  }

  try {
    return decodeURIComponent(fileName);
  } catch {
    return fileName;
  }
}

/**
 * Convierte la duración del video a mm:ss.
 */
function formatDuration(seconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(seconds));

  const minutes = Math.floor(safeSeconds / 60);
  const remainingSeconds = safeSeconds % 60;

  return `${String(minutes).padStart(2, '0')}:${String(
    remainingSeconds,
  ).padStart(2, '0')}`;
}

/**
 * Convierte la fecha de creación a formato español.
 */
function formatDate(timestamp: number): string {
  if (!timestamp) {
    return 'Fecha desconocida';
  }

  return new Date(timestamp).toLocaleDateString('es-MX', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Reproductor de video.
 */
interface VideoPlayerModalProps {
  asset: Asset;
  onClose: () => void;
}

function VideoPlayerModal({
  asset,
  onClose,
}: VideoPlayerModalProps) {
  const player = useVideoPlayer(asset.uri, (videoPlayer) => {
    videoPlayer.loop = false;
  });

  return (
    <View style={styles.playerContainer}>
      <View style={styles.playerHeader}>
        <View style={styles.playerTitleContainer}>
          <Text
            style={styles.playerTitle}
            numberOfLines={1}
          >
            {getVideoName(asset.uri)}
          </Text>

          <Text style={styles.playerSubtitle}>
            {formatDate(asset.creationTime)}
          </Text>
        </View>

        <Pressable
          onPress={onClose}
          style={styles.closeButton}
          accessibilityRole="button"
          accessibilityLabel="Cerrar reproductor"
        >
          <X size={22} color={COLORS.white} />
        </Pressable>
      </View>

      <View style={styles.videoPlayerWrapper}>
        <VideoView
  player={player}
  style={styles.videoPlayer}
  nativeControls
  contentFit="contain"
/>
      </View>

      <View style={styles.playerFooter}>
        <Text style={styles.playerFooterText}>
          {formatDuration(asset.duration)}
        </Text>

        <Text style={styles.playerFooterText}>
          Video almacenado en el dispositivo
        </Text>
      </View>
    </View>
  );
}

/**
 * Pantalla principal de galería.
 */
export default function GalleryScreen() {
  const [videos, setVideos] = useState<Asset[]>([]);
  const [selectedVideo, setSelectedVideo] = useState<Asset | null>(
    null,
  );

  const [hasPermission, setHasPermission] = useState<boolean | null>(
    null,
  );

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [filter, setFilter] = useState<GalleryFilter>('all');
  const [search, setSearch] = useState('');

  /**
   * Consulta los videos de la biblioteca del dispositivo.
   */
  const loadVideos = useCallback(async () => {
    try {
      setError(null);
      setLoading(true);

      const permission =
        await MediaLibrary.getPermissionsAsync();

      setHasPermission(permission.granted);

      if (!permission.granted) {
        setVideos([]);
        return;
      }

      const result = await MediaLibrary.getAssetsAsync({
        first: PAGE_SIZE,
        mediaType: [MediaLibrary.MediaType.video],
        sortBy: [[MediaLibrary.SortBy.creationTime, false]],
      });

      setVideos(result.assets);
    } catch (err) {
      console.error('Error al cargar la galería:', err);

      setError(
        'No fue posible cargar los videos del dispositivo.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  /**
   * Actualiza la galería al entrar en la pestaña.
   */
  useFocusEffect(
    useCallback(() => {
      void loadVideos();
    }, [loadVideos]),
  );

  /**
   * Solicita permisos al usuario.
   */
  const requestGalleryPermission = async () => {
    try {
      setLoading(true);

      const permission =
        await MediaLibrary.requestPermissionsAsync();

      setHasPermission(permission.granted);

      if (permission.granted) {
        await loadVideos();
      } else {
        setLoading(false);
      }
    } catch (err) {
      console.error('Error solicitando permisos:', err);
      setError('No fue posible solicitar los permisos.');
      setLoading(false);
    }
  };

  /**
   * Actualización manual.
   */
  const refreshGallery = async () => {
    setRefreshing(true);
    await loadVideos();
  };

  /**
   * Filtrado de videos.
   */
  const filteredVideos = useMemo(() => {
    let result = [...videos];

    if (filter === 'recent') {
      const sevenDaysAgo =
        Date.now() - 7 * 24 * 60 * 60 * 1000;

      result = result.filter(
        (video) => video.creationTime >= sevenDaysAgo,
      );
    }

    const normalizedSearch = search.trim().toLowerCase();

    if (normalizedSearch) {
      result = result.filter((video) =>
        getVideoName(video.uri)
          .toLowerCase()
          .includes(normalizedSearch),
      );
    }

    return result;
  }, [videos, filter, search]);

  /**
   * Duración total de los videos.
   */
  const totalDuration = useMemo(() => {
    const seconds = videos.reduce(
      (total, video) => total + video.duration,
      0,
    );

    return formatDuration(seconds);
  }, [videos]);

  /**
   * Elemento individual de la galería.
   */
  const renderVideo = ({ item }: { item: Asset }) => {
    return (
      <Pressable
        style={styles.videoCard}
        onPress={() => setSelectedVideo(item)}
        accessibilityRole="button"
        accessibilityLabel={`Reproducir ${getVideoName(item.uri)}`}
      >
        <View style={styles.thumbnail}>
          <View style={styles.thumbnailIcon}>
            <Film size={30} color={COLORS.primary} />
          </View>

          <View style={styles.playButton}>
            <Play
              size={18}
              color={COLORS.background}
              fill={COLORS.background}
            />
          </View>

          <View style={styles.durationBadge}>
            <Text style={styles.durationText}>
              {formatDuration(item.duration)}
            </Text>
          </View>
        </View>

        <View style={styles.videoInfo}>
          <Text
            style={styles.videoName}
            numberOfLines={1}
          >
            {getVideoName(item.uri)}
          </Text>

          <View style={styles.videoDateRow}>
            <CalendarDays
              size={13}
              color={COLORS.muted}
            />

            <Text style={styles.videoDate}>
              {formatDate(item.creationTime)}
            </Text>
          </View>
        </View>
      </Pressable>
    );
  };

  /**
   * Pantalla de permisos.
   */
  if (hasPermission === false && !loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.permissionContainer}>
          <View style={styles.emptyIcon}>
            <Images size={42} color={COLORS.primary} />
          </View>

          <Text style={styles.emptyTitle}>
            Acceso a tu galería
          </Text>

          <Text style={styles.emptyDescription}>
            Booth360 necesita permiso para consultar los videos
            guardados en tu dispositivo.
          </Text>

          <Pressable
            style={styles.primaryButton}
            onPress={requestGalleryPermission}
          >
            <Text style={styles.primaryButtonText}>
              Conceder permisos
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Encabezado */}
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>
            BOOTH360 / MULTIMEDIA
          </Text>

          <Text style={styles.title}>
            Mi galería
          </Text>

          <Text style={styles.subtitle}>
            Todos tus momentos en un solo lugar.
          </Text>
        </View>

        <Pressable
          style={styles.refreshButton}
          onPress={refreshGallery}
          accessibilityRole="button"
          accessibilityLabel="Actualizar galería"
        >
          <RefreshCw
            size={20}
            color={COLORS.primary}
          />
        </Pressable>
      </View>

      {/* Estadísticas */}
      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <View style={styles.statIcon}>
            <Video size={20} color={COLORS.primary} />
          </View>

          <View>
            <Text style={styles.statValue}>
              {videos.length}
            </Text>

            <Text style={styles.statLabel}>
              Videos
            </Text>
          </View>
        </View>

        <View style={styles.statCard}>
          <View style={styles.statIcon}>
            <CalendarDays
              size={20}
              color={COLORS.secondary}
            />
          </View>

          <View>
            <Text style={styles.statValue}>
              {totalDuration}
            </Text>

            <Text style={styles.statLabel}>
              Duración total
            </Text>
          </View>
        </View>
      </View>

      {/* Buscador */}
      <View style={styles.searchContainer}>
        <Search size={19} color={COLORS.muted} />

        <TextInput
          style={styles.searchInput}
          placeholder="Buscar videos..."
          placeholderTextColor={COLORS.muted}
          value={search}
          onChangeText={setSearch}
          autoCapitalize="none"
          returnKeyType="search"
        />

        {search.length > 0 && (
          <Pressable onPress={() => setSearch('')}>
            <X size={18} color={COLORS.secondary} />
          </Pressable>
        )}
      </View>

      {/* Filtros */}
      <View style={styles.filtersContainer}>
        <Pressable
          style={[
            styles.filterButton,
            filter === 'all' && styles.filterButtonActive,
          ]}
          onPress={() => setFilter('all')}
        >
          <Text
            style={[
              styles.filterText,
              filter === 'all' && styles.filterTextActive,
            ]}
          >
            Todos
          </Text>
        </Pressable>

        <Pressable
          style={[
            styles.filterButton,
            filter === 'recent' && styles.filterButtonActive,
          ]}
          onPress={() => setFilter('recent')}
        >
          <Text
            style={[
              styles.filterText,
              filter === 'recent' && styles.filterTextActive,
            ]}
          >
            Últimos 7 días
          </Text>
        </Pressable>
      </View>

      {/* Contenido */}
      <View style={styles.content}>
        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator
              size="large"
              color={COLORS.primary}
            />

            <Text style={styles.loadingText}>
              Cargando videos...
            </Text>
          </View>
        ) : error ? (
          <View style={styles.centerContainer}>
            <Text style={styles.errorText}>
              {error}
            </Text>

            <Pressable
              style={styles.primaryButton}
              onPress={loadVideos}
            >
              <Text style={styles.primaryButtonText}>
                Intentar nuevamente
              </Text>
            </Pressable>
          </View>
        ) : filteredVideos.length === 0 ? (
          <View style={styles.centerContainer}>
            <View style={styles.emptyIcon}>
              <Film size={38} color={COLORS.primary} />
            </View>

            <Text style={styles.emptyTitle}>
              {search || filter === 'recent'
                ? 'No hay resultados'
                : 'Todavía no tienes videos'}
            </Text>

            <Text style={styles.emptyDescription}>
              {search
                ? 'Intenta con otro término de búsqueda.'
                : filter === 'recent'
                  ? 'No hay videos de los últimos siete días.'
                  : 'Cuando grabes videos con Booth360, aparecerán aquí.'}
            </Text>
          </View>
        ) : (
          <FlatList
            data={filteredVideos}
            renderItem={renderVideo}
            keyExtractor={(item) => item.id}
            numColumns={2}
            columnWrapperStyle={styles.videoRow}
            contentContainerStyle={styles.videoList}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={refreshGallery}
                tintColor={COLORS.primary}
                colors={[COLORS.primary]}
              />
            }
          />
        )}
      </View>

      {/* Modal de reproducción */}
      <Modal
        visible={selectedVideo !== null}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => setSelectedVideo(null)}
      >
        {selectedVideo && (
          <SafeAreaView style={styles.modalContainer}>
            <VideoPlayerModal
              asset={selectedVideo}
              onClose={() => setSelectedVideo(null)}
            />
          </SafeAreaView>
        )}
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  header: {
    paddingHorizontal: 22,
    paddingTop: 16,
    paddingBottom: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  eyebrow: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2,
    marginBottom: 8,
  },

  title: {
    color: COLORS.white,
    fontSize: 30,
    fontWeight: '800',
  },

  subtitle: {
    color: COLORS.secondary,
    fontSize: 13,
    marginTop: 5,
  },

  refreshButton: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  statsContainer: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 22,
    marginBottom: 20,
  },

  statCard: {
    flex: 1,
    minHeight: 82,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  statIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  statValue: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '800',
  },

  statLabel: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 3,
  },

  searchContainer: {
    height: 50,
    marginHorizontal: 22,
    paddingHorizontal: 15,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
  },

  searchInput: {
    flex: 1,
    color: COLORS.white,
    fontSize: 14,
    paddingVertical: 0,
  },

  filtersContainer: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 22,
    paddingVertical: 18,
  },

  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  filterButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },

  filterText: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '700',
  },

  filterTextActive: {
    color: COLORS.background,
  },

  content: {
    flex: 1,
    paddingHorizontal: 22,
  },

  videoList: {
    paddingBottom: 30,
  },

  videoRow: {
    gap: 12,
    marginBottom: 14,
  },

  videoCard: {
    flex: 1,
    overflow: 'hidden',
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  thumbnail: {
    height: 135,
    backgroundColor: COLORS.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },

  thumbnailIcon: {
    width: 62,
    height: 62,
    borderRadius: 20,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },

  playButton: {
    position: 'absolute',
    width: 34,
    height: 34,
    right: 10,
    top: 10,
    borderRadius: 17,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  durationBadge: {
    position: 'absolute',
    right: 9,
    bottom: 9,
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: COLORS.background,
  },

  durationText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '700',
  },

  videoInfo: {
    padding: 11,
  },

  videoName: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
  },

  videoDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 8,
  },

  videoDate: {
    color: COLORS.muted,
    fontSize: 10,
  },

  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 25,
  },

  loadingText: {
    color: COLORS.secondary,
    fontSize: 13,
    marginTop: 14,
  },

  emptyIcon: {
    width: 84,
    height: 84,
    borderRadius: 25,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },

  emptyTitle: {
    color: COLORS.white,
    fontSize: 19,
    fontWeight: '800',
    textAlign: 'center',
  },

  emptyDescription: {
    color: COLORS.secondary,
    fontSize: 13,
    lineHeight: 21,
    textAlign: 'center',
    marginTop: 9,
    maxWidth: 280,
  },

  primaryButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: 12,
    marginTop: 22,
  },

  primaryButtonText: {
    color: COLORS.background,
    fontSize: 13,
    fontWeight: '800',
  },

  errorText: {
    color: COLORS.error,
    fontSize: 14,
    textAlign: 'center',
  },

  permissionContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
  },

  modalContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  playerContainer: {
    flex: 1,
    padding: 18,
  },

  playerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },

  playerTitleContainer: {
    flex: 1,
    paddingRight: 15,
  },

  playerTitle: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '800',
  },

  playerSubtitle: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 5,
  },

  closeButton: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },

  videoPlayerWrapper: {
    flex: 1,
    backgroundColor: '#000000',
    borderRadius: 16,
    overflow: 'hidden',
    justifyContent: 'center',
  },

  videoPlayer: {
    width: '100%',
    height: '100%',
  },

  playerFooter: {
    paddingVertical: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  playerFooterText: {
    color: COLORS.secondary,
    fontSize: 11,
  },
});
