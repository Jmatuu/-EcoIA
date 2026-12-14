import Constants from 'expo-constants';
import { isDevice } from 'expo-device';
import { fetch } from 'expo/fetch';
import { useCallback, useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

import { classificationEndpoint, createAnalysis, type AnalysisState } from './classification-client';
import type { ScannerPhoto } from './scanner-photo';

export function useClassification(photo: ScannerPhoto | null, active: boolean) {
  const [analysis, setAnalysis] = useState<AnalysisState>({ status: 'idle' });
  const [client] = useState(() => createAnalysis(classificationEndpoint({
    platform: Platform.OS, development: __DEV__, device: isDevice,
    hostUri: Constants.expoConfig?.hostUri, origin: process.env.EXPO_PUBLIC_API_URL,
  }), fetch, setAnalysis));

  const cancel = useCallback(() => {
    client.cancel();
    setAnalysis((current) => current.status === 'loading' ? { status: 'idle' } : current);
  }, [client]);

  useEffect(() => {
    setAnalysis({ status: 'idle' });
    return client.cancel;
  }, [client, photo]);

  useEffect(() => {
    if (!active) cancel();
  }, [active, cancel]);

  useEffect(() => {
    if (Platform.OS !== 'ios' || !active) return;
    if (analysis.status === 'loading') AccessibilityInfo.announceForAccessibility('Analizando la foto…');
    if (analysis.status === 'error') AccessibilityInfo.announceForAccessibility(analysis.message);
  }, [active, analysis]);

  function analyze() {
    if (photo && active && (analysis.status === 'idle' || analysis.status === 'error')) {
      void client.start(photo);
    }
  }

  return { analysis, analyze, cancel };
}
