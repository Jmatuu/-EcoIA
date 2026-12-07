import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, space, type } from '@/shared/constants/theme';
import { Icon, type IconName } from './icon';
import { Screen } from './screen';

type DevelopmentScreenProps = { title: string; description: string; icon: IconName };

export function DevelopmentScreen({ title, description, icon }: DevelopmentScreenProps) {
  return (
    <Screen>
      <View style={styles.card}>
        <View style={styles.icon}><Icon name={icon} size={32} color={colors.lime} /></View>
        <Text style={styles.status}>En desarrollo</Text>
        <Text accessibilityRole="header" style={styles.title}>{title}</Text>
        <Text style={styles.body}>{description}</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { paddingHorizontal: space.xl, paddingVertical: space.hero, gap: space.md, minHeight: 300,
    backgroundColor: colors.accent, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center' },
  icon: { width: 64, height: 64, borderRadius: radius.md, backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center', marginBottom: space.sm },
  status: { ...type.eyebrow, color: colors.muted },
  title: { ...type.display, ...type.displaySmall, color: colors.primary, textAlign: 'center' },
  body: { ...type.body, color: colors.muted, textAlign: 'center', maxWidth: 420 },
});
