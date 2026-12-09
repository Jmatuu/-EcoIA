import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { colors, radius, type } from '@/shared/constants/theme';
import { releasePhoto, type ScannerPhoto } from '../scanner-photo';
import { ScannerAction } from './scanner-action';
import { ScannerViewfinder, type ViewfinderHandle } from './scanner-viewfinder';

type Props = { onCapture: (photo: ScannerPhoto) => void; onRetry: () => void };
const startupTimeoutMs = 15_000;

export function LiveCamera({ onCapture, onRetry }: Props) {
  const camera = useRef<ViewfinderHandle>(null);
  const capturePending = useRef(false);
  const [status, setStatus] = useState<'starting' | 'ready' | 'unavailable'>('starting');
  const [capturing, setCapturing] = useState(false);
  const [error, setError] = useState('');
  const onError = useCallback(() => setStatus('unavailable'), []);
  const onReady = useCallback(() => {
    setStatus((current) => current === 'starting' ? 'ready' : current);
  }, []);

  useEffect(() => {
    if (status !== 'starting') return;
    const timer = setTimeout(() => {
      setStatus((current) => current === 'starting' ? 'unavailable' : current);
    }, startupTimeoutMs);
    return () => clearTimeout(timer);
  }, [status]);

  async function takePhoto() {
    const session = camera.current;
    if (!session || status !== 'ready' || capturePending.current) return;
    capturePending.current = true;
    setCapturing(true);
    setError('');
    try {
      const photo = await session.capture();
      if (camera.current === session) {
        onCapture(photo);
      } else {
        releasePhoto(photo);
      }
    } catch {
      if (camera.current === session) setError('No se pudo tomar la foto. Inténtalo de nuevo.');
    } finally {
      capturePending.current = false;
      if (camera.current === session) setCapturing(false);
    }
  }

  if (status === 'unavailable') {
    return (
      <>
        <Text accessibilityRole="alert" style={styles.message}>
          No se pudo iniciar la cámara. Si otra aplicación la está usando, ciérrala y vuelve a intentarlo.
        </Text>
        <ScannerAction label="Reintentar cámara" onPress={onRetry} />
      </>
    );
  }

  return (
    <>
      <Text style={styles.message}>Centra el residuo en el visor antes de tomar la foto.</Text>
      <View style={styles.viewfinder}>
        <ScannerViewfinder ref={camera} onReady={onReady} onError={onError} />
        {status === 'starting' && <ActivityIndicator accessible color={colors.onPrimary} accessibilityLabel="Iniciando cámara" />}
      </View>
      {!!error && <Text accessibilityRole="alert" style={styles.message}>{error}</Text>}
      <ScannerAction
        label={capturing ? 'Tomando foto…' : 'Tomar foto'}
        disabled={status !== 'ready' || capturing}
        onPress={takePhoto}
      />
    </>
  );
}

const styles = StyleSheet.create({
  message: { ...type.body, color: colors.muted },
  viewfinder: {
    width: '100%', aspectRatio: 1, justifyContent: 'center',
    overflow: 'hidden', borderRadius: radius.md, backgroundColor: colors.primary,
  },
});
