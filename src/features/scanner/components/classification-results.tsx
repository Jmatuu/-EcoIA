import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, space, type } from '@/shared/constants/theme';
import type { Classification, ClassificationResponse } from '../classification-contract';
import type { ScannerPhoto } from '../scanner-photo';
import { PhotoPreview } from './photo-preview';
import { ScannerAction } from './scanner-action';

const categories: Record<NonNullable<Classification['category']>, string> = {
  plastico: 'Plástico', papel: 'Papel', carton: 'Cartón', vidrio: 'Vidrio', metal: 'Metal',
  organico: 'Orgánico', electronico: 'Electrónico', peligroso: 'Peligroso', otros: 'Otros',
};

const recycling: Record<Classification['recyclability'], string> = {
  reciclable: 'Reciclable', condicional: 'Reciclable bajo ciertas condiciones',
  no_reciclable: 'No reciclable', desconocida: 'Desconocida',
};

type Props = {
  photo: ScannerPhoto;
  result: ClassificationResponse;
  onScanAgain: () => void;
};

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <View accessible accessibilityLabel={label + ', ' + value} style={styles.detail}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

export function ClassificationResults({ photo, result, onScanAgain }: Props) {
  const { classification: item, source } = result;
  return (
    <>
      <View style={styles.summary}>
        <Text style={styles.provider}>{source.simulated ? 'Resultado simulado' : 'Análisis de Gemini'}</Text>
        <Text accessibilityRole="header" style={styles.name}>{item.wasteName ?? 'Residuo sin identificar'}</Text>
        {item.uncertain && (
          <Text style={styles.notice}>Identificación incierta. Verifica el residuo antes de separarlo.</Text>
        )}
      </View>
      <PhotoPreview photo={photo} compact />
      <Text style={styles.body}>{item.description}</Text>
      <View style={styles.card}>
        <Detail label="Categoría" value={item.category ? categories[item.category] : 'Sin determinar'} />
        <Detail label="Material probable" value={item.probableMaterial ?? 'Sin determinar'} />
        <Detail label="Reciclabilidad" value={recycling[item.recyclability]} />
      </View>
      {item.warnings.length > 0 && (
        <View style={styles.card}>
          <Text accessibilityRole="header" style={styles.name}>Advertencias</Text>
          {item.warnings.map((warning, index) => <Text key={index} style={styles.body}>• {warning}</Text>)}
        </View>
      )}
      {item.instructions.length > 0 && (
        <View style={styles.steps}>
          <Text accessibilityRole="header" style={styles.name}>Cómo separarlo</Text>
          {item.instructions.map((step, index) => <Text key={index} style={styles.body}>{index + 1}. {step}</Text>)}
        </View>
      )}
      <ScannerAction label="Escanear otro residuo" onPress={onScanAgain} />
    </>
  );
}

const styles = StyleSheet.create({
  summary: { borderRadius: radius.md, padding: space.lg, gap: space.sm, backgroundColor: colors.accent },
  provider: { ...type.eyebrow, color: colors.primary },
  name: { ...type.heading, color: colors.primary },
  notice: { ...type.body, color: colors.primary, fontWeight: '600' },
  card: {
    padding: space.lg, gap: space.md, borderRadius: radius.md, backgroundColor: colors.surface,
    borderColor: colors.border, borderWidth: 1,
  },
  detail: { gap: space.xs },
  label: { ...type.label, color: colors.muted },
  body: { ...type.body, color: colors.text },
  value: { ...type.body, fontWeight: '600', color: colors.text },
  steps: { gap: space.sm },
});
