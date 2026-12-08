
import { useEffect, useState, type ReactNode } from 'react';

import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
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
    Check,
    Cloud,
    Folder,
    Image as ImageIcon,
    Lock,
    QrCode,
    Users,
    X
} from 'lucide-react-native';

import type {
    Album,
    AlbumStorageProvider,
    AlbumVisibility,
    CreateAlbumInput,
    UpdateAlbumInput,
} from '../types/album.types';

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export type AlbumFormValues = CreateAlbumInput | UpdateAlbumInput;

export interface AlbumFormProps {
  eventId?: string;
  album?: Album;
  initialValues?: Partial<CreateAlbumInput>;

  onSubmit: (values: AlbumFormValues) => void | Promise<void>;
  onCancel?: () => void;

  submitLabel?: string;
  loading?: boolean;
  error?: string | null;

  style?: StyleProp<ViewStyle>;
  testID?: string;
}

// -----------------------------------------------------------------------------
// Constants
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

interface AlbumFormState {
  name: string;
  description: string;
  coverImageUri: string;
  visibility: AlbumVisibility;
  storageProvider: AlbumStorageProvider;
  autoSync: boolean;
  allowDownloads: boolean;
  allowGuestAccess: boolean;
  accessExpiresAt: string;
  tags: string;
}

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

function createInitialState(
  album?: Album,
  initialValues?: Partial<CreateAlbumInput>,
): AlbumFormState {
  return {
    name: album?.name ?? initialValues?.name ?? '',
    description:
      album?.description ?? initialValues?.description ?? '',
    coverImageUri:
      album?.coverImageUri ??
      initialValues?.coverImageUri ??
      '',
    visibility:
      album?.visibility ??
      initialValues?.visibility ??
      'private',
    storageProvider:
      album?.storage.provider ??
      initialValues?.storage?.provider ??
      'local',
    autoSync:
      album?.storage.autoSync ??
      initialValues?.storage?.autoSync ??
      false,
    allowDownloads:
      album?.allowDownloads ??
      initialValues?.allowDownloads ??
      true,
    allowGuestAccess:
      album?.allowGuestAccess ??
      initialValues?.allowGuestAccess ??
      false,
    accessExpiresAt:
      album?.accessExpiresAt ??
      initialValues?.accessExpiresAt ??
      '',
    tags: [
      ...(album?.tags ?? initialValues?.tags ?? []),
    ].join(', '),
  };
}

function parseTags(value: string): string[] {
  return Array.from(
    new Set(
      value
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean),
    ),
  ).slice(0, 20);
}

function isValidDate(value: string): boolean {
  if (!value.trim()) return true;

  const date = new Date(value);

  return !Number.isNaN(date.getTime());
}

// -----------------------------------------------------------------------------
// Reusable components
// -----------------------------------------------------------------------------

interface FormSectionProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  children: ReactNode;
}

function FormSection({
  title,
  description,
  icon,
  children,
}: FormSectionProps) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        {icon && (
          <View style={styles.sectionIcon}>
            {icon}
          </View>
        )}

        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>
            {title}
          </Text>

          {description && (
            <Text style={styles.sectionDescription}>
              {description}
            </Text>
          )}
        </View>
      </View>

      <View style={styles.sectionContent}>
        {children}
      </View>
    </View>
  );
}

interface FieldProps {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: ReactNode;
}

