
import { useCallback, useEffect, useState } from 'react';

import {
    ActivityIndicator,
    Pressable,
    ScrollView,
    Share,
    StyleSheet,
    Text,
    TextInput,
    View,
    type StyleProp,
    type ViewStyle,
} from 'react-native';

import QRCode from 'react-native-qrcode-svg';

import {
    AlertCircle,
    ArrowLeft,
    Check,
    Copy,
    ExternalLink,
    Link,
    QrCode,
    RefreshCw,
    Share2,
    Trash2,
} from 'lucide-react-native';

import { useAlbum } from '../hooks/useAlbum';

import type {
    Album,
    AlbumQRCode,
} from '../types/album.types';

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface AlbumQRScreenProps {
  albumId: string;

  onBack?: () => void;
  onShare?: (album: Album) => void;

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
  try {
    const url = new URL(value);

    return (
      url.protocol === 'https:' ||
      url.protocol === 'http:'
    );
  } catch {
    return false;
  }
}

function createQRCodeId(): string {
  return `album-qr-${Date.now()}`;
}

function formatDate(value?: string): string {
  if (!value) {
    return 'Sin fecha';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Fecha desconocida';
  }

  return date.toLocaleString('es-MX', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// -----------------------------------------------------------------------------
// Status configuration
// -----------------------------------------------------------------------------

const QR_STATUS: Record<
  AlbumQRCode['status'],
  {
    label: string;
    color: string;
    background: string;
  }
> = {
  'not-generated': {
    label: 'Sin generar',
    color: COLORS.muted,
    background: COLORS.elevated,
  },

  generated: {
    label: 'Generado',
    color: COLORS.warning,
    background: '#FFF2D7',
  },

  ready: {
    label: 'Listo para compartir',
    color: COLORS.success,
    background: '#E5F5E9',
  },

  expired: {
    label: 'Expirado',
    color: COLORS.error,
    background: '#FCE8EB',
  },

  revoked: {
    label: 'Revocado',
    color: COLORS.error,
    background: '#FCE8EB',
  },
};

// -----------------------------------------------------------------------------
// Status badge
// -----------------------------------------------------------------------------

interface StatusBadgeProps {
  status: AlbumQRCode['status'];
}

function StatusBadge({ status }: StatusBadgeProps) {
  const config = QR_STATUS[status];

  return (
    <View
      style={[
        styles.statusBadge,
        { backgroundColor: config.background },
      ]}
    >
      <View
        style={[
          styles.statusDot,
          { backgroundColor: config.color },
        ]}
      />

      <Text
        style={[
          styles.statusText,
          { color: config.color },
        ]}
      >
        {config.label}
      </Text>
    </View>
  );
}

// -----------------------------------------------------------------------------
// Main component
// -----------------------------------------------------------------------------

function AlbumQRScreenComponent({
  albumId,
  onBack,
  onShare,
  style,
  testID,
}: AlbumQRScreenProps) {
  const {
    album,
    loading,
    error,
    refresh,
    setQRCode,
    removeQRCode,
  } = useAlbum({
    albumId,
    autoLoad: true,
  });

  const [shareUrl, setShareUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [localError, setLocalError] = useState<string | null>(
    null,
  );
  const [successMessage, setSuccessMessage] = useState<
    string | null
  >(null);

  // ---------------------------------------------------------------------------
  // Initialize URL
  // ---------------------------------------------------------------------------

  useEffect(() => {
    if (!album) {
      return;
    }

    const existingUrl =
      album.qrCode?.shareUrl ??
      album.qrCode?.content ??
      '';

    setShareUrl(existingUrl);
  }, [
    album?.id,
    album?.qrCode?.id,
  ]);

  // ---------------------------------------------------------------------------
  // Navigation
  // ---------------------------------------------------------------------------

  const handleBack = useCallback(() => {
    if (saving || removing) {
      return;
    }

    onBack?.();
  }, [
    saving,
    removing,
    onBack,
  ]);

  // ---------------------------------------------------------------------------
  // Generate QR
  // ---------------------------------------------------------------------------

  const handleGenerateQR = useCallback(async () => {
    if (!album || saving || removing) {
      return;
    }

    const normalizedUrl = shareUrl.trim();

    if (!normalizedUrl) {
      setLocalError(
        'Introduce el enlace que abrirán tus invitados.',
      );
      return;
    }

    if (!isValidUrl(normalizedUrl)) {
      setLocalError(
        'Introduce una URL válida que comience con https:// o http://.',
      );
      return;
    }

    setLocalError(null);
    setSuccessMessage(null);
    setSaving(true);

    try {
      const qrCode: AlbumQRCode = {
        id: createQRCodeId(),
        albumId: album.id,
        contentType: 'album',
        content: normalizedUrl,
        shareUrl: normalizedUrl,
        status: 'generated',
        generatedAt: new Date().toISOString(),
        generatedOffline: true,
        metadata: {
          albumName: album.name,
          generator: 'Booth360',
        },
      };

      const result = await setQRCode(qrCode);

      if (!result) {
        throw new Error(
          'No fue posible guardar el código QR.',
        );
      }

      setSuccessMessage(
        'El código QR se generó y guardó correctamente.',
      );
    } catch (err) {
      setLocalError(
        err instanceof Error
          ? err.message
          : 'Ocurrió un error al generar el código QR.',
      );
    } finally {
      setSaving(false);
    }
  }, [
    album,
    saving,
    removing,
    shareUrl,
    setQRCode,
  ]);

  // ---------------------------------------------------------------------------
  // Remove QR
  // ---------------------------------------------------------------------------

  const handleRemoveQR = useCallback(async () => {
    if (!album?.qrCode || removing || saving) {
      return;
    }

    setLocalError(null);
    setSuccessMessage(null);
    setRemoving(true);

    try {
      const result = await removeQRCode();

      if (!result) {
        throw new Error(
          'No fue posible eliminar el código QR.',
        );
      }

      setShareUrl('');

      setSuccessMessage(
        'El código QR se eliminó correctamente.',
      );
    } catch (err) {
      setLocalError(
        err instanceof Error
          ? err.message
          : 'No fue posible eliminar el código QR.',
      );
    } finally {
      setRemoving(false);
    }
  }, [
    album,
    removing,
    saving,
    removeQRCode,
  ]);

  // ---------------------------------------------------------------------------
  // Share
  // ---------------------------------------------------------------------------

  const handleShare = useCallback(async () => {
    if (!album?.qrCode) {
      return;
    }

    const url =
      album.qrCode.shareUrl ??
      album.qrCode.content;

    try {
      onShare?.(album);

      await Share.share({
        title: `Álbum: ${album.name}`,
        message: `${album.name}\n\nMira y descarga los videos de este evento:\n${url}`,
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
    onShare,
  ]);

  // ---------------------------------------------------------------------------
  // Copy URL
  // ---------------------------------------------------------------------------

  const handleCopyLink = useCallback(async () => {
    if (!album?.qrCode) {
      return;
    }

    try {
      await Share.share({
        message:
          album.qrCode.shareUrl ??
          album.qrCode.content,
      });
    } catch (err) {
      setLocalError(
        err instanceof Error
          ? err.message
          : 'No fue posible compartir el enlace.',
      );
    }
  }, [album]);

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
        testID={testID}
        style={[styles.container, styles.centered, style]}
      >
        <ActivityIndicator
          size="large"
          color={COLORS.primaryDark}
        />

        <Text style={styles.loadingText}>
          Cargando información del álbum...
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
        testID={testID}
        style={[styles.container, styles.centered, style]}
      >
        <AlertCircle
          size={38}
          color={COLORS.error}
        />

        <Text style={styles.errorTitle}>
          No se encontró el álbum
        </Text>

        <Text style={styles.errorDescription}>
          {String(error ?? 'No se pudo recuperar la información.')}
        </Text>

        <Pressable
          onPress={handleRefresh}
          style={styles.retryButton}
        >
          <RefreshCw
            size={16}
            color={COLORS.text}
          />

          <Text style={styles.retryButtonText}>
            Reintentar
          </Text>
        </Pressable>
      </View>
    );
  }

  // ---------------------------------------------------------------------------
  // QR information
  // ---------------------------------------------------------------------------

  const qrCode = album.qrCode;

  const qrValue = qrCode?.content ?? '';

  const qrIsUsable =
    Boolean(qrCode) &&
    qrCode?.status !== 'expired' &&
    qrCode?.status !== 'revoked' &&
    qrCode?.status !== 'not-generated';

  const qrStatus =
    qrCode?.status ?? 'not-generated';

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
            disabled={saving || removing}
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
              Código QR
            </Text>
          </View>

          <View style={styles.headerIcon}>
            <QrCode
              size={20}
              color={COLORS.text}
            />
          </View>
        </View>

        {/* Introduction */}

        <View style={styles.introduction}>
          <View style={styles.introductionIcon}>
            <QrCode
              size={27}
              color={COLORS.text}
            />
          </View>

          <View style={styles.introductionContent}>
            <Text style={styles.introductionTitle}>
              Comparte tus recuerdos
            </Text>

            <Text style={styles.introductionDescription}>
              Tus invitados podrán escanear este código para
              abrir el enlace de tu álbum desde su teléfono.
            </Text>
          </View>
        </View>

        {/* Album information */}

        <View style={styles.albumCard}>
          <View style={styles.albumCardTop}>
            <View style={styles.albumIcon}>
              <QrCode
                size={20}
                color={COLORS.text}
              />
            </View>

            <View style={styles.albumInfo}>
              <Text style={styles.albumLabel}>
                ÁLBUM SELECCIONADO
              </Text>

              <Text
                style={styles.albumName}
                numberOfLines={2}
              >
                {album.name}
              </Text>
            </View>
          </View>

          <View style={styles.albumDivider} />

          <View style={styles.albumMetadata}>
            <Text style={styles.albumMetadataText}>
              {album.statistics.totalVideos} videos
            </Text>

            <Text style={styles.albumMetadataText}>
              {album.visibility === 'public'
                ? 'Público'
                : album.visibility === 'shared'
                  ? 'Compartido'
                  : 'Privado'}
            </Text>
          </View>
        </View>

        {/* QR Preview */}

        <View style={styles.qrContainer}>
          <View style={styles.qrHeading}>
            <View>
              <Text style={styles.sectionTitle}>
                Vista previa
              </Text>

              <Text style={styles.sectionDescription}>
                Código QR de tu álbum
              </Text>
            </View>

            {qrCode && (
              <StatusBadge status={qrStatus} />
            )}
          </View>

          {qrIsUsable ? (
            <>
              <View style={styles.qrPaper}>
                <View style={styles.qrFrame}>
                  <QRCode
                    value={qrValue}
                    size={220}
                    color="#111111"
                    backgroundColor="#FFFFFF"
                    quietZone={12}
                    ecl="H"
                  />
                </View>

                <Text style={styles.qrBrand}>
                  BOOTH360
                </Text>

                <Text style={styles.qrCaption}>
                  ESCANEA Y REVIVE EL MOMENTO
                </Text>
              </View>

              <View style={styles.qrDetails}>
                <View style={styles.qrDetailRow}>
                  <Text style={styles.qrDetailLabel}>
                    Generado
                  </Text>

                  <Text style={styles.qrDetailValue}>
                    {formatDate(qrCode?.generatedAt)}
                  </Text>
                </View>

                <View style={styles.qrDetailRow}>
                  <Text style={styles.qrDetailLabel}>
                    Tipo
                  </Text>

                  <Text style={styles.qrDetailValue}>
                    Álbum completo
                  </Text>
                </View>

                <View style={styles.qrDetailRow}>
                  <Text style={styles.qrDetailLabel}>
                    Generación
                  </Text>

                  <Text style={styles.qrDetailValue}>
                    Local
                  </Text>
                </View>
              </View>

              {/* QR actions */}

              <View style={styles.qrActions}>
                <Pressable
                  onPress={handleShare}
                  style={styles.primaryAction}
                >
                  <Share2
                    size={17}
                    color={COLORS.text}
                  />

                  <Text style={styles.primaryActionText}>
                    Compartir enlace
                  </Text>
                </Pressable>

                <Pressable
                  onPress={handleCopyLink}
                  style={styles.secondaryAction}
                >
                  <Copy
                    size={16}
                    color={COLORS.text}
                  />

                  <Text style={styles.secondaryActionText}>
                    Compartir URL
                  </Text>
                </Pressable>
              </View>
            </>
          ) : (
            <View style={styles.emptyQR}>
              <View style={styles.emptyQRIcon}>
                <QrCode
                  size={40}
                  color={COLORS.muted}
                />
              </View>

              <Text style={styles.emptyQRTitle}>
                {qrCode?.status === 'expired'
                  ? 'Este código ha expirado'
                  : qrCode?.status === 'revoked'
                    ? 'Este código fue revocado'
                    : 'Todavía no hay un código QR'}
              </Text>

              <Text style={styles.emptyQRDescription}>
                Introduce un enlace válido para generar
                el código QR de tu álbum.
              </Text>
            </View>
          )}
        </View>

        {/* URL configuration */}

        <View style={styles.configurationCard}>
          <View style={styles.configurationHeading}>
            <View style={styles.configurationIcon}>
              <Link
                size={18}
                color={COLORS.text}
              />
            </View>

            <View style={styles.configurationHeadingContent}>
              <Text style={styles.configurationTitle}>
                Enlace del álbum
              </Text>

              <Text style={styles.configurationDescription}>
                URL que se codificará dentro del QR.
              </Text>
            </View>
          </View>

          <TextInput
            value={shareUrl}
            onChangeText={(value) => {
              setShareUrl(value);
              setLocalError(null);
              setSuccessMessage(null);
            }}
            placeholder="https://ejemplo.com/album/..."
            placeholderTextColor={COLORS.muted}
            style={styles.urlInput}
            keyboardType="url"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!saving && !removing}
            accessibilityLabel="Enlace del álbum"
          />

          <Text style={styles.inputHint}>
            Utiliza un enlace público o compartido que tus
            invitados puedan abrir sin iniciar sesión en Booth360.
          </Text>

          <Pressable
            onPress={handleGenerateQR}
            disabled={saving || removing}
            style={[
              styles.generateButton,
              (saving || removing) && styles.disabledButton,
            ]}
          >
            {saving ? (
              <ActivityIndicator
                size="small"
                color={COLORS.text}
              />
            ) : (
              <QrCode
                size={18}
                color={COLORS.text}
              />
            )}

            <Text style={styles.generateButtonText}>
              {saving
                ? 'Generando...'
                : qrCode
                  ? 'Actualizar código QR'
                  : 'Generar código QR'}
            </Text>
          </Pressable>
        </View>

        {/* Messages */}

        {localError && (
          <View style={styles.errorMessage}>
            <AlertCircle
              size={17}
              color={COLORS.error}
            />

            <Text style={styles.errorMessageText}>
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

            <Text style={styles.successMessageText}>
              {successMessage}
            </Text>
          </View>
        )}

        {/* Remove QR */}

        {qrCode && (
          <Pressable
            onPress={handleRemoveQR}
            disabled={saving || removing}
            style={styles.removeButton}
          >
            {removing ? (
              <ActivityIndicator
                size="small"
                color={COLORS.error}
              />
            ) : (
              <Trash2
                size={16}
                color={COLORS.error}
              />
            )}

            <Text style={styles.removeButtonText}>
              {removing
                ? 'Eliminando código...'
                : 'Eliminar código QR'}
            </Text>
          </Pressable>
        )}

        {/* Guest information */}

        <View style={styles.guestCard}>
          <View style={styles.guestIcon}>
            <ExternalLink
              size={18}
              color={COLORS.text}
            />
          </View>

          <View style={styles.guestContent}>
            <Text style={styles.guestTitle}>
              Experiencia para invitados
            </Text>

            <Text style={styles.guestDescription}>
              El código QR solamente contiene el enlace.
              Para que los invitados puedan ver y descargar
              los videos, el destino debe estar publicado y
              permitir el acceso correspondiente.
            </Text>
          </View>
        </View>

        {/* Footer */}

        <Text style={styles.footer}>
          BOOTH360 · 360° Event Video Experience
        </Text>
      </ScrollView>

      {/* Loading overlay */}

      {(saving || removing) && (
        <View style={styles.loadingOverlay}>
          <View style={styles.loadingCard}>
            <ActivityIndicator
              size="large"
              color={COLORS.primaryDark}
            />

            <Text style={styles.loadingTitle}>
              {saving
                ? 'Generando código QR...'
                : 'Eliminando código QR...'}
            </Text>

            <Text style={styles.loadingDescription}>
              Guardando los cambios localmente.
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
    marginBottom: 15,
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
    marginBottom: 20,
  },

  albumCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },

  albumIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: 5,
  },

  albumInfo: {
    flex: 1,
    gap: 4,
  },

  albumLabel: {
    color: COLORS.muted,
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 1,
  },

  albumName: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '900',
  },

  albumDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 12,
  },

  albumMetadata: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  albumMetadataText: {
    color: COLORS.secondary,
    fontSize: 10,
    fontWeight: '700',
  },

  // QR container

  qrContainer: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 6,
    padding: 15,
    marginBottom: 17,
  },

  qrHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 17,
  },

  sectionTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '900',
  },

  sectionDescription: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 4,
  },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 4,
  },

  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },

  statusText: {
    fontSize: 9,
    fontWeight: '900',
  },

  // QR paper

  qrPaper: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 5,
    paddingVertical: 23,
    paddingHorizontal: 12,
  },

  qrFrame: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
    backgroundColor: '#FFFFFF',
  },

  qrBrand: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 2,
    marginTop: 16,
  },

  qrCaption: {
    color: COLORS.muted,
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 1.1,
    marginTop: 5,
  },

  qrDetails: {
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 5,
    padding: 12,
    gap: 10,
    marginTop: 13,
  },

  qrDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },

  qrDetailLabel: {
    color: COLORS.muted,
    fontSize: 10,
  },

  qrDetailValue: {
    flex: 1,
    color: COLORS.text,
    fontSize: 10,
    fontWeight: '800',
    textAlign: 'right',
  },

  // QR actions

  qrActions: {
    gap: 9,
    marginTop: 14,
  },

  primaryAction: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    backgroundColor: COLORS.primary,
    borderWidth: 1,
    borderColor: COLORS.primaryDark,
    borderRadius: 5,
  },

  primaryActionText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '900',
  },

  secondaryAction: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 5,
  },

  secondaryActionText: {
    color: COLORS.text,
    fontSize: 10,
    fontWeight: '800',
  },

  // Empty QR

  emptyQR: {
    alignItems: 'center',
    paddingVertical: 27,
    paddingHorizontal: 15,
    gap: 10,
  },

  emptyQRIcon: {
    width: 75,
    height: 75,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.elevated,
    borderRadius: 8,
  },

  emptyQRTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '900',
    textAlign: 'center',
  },

  emptyQRDescription: {
    color: COLORS.muted,
    fontSize: 10,
    lineHeight: 16,
    textAlign: 'center',
  },

  // Configuration

  configurationCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 6,
    padding: 14,
    marginBottom: 15,
  },

  configurationHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 15,
  },

  configurationIcon: {
    width: 37,
    height: 37,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: 5,
  },

  configurationHeadingContent: {
    flex: 1,
    gap: 3,
  },

  configurationTitle: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '900',
  },

  configurationDescription: {
    color: COLORS.muted,
    fontSize: 9,
  },

  urlInput: {
    minHeight: 46,
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 5,
    paddingHorizontal: 12,
    color: COLORS.text,
    fontSize: 11,
  },

  inputHint: {
    color: COLORS.muted,
    fontSize: 9,
    lineHeight: 14,
    marginTop: 8,
    marginBottom: 14,
  },

  generateButton: {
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

  generateButtonText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '900',
  },

  disabledButton: {
    opacity: 0.6,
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

  errorMessageText: {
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

  successMessageText: {
    flex: 1,
    color: COLORS.success,
    fontSize: 10,
    lineHeight: 15,
    fontWeight: '700',
  },

  // Remove

  removeButton: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: '#F3CDD3',
    borderRadius: 5,
    marginBottom: 17,
  },

  removeButtonText: {
    color: COLORS.error,
    fontSize: 10,
    fontWeight: '900',
  },

  // Guest information

  guestCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    backgroundColor: COLORS.elevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 5,
    padding: 13,
  },

  guestIcon: {
    width: 33,
    height: 33,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: 5,
  },

  guestContent: {
    flex: 1,
    gap: 5,
  },

  guestTitle: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '900',
  },

  guestDescription: {
    color: COLORS.secondary,
    fontSize: 10,
    lineHeight: 16,
  },

  // Loading and error

  loadingText: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '700',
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
    textAlign: 'center',
    lineHeight: 17,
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

export const AlbumQRScreen = AlbumQRScreenComponent;

export default AlbumQRScreen;
