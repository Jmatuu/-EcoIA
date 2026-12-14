import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native';

import { colors, radius, type } from '@/shared/constants/theme';
import type { ScannerPhoto } from '../scanner-photo';
import { useClassification } from '../use-classification';
import { ScannerAction } from './scanner-action';

type PhotoPreviewProps = { photo: ScannerPhoto; active: boolean; onRetake: () => void; onDiscard: () => void };

export function PhotoPreview({ photo, active, onRetake, onDiscard }: PhotoPreviewProps) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const { analysis, analyze, cancel } = useClassification(photo, active);
  const loading = analysis.status === 'loading';
  let message = '';
  if (loading) message = 'Analizando residuo…';
  if (analysis.status === 'error') message = analysis.message;
  if (analysis.status === 'success') {
    message = analysis.result.source.simulated
      ? 'Prueba completada. La respuesta es simulada y no identifica el residuo.'
      : 'Análisis completado. Se recibió una clasificación de Gemini.';
  }

  useEffect(() => {
    if (message && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(message);
  }, [message]);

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
      {!!message && (
        <Text
          role={analysis.status === 'error' ? 'alert' : 'status'}
          accessibilityLiveRegion="polite"
          style={styles.feedback}
        >
          {message}
        </Text>
      )}
      {loading && (
        <>
          <ActivityIndicator accessible color={colors.primary} accessibilityLabel="Análisis en curso" />
          <ScannerAction label="Cancelar análisis" onPress={cancel} />
        </>
      )}
      {(analysis.status === 'idle' || analysis.status === 'error') && (
        <ScannerAction
          label={analysis.status === 'error' ? 'Reintentar análisis' : 'Analizar residuo'}
          disabled={!active || status !== 'ready'}
          onPress={analyze}
        />
      )}
      <ScannerAction label="Volver a tomar la foto" onPress={() => { cancel(); onRetake(); }} />
      <ScannerAction label="Descartar y volver al inicio" onPress={() => { cancel(); onDiscard(); }} />
    </>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: '100%', aspectRatio: 1, justifyContent: 'center', alignItems: 'center',
    overflow: 'hidden', borderRadius: radius.md, backgroundColor: colors.primary,
  },
  message: { ...type.body, color: colors.onPrimary },
  feedback: { ...type.body, color: colors.primary },
});
