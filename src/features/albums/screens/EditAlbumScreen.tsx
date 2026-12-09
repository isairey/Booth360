
import { useCallback } from 'react';

import {
    ActivityIndicator,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
    type StyleProp,
    type ViewStyle,
} from 'react-native';

import {
    AlertCircle,
    ArrowLeft,
    CheckCircle2,
    RefreshCw,
} from 'lucide-react-native';

import AlbumForm from '../components/AlbumForm';
import { useAlbum } from '../hooks/useAlbum';

import type {
    Album,
    UpdateAlbumInput,
} from '../types/album.types';

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface EditAlbumScreenProps {
  albumId: string;

  onBack?: () => void;
  onCancel?: () => void;
  onSuccess?: (album: Album) => void;

  style?: StyleProp<ViewStyle>;
  testID?: string;
}

// -----------------------------------------------------------------------------
// Theme
// -----------------------------------------------------------------------------

const COLORS = {
  background: '#F4F3EF',
  surface: '#FFFFFF',
  elevated: '#E9EDE4',

  primary: '#B2E85A',
  primaryDark: '#91C83F',

  text: '#171A15',
  secondary: '#555E50',
  muted: '#737B6E',

  border: '#E3E7DE',

  success: '#269B5D',
  error: '#DC536B',
};

// -----------------------------------------------------------------------------
// Component
// -----------------------------------------------------------------------------

