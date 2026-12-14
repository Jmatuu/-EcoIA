import { fetch } from 'expo/fetch';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

import { classificationEndpoint, ClassificationError, classifyPhoto } from './classification-client';
import type { ClassificationResponse } from './classification-contract';
import type { ScannerPhoto } from './scanner-photo';

type Analysis =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; result: ClassificationResponse }
  | { status: 'error'; message: string };

const idle: Analysis = { status: 'idle' };

export function useClassification(photo: ScannerPhoto | null, active: boolean) {
  const [analysis, setAnalysis] = useState<Analysis>(idle);
  const pending = useRef<AbortController | null>(null);

  useEffect(() => {
    setAnalysis(idle);
    return () => {
      pending.current?.abort();
      pending.current = null;
    };
  }, [photo]);

  const cancel = useCallback(() => {
    if (!pending.current) return;
    pending.current.abort();
    pending.current = null;
    setAnalysis(idle);
  }, []);

  useEffect(() => {
    if (!active) cancel();
  }, [active, cancel]);

  async function analyze() {
    if (!photo || !active || pending.current || analysis.status === 'success') return;
    const controller = new AbortController();
    pending.current = controller;
    setAnalysis({ status: 'loading' });
    try {
      const endpoint = classificationEndpoint(Platform.OS, process.env.EXPO_PUBLIC_API_URL, __DEV__);
      const result = await classifyPhoto(photo, { endpoint, signal: controller.signal, send: fetch });
      if (pending.current === controller) setAnalysis({ status: 'success', result });
    } catch (error) {
      if (pending.current !== controller) return;
      const message = error instanceof ClassificationError ? error.message : 'No se pudo analizar la foto.';
      setAnalysis({ status: 'error', message });
    } finally {
      if (pending.current === controller) pending.current = null;
    }
  }

  return { analysis, analyze, cancel };
}
