import { router, useIsFocused } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { AccessibilityInfo, AppState, Platform, StyleSheet, Text, View, type ViewProps } from 'react-native';

import { Screen } from '@/shared/components/screen';
import { colors, layout, space, type } from '@/shared/constants/theme';
import { ClassificationResult } from './components/classification-result';
import { PhotoPreview } from './components/photo-preview';
import { ScannerCamera } from './components/scanner-camera';
import { releasePhoto, type ScannerPhoto } from './scanner-photo';
import { useClassification } from './use-classification';

// React Native Web's Text inherits tabIndex from ViewProps.
const titleFocusProps: Pick<ViewProps, 'tabIndex'> = Platform.OS === 'web' ? { tabIndex: -1 } : {};

export default function ScannerScreen() {
  const focused = useIsFocused();
  const [appState, setAppState] = useState(AppState.currentState);
  const [photo, setPhoto] = useState<ScannerPhoto | null>(null);
  const [discardError, setDiscardError] = useState(false);
  const ownedPhoto = useRef<ScannerPhoto | null>(null);
  const title = useRef<ComponentRef<typeof Text>>(null);
  const active = focused && appState === 'active';
  const { analysis, analyze, cancel } = useClassification(photo, active);
  const result = photo && analysis.status === 'success' ? analysis.result : null;
  const heading = result ? 'Resultado del análisis' : photo ? 'Revisa tu foto' : 'Escanear residuo';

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
  }, [photo, active, result]);

  function showPreview(captured: ScannerPhoto) {
    ownedPhoto.current = captured;
    setPhoto(captured);
  }

  function discardPhoto(leave: boolean) {
    if (!ownedPhoto.current) return;
    cancel();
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
    <Screen key={heading}>
      <View style={styles.content}>
        <Text ref={title} accessible accessibilityRole="header" {...titleFocusProps} style={styles.title}>
          {heading}
        </Text>
        {photo ? (
          <>
            {result ? (
              <ClassificationResult
                photo={photo}
                result={result}
                onScanAgain={() => discardPhoto(false)}
                onHome={() => discardPhoto(true)}
              />
            ) : (
              <PhotoPreview
                photo={photo}
                active={active}
                loading={analysis.status === 'loading'}
                error={analysis.status === 'error' ? analysis.message : null}
                onAnalyze={analyze}
                onCancel={cancel}
                onRetake={() => discardPhoto(false)}
                onDiscard={() => discardPhoto(true)}
              />
            )}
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
  error: { ...type.body, color: colors.muted },
});