function FormField({
  label,
  required,
  hint,
  error,
  children,
}: FieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>
        {label}

        {required && (
          <Text style={styles.required}> *</Text>
        )}
      </Text>

      {children}

      {error ? (
        <View style={styles.fieldError}>
          <AlertCircle
            size={13}
            color={COLORS.error}
          />

          <Text style={styles.fieldErrorText}>
            {error}
          </Text>
        </View>
      ) : hint ? (
        <Text style={styles.fieldHint}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

interface ChoiceCardProps {
  selected: boolean;
  title: string;
  description: string;
  icon: ReactNode;
  onPress: () => void;
}

function ChoiceCard({
  selected,
  title,
  description,
  icon,
  onPress,
}: ChoiceCardProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={[
        styles.choiceCard,
        selected && styles.choiceCardSelected,
      ]}
    >
      <View
        style={[
          styles.choiceIcon,
          selected && styles.choiceIconSelected,
        ]}
      >
        {icon}
      </View>

      <View style={styles.choiceContent}>
        <Text style={styles.choiceTitle}>
          {title}
        </Text>

        <Text style={styles.choiceDescription}>
          {description}
        </Text>
      </View>

      <View
        style={[
          styles.radioOuter,
          selected && styles.radioOuterSelected,
        ]}
      >
        {selected && (
          <View style={styles.radioInner} />
        )}
      </View>
    </Pressable>
  );
}

interface ToggleRowProps {
  title: string;
  description: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
}

function ToggleRow({
  title,
  description,
  value,
  onValueChange,
  disabled = false,
}: ToggleRowProps) {
  return (
    <View style={styles.toggleRow}>
      <View style={styles.toggleContent}>
        <Text style={styles.toggleTitle}>
          {title}
        </Text>

        <Text style={styles.toggleDescription}>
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
        thumbColor={COLORS.surface}
        ios_backgroundColor={COLORS.border}
      />
    </View>
  );
}

// -----------------------------------------------------------------------------
// AlbumForm
// -----------------------------------------------------------------------------

export function AlbumForm({
  eventId,
  album,
  initialValues,
  onSubmit,
  onCancel,
  submitLabel,
  loading = false,
  error,
  style,
  testID,
}: AlbumFormProps) {
  const isEditing = Boolean(album);

  const [form, setForm] = useState<AlbumFormState>(() =>
    createInitialState(album, initialValues),
  );

  const [errors, setErrors] = useState<
    Partial<Record<keyof AlbumFormState | 'eventId', string>>
  >({});

  const [submitError, setSubmitError] = useState<string | null>(
    null,
  );

  // ---------------------------------------------------------------------------
  // Update form when album changes
  // ---------------------------------------------------------------------------

  useEffect(() => {
    setForm(createInitialState(album, initialValues));
    setErrors({});
    setSubmitError(null);
  }, [album, initialValues]);

  // ---------------------------------------------------------------------------
  // Form helpers
  // ---------------------------------------------------------------------------

  const updateField = <K extends keyof AlbumFormState>(
    field: K,
    value: AlbumFormState[K],
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [field]: undefined,
    }));

    setSubmitError(null);
  };

  const validateForm = (): boolean => {
    const nextErrors: typeof errors = {};

    const trimmedName = form.name.trim();

    if (!trimmedName) {
      nextErrors.name = 'El nombre del álbum es obligatorio.';
    } else if (trimmedName.length < 3) {
      nextErrors.name = 'Debe contener al menos 3 caracteres.';
    } else if (trimmedName.length > 100) {
      nextErrors.name = 'No puede superar los 100 caracteres.';
    }

    if (form.description.length > 1000) {
      nextErrors.description =
        'La descripción no puede superar los 1000 caracteres.';
    }

    if (!isEditing && !eventId) {
      nextErrors.eventId =
        'Debes seleccionar un evento para crear el álbum.';
    }

    if (!isValidDate(form.accessExpiresAt)) {
      nextErrors.accessExpiresAt =
        'Introduce una fecha de expiración válida.';
    }

    if (form.accessExpiresAt.trim() && !form.allowGuestAccess) {
      nextErrors.accessExpiresAt =
        'Activa el acceso de invitados para establecer una expiración.';
    }

    if (form.autoSync && form.storageProvider !== 'google-drive') {
      nextErrors.storageProvider =
        'La sincronización automática requiere Google Drive.';
    }

    setErrors(nextErrors);

    return Object.keys(nextErrors).length === 0;
  };

  // ---------------------------------------------------------------------------
  // Submit
  // ---------------------------------------------------------------------------

  const handleSubmit = async () => {
    if (loading) return;

    setSubmitError(null);

    if (!validateForm()) return;

    const tags = parseTags(form.tags);

    const storage = {
      provider: form.storageProvider,
      autoSync:
        form.storageProvider === 'google-drive'
          ? form.autoSync
          : false,
    };

    try {
      if (isEditing && album) {
        const values: UpdateAlbumInput = {
          name: form.name.trim(),
          description: form.description.trim() || undefined,
          coverImageUri:
            form.coverImageUri.trim() || undefined,
          visibility: form.visibility,
          allowDownloads: form.allowDownloads,
          allowGuestAccess: form.allowGuestAccess,
          accessExpiresAt:
            form.accessExpiresAt.trim() || undefined,
          storage,
          tags,
        };

        await onSubmit(values);
      } else {
        const values: CreateAlbumInput = {
          eventId: eventId!,
          name: form.name.trim(),
          description: form.description.trim() || undefined,
          coverImageUri:
            form.coverImageUri.trim() || undefined,
          visibility: form.visibility,
          storage,
          allowDownloads: form.allowDownloads,
          allowGuestAccess: form.allowGuestAccess,
          accessExpiresAt:
            form.accessExpiresAt.trim() || undefined,
          tags,
        };

        await onSubmit(values);
      }
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'No se pudo guardar el álbum.',
      );
    }
  };

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <KeyboardAvoidingView
      style={[styles.container, style]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        testID={testID}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}

        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>
              BOOTH360 / ÁLBUMES
            </Text>

            <Text style={styles.title}>
              {isEditing ? 'Editar álbum' : 'Nuevo álbum'}
            </Text>

            <Text style={styles.subtitle}>
              {isEditing
                ? 'Actualiza la información y configuración de tu álbum.'
                : 'Organiza los videos de tu evento en un solo lugar.'}
            </Text>
          </View>

          <View style={styles.headerIcon}>
            <ImageIcon
              size={25}
              color={COLORS.text}
              strokeWidth={2}
            />
          </View>
        </View>

        {/* General information */}

        <FormSection
          title="Información general"
          description="Los datos principales de tu álbum."
          icon={
            <Folder
              size={19}
              color={COLORS.text}
            />
          }
        >
          <FormField
            label="Nombre del álbum"
            required
            error={errors.name}
            hint="Ejemplo: Mejores momentos de la boda"
          >
            <TextInput
              value={form.name}
              onChangeText={(value) =>
                updateField('name', value)
              }
              placeholder="Nombre del álbum"
              placeholderTextColor={COLORS.muted}
              maxLength={100}
              editable={!loading}
              style={[
                styles.input,
                errors.name && styles.inputError,
              ]}
            />

            <Text style={styles.characterCount}>
              {form.name.length}/100
            </Text>
          </FormField>

          <FormField
            label="Descripción"
            error={errors.description}
            hint="Describe brevemente el contenido del álbum."
          >
            <TextInput
              value={form.description}
              onChangeText={(value) =>
                updateField('description', value)
              }
              placeholder="Escribe una descripción..."
              placeholderTextColor={COLORS.muted}
              multiline
              numberOfLines={4}
              maxLength={1000}
              editable={!loading}
              textAlignVertical="top"
              style={[
                styles.input,
                styles.textArea,
                errors.description && styles.inputError,
              ]}
            />

            <Text style={styles.characterCount}>
              {form.description.length}/1000
            </Text>
          </FormField>

          <FormField
            label="Imagen de portada"
            hint="Introduce una URI local o una dirección de imagen."
          >
            <View style={styles.inputWithIcon}>
              <ImageIcon
                size={17}
                color={COLORS.muted}
              />

              <TextInput
                value={form.coverImageUri}
                onChangeText={(value) =>
                  updateField('coverImageUri', value)
                }
                placeholder="file://... o https://..."
                placeholderTextColor={COLORS.muted}
                autoCapitalize="none"
                editable={!loading}
                style={styles.inputWithIconText}
              />

              {form.coverImageUri.length > 0 && (
                <Pressable
                  onPress={() =>
                    updateField('coverImageUri', '')
                  }
                  hitSlop={8}
                >
                  <X
                    size={17}
                    color={COLORS.muted}
                  />
                </Pressable>
              )}
            </View>
          </FormField>

          {!isEditing && errors.eventId && (
            <View style={styles.fieldError}>
              <AlertCircle
                size={14}
                color={COLORS.error}
              />

              <Text style={styles.fieldErrorText}>
                {errors.eventId}
              </Text>
            </View>
          )}
        </FormSection>

        {/* Visibility */}

        <FormSection
          title="Privacidad"
          description="Controla quién puede acceder al álbum."
          icon={
            <Lock
              size={19}
              color={COLORS.text}
            />
          }
        >
          <ChoiceCard
            selected={form.visibility === 'private'}
            title="Privado"
            description="Solo disponible para el administrador."
            icon={
              <Lock
                size={19}
                color={COLORS.text}
              />
            }
            onPress={() =>
              updateField('visibility', 'private')
            }
          />

          <ChoiceCard
            selected={form.visibility === 'shared'}
            title="Compartido"
            description="Preparado para compartir mediante enlaces."
            icon={
              <Users
                size={19}
                color={COLORS.text}
              />
            }
            onPress={() =>
              updateField('visibility', 'shared')
            }
          />

          <ChoiceCard
            selected={form.visibility === 'public'}
            title="Público"
            description="Diseñado para permitir acceso público."
            icon={
              <QrCode
                size={19}
                color={COLORS.text}
              />
            }
            onPress={() =>
              updateField('visibility', 'public')
            }
          />

          <View style={styles.optionDivider} />

          <ToggleRow
            title="Acceso para invitados"
            description="Permite que los invitados consulten el álbum."
            value={form.allowGuestAccess}
            onValueChange={(value) => {
              updateField('allowGuestAccess', value);

              if (!value) {
                updateField('accessExpiresAt', '');
              }
            }}
          />

          <ToggleRow
            title="Permitir descargas"
            description="Los invitados podrán descargar los videos."
            value={form.allowDownloads}
            onValueChange={(value) =>
              updateField('allowDownloads', value)
            }
            disabled={!form.allowGuestAccess}
          />

          <FormField
            label="Expiración del acceso"
            hint="Formato ISO: 2027-12-31T23:59:00.000Z"
            error={errors.accessExpiresAt}
          >
            <TextInput
              value={form.accessExpiresAt}
              onChangeText={(value) =>
                updateField('accessExpiresAt', value)
              }
              placeholder="2027-12-31T23:59:00.000Z"
              placeholderTextColor={COLORS.muted}
              autoCapitalize="none"
              editable={!loading && form.allowGuestAccess}
              style={[
                styles.input,
                errors.accessExpiresAt && styles.inputError,
                !form.allowGuestAccess && styles.disabledInput,
              ]}
            />
          </FormField>
        </FormSection>

        {/* Storage */}

        <FormSection
          title="Almacenamiento"
          description="Selecciona dónde guardar los archivos del álbum."
          icon={
            <Cloud
              size={19}
              color={COLORS.text}
            />
          }
        >
          <ChoiceCard
            selected={form.storageProvider === 'local'}
            title="Almacenamiento local"
            description="Mantén los archivos en el dispositivo."
            icon={
              <Folder
                size={19}
                color={COLORS.text}
              />
            }
            onPress={() => {
              updateField('storageProvider', 'local');
              updateField('autoSync', false);
            }}
          />

          <ChoiceCard
            selected={form.storageProvider === 'google-drive'}
            title="Google Drive"
            description="Prepara el álbum para almacenarlo en Drive."
            icon={
              <Cloud
                size={19}
                color={COLORS.text}
              />
            }
            onPress={() =>
              updateField('storageProvider', 'google-drive')
            }
          />

          {form.storageProvider === 'google-drive' && (
            <View style={styles.driveNotice}>
              <Cloud
                size={18}
                color={COLORS.secondary}
              />

              <View style={styles.driveNoticeContent}>
                <Text style={styles.driveNoticeTitle}>
                  Cuenta de Google Drive
                </Text>

                <Text style={styles.driveNoticeDescription}>
                  La conexión de la cuenta y la selección de carpetas
                  se configurarán desde el módulo de integración.
                </Text>
              </View>
            </View>
          )}

          {form.storageProvider === 'google-drive' && (
            <ToggleRow
              title="Sincronización automática"
              description="Prepara el álbum para sincronizarse cuando exista conexión."
              value={form.autoSync}
              onValueChange={(value) =>
                updateField('autoSync', value)
              }
            />
          )}
        </FormSection>

        {/* Tags */}

        <FormSection
          title="Organización"
          description="Añade etiquetas para localizar tus álbumes."
          icon={
            <Folder
              size={19}
              color={COLORS.text}
            />
          }
        >
          <FormField
            label="Etiquetas"
            hint="Separa cada etiqueta con una coma. Máximo 20."
          >
            <TextInput
              value={form.tags}
              onChangeText={(value) =>
                updateField('tags', value)
              }
              placeholder="Boda, Fiesta, 360, 2027"
              placeholderTextColor={COLORS.muted}
              editable={!loading}
              style={styles.input}
            />

            <View style={styles.tagsPreview}>
              {parseTags(form.tags).map((tag) => (
                <View
                  key={tag}
                  style={styles.tag}
                >
                  <Text style={styles.tagText}>
                    {tag}
                  </Text>
                </View>
              ))}
            </View>
          </FormField>
        </FormSection>

        {/* Errors */}

        {(error || submitError) && (
          <View style={styles.errorBanner}>
            <AlertCircle
              size={18}
              color={COLORS.error}
            />

            <Text style={styles.errorBannerText}>
              {submitError ?? error}
            </Text>
          </View>
        )}

        {/* Actions */}

        <View style={styles.actions}>
          {onCancel && (
            <Pressable
              onPress={onCancel}
              disabled={loading}
              style={styles.cancelButton}
            >
              <Text style={styles.cancelButtonText}>
                Cancelar
              </Text>
            </Pressable>
          )}

          <Pressable
            onPress={handleSubmit}
            disabled={loading}
            style={[
              styles.submitButton,
              loading && styles.submitButtonDisabled,
              !onCancel && styles.submitButtonFull,
            ]}
          >
            {loading ? (
              <ActivityIndicator
                color={COLORS.text}
                size="small"
              />
            ) : (
              <>
                <Check
                  size={18}
                  color={COLORS.text}
                  strokeWidth={2.5}
                />

                <Text style={styles.submitButtonText}>
                  {submitLabel ??
                    (isEditing ? 'Guardar cambios' : 'Crear álbum')}
                </Text>
              </>
            )}
          </Pressable>
        </View>

        <Text style={styles.footerNote}>
          BOOTH360 · 360° EVENT VIDEO EXPERIENCE
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export default AlbumForm;

