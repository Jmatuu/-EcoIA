import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Icon, type IconName } from '@/shared/components/icon';
import { colors, radius, space, type } from '@/shared/constants/theme';
import type { Classification, ClassificationResponse } from '../classification-contract';
import type { ScannerPhoto } from '../scanner-photo';
import { ScannerAction } from './scanner-action';

const categories: Record<NonNullable<Classification['category']>, string> = {
  plastico: 'Plástico', papel: 'Papel', carton: 'Cartón', vidrio: 'Vidrio', metal: 'Metal',
  organico: 'Orgánico', electronico: 'Electrónico', peligroso: 'Peligroso', otros: 'Otros',
};

const recycling = {
  reciclable: { label: 'Reciclable', icon: 'recycle' },
  condicional: { label: 'Condicional', icon: 'info' },
  no_reciclable: { label: 'No reciclable', icon: 'excluded' },
  desconocida: { label: 'Desconocida', icon: 'unknown' },
} satisfies Record<Classification['recyclability'], { label: string; icon: IconName }>;

type ResultProps = {
  photo: ScannerPhoto;
  result: ClassificationResponse;
  onScanAgain: () => void;
  onHome: () => void;
};

export function ClassificationResult({ photo, result, onScanAgain, onHome }: ResultProps) {
  const [imageError, setImageError] = useState(false);
  // Demonstration data must never become advice about the user's photograph.
  const data = result.source.simulated ? null : result.classification;
  const status = recycling[data?.recyclability ?? 'desconocida'];

  return (
    <>
      <View style={styles.summary}>
        <View style={styles.identity}>
          <View style={styles.nameBlock}>
            <View style={styles.row}>
              <View style={styles.line} />
              <Text style={styles.source}>{data ? 'Análisis de Gemini' : 'Modo de demostración'}</Text>
            </View>
            <Text accessibilityRole="header" aria-level={2} style={styles.name}>
              {data?.wasteName ?? 'Residuo sin identificar'}
            </Text>
          </View>
          {imageError ? (
            <Text style={styles.imageError}>Foto no disponible</Text>
          ) : (
            <Image
              accessible
              accessibilityLabel="Fotografía del residuo"
              source={photo.source}
              cachePolicy="none"
              contentFit="cover"
              style={styles.photo}
              onError={() => setImageError(true)}
            />
          )}
        </View>
        {data?.uncertain && (
          <View style={styles.row}>
            <Icon name="info" size={20} color={colors.lime} />
            <Text style={styles.uncertain}>Identificación incierta. Verifica el residuo antes de separarlo.</Text>
          </View>
        )}
        <Text style={styles.description}>
          {data?.description ?? 'Esta respuesta es simulada. EcoIA no identificó el residuo de la foto.'}
        </Text>
      </View>

      <View style={styles.details}>
        <View style={styles.fields}>
          <Detail icon="category" label="Categoría" value={data?.category ? categories[data.category] : 'No determinada'} />
          <Detail icon="layers" label="Material probable" value={data?.probableMaterial ?? 'No determinado'} />
        </View>
        <View style={styles.recycling}>
          <View style={styles.badge}>
            <Icon name={status.icon} size={24} color={colors.lime} />
          </View>
          <View accessible style={styles.recyclingCopy}>
            <Text style={styles.label}>Reciclabilidad</Text>
            <Text style={styles.status}>{status.label}</Text>
            {data?.recyclability === 'condicional' && (
              <Text style={styles.note}>Reciclable bajo ciertas condiciones.</Text>
            )}
            {data && <Text style={styles.note}>Consulta qué materiales acepta tu municipio.</Text>}
          </View>
        </View>
      </View>

      {data && data.instructions.length > 0 && (
        <View style={styles.instructions}>
          <Text accessibilityRole="header" aria-level={2} style={styles.heading}>Instrucciones</Text>
          {data.instructions.map((instruction, index) => (
            <View key={index} style={styles.item}>
              <Text style={styles.number}>{index + 1}</Text>
              <Text style={styles.body}>{instruction}</Text>
            </View>
          ))}
        </View>
      )}
      {data && data.warnings.length > 0 && (
        <View style={styles.warnings}>
          <View style={styles.row}>
            <Icon name="warning" size={22} />
            <Text accessibilityRole="header" aria-level={2} style={styles.heading}>Advertencias</Text>
          </View>
          {data.warnings.map((warning, index) => (
            <View key={index} style={styles.item}>
              <View style={styles.dot} />
              <Text style={styles.body}>{warning}</Text>
            </View>
          ))}
        </View>
      )}

      <View style={styles.actions}>
        <ScannerAction label="Escanear otro residuo" icon="scanner" onPress={onScanAgain} />
        <ScannerAction label="Volver al inicio" icon="home" secondary onPress={onHome} />
      </View>
    </>
  );
}

function Detail({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  return (
    <View accessible accessibilityLabel={label + ', ' + value} style={styles.field}>
      <View style={styles.row}>
        <Icon name={icon} size={18} />
        <Text style={styles.label}>{label}</Text>
      </View>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  summary: { backgroundColor: colors.primary, borderRadius: radius.lg, padding: space.lg, gap: space.md },
  identity: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space.md },
  nameBlock: { flexGrow: 1, flexBasis: 140, minWidth: 0, gap: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  line: { width: 18, height: 2, backgroundColor: colors.lime },
  source: { ...type.label, color: colors.lime, flexShrink: 1, minWidth: 0 },
  name: { ...type.heading, color: colors.onPrimary },
  photo: { width: 96, height: 96, borderRadius: radius.md, backgroundColor: colors.muted },
  imageError: { ...type.label, color: colors.accent, width: 96 },
  uncertain: { ...type.button, color: colors.lime, flexShrink: 1, minWidth: 0 },
  description: { ...type.body, color: colors.accent },
  details: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border,
    overflow: 'hidden' },
  fields: { flexDirection: 'row', flexWrap: 'wrap', padding: space.lg, gap: space.lg },
  field: { flexBasis: 126, flexGrow: 1, minWidth: 0, gap: space.sm },
  label: { ...type.label, color: colors.muted, flexShrink: 1, minWidth: 0 },
  value: { ...type.button, color: colors.text },
  recycling: { flexDirection: 'row', gap: space.md, padding: space.lg, backgroundColor: colors.accent },
  badge: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.primary, borderRadius: radius.pill },
  recyclingCopy: { flex: 1 },
  status: { ...type.heading, color: colors.primary },
  note: { ...type.label, color: colors.muted, marginTop: space.xs },
  heading: { ...type.heading, color: colors.primary, flexShrink: 1, minWidth: 0 },
  instructions: { gap: space.md, paddingVertical: space.sm },
  item: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  number: { ...type.button, color: colors.primary, minWidth: 28, lineHeight: 28, textAlign: 'center',
    backgroundColor: colors.lime, borderRadius: radius.pill, overflow: 'hidden' },
  body: { ...type.body, color: colors.text, flex: 1, paddingTop: 3 },
  warnings: { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1,
    borderColor: colors.border, padding: space.lg, gap: space.sm },
  dot: { backgroundColor: colors.primary, borderRadius: radius.pill, width: 6, height: 6,
    marginTop: space.md, marginLeft: space.sm },
  actions: { gap: space.md, marginTop: space.sm },
});
