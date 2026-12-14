import Constants from 'expo-constants';
import { isDevice } from 'expo-device';
import { fetch } from 'expo/fetch';
import { router, useIsFocused } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { AccessibilityInfo, AppState, Platform, StyleSheet, Text, View, type ViewProps } from 'react-native';

import { Screen } from '@/shared/components/screen';
import { colors, layout, space, type } from '@/shared/constants/theme';
import { classificationEndpoint, createAnalysis, type AnalysisState } from './classification-client';
import { PhotoPreview } from './components/photo-preview';
import { ScannerAction } from './components/scanner-action';
import { ScannerCamera } from './components/scanner-camera';
import { releasePhoto, type ScannerPhoto } from './scanner-photo';

// React Native Web's Text inherits tabIndex from ViewProps.
const titleFocusProps: Pick<ViewProps, 'tabIndex'> = Platform.OS === 'web' ? { tabIndex: -1 } : {};

export default function ScannerScreen() {
  const focused = useIsFocused();
  const [appState, setAppState] = useState(AppState.currentState);
  const [photo, setPhoto] = useState<ScannerPhoto | null>(null);
  const [discardError, setDiscardError] = useState(false);
  const [analysis, setAnalysis] = useState<AnalysisState>({ status: 'idle' });
  const [client] = useState(() => createAnalysis(classificationEndpoint({
    platform: Platform.OS, development: __DEV__, device: isDevice,
    hostUri: Constants.expoConfig?.hostUri, origin: process.env.EXPO_PUBLIC_API_ORIGIN,
  }), fetch, setAnalysis));
  const ownedPhoto = useRef<ScannerPhoto | null>(null);
  const title = useRef<ComponentRef<typeof Text>>(null);
  const active = focused && appState === 'active';

  useEffect(() => {
    if (!active) {
      client.cancel();
      setAnalysis((current) => current.status === 'loading' ? { status: 'idle' } : current);
    }
    return client.cancel;
  }, [active, client]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', setAppState);
    setAppState(AppState.currentState);
    return () => {
      subscription.remove();
      if (ownedPhoto.current) releasePhoto(ownedPhoto.current);
      ownedPhoto.current = null;
    };
  }, []);

  useEffect(() => {
    if (!photo || !active) return;
    const frame = requestAnimationFrame(() => {
      if (!title.current) return;
      if (Platform.OS === 'web') title.current.focus();
      else AccessibilityInfo.sendAccessibilityEvent(title.current, 'focus');
    });
    return () => cancelAnimationFrame(frame);
  }, [photo, active]);

  function showPreview(captured: ScannerPhoto) {
    ownedPhoto.current = captured;
    setPhoto(captured);
  }

  function cancelAnalysis() {
    client.cancel();
    setAnalysis({ status: 'idle' });
  }

  function discardPhoto(leave: boolean) {
    if (!ownedPhoto.current) return;
    cancelAnalysis();
    if (!releasePhoto(ownedPhoto.current)) {
      setDiscardError(true);
      return;
    }
    ownedPhoto.current = null;
    setPhoto(null);
    setDiscardError(false);
    if (leave) router.navigate('/');
  }

  return (
    <Screen>
      <View style={styles.content}>
        <Text ref={title} accessible accessibilityRole="header" {...titleFocusProps} style={styles.title}>
          {photo ? 'Revisa tu foto' : 'Escanear residuo'}
        </Text>
        {photo ? (
          <>
            <PhotoPreview photo={photo} onRetake={() => discardPhoto(false)} onDiscard={() => discardPhoto(true)}>
              {analysis.status === 'success' ? (
                <Text accessibilityRole="alert" style={styles.message}>
                  {analysis.result.source.simulated ? 'Simulación de EcoIA' : 'Resultado de Gemini'}
                  {'\n'}{analysis.result.classification.description}
                </Text>
              ) : analysis.status === 'loading' ? (
                <>
                  <Text accessibilityLiveRegion="polite" style={styles.message}>Analizando la foto…</Text>
                  <ScannerAction label="Cancelar análisis" onPress={cancelAnalysis} />
                </>
              ) : (
                <>
                  <Text style={styles.message}>
                    Al analizar, envías la foto al servidor de EcoIA. En modo simulado se procesa allí.
                    En modo Gemini también se envía a Google. Evita incluir rostros o datos personales.
                  </Text>
                  {analysis.status === 'error' && (
                    <Text accessibilityRole="alert" style={styles.error}>{analysis.message}</Text>
                  )}
                  <ScannerAction
                    label={analysis.status === 'error' ? 'Reintentar análisis' : 'Analizar residuo'}
                    disabled={!active}
                    onPress={() => { if (ownedPhoto.current === photo) void client.start(photo); }}
                  />
                </>
              )}
            </PhotoPreview>
            {discardError && (
              <Text accessibilityRole="alert" style={styles.error}>
                No se pudo descartar la fotografía. Vuelve a intentarlo.
              </Text>
            )}
          </>
        ) : active ? (
          <ScannerCamera onCapture={showPreview} />
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { width: '100%', maxWidth: layout.tabMaxWidth, alignSelf: 'center', gap: space.lg },
  title: { ...type.display, ...type.displaySmall, color: colors.primary },
  message: { ...type.body, color: colors.text },
  error: { ...type.body, color: colors.muted },
});
