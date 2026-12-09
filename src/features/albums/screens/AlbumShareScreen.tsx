
import { useCallback, useEffect, useState } from 'react';

import {
    ActivityIndicator,
    Pressable,
    ScrollView,
    Share,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    View,
    type StyleProp,
    type ViewStyle,
} from 'react-native';

import {
    AlertCircle,
    ArrowLeft,
    Check,
    Copy,
    Globe,
    Link,
    LockKeyhole,
    Share2,
    ShieldCheck,
    Users,
} from 'lucide-react-native';

import { useAlbum } from '../hooks/useAlbum';

import type { UpdateAlbumInput } from '../types/album.types';

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface AlbumShareScreenProps {
  albumId: string;
  onBack?: () => void;
  onPublished?: () => void;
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
};

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

function isValidUrl(value: string): boolean {
  return /^https?:\/\/[^\s]+$/i.test(value.trim());
}

// -----------------------------------------------------------------------------
// Toggle option
// -----------------------------------------------------------------------------

interface PermissionOptionProps {
  icon: React.ComponentType<{
    size?: number;
    color?: string;
    strokeWidth?: number;
  }>;
  title: string;
  description: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
}

function PermissionOption({
  icon: Icon,
  title,
  description,
  value,
  onValueChange,
  disabled = false,
}: PermissionOptionProps) {
  return (
    <View style={styles.permissionOption}>
      <View style={styles.permissionIcon}>
        <Icon
          size={19}
          color={COLORS.text}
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

      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        trackColor={{
          false: COLORS.border,
          true: COLORS.primaryDark,
        }}
        thumbColor="#FFFFFF"
      />
    </View>
  );
}

// -----------------------------------------------------------------------------
// Main screen
// -----------------------------------------------------------------------------

