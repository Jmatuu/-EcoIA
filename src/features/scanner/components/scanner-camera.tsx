import type { PermissionResponse } from 'expo';
import { Camera } from 'expo-camera';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Platform, StyleSheet, Text } from 'react-native';

import { colors, type } from '@/shared/constants/theme';
import type { ScannerPhoto } from '../scanner-photo';
import { LiveCamera } from './live-camera';
import { ScannerAction } from './scanner-action';

export function ScannerCamera({ onCapture }: { onCapture: (photo: ScannerPhoto) => void }) {
  const [permission, setPermission] = useState<PermissionResponse | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    Camera.getCameraPermissionsAsync()
      .then((result) => { if (current) setPermission(result); })
      .catch(() => { if (current) setError('No se pudo comprobar el permiso de cámara.'); })
      .finally(() => { if (current) setBusy(false); });
    return () => { current = false; };
  }, []);

  const webDenied = Platform.OS === 'web' && permission?.status === 'denied';
  const needsSettings = Platform.OS !== 'web' && permission?.canAskAgain === false;

  async function requestAccess() {
    setBusy(true);
    setError('');
    try {
      if (needsSettings) {
        await Linking.openSettings();
      } else if (webDenied) {
        setPermission(await Camera.getCameraPermissionsAsync());
      } else {
        setPermission(await Camera.requestCameraPermissionsAsync());
      }
    } catch {
      setError('No se pudo gestionar el permiso de cámara. Inténtalo de nuevo.');
      // Some browsers allow requesting access but do not support querying it.
      if (webDenied) setPermission(null);
    } finally {
      setBusy(false);
    }
  }

  if (permission?.granted) {
    return <LiveCamera key={attempt} onCapture={onCapture} onRetry={() => setAttempt((value) => value + 1)} />;
  }
  if (busy) return <ActivityIndicator accessible color={colors.primary} accessibilityLabel="Comprobando el permiso de cámara" />;

  let message = 'Permite que EcoIA use la cámara para fotografiar tu residuo.';
  let action = 'Permitir cámara';
  if (webDenied) {
    message = 'Abre los permisos de este sitio junto a la dirección del navegador, permite el acceso a la cámara y vuelve a comprobar el permiso.';
    action = 'Comprobar permiso';
  } else if (needsSettings) {
    message = 'Activa la cámara en los ajustes del dispositivo para fotografiar tu residuo.';
    action = 'Abrir ajustes';
  }

  return (
    <>
      <Text style={styles.message}>{message}</Text>
      {!!error && <Text accessibilityRole="alert" style={styles.message}>{error}</Text>}
      <ScannerAction label={action} onPress={requestAccess} />
    </>
  );
}

const styles = StyleSheet.create({
  message: { ...type.body, color: colors.muted },
});
