import { Image } from 'expo-image';
import { useState, type PropsWithChildren } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { colors, radius, type } from '@/shared/constants/theme';
import type { ScannerPhoto } from '../scanner-photo';
import { ScannerAction } from './scanner-action';

type PhotoPreviewProps = { photo: ScannerPhoto; onRetake: () => void; onDiscard: () => void };

export function PhotoPreview({ photo, onRetake, onDiscard, children }: PropsWithChildren<PhotoPreviewProps>) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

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
          onLoad={() => setStatus('ready')}
          onError={() => setStatus('error')}
        />
        {status === 'loading' && (
          <ActivityIndicator accessible color={colors.onPrimary} accessibilityLabel="Cargando fotografía" />
        )}
        {status === 'error' && (
          <Text accessibilityRole="alert" style={styles.message}>No se pudo mostrar la foto.</Text>
        )}
      </View>
      {children}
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
});
