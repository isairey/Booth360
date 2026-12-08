
import {
    ArrowLeft,
    CalendarPlus,
    CheckCircle2,
    Info,
    Save,
} from 'lucide-react-native';
import { useCallback, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View
} from 'react-native';

import EventForm from '../components/EventForm';
import { useEvent } from '../hooks/useEvent';

import type {
    CreateEventInput,
    Event,
    UpdateEventInput,
} from '../types/event.types';

interface CreateEventScreenProps {
  eventId?: string;
  event?: Event;
  onBack?: () => void;
  onCancel?: () => void;
  onSuccess?: (event: Event) => void;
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
  error: '#DC536B',
};

export default function CreateEventScreen({
  eventId,
  event: initialEvent,
  onBack,
  onCancel,
  onSuccess,
}: CreateEventScreenProps) {
  const resolvedEventId = initialEvent?.id || eventId;

  const {
    event: loadedEvent,
    isLoading,
    error,
    createEvent,
    updateEvent,
    clearError,
  } = useEvent({
    eventId: resolvedEventId,
    autoLoad: Boolean(resolvedEventId),
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const currentEvent = loadedEvent || initialEvent;
  const isEditing = Boolean(resolvedEventId);

  const screenTitle = useMemo(
    () => (isEditing ? 'Editar evento' : 'Crear evento'),
    [isEditing],
  );

  const screenDescription = useMemo(
    () =>
      isEditing
        ? 'Actualiza la información y configuración de tu evento.'
        : 'Configura un nuevo evento para comenzar a capturar experiencias 360°.',
    [isEditing],
  );

  const handleCancel = useCallback(() => {
    if (isSubmitting) return;

    if (onCancel) {
      onCancel();
      return;
    }

    onBack?.();
  }, [isSubmitting, onCancel, onBack]);

  const handleSubmit = useCallback(
    async (values: CreateEventInput | UpdateEventInput) => {
      if (isSubmitting) return;

      setIsSubmitting(true);
      setSubmitError(null);
      setSuccessMessage(null);

      clearError();

      try {
        let savedEvent: Event;

        if (isEditing) {
          if (!resolvedEventId) {
            throw new Error('No se encontró el identificador del evento.');
          }

          const updatedEvent = await updateEvent(
            values as UpdateEventInput,
          );

          if (!updatedEvent) {
            throw new Error('No fue posible actualizar el evento.');
          }

          savedEvent = updatedEvent;
        } else {
          const createdEvent = await createEvent(
            values as CreateEventInput,
          );

          if (!createdEvent) {
            throw new Error('No fue posible crear el evento.');
          }

          savedEvent = createdEvent;
        }

        setSuccessMessage(
          isEditing
            ? 'Los cambios se guardaron correctamente.'
            : 'El evento se creó correctamente.',
        );

        onSuccess?.(savedEvent);
      } catch (caughtError) {
        const message =
          caughtError instanceof Error
            ? caughtError.message
            : 'Ocurrió un error al guardar el evento.';

        setSubmitError(message);
      } finally {
        setIsSubmitting(false);
      }
    },
    [
      clearError,
      createEvent,
      isEditing,
      isSubmitting,
      onSuccess,
      resolvedEventId,
      updateEvent,
    ],
  );

  if (isEditing && isLoading && !currentEvent) {
    return (
      <View style={styles.centerState}>
        <ActivityIndicator size="large" color={COLORS.primaryDark} />
        <Text style={styles.stateTitle}>Cargando evento...</Text>
        <Text style={styles.stateDescription}>
          Estamos recuperando la información para editarla.
        </Text>
      </View>
    );
  }

  if (isEditing && !currentEvent) {
    return (
      <View style={styles.centerState}>
        <View style={styles.errorIcon}>
          <Info size={30} color={COLORS.error} />
        </View>

        <Text style={styles.stateTitle}>No se pudo abrir el evento</Text>

        <Text style={styles.stateDescription}>
          {error || 'El evento solicitado no está disponible.'}
        </Text>

        <Pressable
          accessibilityRole="button"
          onPress={onBack}
          style={styles.backButton}
        >
          <ArrowLeft size={17} color={COLORS.text} />
          <Text style={styles.backButtonText}>Volver</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Volver"
          disabled={isSubmitting}
          onPress={handleCancel}
          style={styles.headerButton}
        >
          <ArrowLeft size={21} color={COLORS.text} />
        </Pressable>

        <View style={styles.headerTextContainer}>
          <Text style={styles.headerTitle}>{screenTitle}</Text>
          <Text style={styles.headerSubtitle}>
            BOOTH360 · EVENT MANAGEMENT
          </Text>
        </View>

        <View style={styles.headerIcon}>
          {isEditing ? (
            <Save size={20} color={COLORS.text} />
          ) : (
            <CalendarPlus size={20} color={COLORS.text} />
          )}
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          <View style={styles.introCard}>
            <View style={styles.introAccent} />

            <View style={styles.introContent}>
              <View style={styles.introIcon}>
                {isEditing ? (
                  <Save size={23} color={COLORS.text} />
                ) : (
                  <CalendarPlus size={23} color={COLORS.text} />
                )}
              </View>

              <View style={styles.introText}>
                <Text style={styles.introTitle}>{screenTitle}</Text>
                <Text style={styles.introDescription}>
                  {screenDescription}
                </Text>
              </View>
            </View>

            <View style={styles.introFooter}>
              <View style={styles.offlineIndicator}>
                <View style={styles.offlineDot} />
                <Text style={styles.offlineText}>
                  Guardado localmente
                </Text>
              </View>

              <Text style={styles.requiredText}>* Campos obligatorios</Text>
            </View>
          </View>

          {successMessage ? (
            <View style={styles.successBanner}>
              <CheckCircle2 size={19} color={COLORS.success} />
              <Text style={styles.successText}>{successMessage}</Text>
            </View>
          ) : null}

          {submitError ? (
            <View style={styles.errorBanner}>
              <Info size={19} color={COLORS.error} />
              <Text style={styles.errorText}>{submitError}</Text>
            </View>
          ) : null}

          <EventForm
            event={currentEvent}
            onSubmit={handleSubmit}
            onCancel={handleCancel}
            submitLabel={
              isSubmitting
                ? 'Guardando...'
                : isEditing
                  ? 'Guardar cambios'
                  : 'Crear evento'
            }
            loading={isSubmitting}
            error={submitError || undefined}
            style={styles.form}
          />

          <View style={styles.bottomNote}>
            <Info size={16} color={COLORS.muted} />

            <Text style={styles.bottomNoteText}>
              Los eventos se almacenan primero en este dispositivo. La
              sincronización con Google Drive puede configurarse para cada
              evento.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  header: {
    minHeight: 66,
    paddingHorizontal: 17,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  headerTextContainer: {
    flex: 1,
    gap: 3,
  },

  headerTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.text,
  },

  headerSubtitle: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.2,
    color: COLORS.muted,
  },

  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderWidth: 1,
    borderColor: COLORS.text,
  },

  keyboardContainer: {
    flex: 1,
  },

  scrollContent: {
    padding: 16,
    paddingBottom: 42,
    gap: 17,
  },

  introCard: {
    overflow: 'hidden',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
  },

  introAccent: {
    height: 6,
    backgroundColor: COLORS.primary,
  },

  introContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    padding: 16,
  },

  introIcon: {
    width: 49,
    height: 49,
    borderRadius: 11,
    backgroundColor: COLORS.primary,
    borderWidth: 1,
    borderColor: COLORS.text,
    alignItems: 'center',
    justifyContent: 'center',
  },

  introText: {
    flex: 1,
    gap: 5,
  },

  introTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.text,
  },

  introDescription: {
    fontSize: 11,
    lineHeight: 17,
    color: COLORS.secondary,
  },

  introFooter: {
    minHeight: 38,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.surfaceLight,
  },

  offlineIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },

  offlineDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.success,
  },

  offlineText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.secondary,
  },

  requiredText: {
    fontSize: 9,
    color: COLORS.muted,
  },

  form: {
    width: '100%',
  },

  successBanner: {
    padding: 13,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#CBE9D5',
    backgroundColor: '#EAF7EE',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },

  successText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '700',
    color: COLORS.success,
  },

  errorBanner: {
    padding: 13,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#F2D6DA',
    backgroundColor: '#FFF0F1',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },

  errorText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '700',
    color: COLORS.error,
  },

  bottomNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    padding: 13,
    borderRadius: 9,
    backgroundColor: COLORS.elevated,
  },

  bottomNoteText: {
    flex: 1,
    fontSize: 10,
    lineHeight: 16,
    color: COLORS.secondary,
  },

  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    backgroundColor: COLORS.background,
  },

  errorIcon: {
    width: 68,
    height: 68,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF0F1',
  },

  stateTitle: {
    marginTop: 16,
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

  backButton: {
    marginTop: 22,
    minHeight: 43,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.text,
    backgroundColor: COLORS.primary,
  },

  backButtonText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.text,
  },
});
