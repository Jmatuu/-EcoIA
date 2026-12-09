import { CameraView } from 'expo-camera';
import { useImperativeHandle, useRef, type Ref } from 'react';
import { StyleSheet } from 'react-native';

import type { ScannerPhoto } from '../scanner-photo';

export type ViewfinderHandle = { capture: () => Promise<ScannerPhoto> };
export type ViewfinderProps = {
  ref: Ref<ViewfinderHandle>;
  onReady: () => void;
  onError: () => void;
};

export function ScannerViewfinder({ ref, onReady, onError }: ViewfinderProps) {
  const camera = useRef<CameraView>(null);
  useImperativeHandle(ref, () => ({
    async capture() {
      if (!camera.current) throw new Error('La cámara no está disponible.');
      return camera.current.takePictureAsync({ pictureRef: true });
    },
  }), []);

  return (
    <CameraView
      ref={camera}
      facing="back"
      mode="picture"
      style={StyleSheet.absoluteFill}
      onCameraReady={onReady}
      onMountError={onError}
    />
  );
}
