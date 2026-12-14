import { fetch } from 'expo/fetch';
import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { classificationEndpoint, createAnalysis, type AnalysisState } from './classification-client';
import type { ScannerPhoto } from './scanner-photo';

export function useClassification(photo: ScannerPhoto | null, active: boolean) {
  const [analysis, setAnalysis] = useState<AnalysisState>({ status: 'idle' });
  const [client] = useState(() => createAnalysis(classificationEndpoint({
    platform: Platform.OS,
    development: __DEV__,
    origin: process.env.EXPO_PUBLIC_API_URL,
    webOrigin: Platform.OS === 'web' ? globalThis.location?.origin : undefined,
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

  function analyze() {
    if (photo && active && (analysis.status === 'idle' || analysis.status === 'error')) {
      void client.start(photo);
    }
  }

  return { analysis, analyze, cancel };
}
