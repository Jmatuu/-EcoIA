import { Link } from 'expo-router';
import { Image } from 'expo-image';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { Icon } from '@/shared/components/icon';
import { Screen } from '@/shared/components/screen';
import { colors, layout, radius, space, type } from '@/shared/constants/theme';
import { useViewportWidth } from '@/shared/hooks/use-viewport-width';
import { ActivitySummary } from './activity-summary';
import { DailyTip } from './daily-tip';

export default function HomeScreen() {
  const wide = useViewportWidth() >= layout.wide;
  return (
    <Screen>
      <View style={[styles.hero, wide && styles.heroWide]}>
        <View style={[styles.copy, wide && styles.copyWide]}>
          <View style={styles.kicker}>
            <View style={styles.line} />
            <Text style={styles.eyebrow}>Inicio</Text>
          </View>
          <Text accessibilityRole="header" style={[styles.title, !wide && type.displaySmall]}>
            Pequeñas acciones,{'\n'}<Text style={styles.emphasis}>grandes cambios</Text>
          </Text>
          <Text style={styles.body}>
            Aprende a identificar tus residuos y descubre cómo darles una segunda vida.
          </Text>
          <Link href="/scanner" asChild>
            <TouchableOpacity accessibilityRole="link" activeOpacity={0.8} style={styles.button}>
              <Icon name="scanner" size={21} />
              <Text style={styles.buttonText}>Escanear residuo</Text>
            </TouchableOpacity>
          </Link>
        </View>
        <View style={[styles.imagePanel, wide && styles.imageWide]} aria-hidden>
          <Image source={require('@/assets/images/botanical-leaves.jpg')} contentFit="cover" style={StyleSheet.absoluteFill} />
          <View style={styles.frame}>
            <View style={[styles.corner, styles.topLeft]} />
            <View style={[styles.corner, styles.topRight]} />
            <View style={[styles.corner, styles.bottomLeft]} />
            <View style={[styles.corner, styles.bottomRight]} />
          </View>
        </View>
      </View>
      <ActivitySummary />
      <DailyTip />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.primary, borderRadius: radius.lg, overflow: 'hidden' },
  heroWide: { flexDirection: 'row' },
  copy: { padding: space.xl, gap: space.md },
  copyWide: { flex: 1.15, paddingHorizontal: space.hero, paddingVertical: space.xxl },
  kicker: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  line: { width: 24, height: 2, backgroundColor: colors.secondary },
  eyebrow: { ...type.eyebrow, color: colors.lime },
  title: { ...type.display, color: colors.onPrimary },
  emphasis: { ...type.editorial, color: colors.lime },
  body: { ...type.body, color: colors.accent, maxWidth: 390 },
  button: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: space.sm,
    marginTop: space.xs, minHeight: 46, paddingVertical: space.md, paddingHorizontal: space.xl,
    borderRadius: radius.pill, backgroundColor: colors.lime },
  buttonText: { ...type.button, color: colors.primary },
  imagePanel: { minHeight: 144, justifyContent: 'center', alignItems: 'center' },
  imageWide: { flex: 1 },
  frame: { width: '80%', height: '75%', position: 'absolute' },
  corner: { position: 'absolute', width: 20, height: 20, borderColor: colors.accent, opacity: 0.7 },
  topLeft: { top: 0, left: 0, borderTopWidth: 1, borderLeftWidth: 1 },
  topRight: { top: 0, right: 0, borderTopWidth: 1, borderRightWidth: 1 },
  bottomLeft: { bottom: 0, left: 0, borderBottomWidth: 1, borderLeftWidth: 1 },
  bottomRight: { bottom: 0, right: 0, borderBottomWidth: 1, borderRightWidth: 1 },
});
