import type { PictureRef } from 'expo-camera';

export type ScannerPhoto = {
  source: PictureRef | string;
  read: () => Promise<ArrayBuffer>;
  release: () => void;
};

// Reuse a successful conversion until discard. A native read cannot be aborted.
export function managePhotoReads(photo: ScannerPhoto): ScannerPhoto {
  let cached: Promise<ArrayBuffer> | undefined;
  let reading = false;
  let released = false;

  return {
    source: photo.source,
    read() {
      if (released) return Promise.reject(new Error('La foto ya se descartó.'));
      if (!cached) {
        reading = true;
        cached = photo.read().catch((error: unknown) => {
          cached = undefined;
          throw error;
        }).finally(() => {
          reading = false;
          if (released) releasePhoto(photo);
        });
      }
      return cached;
    },
    release() {
      if (released) return;
      if (!reading) photo.release();
      released = true;
      cached = undefined;
    },
  };
}

export function releasePhoto(photo: ScannerPhoto): boolean {
  try {
    photo.release();
    return true;
  } catch {
    console.warn('No se pudo liberar la fotografía temporal del escáner.');
    return false;
  }
}
