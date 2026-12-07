import { useEffect, useState } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/shared/components/icon';
import { colors, radius, space, type } from '@/shared/constants/theme';

const tips = [
  { title: 'Mantén el cartón seco', body: 'Guarda las cajas limpias y plegadas en un lugar seco hasta llevarlas al punto de reciclaje.' },
  { title: 'Reutiliza tus frascos', body: 'Lava los frascos de vidrio vacíos y úsalos para guardar semillas, botones o piezas pequeñas.' },
  { title: 'Lleva tu propia bolsa', body: 'Guarda una bolsa reutilizable junto a tus llaves para tenerla a mano en la próxima compra.' },
  { title: 'Dale otra vida al papel', body: 'Aprovecha el reverso de las hojas impresas para tus notas o tu lista de compras.' },
];

export function DailyTip() {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function updateTip() {
      clearTimeout(timer);
      const now = new Date();
      const day = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000;
      setIndex(day % tips.length);
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      timer = setTimeout(updateTip, midnight.getTime() - now.getTime());
    }
    updateTip();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') updateTip();
    });
    return () => { clearTimeout(timer); subscription.remove(); };
  }, []);

  const tip = tips[index];
  return (
    <View style={styles.card}>
      <View style={styles.icon}><Icon name="tip" size={25} color={colors.lime} /></View>
      <View style={styles.copy}>
        <Text style={styles.eyebrow}>Consejo del día</Text>
        <Text accessibilityRole="header" style={styles.title}>{tip.title}</Text>
        <Text style={styles.body}>{tip.body}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: space.xl, gap: space.lg, alignItems: 'flex-start', flexDirection: 'row',
    backgroundColor: colors.accent, borderRadius: radius.md },
  icon: { backgroundColor: colors.primary, borderRadius: radius.pill, width: 42, height: 42,
    justifyContent: 'center', alignItems: 'center' },
  copy: { flex: 1, gap: space.xs },
  eyebrow: { ...type.eyebrow, color: colors.primary },
  title: { ...type.heading, fontSize: 20, color: colors.primary },
  body: { ...type.body, color: colors.muted },
});
