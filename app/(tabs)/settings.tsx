
import {
    Bell,
    Camera,
    Check,
    ChevronRight,
    CircleHelp,
    Cloud,
    Film,
    Gauge,
    HardDrive,
    Info,
    Settings,
    ShieldCheck,
    Smartphone,
    Trash2,
    Video,
    Wifi,
    X,
} from 'lucide-react-native';
import { useState } from 'react';
import {
    Alert,
    Modal,
    Pressable,
    ScrollView,
    StatusBar,
    StyleSheet,
    Switch,
    Text,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const COLORS = {
  background: '#101210',
  surface: '#1C211C',
  surfaceLight: '#252B25',
  elevated: '#303730',
  primary: '#B2E85A',
  primaryDark: '#91C83F',
  text: '#F5F7F2',
  secondary: '#B8C0B4',
  muted: '#879084',
  border: '#303730',
  success: '#75D99A',
  warning: '#F2C75C',
  error: '#F77F98',
};

type Quality = '720p' | '1080p' | '4K';
type FrameRate = 24 | 30 | 60;

interface SettingRowProps {
  icon: React.ReactNode;
  title: string;
  description?: string;
  value?: string;
  onPress?: () => void;
  color?: string;
  showArrow?: boolean;
}

interface ToggleRowProps {
  icon: React.ReactNode;
  title: string;
  description?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  color?: string;
}

function SectionTitle({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <View style={styles.sectionHeading}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {description ? (
        <Text style={styles.sectionDescription}>{description}</Text>
      ) : null}
    </View>
  );
}

function SettingRow({
  icon,
  title,
  description,
  value,
  onPress,
  color = COLORS.primary,
  showArrow = true,
}: SettingRowProps) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.settingRow,
        pressed && onPress ? styles.pressed : null,
      ]}
      onPress={onPress}
      disabled={!onPress}
    >
      <View style={[styles.settingIcon, { backgroundColor: `${color}18` }]}>
        {icon}
      </View>

      <View style={styles.settingContent}>
        <Text style={styles.settingTitle}>{title}</Text>
        {description ? (
          <Text style={styles.settingDescription}>{description}</Text>
        ) : null}
      </View>

      {value ? <Text style={styles.settingValue}>{value}</Text> : null}

      {showArrow && onPress ? (
        <ChevronRight size={19} color={COLORS.muted} />
      ) : null}
    </Pressable>
  );
}

function ToggleRow({
  icon,
  title,
  description,
  value,
  onValueChange,
  color = COLORS.primary,
}: ToggleRowProps) {
  return (
    <View style={styles.settingRow}>
      <View style={[styles.settingIcon, { backgroundColor: `${color}18` }]}>
        {icon}
      </View>

      <View style={styles.settingContent}>
        <Text style={styles.settingTitle}>{title}</Text>
        {description ? (
          <Text style={styles.settingDescription}>{description}</Text>
        ) : null}
      </View>

      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{
          false: COLORS.elevated,
          true: COLORS.primaryDark,
        }}
        thumbColor={value ? COLORS.primary : '#B8C0B4'}
        ios_backgroundColor={COLORS.elevated}
      />
    </View>
  );
}

