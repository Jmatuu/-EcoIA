import { SymbolView, type SymbolViewProps } from 'expo-symbols';

import { colors } from '@/shared/constants/theme';

const symbols = {
  leaf: { ios: 'leaf.fill', android: 'eco', web: 'eco' },
  home: { ios: 'house', android: 'home', web: 'home' },
  scanner: { ios: 'viewfinder', android: 'center_focus_weak', web: 'center_focus_weak' },
  history: { ios: 'clock.arrow.circlepath', android: 'history', web: 'history' },
  statistics: { ios: 'chart.bar', android: 'bar_chart', web: 'bar_chart' },
  layers: { ios: 'square.3.layers.3d', android: 'layers', web: 'layers' },
  calendar: { ios: 'calendar', android: 'calendar_month', web: 'calendar_month' },
  tip: { ios: 'lightbulb', android: 'lightbulb', web: 'lightbulb' },
  recycle: { ios: 'arrow.3.trianglepath', android: 'recycling', web: 'recycling' },
} as const satisfies Record<string, SymbolViewProps['name']>;

export type IconName = keyof typeof symbols;

export function Icon({ name, size = 22, color = colors.primary }: {
  name: IconName;
  size?: number;
  color?: string;
}) {
  return <SymbolView name={symbols[name]} size={size} tintColor={color} aria-hidden />;
}
