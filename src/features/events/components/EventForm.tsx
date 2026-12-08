
/**
 * Booth360
 *
 * EventForm Component
 *
 * Reusable form for creating and editing events.
 */

import {
    useCallback,
    useEffect,
    useMemo,
    useState,
} from 'react';

import {
    ActivityIndicator,
    Pressable,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    View,
    type TextInputProps,
    type ViewStyle,
} from 'react-native';

import {
    CalendarDays,
    Check,
    Cloud,
    HardDrive,
    MapPin,
    User,
    X
} from 'lucide-react-native';

import type {
    CreateEventInput,
    Event,
    EventLocation,
    EventStorageProvider,
    EventVisibility,
    UpdateEventInput,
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
  error: '#DC536B',
  errorBackground: '#FCECEF',
} as const;

// ============================================================
// TYPES
// ============================================================

export interface EventFormProps {
  /**
   * Existing event when editing.
   * Leave undefined when creating.
   */
  event?: Event;

  /**
   * Optional initial values for a new event.
   */
  initialValues?: Partial<CreateEventInput>;

  /**
   * Called when the form is submitted.
   */
  onSubmit: (
    values: CreateEventInput | UpdateEventInput,
  ) => void | Promise<void>;

  /**
   * Called when the user cancels.
   */
  onCancel?: () => void;

  /**
   * Optional submit button label.
   */
  submitLabel?: string;

  /**
   * Displays a loading state.
   */
  loading?: boolean;

  /**
   * Optional external error.
   */
  error?: string | null;

  /**
   * Optional custom container style.
   */
  style?: ViewStyle;
}

interface FormState {
  name: string;
  description: string;
  coverImageUri: string;

  startDate: string;
  endDate: string;

  locationName: string;
  address: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;

  contactName: string;
  contactEmail: string;
  contactPhone: string;

  visibility: EventVisibility;

  storageProvider: EventStorageProvider;
  autoSync: boolean;

  tags: string;
}

type FormErrors = Partial<
  Record<
    | 'name'
    | 'startDate'
    | 'endDate'
    | 'contactEmail',
    string
  >
>;

// ============================================================
// CONSTANTS
// ============================================================

const VISIBILITY_OPTIONS: {
  value: EventVisibility;
  label: string;
  description: string;
}[] = [
  {
    value: 'private',
    label: 'Privado',
    description: 'Solo tú puedes acceder.',
  },
  {
    value: 'shared',
    label: 'Compartido',
    description: 'Disponible para compartir.',
  },
  {
    value: 'public',
    label: 'Público',
    description: 'Accesible mediante enlace.',
  },
];

const STORAGE_OPTIONS: {
  value: EventStorageProvider;
  label: string;
  description: string;
}[] = [
  {
    value: 'local',
    label: 'Almacenamiento local',
    description: 'Guardar videos en el dispositivo.',
  },
  {
    value: 'google-drive',
    label: 'Google Drive',
    description: 'Preparar los archivos para Drive.',
  },
];

// ============================================================
// DATE HELPERS
// ============================================================

/**
 * Converts a Date to a local datetime string.
 *
 * Format: YYYY-MM-DDTHH:mm
 */
function toLocalDateTime(date: Date): string {
  const pad = (value: number) =>
    String(value).padStart(2, '0');

  return [
    date.getFullYear(),
    '-',
    pad(date.getMonth() + 1),
    '-',
    pad(date.getDate()),
    'T',
    pad(date.getHours()),
    ':',
    pad(date.getMinutes()),
  ].join('');
}

/**
 * Converts a date string to a local datetime string.
 */
function normalizeDateTime(
  value?: string,
): string {
  if (!value) {
    return '';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return toLocalDateTime(date);
}

/**
 * Converts local datetime input into ISO-8601.
 */
function toISOString(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '';
  }

  return date.toISOString();
}

/**
 * Returns a readable date format for helper text.
 */
function getDatePlaceholder(): string {
  return '2026-12-20T18:00';
}

// ============================================================
// INITIAL STATE
// ============================================================

