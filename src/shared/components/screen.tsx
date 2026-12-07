import type { PropsWithChildren } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, layout, radius, space, type } from '@/shared/constants/theme';
import { Icon } from './icon';

export function Screen({ children }: PropsWithChildren) {
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <View style={[styles.width, styles.headerRow]}>
            <View style={styles.brand}>
              <View style={styles.mark}><Icon name="leaf" size={23} color={colors.lime} /></View>
              <Text style={styles.wordmark}>EcoIA</Text>
            </View>
            <View style={styles.descriptor}>
              <Icon name="recycle" size={17} color={colors.muted} />
              <Text style={styles.descriptorText}>Guía de reciclaje</Text>
            </View>
          </View>
        </View>
        <View style={[styles.width, styles.content]}>{children}</View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { flexGrow: 1 },
  width: { width: '100%', maxWidth: layout.maxWidth, alignSelf: 'center', paddingHorizontal: space.lg },
  header: { borderBottomWidth: 1, borderColor: colors.border },
  headerRow: { minHeight: 68, paddingVertical: space.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  brand: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  mark: { width: 36, height: 36, borderRadius: radius.sm, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  wordmark: { ...type.brand, color: colors.primary },
  descriptor: { flexDirection: 'row', alignItems: 'center', gap: space.sm, flexShrink: 1 },
  descriptorText: { ...type.label, color: colors.muted, flexShrink: 1 },
  content: { paddingTop: space.xl, paddingBottom: space.xxl, gap: space.xl },
});
