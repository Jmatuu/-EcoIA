import { Image } from 'expo-image';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { colors, radius, type } from '@/shared/constants/theme';
import { ScannerAction } from './scanner-action';

type PhotoPreviewProps = { uri: string; onRetake: () => void };

export function PhotoPreview({ uri, onRetake }: PhotoPreviewProps) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  return (
    <>
      <View style={styles.frame}>
        <Image
          accessible
          accessibilityLabel="Fotografía del residuo"
          source={{ uri }}
          contentFit="contain"
          style={StyleSheet.absoluteFill}
          onLoad={() => setStatus('ready')}
          onError={() => setStatus('error')}
        />
        {status === 'loading' && (
          <ActivityIndicator color={colors.onPrimary} accessibilityLabel="Cargando fotografía" />
        )}
        {status === 'error' && (
          <Text accessibilityRole="alert" style={styles.message}>No se pudo mostrar la foto.</Text>
        )}
      </View>
      <ScannerAction label="Volver a tomar la foto" onPress={onRetake} />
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