function createInitialState(
  event?: Event,
  initialValues?: Partial<CreateEventInput>,
): FormState {
  const location = event?.location ??
    initialValues?.location;

  const storageProvider =
    event?.storage.provider ??
    initialValues?.storage?.provider ??
    'local';

  return {
    name: event?.name ?? initialValues?.name ?? '',

    description:
      event?.description ??
      initialValues?.description ??
      '',

    coverImageUri:
      event?.coverImageUri ??
      initialValues?.coverImageUri ??
      '',

    startDate: normalizeDateTime(
      event?.startDate ??
      initialValues?.startDate ??
      new Date().toISOString(),
    ),

    endDate: normalizeDateTime(
      event?.endDate ??
      initialValues?.endDate,
    ),

    locationName: location?.name ?? '',
    address: location?.address ?? '',
    city: location?.city ?? '',
    state: location?.state ?? '',
    country: location?.country ?? 'México',
    postalCode: location?.postalCode ?? '',

    contactName:
      event?.contactName ??
      initialValues?.contactName ??
      '',

    contactEmail:
      event?.contactEmail ??
      initialValues?.contactEmail ??
      '',

    contactPhone:
      event?.contactPhone ??
      initialValues?.contactPhone ??
      '',

    visibility:
      event?.visibility ??
      initialValues?.visibility ??
      'private',

    storageProvider,

    autoSync:
      event?.storage.autoSync ??
      initialValues?.storage?.autoSync ??
      false,

    tags: (
      event?.tags ??
      initialValues?.tags ??
      []
    ).join(', '),
  };
}

// ============================================================
// INPUT COMPONENT
// ============================================================

interface FormInputProps extends TextInputProps {
  label: string;
  error?: string;
  required?: boolean;
  hint?: string;
}

