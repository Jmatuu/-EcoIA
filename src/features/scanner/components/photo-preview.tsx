import { Image } from 'expo-image';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { colors, radius, type } from '@/shared/constants/theme';
import type { ScannerPhoto } from '../scanner-photo';

export function PhotoPreview({ photo, compact = false }: { photo: ScannerPhoto; compact?: boolean }) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  return (
    <View style={[styles.frame, compact && styles.compact]}>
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
  );
}

const styles = StyleSheet.create({
  frame: {
    width: '100%', aspectRatio: 1, justifyContent: 'center', alignItems: 'center',
    overflow: 'hidden', borderRadius: radius.md, backgroundColor: colors.primary,
  },
  compact: { aspectRatio: 16 / 9 },
  message: { ...type.body, color: colors.onPrimary },
});
