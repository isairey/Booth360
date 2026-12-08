
import { router } from 'expo-router';
import {
  ArrowLeft,
  CircleHelp,
  Home,
  Search,
} from 'lucide-react-native';
import {
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
const COLORS = {
  background: '#101210',
  surface: '#1C211C',
  surfaceElevated: '#252A25',
  primary: '#B2E85A',
  primaryDark: '#91C83F',
  text: '#F5F7F2',
  textSecondary: '#B8C0B4',
  textTertiary: '#879084',
  border: '#303730',
};

export default function NotFoundScreen() {
  const goHome = () => {
    router.replace('/(tabs)');
  };

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      goHome();
    }
  };

  return (
    <SafeAreaView
      style={styles.container}
      edges={['top', 'bottom']}
    >
    <StatusBar barStyle="light-content" />

      <View style={styles.content}>
        {/* Icono principal */}
        <View style={styles.illustrationContainer}>
          <View style={styles.illustrationGlow} />

          <View style={styles.iconBackground}>
            <CircleHelp
              size={76}
              color={COLORS.primary}
              strokeWidth={1.5}
            />
          </View>

          <View style={styles.errorBadge}>
            <Text style={styles.errorBadgeText}>404</Text>
          </View>

          <View style={styles.decorativeDot} />
          <View style={styles.decorativeDotSecondary} />
        </View>

        {/* Mensaje */}
        <View style={styles.messageContainer}>
          <Text style={styles.eyebrow}>
            BOOTH360 · NAVEGACIÓN
          </Text>

          <Text style={styles.title}>
            ¡Ups! Esta pantalla{'\n'}
            <Text style={styles.titleHighlight}>
              no existe.
            </Text>
          </Text>

          <Text style={styles.description}>
            Parece que el contenido que buscas no está disponible
            o que la dirección que intentaste abrir es incorrecta.
          </Text>
        </View>

        {/* Código de error */}
        <View style={styles.errorInfo}>
          <View style={styles.errorInfoIcon}>
            <Search
              size={18}
              color={COLORS.textSecondary}
            />
          </View>

          <View style={styles.errorInfoText}>
            <Text style={styles.errorInfoTitle}>
              Página no encontrada
            </Text>
            <Text style={styles.errorInfoDescription}>
              Código de error: 404
            </Text>
          </View>

          <View style={styles.statusIndicator} />
        </View>

        {/* Acciones */}
        <View style={styles.actions}>
          <Pressable
            style={({ pressed }) => [
              styles.primaryButton,
              pressed && styles.buttonPressed,
            ]}
            onPress={goHome}
            accessibilityRole="button"
            accessibilityLabel="Volver al inicio"
          >
            <Home
              size={19}
              color="#17200D"
              strokeWidth={2.5}
            />

            <Text style={styles.primaryButtonText}>
              Volver al inicio
            </Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.secondaryButton,
              pressed && styles.buttonPressed,
            ]}
            onPress={goBack}
            accessibilityRole="button"
            accessibilityLabel="Regresar a la pantalla anterior"
          >
            <ArrowLeft
              size={18}
              color={COLORS.text}
            />

            <Text style={styles.secondaryButtonText}>
              Regresar
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <View style={styles.footerLine} />

        <Text style={styles.footerText}>
          <Text style={styles.footerBrand}>Booth360</Text>
          {' '}· 360° Event Video Experience
        </Text>

        <Text style={styles.footerVersion}>
          EXPERIENCIAS QUE GIRAN CONTIGO
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'space-between',
  },

  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
    paddingTop: 30,
  },

  illustrationContainer: {
    width: 190,
    height: 190,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 38,
  },

  illustrationGlow: {
    position: 'absolute',
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: COLORS.primary,
    opacity: 0.055,
  },

  iconBackground: {
    width: 142,
    height: 142,
    borderRadius: 36,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
    transform: [{ rotate: '-8deg' }],
  },

  errorBadge: {
    position: 'absolute',
    right: 5,
    bottom: 12,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 3,
    borderColor: COLORS.background,
    transform: [{ rotate: '6deg' }],
  },

  errorBadgeText: {
    color: '#17200D',
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: 1,
  },

  decorativeDot: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
    top: 18,
    left: 25,
  },

  decorativeDotSecondary: {
    position: 'absolute',
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#A788F6',
    bottom: 30,
    left: 12,
  },

  messageContainer: {
    alignItems: 'center',
    width: '100%',
  },

  eyebrow: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 2,
    marginBottom: 17,
  },

  title: {
    color: COLORS.text,
    fontSize: 34,
    lineHeight: 42,
    fontWeight: '900',
    textAlign: 'center',
    letterSpacing: -1.2,
  },

  titleHighlight: {
    color: COLORS.primary,
  },

  description: {
    color: COLORS.textSecondary,
    fontSize: 14,
    lineHeight: 23,
    textAlign: 'center',
    marginTop: 17,
    maxWidth: 310,
  },

  errorInfo: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 15,
    marginTop: 32,
    marginBottom: 25,
  },

  errorInfoIcon: {
    width: 40,
    height: 40,
    borderRadius: 11,
    backgroundColor: COLORS.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  errorInfoText: {
    flex: 1,
  },

  errorInfoTitle: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
  },

  errorInfoDescription: {
    color: COLORS.textTertiary,
    fontSize: 11,
    marginTop: 4,
  },

  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
  },

  actions: {
    width: '100%',
    gap: 12,
  },

  primaryButton: {
    minHeight: 54,
    backgroundColor: COLORS.primary,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },

  primaryButtonText: {
    color: '#17200D',
    fontSize: 15,
    fontWeight: '900',
  },

  secondaryButton: {
    minHeight: 52,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },

  secondaryButtonText: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
  },

  buttonPressed: {
    opacity: 0.75,
    transform: [{ scale: 0.98 }],
  },

  footer: {
    alignItems: 'center',
    paddingHorizontal: 25,
    paddingBottom: 18,
  },

  footerLine: {
    width: 42,
    height: 3,
    borderRadius: 2,
    backgroundColor: COLORS.primary,
    marginBottom: 15,
  },

  footerText: {
    color: COLORS.textSecondary,
    fontSize: 11,
  },

  footerBrand: {
    color: COLORS.text,
    fontWeight: '900',
  },

  footerVersion: {
    color: COLORS.textTertiary,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.5,
    marginTop: 8,
  },
});
