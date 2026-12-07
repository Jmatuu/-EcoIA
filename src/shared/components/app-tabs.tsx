import { Tabs } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, layout, radius, space, type } from '@/shared/constants/theme';
import { useViewportWidth } from '@/shared/hooks/use-viewport-width';
import { Icon, type IconName } from './icon';

const tabs = [
  { name: 'index', title: 'Inicio', icon: 'home' },
  { name: 'scanner', title: 'Escáner', icon: 'scanner' },
  { name: 'history', title: 'Historial', icon: 'history' },
  { name: 'statistics', title: 'Estadísticas', icon: 'statistics' },
] as const satisfies readonly { name: string; title: string; icon: IconName }[];

export default function AppTabs() {
  const { bottom } = useSafeAreaInsets();
  const width = useViewportWidth();
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarLabelPosition: 'below-icon',
      tabBarActiveTintColor: colors.primary,
      tabBarInactiveTintColor: colors.muted,
      tabBarLabelStyle: styles.label,
      tabBarStyle: [styles.bar, {
        height: layout.tabHeight + bottom,
        paddingBottom: bottom + space.xs,
        paddingHorizontal: Math.max(0, (width - layout.tabMaxWidth) / 2),
      }],
    }}>
      {tabs.map(({ name, title, icon }) => (
        <Tabs.Screen key={name} name={name} options={{
          title,
          tabBarAccessibilityLabel: title,
          tabBarIcon: ({ focused }) => (
            <View style={[styles.icon, focused && styles.selected]}>
              <Icon name={icon} color={focused ? colors.primary : colors.muted} size={22} />
            </View>
          ),
        }} />
      ))}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: colors.surface, borderTopColor: colors.border, borderTopWidth: 1,
    paddingTop: space.xs, justifyContent: 'center', elevation: 0, shadowOpacity: 0 },
  label: { ...type.label, fontSize: 12 },
  icon: { width: 48, height: 28, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill },
  selected: { backgroundColor: colors.accent },
});
