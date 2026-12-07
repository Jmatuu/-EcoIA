import { StyleSheet, Text, View } from 'react-native';

import { Icon, type IconName } from '@/shared/components/icon';
import { colors, layout, radius, space, type } from '@/shared/constants/theme';
import { useViewportWidth } from '@/shared/hooks/use-viewport-width';

const metrics = [
  { label: 'Escaneos', icon: 'scanner' },
  { label: 'Materiales', icon: 'layers' },
  { label: 'Días activos', icon: 'calendar' },
] as const satisfies readonly { label: string; icon: IconName }[];

export function ActivitySummary() {
  const wide = useViewportWidth() >= layout.wide;
  return (
    <View style={styles.section}>
      <View>
        <Text accessibilityRole="header" style={styles.title}>Tu actividad</Text>
        <Text style={styles.detail}>Aún no hay escaneos registrados.</Text>
      </View>
      <View style={styles.row}>
        {metrics.map(({ label, icon }) => (
          <View key={label} accessible accessibilityLabel={label + ', 0'} style={[styles.card, wide && styles.cardWide]}>
            <View style={styles.tile}><Icon name={icon} size={22} /></View>
            <View>
              <Text style={styles.value}>0</Text>
              <Text style={styles.label}>{label}</Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.md },
  title: { ...type.heading, color: colors.text },
  detail: { ...type.label, color: colors.muted, marginTop: space.xs },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  card: { flexGrow: 1, flexBasis: 84, minWidth: 0, gap: space.sm, padding: space.md,
    borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  cardWide: { flexDirection: 'row', alignItems: 'center', padding: space.xl, gap: space.lg },
  tile: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.accent, borderRadius: radius.sm },
  value: { ...type.metric, color: colors.primary },
  label: { ...type.label, color: colors.muted },
});
