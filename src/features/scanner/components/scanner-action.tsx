import { StyleSheet, Text, TouchableOpacity } from 'react-native';

import { colors, radius, space, type } from '@/shared/constants/theme';

type ScannerActionProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
};

export function ScannerAction({ label, onPress, disabled = false }: ScannerActionProps) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      activeOpacity={0.8}
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, disabled && styles.disabled]}
    >
      <Text style={styles.label}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center', justifyContent: 'center', minHeight: 48, padding: space.md,
    borderRadius: radius.pill, backgroundColor: colors.primary,
  },
  disabled: { opacity: 0.55 },
  label: { ...type.button, color: colors.onPrimary },
});
