import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native';

import { colors, radius, type } from '@/shared/constants/theme';
import type { ScannerPhoto } from '../scanner-photo';
import { ScannerAction } from './scanner-action';

type PhotoPreviewProps = {
  photo: ScannerPhoto;
  active: boolean;
  loading: boolean;
  error: string | null;
  onAnalyze: () => void;
  onCancel: () => void;
  onRetake: () => void;
  onDiscard: () => void;
};

export function PhotoPreview({
  photo, active, loading, error, onAnalyze, onCancel, onRetake, onDiscard,
}: PhotoPreviewProps) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const message = loading ? 'Analizando residuo…' : error;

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
  feedback: { ...type.body, color: colors.primary },
});
