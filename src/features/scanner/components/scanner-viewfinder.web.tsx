import { useEffect, useImperativeHandle, useRef } from 'react';

import { readPhotoBytes } from '../scanner-photo';
import type { ViewfinderProps } from './scanner-viewfinder';

export function ScannerViewfinder({ ref, onReady, onError }: ViewfinderProps) {
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    let closed = false;
    let stream: MediaStream | undefined;
    const element = video.current!;

    async function openCamera() {
      try {
        const result = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } }, audio: false,
        });
        if (closed) {
          result.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = result;
        element.srcObject = stream;
        await element.play();
      } catch {
        if (!closed) onError();
      }
    }

    void openCamera();
    return () => {
      closed = true;
      stream?.getTracks().forEach((track) => track.stop());
      element.srcObject = null;
    };
  }, [onError]);

  useImperativeHandle(ref, () => ({
    async capture() {
      const element = video.current;
      if (!element || element.readyState < 2 || !element.videoWidth) {
        throw new Error('La cámara todavía no está preparada.');
      }
      const canvas = document.createElement('canvas');
      canvas.width = element.videoWidth;
      canvas.height = element.videoHeight;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('No se pudo preparar la foto.');
      context.drawImage(element, 0, 0);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg'));
      if (!blob) throw new Error('No se pudo crear la foto.');
      const source = URL.createObjectURL(blob);
      return { source, read: () => readPhotoBytes(blob), release: () => URL.revokeObjectURL(source) };
    },
  }), []);

  return (
    <video ref={video} muted playsInline aria-hidden="true" onPlaying={onReady} onError={onError}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
    />
  );
}
