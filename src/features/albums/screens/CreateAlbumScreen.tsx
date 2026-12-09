
import { useCallback, useState } from 'react';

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
    ArrowLeft,
    CheckCircle2,
    FolderPlus,
    Images,
    Sparkles,
} from 'lucide-react-native';

import AlbumForm from '../components/AlbumForm';
import { useAlbum } from '../hooks/useAlbum';

import type {
    Album,
    CreateAlbumInput,
    UpdateAlbumInput,
} from '../types/album.types';

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface CreateAlbumScreenProps {
  eventId: string;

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
  surfaceLight: '#F8F9F5',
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
// Main component
// -----------------------------------------------------------------------------

function CreateAlbumScreenComponent({
  eventId,
  onBack,
  onCancel,
  onSuccess,
  style,
  testID,
}: CreateAlbumScreenProps) {
  const {
    createAlbum,
  } = useAlbum({
    autoLoad: false,
  });

  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdAlbum, setCreatedAlbum] = useState(false);

  // ---------------------------------------------------------------------------
  // Navigation
  // ---------------------------------------------------------------------------

  const handleBack = useCallback(() => {
    if (creating) {
      return;
    }

    if (onCancel) {
      onCancel();
      return;
    }

    onBack?.();
  }, [creating, onBack, onCancel]);

  // ---------------------------------------------------------------------------
  // Create album
  // ---------------------------------------------------------------------------

  const handleSubmit = useCallback(
    async (
      values: CreateAlbumInput | UpdateAlbumInput,
    ) => {
      if (creating) {
        return;
      }

      setError(null);
      setCreating(true);

      try {
        const input: CreateAlbumInput = {
          ...(values as CreateAlbumInput),
          eventId,
        };

        const result = await createAlbum(input);

        if (!result) {
          throw new Error(
            'No fue posible crear el álbum.',
          );
        }

        setCreatedAlbum(true);

        onSuccess?.(result);
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Ocurrió un error al crear el álbum.';

        setError(message);
      } finally {
        setCreating(false);
      }
    },
    [
      creating,
      createAlbum,
      eventId,
      onSuccess,
    ],
  );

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
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >
        {/* Header */}

        <View style={styles.header}>
          <Pressable
            onPress={handleBack}
            disabled={creating}
            style={styles.backButton}
            accessibilityRole="button"
            accessibilityLabel="Volver"
          >
            <ArrowLeft
              size={19}
              color={COLORS.text}
            />
          </Pressable>

          <View style={styles.headerTextContainer}>
            <Text style={styles.eyebrow}>
              BOOTH360 / ÁLBUMES
            </Text>

            <Text style={styles.headerTitle}>
              Nuevo álbum
            </Text>
          </View>

          <View style={styles.headerIcon}>
            <FolderPlus
              size={20}
              color={COLORS.text}
            />
          </View>
        </View>

        {/* Introduction */}

        <View style={styles.introduction}>
          <View style={styles.introductionIcon}>
            <Images
              size={25}
              color={COLORS.text}
              strokeWidth={1.8}
            />
          </View>

          <View style={styles.introductionContent}>
            <Text style={styles.introductionTitle}>
              Organiza tus momentos
            </Text>

            <Text style={styles.introductionDescription}>
              Crea un álbum para reunir los videos de tu evento
              y compartirlos fácilmente con tus invitados.
            </Text>
          </View>
        </View>

        {/* Event information */}

        <View style={styles.eventNotice}>
          <View style={styles.eventNoticeIcon}>
            <CheckCircle2
              size={17}
              color={COLORS.success}
            />
          </View>

          <View style={styles.eventNoticeContent}>
            <Text style={styles.eventNoticeTitle}>
              Álbum asociado al evento
            </Text>

            <Text style={styles.eventNoticeDescription}>
              Este álbum se guardará dentro del evento seleccionado.
            </Text>
          </View>
        </View>

        {/* Form */}

        <View style={styles.formContainer}>
          <View style={styles.formHeading}>
            <View>
              <Text style={styles.formTitle}>
                Configuración del álbum
              </Text>

              <Text style={styles.formDescription}>
                Completa los datos para crear tu álbum.
              </Text>
            </View>

            <View style={styles.requiredBadge}>
              <Text style={styles.requiredBadgeText}>
                NUEVO
              </Text>
            </View>
          </View>

          {createdAlbum ? (
            <View style={styles.successContainer}>
              <View style={styles.successIcon}>
                <CheckCircle2
                  size={34}
                  color={COLORS.success}
                />
              </View>

              <Text style={styles.successTitle}>
                ¡Álbum creado!
              </Text>

              <Text style={styles.successDescription}>
                Tu álbum se creó correctamente y ya está
                asociado al evento.
              </Text>
            </View>
          ) : (
            <AlbumForm
              eventId={eventId}
              onSubmit={handleSubmit}
              onCancel={handleBack}
              submitLabel="Crear álbum"
              loading={creating}
              error={error ?? undefined}
            />
          )}
        </View>

        {/* Information */}

        <View style={styles.tipCard}>
          <View style={styles.tipIcon}>
            <Sparkles
              size={18}
              color={COLORS.text}
            />
          </View>

          <View style={styles.tipContent}>
            <Text style={styles.tipTitle}>
              Consejo Booth360
            </Text>

            <Text style={styles.tipDescription}>
              Puedes crear tu álbum sin conexión a internet.
              Los videos y la información se conservarán
              localmente para sincronizarlos posteriormente.
            </Text>
          </View>
        </View>

        {/* Footer */}

        <Text style={styles.footer}>
          BOOTH360 · 360° Event Video Experience
        </Text>
      </ScrollView>

      {creating && (
        <View style={styles.loadingOverlay}>
          <View style={styles.loadingCard}>
            <ActivityIndicator
              size="large"
              color={COLORS.primaryDark}
            />

            <Text style={styles.loadingTitle}>
              Creando álbum...
            </Text>

            <Text style={styles.loadingDescription}>
              Estamos guardando la información.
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
    marginBottom: 22,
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

  headerTextContainer: {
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

  // Introduction

  introduction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    backgroundColor: COLORS.primary,
    borderWidth: 1,
    borderColor: COLORS.primaryDark,
    borderRadius: 6,
    padding: 15,
    marginBottom: 13,
  },

  introductionIcon: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.text,
    borderRadius: 5,
  },

  introductionContent: {
    flex: 1,
    gap: 5,
  },

  introductionTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '900',
  },

  introductionDescription: {
    color: COLORS.text,
    fontSize: 10,
    lineHeight: 16,
    fontWeight: '500',
  },

  // Event notice

  eventNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 5,
    padding: 12,
    marginBottom: 23,
  },

  eventNoticeIcon: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E5F5E9',
    borderRadius: 5,
  },

  eventNoticeContent: {
    flex: 1,
    gap: 3,
  },

  eventNoticeTitle: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '900',
  },

  eventNoticeDescription: {
    color: COLORS.muted,
    fontSize: 9,
    lineHeight: 14,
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
    marginBottom: 18,
  },

  formTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '900',
  },

  formDescription: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 4,
  },

  requiredBadge: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 4,
  },

  requiredBadgeText: {
    color: COLORS.text,
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 0.6,
  },

  // Success

  successContainer: {
    alignItems: 'center',
    paddingVertical: 30,
    gap: 10,
  },

  successIcon: {
    width: 65,
    height: 65,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E5F5E9',
    borderRadius: 8,
    marginBottom: 5,
  },

  successTitle: {
    color: COLORS.text,
    fontSize: 19,
    fontWeight: '900',
  },

  successDescription: {
    color: COLORS.secondary,
    fontSize: 11,
    lineHeight: 17,
    textAlign: 'center',
    maxWidth: 260,
  },

  // Tip

  tipCard: {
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

  tipIcon: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: 5,
  },

  tipContent: {
    flex: 1,
    gap: 5,
  },

  tipTitle: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '900',
  },

  tipDescription: {
    color: COLORS.secondary,
    fontSize: 10,
    lineHeight: 16,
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

  // Loading overlay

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

  loadingTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '900',
  },

  loadingDescription: {
    color: COLORS.muted,
    fontSize: 10,
  },
});

// -----------------------------------------------------------------------------
// Export
// -----------------------------------------------------------------------------

export const CreateAlbumScreen = CreateAlbumScreenComponent;

export default CreateAlbumScreen;