function SelectionModal<T extends string | number>({
  visible,
  title,
  options,
  selected,
  onSelect,
  onClose,
}: {
  visible: boolean;
  title: string;
  options: T[];
  selected: T;
  onSelect: (value: T) => void;
  onClose: () => void;
}) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <Pressable style={styles.modalContent} onPress={() => {}}>
          <View style={styles.modalHeader}>
            <View>
              <Text style={styles.modalTitle}>{title}</Text>
              <Text style={styles.modalDescription}>
                Selecciona tu configuración preferida
              </Text>
            </View>

            <Pressable onPress={onClose} style={styles.closeButton}>
              <X size={20} color={COLORS.secondary} />
            </Pressable>
          </View>

          {options.map((option) => {
            const active = option === selected;

            return (
              <Pressable
                key={String(option)}
                style={[
                  styles.optionRow,
                  active && styles.optionRowActive,
                ]}
                onPress={() => {
                  onSelect(option);
                  onClose();
                }}
              >
                <Text
                  style={[
                    styles.optionText,
                    active && styles.optionTextActive,
                  ]}
                >
                  {option}
                </Text>

                {active ? (
                  <Check size={20} color={COLORS.primary} />
                ) : null}
              </Pressable>
            );
          })}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export default function SettingsScreen() {
  const [quality, setQuality] = useState<Quality>('1080p');
  const [frameRate, setFrameRate] = useState<FrameRate>(30);

  const [autoSave, setAutoSave] = useState(true);
  const [keepOriginal, setKeepOriginal] = useState(true);
  const [autoThumbnails, setAutoThumbnails] = useState(true);
  const [offlineMode, setOfflineMode] = useState(true);
  const [notifications, setNotifications] = useState(true);
  const [hapticFeedback, setHapticFeedback] = useState(true);

  const [qualityModal, setQualityModal] = useState(false);
  const [frameRateModal, setFrameRateModal] = useState(false);

  const showComingSoon = (feature: string) => {
    Alert.alert(
      'Próximamente',
      `${feature} estará disponible cuando integremos este módulo.`
    );
  };

  const handleClearCache = () => {
    Alert.alert(
      'Limpiar caché',
      'Esta acción estará disponible cuando implementemos el administrador de almacenamiento.',
      [{ text: 'Entendido', style: 'default' }]
    );
  };

  const handleReset = () => {
    Alert.alert(
      'Restablecer ajustes',
      '¿Quieres restaurar las preferencias de esta pantalla?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Restablecer',
          style: 'destructive',
          onPress: () => {
            setQuality('1080p');
            setFrameRate(30);
            setAutoSave(true);
            setKeepOriginal(true);
            setAutoThumbnails(true);
            setOfflineMode(true);
            setNotifications(true);
            setHapticFeedback(true);
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* HEADER */}
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>PERSONALIZA TU EXPERIENCIA</Text>
            <Text style={styles.headerTitle}>Ajustes</Text>
            <Text style={styles.headerDescription}>
              Configura Booth360 a tu manera.
            </Text>
          </View>

          <View style={styles.headerIcon}>
            <Settings size={25} color={COLORS.primary} />
          </View>
        </View>

        {/* APP STATUS */}
        <View style={styles.statusCard}>
          <View style={styles.statusTop}>
            <View style={styles.statusIcon}>
              <Smartphone size={22} color={COLORS.primary} />
            </View>

            <View style={styles.statusTextContainer}>
              <Text style={styles.statusTitle}>Booth360</Text>
              <Text style={styles.statusSubtitle}>
                360° Event Video Experience
              </Text>
            </View>

            <View style={styles.versionBadge}>
              <Text style={styles.versionText}>v1.0.0</Text>
            </View>
          </View>

          <View style={styles.statusDivider} />

          <View style={styles.statusBottom}>
            <View style={styles.statusIndicator} />
            <Text style={styles.statusBottomText}>
              Aplicación lista para configurar
            </Text>
          </View>
        </View>

        {/* RECORDING */}
        <SectionTitle
          title="Grabación"
          description="Calidad y rendimiento de tus vídeos."
        />

        <View style={styles.settingsCard}>
          <SettingRow
            icon={<Video size={20} color={COLORS.primary} />}
            title="Calidad de vídeo"
            description="Resolución de grabación"
            value={quality}
            onPress={() => setQualityModal(true)}
          />

          <View style={styles.separator} />

          <SettingRow
            icon={<Gauge size={20} color={COLORS.secondary} />}
            title="Fotogramas por segundo"
            description="Fluidez de tus grabaciones"
            value={`${frameRate} FPS`}
            onPress={() => setFrameRateModal(true)}
          />

          <View style={styles.separator} />

          <ToggleRow
            icon={<Camera size={20} color={COLORS.primary} />}
            title="Guardar automáticamente"
            description="Guardar vídeos al terminar de grabar"
            value={autoSave}
            onValueChange={setAutoSave}
          />
        </View>

        {/* STORAGE */}
        <SectionTitle
          title="Almacenamiento"
          description="Administra tus archivos multimedia."
        />

        <View style={styles.settingsCard}>
          <ToggleRow
            icon={<Film size={20} color={COLORS.secondary} />}
            title="Conservar originales"
            description="Mantener una copia sin editar"
            value={keepOriginal}
            onValueChange={setKeepOriginal}
          />

          <View style={styles.separator} />

          <ToggleRow
            icon={<HardDrive size={20} color={COLORS.primary} />}
            title="Generar miniaturas"
            description="Crear vistas previas automáticamente"
            value={autoThumbnails}
            onValueChange={setAutoThumbnails}
          />

          <View style={styles.separator} />

          <SettingRow
            icon={<Trash2 size={20} color={COLORS.error} />}
            title="Limpiar caché"
            description="Administración de archivos temporales"
            onPress={handleClearCache}
            color={COLORS.error}
          />
        </View>

        {/* CONNECTIVITY */}
        <SectionTitle
          title="Conectividad"
          description="Controla cómo se sincroniza tu contenido."
        />

        <View style={styles.settingsCard}>
          <ToggleRow
            icon={<Wifi size={20} color={COLORS.success} />}
            title="Modo sin conexión"
            description="Permitir trabajar sin internet"
            value={offlineMode}
            onValueChange={setOfflineMode}
            color={COLORS.success}
          />

          <View style={styles.separator} />

          <SettingRow
            icon={<Cloud size={20} color={COLORS.secondary} />}
            title="Google Drive"
            description="Cuenta y almacenamiento en la nube"
            onPress={() => showComingSoon('Google Drive')}
            color={COLORS.secondary}
          />

          <View style={styles.separator} />

          <SettingRow
            icon={<ShieldCheck size={20} color={COLORS.success} />}
            title="Cuentas conectadas"
            description="Administrar cuentas de Google"
            onPress={() => showComingSoon('Administración de cuentas')}
            color={COLORS.success}
          />
        </View>

        {/* PREFERENCES */}
        <SectionTitle
          title="Preferencias"
          description="Personaliza el comportamiento de la aplicación."
        />

        <View style={styles.settingsCard}>
          <ToggleRow
            icon={<Bell size={20} color={COLORS.warning} />}
            title="Notificaciones"
            description="Recibir avisos de la aplicación"
            value={notifications}
            onValueChange={setNotifications}
            color={COLORS.warning}
          />

          <View style={styles.separator} />

          <ToggleRow
            icon={<Smartphone size={20} color={COLORS.secondary} />}
            title="Respuesta háptica"
            description="Vibración en las interacciones"
            value={hapticFeedback}
            onValueChange={setHapticFeedback}
          />
        </View>

        {/* SUPPORT */}
        <SectionTitle
          title="Soporte e información"
          description="Información sobre Booth360."
        />

        <View style={styles.settingsCard}>
          <SettingRow
            icon={<CircleHelp size={20} color={COLORS.primary} />}
            title="Centro de ayuda"
            description="Ayuda y preguntas frecuentes"
            onPress={() => showComingSoon('Centro de ayuda')}
          />

          <View style={styles.separator} />

          <SettingRow
            icon={<Info size={20} color={COLORS.secondary} />}
            title="Acerca de Booth360"
            description="Versión y detalles de la aplicación"
            onPress={() => {
              Alert.alert(
                'Booth360',
                '360° Event Video Experience\nVersión 1.0.0\n\nCaptura, edita y comparte los mejores momentos de tus eventos.'
              );
            }}
          />
        </View>

        {/* RESET */}
        <Pressable
          style={({ pressed }) => [
            styles.resetButton,
            pressed && styles.pressed,
          ]}
          onPress={handleReset}
        >
          <Text style={styles.resetButtonText}>Restablecer ajustes</Text>
        </Pressable>

        <View style={styles.footer}>
          <Text style={styles.footerBrand}>Booth360</Text>
          <Text style={styles.footerText}>
            360° Event Video Experience
          </Text>
          <Text style={styles.footerVersion}>Hecho para crear momentos.</Text>
        </View>
      </ScrollView>

      {/* QUALITY MODAL */}
      <SelectionModal
        visible={qualityModal}
        title="Calidad de vídeo"
        options={['720p', '1080p', '4K'] as Quality[]}
        selected={quality}
        onSelect={setQuality}
        onClose={() => setQualityModal(false)}
      />

      {/* FPS MODAL */}
      <SelectionModal
        visible={frameRateModal}
        title="Fotogramas por segundo"
        options={[24, 30, 60] as FrameRate[]}
        selected={frameRate}
        onSelect={setFrameRate}
        onClose={() => setFrameRateModal(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 25,
  },
  eyebrow: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.6,
    marginBottom: 7,
  },
  headerTitle: {
    color: COLORS.text,
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  headerDescription: {
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 5,
  },
  headerIcon: {
    width: 49,
    height: 49,
    borderRadius: 16,
    backgroundColor: '#B2E85A18',
    borderWidth: 1,
    borderColor: '#B2E85A30',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 17,
    marginBottom: 30,
  },
  statusTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusIcon: {
    width: 45,
    height: 45,
    borderRadius: 14,
    backgroundColor: '#B2E85A18',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusTextContainer: {
    flex: 1,
    marginLeft: 12,
  },
  statusTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
  },
  statusSubtitle: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 3,
  },
  versionBadge: {
    backgroundColor: COLORS.elevated,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  versionText: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '700',
  },
  statusDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 15,
  },
  statusBottom: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusIndicator: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.success,
    marginRight: 8,
  },
  statusBottomText: {
    color: COLORS.secondary,
    fontSize: 11,
  },
  sectionHeading: {
    marginBottom: 13,
    marginTop: 7,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
  },
  sectionDescription: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 4,
  },
  settingsCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 13,
    marginBottom: 27,
    overflow: 'hidden',
  },
  settingRow: {
    minHeight: 75,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  settingContent: {
    flex: 1,
    paddingRight: 8,
  },
  settingTitle: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
  },
  settingDescription: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 4,
    lineHeight: 15,
  },
  settingValue: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '800',
    marginRight: 5,
  },
  separator: {
    height: 1,
    backgroundColor: COLORS.border,
    marginLeft: 52,
  },
  pressed: {
    opacity: 0.65,
  },
  resetButton: {
    height: 50,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#F77F9845',
    backgroundColor: '#F77F9810',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  resetButtonText: {
    color: COLORS.error,
    fontSize: 13,
    fontWeight: '700',
  },
  footer: {
    alignItems: 'center',
    marginTop: 35,
  },
  footerBrand: {
    color: COLORS.primary,
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: 1,
  },
  footerText: {
    color: COLORS.secondary,
    fontSize: 11,
    marginTop: 5,
  },
  footerVersion: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 9,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: '#000000A8',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 35,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  modalTitle: {
    color: COLORS.text,
    fontSize: 19,
    fontWeight: '800',
  },
  modalDescription: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 5,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.elevated,
    justifyContent: 'center',
    alignItems: 'center',
  },
  optionRow: {
    minHeight: 53,
    borderRadius: 12,
    paddingHorizontal: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  optionRowActive: {
    backgroundColor: '#B2E85A12',
    borderColor: COLORS.primary,
  },
  optionText: {
    color: COLORS.secondary,
    fontSize: 14,
    fontWeight: '600',
  },
  optionTextActive: {
    color: COLORS.primary,
    fontWeight: '800',
  },
});
