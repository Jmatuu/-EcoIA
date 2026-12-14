import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';

import { colors, type } from '@/shared/constants/theme';
import type { AnalysisState } from '../classification-client';
import type { ScannerPhoto } from '../scanner-photo';
import { PhotoPreview } from './photo-preview';
import { ScannerAction } from './scanner-action';

type Props = {
  photo: ScannerPhoto;
  analysis: AnalysisState;
  disabled: boolean;
  onAnalyze: () => void;
  onCancel: () => void;
  onRetake: () => void;
  onDiscard: () => void;
};

export function PhotoReview({ photo, analysis, disabled, onAnalyze, onCancel, onRetake, onDiscard }: Props) {
  const [ready, setReady] = useState(false);

  return (
    <>
      <PhotoPreview photo={photo} onReadyChange={setReady} />
      {analysis.status === 'loading' ? (
        <>
          <ActivityIndicator accessible color={colors.primary} accessibilityLabel="Análisis en curso" />
          <Text role="status" accessibilityLiveRegion="polite" style={styles.message}>Analizando la foto…</Text>
          <ScannerAction label="Cancelar análisis" onPress={onCancel} />
        </>
      ) : (
        <>
          <Text style={styles.message}>
            Al analizar, envías la foto al servidor de EcoIA. En modo simulado se procesa allí.
            En modo Gemini también se envía a Google. Evita incluir rostros o datos personales.
          </Text>
          {analysis.status === 'error' && (
            <Text role="alert" accessibilityLiveRegion="polite" style={styles.error}>{analysis.message}</Text>
          )}
          <ScannerAction
            label={analysis.status === 'error' ? 'Reintentar análisis' : 'Analizar residuo'}
            disabled={disabled || !ready}
            onPress={onAnalyze}
          />
        </>
      )}
      <ScannerAction label="Volver a tomar la foto" onPress={onRetake} />
      <ScannerAction label="Descartar y volver al inicio" onPress={onDiscard} />
    </>
  );
}

const styles = StyleSheet.create({
  message: { ...type.body, color: colors.text },
  error: { ...type.body, fontWeight: '600', color: colors.primary },
});
