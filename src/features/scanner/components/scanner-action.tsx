import { StyleSheet, Text, TouchableOpacity } from 'react-native';

import { Icon, type IconName } from '@/shared/components/icon';
import { colors, radius, space, type } from '@/shared/constants/theme';

type ScannerActionProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  icon?: IconName;
  secondary?: boolean;
};

export function ScannerAction({ label, onPress, disabled = false, icon, secondary }: ScannerActionProps) {
  const color = secondary ? colors.primary : colors.onPrimary;
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      activeOpacity={0.8}
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, secondary && styles.secondary, disabled && styles.disabled]}
    >
      {icon && <Icon name={icon} size={20} color={color} />}
      <Text style={[styles.label, { color }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row', gap: space.sm,
    alignItems: 'center', justifyContent: 'center', minHeight: 48, padding: space.md,
    borderRadius: radius.pill, backgroundColor: colors.primary,
  },
  secondary: { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.primary },
  disabled: { opacity: 0.55 },
  label: { ...type.button, flexShrink: 1, minWidth: 0, textAlign: 'center' },
});