function EditAlbumScreenComponent({
  albumId,
  onBack,
  onCancel,
  onSuccess,
  style,
  testID,
}: EditAlbumScreenProps) {
  const {
    album,
    loading,
    updating,
    error,
    refresh,
    updateAlbum,
  } = useAlbum({
    albumId,
    autoLoad: true,
  });

  // ---------------------------------------------------------------------------
  // Navigation
  // ---------------------------------------------------------------------------

  const handleBack = useCallback(() => {
    if (updating) {
      return;
    }

    if (onCancel) {
      onCancel();
      return;
    }

    onBack?.();
  }, [updating, onBack, onCancel]);

  // ---------------------------------------------------------------------------
  // Update album
  // ---------------------------------------------------------------------------

  const handleSubmit = useCallback(
    async (
      values: UpdateAlbumInput | import('../types/album.types').CreateAlbumInput,
    ) => {
      if (!album || updating) {
        return;
      }

      const result = await updateAlbum(
        values as UpdateAlbumInput,
      );

      if (result) {
        onSuccess?.(result);
      }
    },
    [
      album,
      updating,
      updateAlbum,
      onSuccess,
    ],
  );

  // ---------------------------------------------------------------------------
  // Retry
  // ---------------------------------------------------------------------------

  const handleRetry = useCallback(() => {
    void refresh();
  }, [refresh]);

  // ---------------------------------------------------------------------------
  // Loading state
  // ---------------------------------------------------------------------------

  if (loading && !album) {
    return (
      <View
        testID={testID}
        style={[styles.container, styles.centered, style]}
      >
        <View style={styles.loadingIcon}>
          <ActivityIndicator
            size="large"
            color={COLORS.primaryDark}
          />
        </View>

        <Text style={styles.loadingTitle}>
          Cargando álbum
        </Text>

        <Text style={styles.loadingDescription}>
          Estamos recuperando la información del álbum.
        </Text>
      </View>
    );
  }

  // ---------------------------------------------------------------------------
  // Error / not found state
  // ---------------------------------------------------------------------------

  if (!album) {
    return (
      <View
        testID={testID}
        style={[styles.container, styles.centered, style]}
      >
        <View style={styles.errorIcon}>
          <AlertCircle
            size={30}
            color={COLORS.error}
          />
        </View>

        <Text style={styles.errorTitle}>
          No se pudo cargar el álbum
        </Text>

        <Text style={styles.errorDescription}>
          {error ?? 'El álbum solicitado no está disponible.'}
        </Text>

        <View style={styles.errorActions}>
          <Pressable
            onPress={handleRetry}
            style={styles.retryButton}
            accessibilityRole="button"
          >
            <RefreshCw
              size={16}
              color={COLORS.text}
            />

            <Text style={styles.retryButtonText}>
              Reintentar
            </Text>
          </Pressable>

          <Pressable
            onPress={handleBack}
            style={styles.backTextButton}
            accessibilityRole="button"
          >
            <Text style={styles.backTextButtonLabel}>
              Volver
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  // ---------------------------------------------------------------------------
  // Main render
  // ---------------------------------------------------------------------------

  return (
    <View
      testID={testID}
      style={[styles.container, style]}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >
        {/* Header */}

        <View style={styles.header}>
          <Pressable
            onPress={handleBack}
            disabled={updating}
            style={styles.backButton}
            accessibilityRole="button"
            accessibilityLabel="Volver"
          >
            <ArrowLeft
              size={19}
              color={COLORS.text}
            />
          </Pressable>

          <View style={styles.headerContent}>
            <Text style={styles.eyebrow}>
              BOOTH360 / ÁLBUMES
            </Text>

            <Text style={styles.headerTitle}>
              Editar álbum
            </Text>
          </View>

          <View style={styles.headerIcon}>
            <RefreshCw
              size={19}
              color={COLORS.text}
            />
          </View>
        </View>

        {/* Album summary */}

        <View style={styles.summaryCard}>
          <View style={styles.summaryTop}>
            <View style={styles.summaryIcon}>
              <CheckCircle2
                size={21}
                color={COLORS.text}
              />
            </View>

            <View style={styles.summaryContent}>
              <Text style={styles.summaryEyebrow}>
                EDITANDO ÁLBUM
              </Text>

              <Text
                style={styles.summaryName}
                numberOfLines={2}
              >
                {album.name}
              </Text>
            </View>
          </View>

          <View style={styles.summaryDivider} />

          <View style={styles.summaryStatistics}>
            <View style={styles.statistic}>
              <Text style={styles.statisticValue}>
                {album.statistics.totalVideos}
              </Text>

              <Text style={styles.statisticLabel}>
                Videos
              </Text>
            </View>

            <View style={styles.statisticDivider} />

            <View style={styles.statistic}>
              <Text style={styles.statisticValue}>
                {album.visibility === 'public'
                  ? 'Público'
                  : album.visibility === 'shared'
                    ? 'Compartido'
                    : 'Privado'}
              </Text>

              <Text style={styles.statisticLabel}>
                Visibilidad
              </Text>
            </View>

            <View style={styles.statisticDivider} />

            <View style={styles.statistic}>
              <Text style={styles.statisticValue}>
                {album.storage.provider === 'google-drive'
                  ? 'Drive'
                  : 'Local'}
              </Text>

              <Text style={styles.statisticLabel}>
                Almacenamiento
              </Text>
            </View>
          </View>
        </View>

        {/* Form */}

        <View style={styles.formContainer}>
          <View style={styles.formHeading}>
            <Text style={styles.formTitle}>
              Información del álbum
            </Text>

            <View style={styles.editBadge}>
              <Text style={styles.editBadgeText}>
                EDICIÓN
              </Text>
            </View>
          </View>

          <Text style={styles.formDescription}>
            Modifica los datos y las opciones de acceso
            de este álbum.
          </Text>

          <View style={styles.formContent}>
            <AlbumForm
              album={album}
              eventId={album.eventId}
              onSubmit={handleSubmit}
              onCancel={handleBack}
              submitLabel="Guardar cambios"
              loading={updating}
              error={undefined}
            />
          </View>
        </View>

        {/* Information */}

        <View style={styles.infoCard}>
          <View style={styles.infoIcon}>
            <AlertCircle
              size={18}
              color={COLORS.text}
            />
          </View>

          <View style={styles.infoContent}>
            <Text style={styles.infoTitle}>
              Información importante
            </Text>

            <Text style={styles.infoDescription}>
              Los cambios se guardarán en el almacenamiento
              local. Si el álbum está sincronizado con Google
              Drive, los cambios remotos requerirán una
              sincronización posterior.
            </Text>
          </View>
        </View>

        {/* Footer */}

        <Text style={styles.footer}>
          BOOTH360 · 360° Event Video Experience
        </Text>
      </ScrollView>

      {/* Updating overlay */}

      {updating && (
        <View style={styles.loadingOverlay}>
          <View style={styles.loadingCard}>
            <ActivityIndicator
              size="large"
              color={COLORS.primaryDark}
            />

            <Text style={styles.loadingOverlayTitle}>
              Guardando cambios...
            </Text>

            <Text style={styles.loadingOverlayDescription}>
              Actualizando la información del álbum.
            </Text>
          </View>
        </View>
      )}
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

  centered: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },

  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 35,
  },

  // Header

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    marginBottom: 20,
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

  headerContent: {
    flex: 1,
    gap: 3,
  },

  eyebrow: {
    color: COLORS.muted,
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 1.2,
  },

  headerTitle: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '900',
  },

  headerIcon: {
    width: 39,
    height: 39,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderWidth: 1,
    borderColor: COLORS.text,
    borderRadius: 5,
  },

  // Summary

  summaryCard: {
    backgroundColor: COLORS.primary,
    borderWidth: 1,
    borderColor: COLORS.text,
    borderRadius: 6,
    padding: 15,
    marginBottom: 20,
  },

  summaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  summaryIcon: {
    width: 43,
    height: 43,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.text,
    borderRadius: 5,
  },

  summaryContent: {
    flex: 1,
    gap: 4,
  },

  summaryEyebrow: {
    color: COLORS.secondary,
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 1,
  },

  summaryName: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '900',
  },

  summaryDivider: {
    height: 1,
    backgroundColor: 'rgba(23, 26, 21, 0.2)',
    marginVertical: 14,
  },

  summaryStatistics: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },

  statistic: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },

  statisticValue: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '900',
  },

  statisticLabel: {
    color: COLORS.secondary,
    fontSize: 9,
    fontWeight: '600',
  },

  statisticDivider: {
    width: 1,
    height: 27,
    backgroundColor: 'rgba(23, 26, 21, 0.2)',
  },

  // Form

  formContainer: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 6,
    padding: 14,
  },

  formHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },

  formTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '900',
  },

  editBadge: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 4,
  },

  editBadgeText: {
    color: COLORS.text,
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 0.6,
  },

  formDescription: {
    color: COLORS.muted,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 5,
    marginBottom: 17,
  },

  formContent: {
    marginTop: 2,
  },

  // Info

  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    backgroundColor: COLORS.elevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 5,
    padding: 13,
    marginTop: 17,
  },

  infoIcon: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: 5,
  },

  infoContent: {
    flex: 1,
    gap: 5,
  },

  infoTitle: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '900',
  },

  infoDescription: {
    color: COLORS.secondary,
    fontSize: 10,
    lineHeight: 16,
  },

  // Loading

  loadingIcon: {
    width: 66,
    height: 66,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    marginBottom: 16,
  },

  loadingTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '900',
  },

  loadingDescription: {
    color: COLORS.muted,
    fontSize: 11,
    textAlign: 'center',
    marginTop: 6,
  },

  // Error

  errorIcon: {
    width: 65,
    height: 65,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FCE8EB',
    borderRadius: 8,
    marginBottom: 16,
  },

  errorTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '900',
    textAlign: 'center',
  },

  errorDescription: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 17,
    textAlign: 'center',
    marginTop: 7,
  },

  errorActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 20,
  },

  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    borderWidth: 1,
    borderColor: COLORS.text,
    borderRadius: 5,
    paddingHorizontal: 15,
    paddingVertical: 11,
  },

  retryButtonText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '900',
  },

  backTextButton: {
    paddingHorizontal: 12,
    paddingVertical: 11,
  },

  backTextButtonLabel: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '800',
  },

  // Footer

  footer: {
    color: COLORS.muted,
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 1,
    textAlign: 'center',
    marginTop: 25,
  },

  // Updating overlay

  loadingOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(23, 26, 21, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 25,
    zIndex: 999,
  },

  loadingCard: {
    width: '100%',
    maxWidth: 280,
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 7,
    padding: 24,
    gap: 11,
  },

  loadingOverlayTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '900',
  },

  loadingOverlayDescription: {
    color: COLORS.muted,
    fontSize: 10,
    textAlign: 'center',
  },
});

// -----------------------------------------------------------------------------
// Export
// -----------------------------------------------------------------------------

export const EditAlbumScreen = EditAlbumScreenComponent;

export default EditAlbumScreen;
