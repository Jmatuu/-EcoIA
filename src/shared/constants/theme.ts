import { Platform } from 'react-native';

export const colors = {
  primary: '#143D2B',
  secondary: '#22C55E',
  accent: '#DDF4E4',
  background: '#F7F8F2',
  text: '#17221B',
  muted: '#506459',
  surface: '#FFFFFF',
  border: '#D9E1D6',
  onPrimary: '#F7F8F2',
  lime: '#C7EC91',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, hero: 48 } as const;
export const radius = { sm: 10, md: 16, lg: 24, pill: 999 } as const;
export const layout = { maxWidth: 1160, wide: 760, tabHeight: 64, tabMaxWidth: 680 } as const;

const sans = Platform.select({ android: 'sans-serif', ios: 'System', web: 'Inter, system-ui, sans-serif' });
const serif = Platform.select({ android: 'serif', ios: 'Georgia', web: 'Georgia, serif' });
export const type = {
  brand: { fontFamily: sans, fontSize: 28, fontWeight: '700', letterSpacing: -1.6 },
  display: { fontFamily: sans, fontSize: 48, lineHeight: 53, fontWeight: '600', letterSpacing: -1.9 },
  displaySmall: { fontSize: 33, lineHeight: 38, letterSpacing: -1.3 },
  editorial: { fontFamily: serif, fontStyle: 'italic', fontWeight: '400' },
  heading: { fontFamily: sans, fontSize: 23, lineHeight: 29, fontWeight: '600', letterSpacing: -0.7 },
  body: { fontFamily: sans, fontSize: 15, lineHeight: 22 },
  label: { fontFamily: sans, fontSize: 13, lineHeight: 18, fontWeight: '500' },
  eyebrow: { fontFamily: sans, fontSize: 11, lineHeight: 16, fontWeight: '700', letterSpacing: 1.3, textTransform: 'uppercase' },
  button: { fontFamily: sans, fontSize: 15, fontWeight: '700' },
  metric: { fontFamily: sans, fontSize: 29, lineHeight: 34, fontWeight: '600', letterSpacing: -1 },
} as const;
