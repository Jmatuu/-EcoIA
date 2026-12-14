import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native';

import { colors, radius, type } from '@/shared/constants/theme';
import type { AnalysisState } from '../classification-client';
import type { ScannerPhoto } from '../scanner-photo';
import { ScannerAction } from './scanner-action';

type PhotoPreviewProps = {
  photo: ScannerPhoto;
  active: boolean;
  analysis: AnalysisState;
  onAnalyze: () => void;
  onCancel: () => void;
  onRetake: () => void;
  onDiscard: () => void;
};

export function PhotoPreview({
  photo, active, analysis, onAnalyze, onCancel, onRetake, onDiscard,
}: PhotoPreviewProps) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const loading = analysis.status === 'loading';
  const error = analysis.status === 'error' ? analysis.message : null;
  const message = loading ? 'Analizando la foto…' : error;

  useEffect(() => {
    if (active && message && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(message);
  }, [active, message]);

  return (
    <>
      <View style={styles.frame}>
        <Image
          accessible
          accessibilityLabel="Fotografía del residuo"
          source={photo.source}
          cachePolicy="none"
          contentFit="contain"
          style={StyleSheet.absoluteFill}
          onDisplay={() => setStatus('ready')}
          onError={() => setStatus('error')}
        />
        {status === 'loading' && (
          <ActivityIndicator accessible color={colors.onPrimary} accessibilityLabel="Cargando fotografía" />
        )}
        {status === 'error' && (
          <Text accessibilityRole="alert" style={styles.message}>No se pudo mostrar la foto.</Text>
        )}
      </View>
      {!loading && (
        <Text style={styles.privacy}>
          Al analizar, envías la foto al servidor de EcoIA. En modo de demostración se procesa allí.
          En modo Gemini también se envía a Google. Evita incluir rostros o datos personales.
        </Text>
      )}
      {!!message && (
        <Text
          role={error ? 'alert' : 'status'}
          accessibilityLiveRegion="polite"
          style={styles.feedback}
        >
          {message}
        </Text>
      )}
      {loading ? (
        <>
          <ActivityIndicator accessible color={colors.primary} accessibilityLabel="Análisis en curso" />
          <ScannerAction label="Cancelar análisis" onPress={onCancel} />
        </>
      ) : (
        <ScannerAction
          label={error ? 'Reintentar análisis' : 'Analizar residuo'}
          disabled={!active || status !== 'ready'}
          onPress={onAnalyze}
        />
      )}
      <ScannerAction label="Volver a tomar la foto" onPress={onRetake} />
      <ScannerAction label="Descartar y volver al inicio" onPress={onDiscard} />
    </>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: '100%', aspectRatio: 1, justifyContent: 'center', alignItems: 'center',
    overflow: 'hidden', borderRadius: radius.md, backgroundColor: colors.primary,
  },
  message: { ...type.body, color: colors.onPrimary },
  privacy: { ...type.body, color: colors.text },
  feedback: { ...type.body, color: colors.primary },
});