// -----------------------------------------------------------------------------
// Styles
// -----------------------------------------------------------------------------

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  scrollView: {
    flex: 1,
  },

  scrollContent: {
    padding: 18,
    paddingBottom: 35,
  },

  // Header

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 25,
  },

  eyebrow: {
    color: COLORS.secondary,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.5,
    marginBottom: 8,
  },

  title: {
    color: COLORS.text,
    fontSize: 27,
    fontWeight: '900',
    letterSpacing: -1,
  },

  subtitle: {
    color: COLORS.secondary,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 6,
    maxWidth: 270,
  },

  headerIcon: {
    width: 52,
    height: 52,
    backgroundColor: COLORS.primary,
    borderWidth: 1.5,
    borderColor: COLORS.text,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Sections

  section: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 16,
    marginBottom: 15,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    marginBottom: 18,
  },

  sectionIcon: {
    width: 38,
    height: 38,
    borderRadius: 6,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  sectionHeading: {
    flex: 1,
  },

  sectionTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: COLORS.text,
  },

  sectionDescription: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 3,
    lineHeight: 16,
  },

  sectionContent: {
    gap: 15,
  },

  // Fields

  field: {
    gap: 7,
  },

  fieldLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.text,
  },

  required: {
    color: COLORS.error,
  },

  fieldHint: {
    color: COLORS.muted,
    fontSize: 10,
    lineHeight: 15,
  },

  input: {
    minHeight: 46,
    paddingHorizontal: 13,
    paddingVertical: 11,
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 5,
    color: COLORS.text,
    fontSize: 13,
  },

  inputError: {
    borderColor: COLORS.error,
  },

  textArea: {
    minHeight: 105,
    paddingTop: 12,
  },

  characterCount: {
    fontSize: 10,
    color: COLORS.muted,
    textAlign: 'right',
    marginTop: -3,
  },

  inputWithIcon: {
    minHeight: 46,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 5,
  },

  inputWithIconText: {
    flex: 1,
    color: COLORS.text,
    fontSize: 12,
    paddingVertical: 10,
  },

  disabledInput: {
    opacity: 0.5,
  },

  fieldError: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 3,
  },

  fieldErrorText: {
    flex: 1,
    fontSize: 10,
    color: COLORS.error,
    lineHeight: 15,
  },

  // Choice cards

  choiceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    padding: 12,
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 6,
  },

  choiceCardSelected: {
    backgroundColor: '#F5FBEA',
    borderColor: COLORS.primaryDark,
    borderWidth: 1.5,
  },

  choiceIcon: {
    width: 36,
    height: 36,
    borderRadius: 5,
    backgroundColor: COLORS.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },

  choiceIconSelected: {
    backgroundColor: COLORS.primary,
  },

  choiceContent: {
    flex: 1,
  },

  choiceTitle: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
  },

  choiceDescription: {
    color: COLORS.muted,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 3,
  },

  radioOuter: {
    width: 19,
    height: 19,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: COLORS.muted,
    alignItems: 'center',
    justifyContent: 'center',
  },

  radioOuterSelected: {
    borderColor: COLORS.primaryDark,
  },

  radioInner: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: COLORS.primaryDark,
  },

  optionDivider: {
    height: 1,
    backgroundColor: COLORS.border,
  },

  // Toggles

  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 5,
  },

  toggleContent: {
    flex: 1,
  },

  toggleTitle: {
    fontSize: 12,
    color: COLORS.text,
    fontWeight: '800',
  },

  toggleDescription: {
    fontSize: 10,
    lineHeight: 15,
    color: COLORS.muted,
    marginTop: 3,
  },

  // Drive

  driveNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 12,
    backgroundColor: '#F0F8FE',
    borderWidth: 1,
    borderColor: '#D6E9F5',
    borderRadius: 6,
  },

  driveNoticeContent: {
    flex: 1,
  },

  driveNoticeTitle: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.text,
  },

  driveNoticeDescription: {
    fontSize: 10,
    lineHeight: 15,
    color: COLORS.secondary,
    marginTop: 4,
  },

  // Tags

  tagsPreview: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },

  tag: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 4,
  },

  tagText: {
    color: COLORS.text,
    fontSize: 10,
    fontWeight: '800',
  },

  // Errors

  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    padding: 12,
    backgroundColor: '#FFF0F1',
    borderWidth: 1,
    borderColor: '#F5C9CF',
    borderRadius: 6,
    marginBottom: 15,
  },

  errorBannerText: {
    flex: 1,
    fontSize: 11,
    color: COLORS.error,
    lineHeight: 16,
  },

  // Actions

  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 5,
  },

  cancelButton: {
    flex: 1,
    minHeight: 49,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 6,
  },

  cancelButtonText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.secondary,
  },

  submitButton: {
    flex: 1.5,
    minHeight: 49,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    backgroundColor: COLORS.primary,
    borderWidth: 1.5,
    borderColor: COLORS.text,
    borderRadius: 6,
  },

  submitButtonFull: {
    flex: 1,
  },

  submitButtonDisabled: {
    opacity: 0.6,
  },

  submitButtonText: {
    fontSize: 12,
    fontWeight: '900',
    color: COLORS.text,
  },

  footerNote: {
    textAlign: 'center',
    color: COLORS.muted,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginTop: 23,
  },
});
