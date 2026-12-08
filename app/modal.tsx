
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Sparkles, X } from 'lucide-react-native';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

const COLORS = {
  background: '#F4F3EF',
  surface: '#FFFFFF',
  primary: '#B2E85A',
  primaryDark: '#91C83F',
  text: '#171A15',
  textSecondary: '#6A7066',
  border: '#E4E5DF',
};

export default function ModalScreen() {
  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      {/* Encabezado */}
      <View style={styles.header}>
        <View style={styles.brandContainer}>
          <View style={styles.brandIcon}>
            <Sparkles size={19} color={COLORS.text} />
          </View>

          <Text style={styles.title}>
            Booth<Text style={styles.titleHighlight}>360</Text>
          </Text>
        </View>

        <Pressable
          onPress={() => router.back()}
          style={styles.closeButton}
          accessibilityRole="button"
          accessibilityLabel="Cerrar ventana"
        >
          <X size={21} color={COLORS.text} />
        </Pressable>
      </View>

      {/* Contenido */}
      <View style={styles.content}>
        <View style={styles.card}>
          <View style={styles.badge}>
            <Sparkles size={14} color={COLORS.text} />
            <Text style={styles.badgeText}>BOOTH360 EXPERIENCE</Text>
          </View>

          <Text style={styles.heading}>
            Una experiencia
            {'\n'}
            <Text style={styles.headingHighlight}>
              extraordinaria.
            </Text>
          </Text>

          <Text style={styles.description}>
            Aquí podrás mostrar información adicional
            de tus eventos, videos y experiencias 360°.
          </Text>

          <View style={styles.divider} />

          <Text style={styles.footerText}>
            360° EVENT VIDEO EXPERIENCE
          </Text>
        </View>
      </View>

      {/* Pie */}
      <View style={styles.footer}>
        <Text style={styles.footerCopyright}>
          Booth360 · Todos los momentos cuentan.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    backgroundColor: COLORS.background,
  },

  header: {
    width: '100%',
    minHeight: 72,
    paddingHorizontal: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  brandIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  title: {
    color: COLORS.text,
    fontSize: 21,
    fontWeight: '900',
    letterSpacing: -0.8,
  },

  titleHighlight: {
    color: COLORS.primaryDark,
  },

  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  content: {
    flex: 1,
    width: '100%',
    padding: 22,
    justifyContent: 'center',
  },

  card: {
    width: '100%',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 25,
    borderBottomWidth: 5,
    borderBottomColor: COLORS.primary,
  },

  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: '#EFF8DE',
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 8,
  },

  badgeText: {
    color: COLORS.text,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1,
  },

  heading: {
    color: COLORS.text,
    fontSize: 30,
    fontWeight: '900',
    lineHeight: 37,
    letterSpacing: -1.2,
    marginTop: 26,
  },

  headingHighlight: {
    color: COLORS.primaryDark,
  },

  description: {
    color: COLORS.textSecondary,
    fontSize: 14,
    lineHeight: 23,
    marginTop: 15,
  },

  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginTop: 26,
    marginBottom: 17,
  },

  footerText: {
    color: COLORS.textSecondary,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.5,
  },

  footer: {
    paddingHorizontal: 22,
    paddingVertical: 18,
    alignItems: 'center',
  },

  footerCopyright: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
});
