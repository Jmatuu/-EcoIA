import type { CameraView } from 'expo-camera';
import { File } from 'expo-file-system';

import { fromPictureRef, fromTemporaryFile } from './prepare-photo';
import type { ScannerPhoto } from './scanner-photo';

export async function captureNativePhoto(camera: CameraView, platform: string): Promise<ScannerPhoto> {
  if (platform === 'ios') {
    const picture = await camera.takePictureAsync({ pictureRef: true });
    return fromPictureRef(picture, (uri) => new File(uri));
  }

  // Android recycles the PictureRef bitmap on save. Keep one JPEG for preview and retries.
  const { uri } = await camera.takePictureAsync({ imageType: 'jpg', quality: 0.8 });
  return fromTemporaryFile(new File(uri));
}
