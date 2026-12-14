import type { CameraView, PictureRef } from 'expo-camera';
import { File } from 'expo-file-system';

import { managePhotoReads, readPhotoBytes, type ScannerPhoto } from './scanner-photo';

const quality = 0.8;

function fromPictureRef(picture: PictureRef): ScannerPhoto {
  let temporary: File | undefined;

  function removeTemporary() {
    if (temporary?.exists) temporary.delete();
    temporary = undefined;
  }

  return managePhotoReads({
    source: picture,
    async read() {
      // Retry a failed deletion before creating another temporary JPEG.
      removeTemporary();
      const saved = await picture.savePictureAsync({ quality });
      // Expo Camera 58 on iOS returns "url" despite PhotoResult declaring "uri".
      const uri = saved.uri ?? ('url' in saved ? saved.url : undefined);
      if (typeof uri !== 'string' || !uri.startsWith('file://')) throw new Error('Fotografía no disponible.');
      temporary = new File(uri);
      try {
        return await readPhotoBytes(temporary);
      } finally {
        removeTemporary();
      }
    },
    release() {
      removeTemporary();
      picture.release();
    },
  });
}

export async function captureNativePhoto(camera: CameraView, platform: string): Promise<ScannerPhoto> {
  if (platform === 'ios') {
    return fromPictureRef(await camera.takePictureAsync({ pictureRef: true }));
  }

  // Android recycles the PictureRef bitmap on save. Keep one JPEG for preview and retries.
  const { uri } = await camera.takePictureAsync({ imageType: 'jpg', quality });
  const file = new File(uri);
  return managePhotoReads({
    source: uri,
    read: () => readPhotoBytes(file),
    release: () => { if (file.exists) file.delete(); },
  });
}