function AlbumShareScreenComponent({
  albumId,
  onBack,
  onPublished,
  style,
  testID,
}: AlbumShareScreenProps) {
  const {
    album,
    loading,
    updating,
    error,
    refresh,
    updateAlbum,
    publishAlbum,
    unpublishAlbum,
  } = useAlbum({
    albumId,
    autoLoad: true,
  });

  const [shareUrl, setShareUrl] = useState('');
  const [visibility, setVisibility] = useState<
    'private' | 'shared' | 'public'
  >('private');

  const [allowGuestAccess, setAllowGuestAccess] =
    useState(true);

  const [allowDownloads, setAllowDownloads] =
    useState(true);

  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const [localError, setLocalError] = useState<string | null>(
    null,
  );

  const [successMessage, setSuccessMessage] = useState<
    string | null
  >(null);

  // ---------------------------------------------------------------------------
  // Initialize form
  // ---------------------------------------------------------------------------

  useEffect(() => {
    if (!album) {
      return;
    }

    setVisibility(album.visibility);
    setAllowGuestAccess(album.allowGuestAccess);
    setAllowDownloads(album.allowDownloads);

    setShareUrl(
      album.qrCode?.shareUrl ??
      album.qrCode?.content ??
      '',
    );
  }, [album?.id]);

  // ---------------------------------------------------------------------------
  // Derived state
  // ---------------------------------------------------------------------------

  const isPublished = album?.status === 'published';

  const isBusy =
    saving ||
    publishing ||
    updating;

  // ---------------------------------------------------------------------------
  // Save permissions
  // ---------------------------------------------------------------------------

  const handleSaveSettings = useCallback(async () => {
    if (!album || isBusy) {
      return;
    }

    setLocalError(null);
    setSuccessMessage(null);
    setSaving(true);

    try {
      const input: UpdateAlbumInput = {
        visibility,
        allowGuestAccess,
        allowDownloads,
      };

      const result = await updateAlbum(input);

      if (!result) {
        throw new Error(
          'No fue posible guardar la configuración.',
        );
      }

      setSuccessMessage(
        'La configuración de acceso se guardó correctamente.',
      );
    } catch (err) {
      setLocalError(
        err instanceof Error
          ? err.message
          : 'Ocurrió un error al guardar los permisos.',
      );
    } finally {
      setSaving(false);
    }
  }, [
    album,
    isBusy,
    visibility,
    allowGuestAccess,
    allowDownloads,
    updateAlbum,
  ]);

  // ---------------------------------------------------------------------------
  // Publish
  // ---------------------------------------------------------------------------

  const handlePublish = useCallback(async () => {
    if (!album || isBusy) {
      return;
    }

    const normalizedUrl = shareUrl.trim();

    if (!normalizedUrl) {
      setLocalError(
        'Necesitas introducir la URL pública del álbum.',
      );
      return;
    }

    if (!isValidUrl(normalizedUrl)) {
      setLocalError(
        'Introduce una URL válida que comience con https:// o http://.',
      );
      return;
    }

    if (!allowGuestAccess) {
      setLocalError(
        'Activa el acceso de invitados antes de publicar.',
      );
      return;
    }

    setLocalError(null);
    setSuccessMessage(null);
    setPublishing(true);

    try {
      const settings: UpdateAlbumInput = {
        visibility,
        allowGuestAccess,
        allowDownloads,
      };

      const updateResult = await updateAlbum(settings);

      if (!updateResult) {
        throw new Error(
          'No fue posible guardar los permisos del álbum.',
        );
      }

      await publishAlbum(normalizedUrl);

      setSuccessMessage(
        'El álbum se publicó correctamente. Ya puedes compartir su enlace.',
      );

      onPublished?.();
    } catch (err) {
      setLocalError(
        err instanceof Error
          ? err.message
          : 'No fue posible publicar el álbum.',
      );
    } finally {
      setPublishing(false);
    }
  }, [
    album,
    isBusy,
    shareUrl,
    allowGuestAccess,
    allowDownloads,
    visibility,
    updateAlbum,
    publishAlbum,
    onPublished,
  ]);

  // ---------------------------------------------------------------------------
  // Unpublish
  // ---------------------------------------------------------------------------

  const handleUnpublish = useCallback(async () => {
    if (!album || isBusy) {
      return;
    }

    setLocalError(null);
    setSuccessMessage(null);
    setSaving(true);

    try {
      await unpublishAlbum();

      setSuccessMessage(
        'El álbum dejó de estar publicado.',
      );
    } catch (err) {
      setLocalError(
        err instanceof Error
          ? err.message
          : 'No fue posible retirar la publicación.',
      );
    } finally {
      setSaving(false);
    }
  }, [
    album,
    isBusy,
    unpublishAlbum,
  ]);

  // ---------------------------------------------------------------------------
  // Share link
  // ---------------------------------------------------------------------------

  const handleShare = useCallback(async () => {
    if (!album) {
      return;
    }

    const url =
      album.qrCode?.shareUrl ??
      shareUrl.trim();

    if (!url) {
      setLocalError(
        'Primero necesitas generar o configurar un enlace.',
      );
      return;
    }

    try {
      await Share.share({
        title: `Álbum: ${album.name}`,
        message: `${album.name}\n\nMira los videos de este evento:\n${url}`,
        url,
      });
    } catch (err) {
      setLocalError(
        err instanceof Error
          ? err.message
          : 'No fue posible compartir el enlace.',
      );
    }
  }, [
    album,
    shareUrl,
  ]);

  // ---------------------------------------------------------------------------
  // Share URL
  // ---------------------------------------------------------------------------

  const handleShareUrl = useCallback(async () => {
    const url =
      album?.qrCode?.shareUrl ??
      shareUrl.trim();

    if (!url) {
      return;
    }

    try {
      await Share.share({
        message: url,
      });
    } catch (err) {
      setLocalError(
        err instanceof Error
          ? err.message
          : 'No fue posible compartir el enlace.',
      );
    }
  }, [
    album,
    shareUrl,
  ]);

  // ---------------------------------------------------------------------------
  // Refresh
  // ---------------------------------------------------------------------------

  const handleRefresh = useCallback(() => {
    void refresh();
  }, [refresh]);

  // ---------------------------------------------------------------------------
  // Loading
  // ---------------------------------------------------------------------------

  if (loading && !album) {
    return (
      <View
        style={[styles.container, styles.centered, style]}
        testID={testID}
      >
        <ActivityIndicator
          size="large"
          color={COLORS.primaryDark}
        />

        <Text style={styles.loadingText}>
          Cargando configuración...
        </Text>
      </View>
    );
  }

  // ---------------------------------------------------------------------------
  // Not found
  // ---------------------------------------------------------------------------

  if (!album) {
    return (
      <View
        style={[styles.container, styles.centered, style]}
        testID={testID}
      >
        <AlertCircle
          size={38}
          color={COLORS.error}
        />

        <Text style={styles.notFoundTitle}>
          No se encontró el álbum
        </Text>

        <Text style={styles.notFoundDescription}>
          {String(error ?? 'No fue posible cargar el álbum.')}
        </Text>

        <Pressable
          onPress={handleRefresh}
          style={styles.retryButton}
        >
          <Text style={styles.retryButtonText}>
            Reintentar
          </Text>
        </Pressable>
      </View>
    );
  }

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <View
      style={[styles.container, style]}
      testID={testID}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >
        {/* Header */}

        <View style={styles.header}>
          <Pressable
            onPress={onBack}
            disabled={isBusy}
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
              Compartir álbum
            </Text>
          </View>

          <View style={styles.headerIcon}>
            <Share2
              size={20}
              color={COLORS.text}
            />
          </View>
        </View>

        {/* Introduction */}

        <View style={styles.introduction}>
          <View style={styles.introductionIcon}>
            <Users
              size={26}
              color={COLORS.text}
            />
          </View>

          <View style={styles.introductionContent}>
            <Text style={styles.introductionTitle}>
              Tus recuerdos, para todos
            </Text>

            <Text style={styles.introductionDescription}>
              Configura cómo podrán acceder tus invitados
              a los videos de este evento.
            </Text>
          </View>
        </View>

        {/* Album summary */}

        <View style={styles.albumCard}>
          <View style={styles.albumCardHeader}>
            <Text style={styles.albumLabel}>
              ÁLBUM
            </Text>

            <View
              style={[
                styles.publicationBadge,
                isPublished && styles.publishedBadge,
              ]}
            >
              <View
                style={[
                  styles.publicationDot,
                  isPublished && styles.publishedDot,
                ]}
              />

              <Text
                style={[
                  styles.publicationText,
                  isPublished && styles.publishedText,
                ]}
              >
                {isPublished ? 'Publicado' : 'Sin publicar'}
              </Text>
            </View>
          </View>

          <Text style={styles.albumName}>
            {album.name}
          </Text>

          <View style={styles.albumStats}>
            <Text style={styles.albumStat}>
              {album.statistics.totalVideos} videos
            </Text>

            <Text style={styles.albumStat}>
              {album.visibility === 'public'
                ? 'Público'
                : album.visibility === 'shared'
                  ? 'Compartido'
                  : 'Privado'}
            </Text>
          </View>
        </View>

        {/* Visibility */}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Visibilidad
          </Text>

          <Text style={styles.sectionDescription}>
            Elige quién puede acceder al álbum.
          </Text>

          <View style={styles.visibilityOptions}>
            <Pressable
              onPress={() => setVisibility('private')}
              disabled={isBusy}
              style={[
                styles.visibilityOption,
                visibility === 'private' &&
                  styles.visibilityOptionSelected,
              ]}
            >
              <View style={styles.visibilityIcon}>
                <LockKeyhole
                  size={20}
                  color={COLORS.text}
                />
              </View>

              <View style={styles.visibilityContent}>
                <Text style={styles.visibilityTitle}>
                  Privado
                </Text>

                <Text style={styles.visibilityDescription}>
                  Solo administración y propietario.
                </Text>
              </View>

              <View
                style={[
                  styles.radio,
                  visibility === 'private' && styles.radioSelected,
                ]}
              >
                {visibility === 'private' && (
                  <View style={styles.radioInner} />
                )}
              </View>
            </Pressable>

            <Pressable
              onPress={() => setVisibility('shared')}
              disabled={isBusy}
              style={[
                styles.visibilityOption,
                visibility === 'shared' &&
                  styles.visibilityOptionSelected,
              ]}
            >
              <View style={styles.visibilityIcon}>
                <Users
                  size={20}
                  color={COLORS.text}
                />
              </View>

              <View style={styles.visibilityContent}>
                <Text style={styles.visibilityTitle}>
                  Compartido
                </Text>

                <Text style={styles.visibilityDescription}>
                  Personas que tengan el enlace.
                </Text>
              </View>

              <View
                style={[
                  styles.radio,
                  visibility === 'shared' && styles.radioSelected,
                ]}
              >
                {visibility === 'shared' && (
                  <View style={styles.radioInner} />
                )}
              </View>
            </Pressable>

            <Pressable
              onPress={() => setVisibility('public')}
              disabled={isBusy}
              style={[
                styles.visibilityOption,
                visibility === 'public' &&
                  styles.visibilityOptionSelected,
              ]}
            >
              <View style={styles.visibilityIcon}>
                <Globe
                  size={20}
                  color={COLORS.text}
                />
              </View>

              <View style={styles.visibilityContent}>
                <Text style={styles.visibilityTitle}>
                  Público
                </Text>

                <Text style={styles.visibilityDescription}>
                  Cualquier persona con acceso al enlace.
                </Text>
              </View>

              <View
                style={[
                  styles.radio,
                  visibility === 'public' && styles.radioSelected,
                ]}
              >
                {visibility === 'public' && (
                  <View style={styles.radioInner} />
                )}
              </View>
            </Pressable>
          </View>
        </View>

        {/* Permissions */}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Permisos de invitados
          </Text>

          <Text style={styles.sectionDescription}>
            Controla qué podrán hacer las personas que visiten
            el álbum.
          </Text>

          <View style={styles.permissionsCard}>
            <PermissionOption
              icon={Users}
              title="Permitir acceso"
              description="Los invitados podrán abrir el álbum."
              value={allowGuestAccess}
              onValueChange={setAllowGuestAccess}
              disabled={isBusy}
            />

            <View style={styles.permissionDivider} />

            <PermissionOption
              icon={Copy}
              title="Permitir descargas"
              description="Los invitados podrán descargar los videos."
              value={allowDownloads}
              onValueChange={setAllowDownloads}
              disabled={isBusy || !allowGuestAccess}
            />
          </View>
        </View>

        {/* Public URL */}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Enlace para invitados
          </Text>

          <Text style={styles.sectionDescription}>
            Introduce la dirección de la galería web del álbum.
          </Text>

          <View style={styles.urlCard}>
            <View style={styles.urlHeading}>
              <View style={styles.urlIcon}>
                <Link
                  size={18}
                  color={COLORS.text}
                />
              </View>

              <Text style={styles.urlTitle}>
                URL pública
              </Text>
            </View>

            <TextInput
              value={shareUrl}
              onChangeText={(value) => {
                setShareUrl(value);
                setLocalError(null);
                setSuccessMessage(null);
              }}
              placeholder="https://tusitio.com/album/..."
              placeholderTextColor={COLORS.muted}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              editable={!isBusy}
              style={styles.urlInput}
              accessibilityLabel="URL pública del álbum"
            />

            <Text style={styles.urlHint}>
              Esta dirección debe estar alojada en un sitio
              accesible desde internet. Un identificador local
              o una ruta de tu teléfono no funcionará para invitados.
            </Text>

            {isPublished && (
              <Pressable
                onPress={handleShareUrl}
                style={styles.shareLinkButton}
              >
                <Copy
                  size={16}
                  color={COLORS.text}
                />

                <Text style={styles.shareLinkText}>
                  Compartir enlace
                </Text>
              </Pressable>
            )}
          </View>
        </View>

        {/* Privacy note */}

        <View style={styles.privacyCard}>
          <ShieldCheck
            size={22}
            color={COLORS.success}
          />

          <View style={styles.privacyContent}>
            <Text style={styles.privacyTitle}>
              Control de acceso
            </Text>

            <Text style={styles.privacyDescription}>
              Estos permisos se guardan en Booth360. Para
              aplicarlos a una galería alojada externamente,
              el servicio que sirve esa galería también debe
              respetar la configuración de acceso y descarga.
            </Text>
          </View>
        </View>

        {/* Messages */}

        {localError && (
          <View style={styles.errorMessage}>
            <AlertCircle
              size={17}
              color={COLORS.error}
            />

            <Text style={styles.errorText}>
              {localError}
            </Text>
          </View>
        )}

        {successMessage && (
          <View style={styles.successMessage}>
            <Check
              size={17}
              color={COLORS.success}
            />

            <Text style={styles.successText}>
              {successMessage}
            </Text>
          </View>
        )}

        {/* Actions */}

        <View style={styles.actions}>
          <Pressable
            onPress={handleSaveSettings}
            disabled={isBusy}
            style={[
              styles.saveButton,
              isBusy && styles.disabledButton,
            ]}
          >
            {saving ? (
              <ActivityIndicator
                size="small"
                color={COLORS.text}
              />
            ) : (
              <Check
                size={17}
                color={COLORS.text}
              />
            )}

            <Text style={styles.saveButtonText}>
              {saving
                ? 'Guardando...'
                : 'Guardar configuración'}
            </Text>
          </Pressable>

          {isPublished ? (
            <>
              <Pressable
                onPress={handleShare}
                disabled={isBusy}
                style={styles.shareButton}
              >
                <Share2
                  size={17}
                  color={COLORS.text}
                />

                <Text style={styles.shareButtonText}>
                  Compartir con invitados
                </Text>
              </Pressable>

              <Pressable
                onPress={handleUnpublish}
                disabled={isBusy}
                style={styles.unpublishButton}
              >
                <Text style={styles.unpublishButtonText}>
                  Retirar publicación
                </Text>
              </Pressable>
            </>
          ) : (
            <Pressable
              onPress={handlePublish}
              disabled={isBusy}
              style={[
                styles.publishButton,
                isBusy && styles.disabledButton,
              ]}
            >
              {publishing ? (
                <ActivityIndicator
                  size="small"
                  color={COLORS.text}
                />
              ) : (
                <Globe
                  size={17}
                  color={COLORS.text}
                />
              )}

              <Text style={styles.publishButtonText}>
                {publishing
                  ? 'Publicando...'
                  : 'Publicar álbum'}
              </Text>
            </Pressable>
          )}
        </View>

        {/* Footer */}

        <Text style={styles.footer}>
          BOOTH360 · 360° Event Video Experience
        </Text>
      </ScrollView>

      {/* Busy overlay */}

      {isBusy && (
        <View style={styles.loadingOverlay}>
          <View style={styles.loadingCard}>
            <ActivityIndicator
              size="large"
              color={COLORS.primaryDark}
            />

            <Text style={styles.loadingTitle}>
              {publishing
                ? 'Publicando álbum...'
                : saving
                  ? 'Guardando cambios...'
                  : 'Actualizando...'}
            </Text>

            <Text style={styles.loadingDescription}>
              Espera un momento.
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
    padding: 25,
    gap: 12,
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
    marginBottom: 16,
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
  },

  // Album

  albumCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 6,
    padding: 14,
    marginBottom: 22,
  },

  albumCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  albumLabel: {
    color: COLORS.muted,
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 1.1,
  },

  publicationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.elevated,
    borderRadius: 4,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },

  publishedBadge: {
    backgroundColor: '#E5F5E9',
  },

  publicationDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.muted,
  },

  publishedDot: {
    backgroundColor: COLORS.success,
  },

  publicationText: {
    color: COLORS.muted,
    fontSize: 9,
    fontWeight: '900',
  },

  publishedText: {
    color: COLORS.success,
  },

  albumName: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '900',
    marginTop: 12,
  },

  albumStats: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 9,
  },

  albumStat: {
    color: COLORS.secondary,
    fontSize: 10,
    fontWeight: '700',
  },

  // Sections

  section: {
    marginBottom: 22,
  },

  sectionTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '900',
  },

  sectionDescription: {
    color: COLORS.muted,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 5,
    marginBottom: 12,
  },

  // Visibility

  visibilityOptions: {
    gap: 9,
  },

  visibilityOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 5,
    padding: 12,
  },

  visibilityOptionSelected: {
    borderColor: COLORS.primaryDark,
    backgroundColor: '#F8FBEF',
  },

  visibilityIcon: {
    width: 39,
    height: 39,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.elevated,
    borderRadius: 5,
  },

  visibilityContent: {
    flex: 1,
    gap: 4,
  },

  visibilityTitle: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '900',
  },

  visibilityDescription: {
    color: COLORS.muted,
    fontSize: 9,
    lineHeight: 13,
  },

  radio: {
    width: 18,
    height: 18,
    borderWidth: 1.5,
    borderColor: COLORS.muted,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },

  radioSelected: {
    borderColor: COLORS.primaryDark,
  },

  radioInner: {
    width: 9,
    height: 9,
    backgroundColor: COLORS.primaryDark,
    borderRadius: 5,
  },

  // Permissions

  permissionsCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 6,
    paddingHorizontal: 12,
  },

  permissionOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 13,
  },

  permissionIcon: {
    width: 37,
    height: 37,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: 5,
  },

  permissionContent: {
    flex: 1,
    gap: 4,
  },

  permissionTitle: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '900',
  },

  permissionDescription: {
    color: COLORS.muted,
    fontSize: 9,
    lineHeight: 13,
  },

  permissionDivider: {
    height: 1,
    backgroundColor: COLORS.border,
  },

  // URL

  urlCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 6,
    padding: 13,
  },

  urlHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginBottom: 12,
  },

  urlIcon: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: 5,
  },

  urlTitle: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '900',
  },

  urlInput: {
    minHeight: 45,
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 5,
    paddingHorizontal: 11,
    color: COLORS.text,
    fontSize: 11,
  },

  urlHint: {
    color: COLORS.muted,
    fontSize: 9,
    lineHeight: 15,
    marginTop: 9,
  },

  shareLinkButton: {
    minHeight: 39,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.elevated,
    borderRadius: 5,
    marginTop: 12,
  },

  shareLinkText: {
    color: COLORS.text,
    fontSize: 10,
    fontWeight: '900',
  },

  // Privacy

  privacyCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    backgroundColor: '#E5F5E9',
    borderWidth: 1,
    borderColor: '#C9E9D1',
    borderRadius: 5,
    padding: 13,
    marginBottom: 17,
  },

  privacyContent: {
    flex: 1,
    gap: 5,
  },

  privacyTitle: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '900',
  },

  privacyDescription: {
    color: COLORS.secondary,
    fontSize: 9,
    lineHeight: 15,
  },

  // Messages

  errorMessage: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    backgroundColor: '#FCE8EB',
    borderWidth: 1,
    borderColor: '#F3CDD3',
    borderRadius: 5,
    padding: 12,
    marginBottom: 12,
  },

  errorText: {
    flex: 1,
    color: COLORS.error,
    fontSize: 10,
    lineHeight: 15,
    fontWeight: '700',
  },

  successMessage: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: '#E5F5E9',
    borderWidth: 1,
    borderColor: '#C9E9D1',
    borderRadius: 5,
    padding: 12,
    marginBottom: 12,
  },

  successText: {
    flex: 1,
    color: COLORS.success,
    fontSize: 10,
    lineHeight: 15,
    fontWeight: '700',
  },

  // Actions

  actions: {
    gap: 10,
  },

  saveButton: {
    minHeight: 45,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 5,
  },

  saveButtonText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '900',
  },

  publishButton: {
    minHeight: 47,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    backgroundColor: COLORS.primary,
    borderWidth: 1,
    borderColor: COLORS.primaryDark,
    borderRadius: 5,
  },

  publishButtonText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '900',
  },

  shareButton: {
    minHeight: 45,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    backgroundColor: COLORS.primary,
    borderWidth: 1,
    borderColor: COLORS.primaryDark,
    borderRadius: 5,
  },

  shareButtonText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '900',
  },

  unpublishButton: {
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: '#F3CDD3',
    borderRadius: 5,
  },

  unpublishButtonText: {
    color: COLORS.error,
    fontSize: 10,
    fontWeight: '900',
  },

  disabledButton: {
    opacity: 0.55,
  },

  // Loading and not found

  loadingText: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '700',
  },

  notFoundTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '900',
  },

  notFoundDescription: {
    color: COLORS.muted,
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 17,
  },

  retryButton: {
    backgroundColor: COLORS.primary,
    borderWidth: 1,
    borderColor: COLORS.primaryDark,
    borderRadius: 5,
    paddingHorizontal: 18,
    paddingVertical: 10,
    marginTop: 8,
  },

  retryButtonText: {
    color: COLORS.text,
    fontSize: 10,
    fontWeight: '900',
  },

  // Footer

  footer: {
    color: COLORS.muted,
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 1,
    textAlign: 'center',
    marginTop: 24,
  },

  // Overlay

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
    textAlign: 'center',
  },
});

// -----------------------------------------------------------------------------
// Export
// -----------------------------------------------------------------------------

export const AlbumShareScreen = AlbumShareScreenComponent;

export default AlbumShareScreen;
