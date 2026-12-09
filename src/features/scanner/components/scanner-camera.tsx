import type { PermissionResponse } from 'expo';
import { Camera, CameraView } from 'expo-camera';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Platform, StyleSheet, Text, View } from 'react-native';

import { colors, radius, type } from '@/shared/constants/theme';
import { ScannerAction } from './scanner-action';

type CameraProps = { onCapture: (uri: string) => void };

export function ScannerCamera({ onCapture }: CameraProps) {
  const [permission, setPermission] = useState<PermissionResponse | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let current = true;
    Camera.getCameraPermissionsAsync()
      .then((result) => { if (current) setPermission(result); })
      .catch(() => { if (current) setError('No se pudo comprobar el permiso de cámara.'); })
      .finally(() => { if (current) setBusy(false); });
    return () => { current = false; };
  }, []);

  async function requestAccess() {
    setBusy(true);
    setError('');
    try {
      if (permission && !permission.canAskAgain && Platform.OS !== 'web') {
        await Linking.openSettings();
      } else {
        setPermission(await Camera.requestCameraPermissionsAsync());
      }
    } catch {
      setError('No se pudo gestionar el permiso de cámara. Inténtalo de nuevo.');
    } finally {
      setBusy(false);
    }
  }

  if (permission?.granted) return <LiveCamera onCapture={onCapture} />;
  if (busy) return <ActivityIndicator color={colors.primary} accessibilityLabel="Comprobando el permiso de cámara" />;

  const blocked = permission?.canAskAgain === false;
  const settings = Platform.OS === 'web' ? 'los permisos del navegador' : 'los ajustes del dispositivo';
  return (
    <>
      <Text style={styles.message}>
        {blocked ? `Activa la cámara en ${settings} para fotografiar tu residuo.`
          : 'Permite que EcoIA use la cámara para fotografiar tu residuo.'}
      </Text>
      {!!error && <Text accessibilityRole="alert" style={styles.message}>{error}</Text>}
      <ScannerAction
        label={blocked && Platform.OS !== 'web' ? 'Abrir ajustes' : 'Permitir cámara'}
        onPress={requestAccess}
      />
    </>
  );
}

function LiveCamera({ onCapture }: CameraProps) {
  const camera = useRef<CameraView>(null);
  const capturePending = useRef(false);
  const [ready, setReady] = useState(false);
  const [mountFailed, setMountFailed] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [error, setError] = useState('');

  async function takePhoto() {
    const session = camera.current;
    if (!session || !ready || capturePending.current) return;
    capturePending.current = true;
    setCapturing(true);
    setError('');
    try {
      const photo = await session.takePictureAsync();
      if (camera.current === session) onCapture(photo.uri);
    } catch {
      if (camera.current === session) setError('No se pudo tomar la foto. Inténtalo de nuevo.');
    } finally {
      capturePending.current = false;
      setCapturing(false);
    }
  }

  if (mountFailed) {
    return (
      <>
        <Text accessibilityRole="alert" style={styles.message}>
          No se pudo iniciar la cámara trasera. Comprueba que esté disponible.
        </Text>
        <ScannerAction label="Reintentar" onPress={() => setMountFailed(false)} />
      </>
    );
  }

  return (
    <>
      <Text style={styles.message}>Centra el residuo en el visor antes de tomar la foto.</Text>
      <View style={styles.viewfinder}>
        <CameraView
          ref={camera}
          facing="back"
          mode="picture"
          style={StyleSheet.absoluteFill}
          onCameraReady={() => setReady(true)}
          onMountError={() => { setReady(false); setMountFailed(true); }}
        />
        {!ready && <ActivityIndicator color={colors.onPrimary} accessibilityLabel="Iniciando cámara" />}
      </View>
      {!!error && <Text accessibilityRole="alert" style={styles.message}>{error}</Text>}
      <ScannerAction
        label={capturing ? 'Tomando foto…' : 'Tomar foto'}
        disabled={!ready || capturing}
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
