
import {
    AlertCircle,
    ArrowLeft
} from 'lucide-react-native';
import { useCallback } from 'react';
import {
    Pressable,
    StyleSheet,
    Text,
    View,
} from 'react-native';

import CreateEventScreen from './CreateEventScreen';

import type { Event } from '../types/event.types';

interface EditEventScreenProps {
  eventId: string;
  event?: Event;
  onBack?: () => void;
  onCancel?: () => void;
  onSuccess?: (event: Event) => void;
}

const COLORS = {
  background: '#F4F3EF',
  surface: '#FFFFFF',
  primary: '#B2E85A',
  text: '#171A15',
  secondary: '#555E50',
  muted: '#737B6E',
  border: '#E3E7DE',
  error: '#DC536B',
};

export default function EditEventScreen({
  eventId,
  event,
  onBack,
  onCancel,
  onSuccess,
}: EditEventScreenProps) {
  const handleCancel = useCallback(() => {
    if (onCancel) {
      onCancel();
      return;
    }

    onBack?.();
  }, [onBack, onCancel]);

  if (!eventId?.trim()) {
    return (
      <View style={styles.container}>
        <View style={styles.errorIcon}>
          <AlertCircle size={30} color={COLORS.error} />
        </View>

        <Text style={styles.title}>
          No se puede editar el evento
        </Text>

        <Text style={styles.description}>
          No se proporcionó un identificador válido para recuperar el evento.
        </Text>

        <Pressable
          accessibilityRole="button"
          onPress={handleCancel}
          style={styles.backButton}
        >
          <ArrowLeft size={17} color={COLORS.text} />
          <Text style={styles.backButtonText}>Volver</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <CreateEventScreen
      eventId={eventId}
      event={event}
      onBack={onBack}
      onCancel={onCancel}
      onSuccess={onSuccess}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    backgroundColor: COLORS.background,
  },

  errorIcon: {
    width: 70,
    height: 70,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF0F1',
    borderWidth: 1,
    borderColor: '#F2D6DA',
  },

  title: {
    marginTop: 18,
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.text,
    textAlign: 'center',
  },

  description: {
    maxWidth: 290,
    marginTop: 9,
    fontSize: 12,
    lineHeight: 19,
    color: COLORS.muted,
    textAlign: 'center',
  },

  backButton: {
    minHeight: 44,
    marginTop: 23,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.text,
    borderBottomWidth: 3,
    backgroundColor: COLORS.primary,
  },

  backButtonText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.text,
  },
});
