import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/shared/components/screen';
import { colors, layout, space, type } from '@/shared/constants/theme';
import { PhotoPreview } from './components/photo-preview';
import { ScannerCamera } from './components/scanner-camera';

export default function ScannerScreen() {
  const focused = useIsFocused();
  const [appState, setAppState] = useState(AppState.currentState);
  const [photoUri, setPhotoUri] = useState<string | null>(null);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', setAppState);
    setAppState(AppState.currentState);
    return () => subscription.remove();
  }, []);

  return (
    <Screen>
      <View style={styles.content}>
        <Text accessibilityRole="header" style={styles.title}>
          {photoUri ? 'Revisa tu foto' : 'Escanear residuo'}
        </Text>
        {photoUri ? (
          <PhotoPreview uri={photoUri} onRetake={() => setPhotoUri(null)} />
        ) : focused && appState === 'active' ? (
          <ScannerCamera onCapture={setPhotoUri} />
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { width: '100%', maxWidth: layout.tabMaxWidth, alignSelf: 'center', gap: space.lg },
  title: { ...type.display, ...type.displaySmall, color: colors.primary },
});