function FormInput({
  label,
  error,
  required = false,
  hint,
  style,
  ...inputProps
}: FormInputProps) {
  return (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>
        {label}
        {required && (
          <Text style={styles.required}> *</Text>
        )}
      </Text>

      <TextInput
        {...inputProps}
        style={[
          styles.input,
          inputProps.multiline && styles.multilineInput,
          error && styles.inputError,
          style,
        ]}
        placeholderTextColor={COLORS.muted}
        selectionColor={COLORS.primaryDark}
      />

      {error ? (
        <Text style={styles.errorText}>
          {error}
        </Text>
      ) : hint ? (
        <Text style={styles.hintText}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

// ============================================================
// SECTION COMPONENT
// ============================================================

interface FormSectionProps {
  title: string;
  description?: string;
  icon: typeof CalendarDays;
  children: React.ReactNode;
}

function FormSection({
  title,
  description,
  icon: Icon,
  children,
}: FormSectionProps) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <View style={styles.sectionIcon}>
          <Icon
            size={19}
            color={COLORS.text}
            strokeWidth={2}
          />
        </View>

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

// ============================================================
// OPTION SELECTOR
// ============================================================

interface OptionSelectorProps<T extends string> {
  value: T;
  options: {
    value: T;
    label: string;
    description: string;
  }[];
  onChange: (value: T) => void;
}

function OptionSelector<T extends string>({
  value,
  options,
  onChange,
}: OptionSelectorProps<T>) {
  return (
    <View style={styles.optionsContainer}>
      {options.map((option) => {
        const selected = value === option.value;

        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            style={[
              styles.optionCard,
              selected && styles.optionCardSelected,
            ]}
          >
            <View
              style={[
                styles.optionRadio,
                selected && styles.optionRadioSelected,
              ]}
            >
              {selected && (
                <View style={styles.optionRadioInner} />
              )}
            </View>

            <View style={styles.optionContent}>
              <Text
                style={[
                  styles.optionTitle,
                  selected && styles.optionTitleSelected,
                ]}
              >
                {option.label}
              </Text>

              <Text style={styles.optionDescription}>
                {option.description}
              </Text>
            </View>

            {selected && (
              <Check
                size={17}
                color={COLORS.primaryDark}
                strokeWidth={2.5}
              />
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

// ============================================================
// MAIN COMPONENT
// ============================================================

export function EventForm({
  event,
  initialValues,
  onSubmit,
  onCancel,
  submitLabel,
  loading = false,
  error,
  style,
}: EventFormProps) {
  const isEditing = Boolean(event);

  const [form, setForm] = useState<FormState>(
    () => createInitialState(event, initialValues),
  );

  const [errors, setErrors] = useState<FormErrors>({});

  const [formError, setFormError] = useState<string | null>(
    null,
  );

  // ----------------------------------------------------------
  // RESET FORM WHEN EVENT CHANGES
  // ----------------------------------------------------------

  useEffect(() => {
    setForm(createInitialState(event, initialValues));
    setErrors({});
    setFormError(null);
  }, [event?.id]);

  // ----------------------------------------------------------
  // FORM HELPERS
  // ----------------------------------------------------------

  const updateField = useCallback(
    <K extends keyof FormState>(
      field: K,
      value: FormState[K],
    ) => {
      setForm((previous) => ({
        ...previous,
        [field]: value,
      }));

      setErrors((previous) => ({
        ...previous,
        [field]: undefined,
      }));

      setFormError(null);
    },
    [],
  );

  const parsedLocation = useMemo<EventLocation | undefined>(
    () => {
      const location: EventLocation = {
        name: form.locationName.trim(),
        address: form.address.trim() || undefined,
        city: form.city.trim() || undefined,
        state: form.state.trim() || undefined,
        country: form.country.trim() || undefined,
        postalCode: form.postalCode.trim() || undefined,
      };

      const hasLocation = Object.values(location).some(
        (value) => Boolean(value),
      );

      return hasLocation ? location : undefined;
    },
    [
      form.locationName,
      form.address,
      form.city,
      form.state,
      form.country,
      form.postalCode,
    ],
  );

  // ----------------------------------------------------------
  // VALIDATION
  // ----------------------------------------------------------

  const validateForm = useCallback((): boolean => {
    const nextErrors: FormErrors = {};

    if (!form.name.trim()) {
      nextErrors.name = 'El nombre del evento es obligatorio.';
    } else if (form.name.trim().length < 3) {
      nextErrors.name = 'Escribe al menos 3 caracteres.';
    } else if (form.name.trim().length > 100) {
      nextErrors.name = 'El nombre no puede superar 100 caracteres.';
    }

    const startDate = new Date(form.startDate);

    if (
      !form.startDate.trim() ||
      Number.isNaN(startDate.getTime())
    ) {
      nextErrors.startDate = 'Ingresa una fecha de inicio válida.';
    }

    if (form.endDate.trim()) {
      const endDate = new Date(form.endDate);

      if (Number.isNaN(endDate.getTime())) {
        nextErrors.endDate = 'Ingresa una fecha de finalización válida.';
      } else if (
        !Number.isNaN(startDate.getTime()) &&
        endDate < startDate
      ) {
        nextErrors.endDate =
          'La fecha final debe ser posterior al inicio.';
      }
    }

    if (form.contactEmail.trim()) {
      const emailPattern =
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!emailPattern.test(form.contactEmail.trim())) {
        nextErrors.contactEmail =
          'Ingresa un correo electrónico válido.';
      }
    }

    setErrors(nextErrors);

    return Object.keys(nextErrors).length === 0;
  }, [form]);

  // ----------------------------------------------------------
  // SUBMIT
  // ----------------------------------------------------------

  const handleSubmit = useCallback(async () => {
    if (loading) {
      return;
    }

    if (!validateForm()) {
      setFormError(
        'Revisa los campos marcados antes de continuar.',
      );
      return;
    }

    const startDate = toISOString(form.startDate);
    const endDate = form.endDate.trim()
      ? toISOString(form.endDate)
      : undefined;

    if (!startDate || (form.endDate.trim() && !endDate)) {
      setFormError('No se pudieron interpretar las fechas.');
      return;
    }

    const tags = form.tags
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean);

    const storage = {
      provider: form.storageProvider,
      autoSync:
        form.storageProvider === 'google-drive'
          ? form.autoSync
          : false,
    };

    const commonValues = {
      name: form.name.trim(),
      description: form.description.trim() || undefined,
      coverImageUri: form.coverImageUri.trim() || undefined,

      startDate,
      endDate,

      location: parsedLocation,

      contactName: form.contactName.trim() || undefined,
      contactEmail: form.contactEmail.trim() || undefined,
      contactPhone: form.contactPhone.trim() || undefined,

      visibility: form.visibility,
      storage,
      tags,
    };

    try {
      setFormError(null);

      if (isEditing) {
        await onSubmit(commonValues as UpdateEventInput);
      } else {
        await onSubmit(commonValues as CreateEventInput);
      }
    } catch (submitError) {
      const message =
        submitError instanceof Error
          ? submitError.message
          : 'Ocurrió un error al guardar el evento.';

      setFormError(message);
    }
  }, [
    form,
    isEditing,
    loading,
    onSubmit,
    parsedLocation,
    validateForm,
  ]);

  // ----------------------------------------------------------
  // RENDER
  // ----------------------------------------------------------

  return (
    <View style={[styles.container, style]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >
        {/* ================================================ */}
        {/* GENERAL INFORMATION */}
        {/* ================================================ */}

        <FormSection
          title="Información general"
          description="Datos principales del evento."
          icon={CalendarDays}
        >
          <FormInput
            label="Nombre del evento"
            required
            value={form.name}
            onChangeText={(value) => updateField('name', value)}
            placeholder="Ej. Boda de Ana y Carlos"
            maxLength={100}
            error={errors.name}
          />

          <FormInput
            label="Descripción"
            value={form.description}
            onChangeText={(value) =>
              updateField('description', value)
            }
            placeholder="Describe brevemente el evento..."
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            maxLength={500}
            hint="Máximo 500 caracteres."
          />

          <FormInput
            label="Imagen de portada"
            value={form.coverImageUri}
            onChangeText={(value) =>
              updateField('coverImageUri', value)
            }
            placeholder="file:///... o https://..."
            autoCapitalize="none"
            keyboardType="url"
            hint="Puedes agregar la URI de una imagen."
          />
        </FormSection>

        {/* ================================================ */}
        {/* DATE AND TIME */}
        {/* ================================================ */}

        <FormSection
          title="Fecha y horario"
          description="Programa cuándo se realizará el evento."
          icon={CalendarDays}
        >
          <FormInput
            label="Fecha y hora de inicio"
            required
            value={form.startDate}
            onChangeText={(value) =>
              updateField('startDate', value)
            }
            placeholder={getDatePlaceholder()}
            autoCapitalize="none"
            error={errors.startDate}
            hint="Formato: AAAA-MM-DDTHH:mm. Ej. 2026-12-20T18:00"
          />

          <FormInput
            label="Fecha y hora de finalización"
            value={form.endDate}
            onChangeText={(value) =>
              updateField('endDate', value)
            }
            placeholder={getDatePlaceholder()}
            autoCapitalize="none"
            error={errors.endDate}
            hint="Este campo es opcional."
          />
        </FormSection>

        {/* ================================================ */}
        {/* LOCATION */}
        {/* ================================================ */}

        <FormSection
          title="Ubicación"
          description="Lugar donde se realizará el evento."
          icon={MapPin}
        >
          <FormInput
            label="Nombre del lugar"
            value={form.locationName}
            onChangeText={(value) =>
              updateField('locationName', value)
            }
            placeholder="Ej. Salón de eventos"
          />

          <FormInput
            label="Dirección"
            value={form.address}
            onChangeText={(value) =>
              updateField('address', value)
            }
            placeholder="Calle y número"
          />

          <View style={styles.inputRow}>
            <View style={styles.inputColumn}>
              <FormInput
                label="Ciudad"
                value={form.city}
                onChangeText={(value) =>
                  updateField('city', value)
                }
                placeholder="Ciudad"
              />
            </View>

            <View style={styles.inputColumn}>
              <FormInput
                label="Estado"
                value={form.state}
                onChangeText={(value) =>
                  updateField('state', value)
                }
                placeholder="Estado"
              />
            </View>
          </View>

          <View style={styles.inputRow}>
            <View style={styles.inputColumn}>
              <FormInput
                label="País"
                value={form.country}
                onChangeText={(value) =>
                  updateField('country', value)
                }
                placeholder="México"
              />
            </View>

            <View style={styles.inputColumn}>
              <FormInput
                label="Código postal"
                value={form.postalCode}
                onChangeText={(value) =>
                  updateField('postalCode', value)
                }
                placeholder="00000"
                keyboardType="numeric"
              />
            </View>
          </View>
        </FormSection>

        {/* ================================================ */}
        {/* CONTACT */}
        {/* ================================================ */}

        <FormSection
          title="Contacto del cliente"
          description="Información de la persona responsable."
          icon={User}
        >
          <FormInput
            label="Nombre del contacto"
            value={form.contactName}
            onChangeText={(value) =>
              updateField('contactName', value)
            }
            placeholder="Nombre completo"
            autoCapitalize="words"
          />

          <FormInput
            label="Correo electrónico"
            value={form.contactEmail}
            onChangeText={(value) =>
              updateField('contactEmail', value)
            }
            placeholder="correo@ejemplo.com"
            keyboardType="email-address"
            autoCapitalize="none"
            error={errors.contactEmail}
          />

          <FormInput
            label="Teléfono"
            value={form.contactPhone}
            onChangeText={(value) =>
              updateField('contactPhone', value)
            }
            placeholder="951 123 4567"
            keyboardType="phone-pad"
          />
        </FormSection>

        {/* ================================================ */}
        {/* VISIBILITY */}
        {/* ================================================ */}

        <FormSection
          title="Visibilidad"
          description="Controla cómo se comparte el evento."
          icon={User}
        >
          <OptionSelector
            value={form.visibility}
            options={VISIBILITY_OPTIONS}
            onChange={(value) =>
              updateField('visibility', value)
            }
          />
        </FormSection>

        {/* ================================================ */}
        {/* STORAGE */}
        {/* ================================================ */}

        <FormSection
          title="Almacenamiento"
          description="Selecciona dónde administrar los videos."
          icon={HardDrive}
        >
          <OptionSelector
            value={form.storageProvider}
            options={STORAGE_OPTIONS}
            onChange={(value) =>
              updateField('storageProvider', value)
            }
          />

          {form.storageProvider === 'google-drive' && (
            <View style={styles.driveNotice}>
              <Cloud
                size={20}
                color={COLORS.secondary}
              />

              <View style={styles.driveNoticeContent}>
                <Text style={styles.driveNoticeTitle}>
                  Google Drive
                </Text>

                <Text style={styles.driveNoticeText}>
                  La conexión y selección de cuenta se
                  configurarán desde el módulo de sincronización.
                </Text>
              </View>
            </View>
          )}

          {form.storageProvider === 'google-drive' && (
            <View style={styles.switchRow}>
              <View style={styles.switchContent}>
                <Text style={styles.switchTitle}>
                  Sincronización automática
                </Text>

                <Text style={styles.switchDescription}>
                  Preparar la sincronización cuando haya conexión.
                </Text>
              </View>

              <Switch
                value={form.autoSync}
                onValueChange={(value) =>
                  updateField('autoSync', value)
                }
                trackColor={{
                  false: COLORS.border,
                  true: COLORS.primaryDark,
                }}
                thumbColor="#FFFFFF"
              />
            </View>
          )}
        </FormSection>

        {/* ================================================ */}
        {/* TAGS */}
        {/* ================================================ */}

        <FormSection
          title="Etiquetas"
          description="Organiza tus eventos por categorías."
          icon={Check}
        >
          <FormInput
            label="Etiquetas"
            value={form.tags}
            onChangeText={(value) =>
              updateField('tags', value)
            }
            placeholder="Boda, Fiesta, Corporativo"
            hint="Separa las etiquetas con comas."
          />
        </FormSection>

        {/* ================================================ */}
        {/* ERROR */}
        {/* ================================================ */}

        {(formError || error) && (
          <View style={styles.errorBanner}>
            <X
              size={17}
              color={COLORS.error}
            />

            <Text style={styles.errorBannerText}>
              {formError || error}
            </Text>
          </View>
        )}

        {/* ================================================ */}
        {/* ACTIONS */}
        {/* ================================================ */}

        <View style={styles.actions}>
          {onCancel && (
            <Pressable
              onPress={onCancel}
              disabled={loading}
              style={({ pressed }) => [
                styles.cancelButton,
                pressed && styles.buttonPressed,
              ]}
            >
              <Text style={styles.cancelButtonText}>
                Cancelar
              </Text>
            </Pressable>
          )}

          <Pressable
            onPress={handleSubmit}
            disabled={loading}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.submitButton,
              loading && styles.submitButtonDisabled,
              pressed && !loading && styles.buttonPressed,
            ]}
          >
            {loading ? (
              <ActivityIndicator
                size="small"
                color={COLORS.text}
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
                    (isEditing
                      ? 'Guardar cambios'
                      : 'Crear evento')}
                </Text>
              </>
            )}
          </Pressable>
        </View>

        <Text style={styles.requiredNote}>
          * Campos obligatorios
        </Text>
      </ScrollView>
    </View>
  );
}

// ============================================================
// STYLES
// ============================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  scrollContent: {
    padding: 16,
    paddingBottom: 35,
    gap: 15,
  },

  // ----------------------------------------------------------
  // SECTIONS
  // ----------------------------------------------------------

  section: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    marginBottom: 18,
  },

  sectionIcon: {
    width: 39,
    height: 39,
    borderRadius: 9,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  sectionHeading: {
    flex: 1,
  },

  sectionTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '900',
  },

  sectionDescription: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 3,
  },

  sectionContent: {
    gap: 14,
  },

  // ----------------------------------------------------------
  // INPUTS
  // ----------------------------------------------------------

  inputGroup: {
    flex: 1,
    gap: 7,
  },

  inputLabel: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
  },

  required: {
    color: COLORS.error,
  },

  input: {
    minHeight: 47,
    paddingHorizontal: 12,
    paddingVertical: 11,
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '500',
  },

  multilineInput: {
    minHeight: 105,
    textAlignVertical: 'top',
  },

  inputError: {
    borderColor: COLORS.error,
    backgroundColor: COLORS.errorBackground,
  },

  hintText: {
    color: COLORS.muted,
    fontSize: 10,
    lineHeight: 15,
  },

  errorText: {
    color: COLORS.error,
    fontSize: 10,
    fontWeight: '700',
  },

  inputRow: {
    flexDirection: 'row',
    gap: 10,
  },

  inputColumn: {
    flex: 1,
  },

  // ----------------------------------------------------------
  // OPTION SELECTOR
  // ----------------------------------------------------------

  optionsContainer: {
    gap: 9,
  },

  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    padding: 12,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceLight,
  },

  optionCardSelected: {
    borderColor: COLORS.primaryDark,
    backgroundColor: '#F5FAEC',
  },

  optionRadio: {
    width: 19,
    height: 19,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: COLORS.muted,
    alignItems: 'center',
    justifyContent: 'center',
  },

  optionRadioSelected: {
    borderColor: COLORS.primaryDark,
  },

  optionRadioInner: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: COLORS.primaryDark,
  },

  optionContent: {
    flex: 1,
    gap: 3,
  },

  optionTitle: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
  },

  optionTitleSelected: {
    color: COLORS.text,
  },

  optionDescription: {
    color: COLORS.muted,
    fontSize: 10,
  },

  // ----------------------------------------------------------
  // GOOGLE DRIVE
  // ----------------------------------------------------------

  driveNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 12,
    borderRadius: 9,
    backgroundColor: COLORS.elevated,
  },

  driveNoticeContent: {
    flex: 1,
    gap: 4,
  },

  driveNoticeTitle: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '900',
  },

  driveNoticeText: {
    color: COLORS.secondary,
    fontSize: 10,
    lineHeight: 15,
  },

  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: 5,
  },

  switchContent: {
    flex: 1,
    gap: 4,
  },

  switchTitle: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '800',
  },

  switchDescription: {
    color: COLORS.muted,
    fontSize: 10,
    lineHeight: 15,
  },

  // ----------------------------------------------------------
  // ERRORS
  // ----------------------------------------------------------

  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    padding: 13,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#F4C8D0',
    backgroundColor: COLORS.errorBackground,
  },

  errorBannerText: {
    flex: 1,
    color: COLORS.error,
    fontSize: 11,
    fontWeight: '700',
    lineHeight: 16,
  },

  // ----------------------------------------------------------
  // ACTIONS
  // ----------------------------------------------------------

  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 3,
  },

  cancelButton: {
    minHeight: 49,
    paddingHorizontal: 19,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },

  cancelButtonText: {
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: '800',
  },

  submitButton: {
    flex: 1,
    minHeight: 49,
    paddingHorizontal: 16,
    borderRadius: 9,
    backgroundColor: COLORS.primary,
    borderWidth: 1,
    borderColor: COLORS.primaryDark,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  submitButtonDisabled: {
    opacity: 0.6,
  },

  submitButtonText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '900',
  },

  buttonPressed: {
    opacity: 0.75,
  },

  requiredNote: {
    color: COLORS.muted,
    fontSize: 10,
    textAlign: 'center',
  },
});

export default EventForm;
