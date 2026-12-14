import { CameraView } from 'expo-camera';
import { File } from 'expo-file-system';
import { useImperativeHandle, useRef, type Ref } from 'react';
import { Platform, StyleSheet } from 'react-native';

import { fromPictureRef, fromTemporaryFile } from '../prepare-photo';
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
      // On Android savePictureAsync recycles the bitmap backing a PictureRef.
      if (Platform.OS === 'android') {
        const { uri } = await camera.current.takePictureAsync({ quality: 0.85 });
        return fromTemporaryFile(new File(uri));
      }
      const picture = await camera.current.takePictureAsync({ pictureRef: true });
      return fromPictureRef(picture, (uri) => new File(uri));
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
