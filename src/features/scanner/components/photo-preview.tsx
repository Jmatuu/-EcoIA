import { Image } from 'expo-image';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { colors, radius, type } from '@/shared/constants/theme';
import type { ScannerPhoto } from '../scanner-photo';

type Props = { photo: ScannerPhoto; compact?: boolean; onReadyChange?: (ready: boolean) => void };

export function PhotoPreview({ photo, compact = false, onReadyChange }: Props) {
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
        onDisplay={() => { setStatus('ready'); onReadyChange?.(true); }}
        onError={() => { setStatus('error'); onReadyChange?.(false); }}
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
