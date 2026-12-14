import type { PictureRef } from 'expo-camera';

export type ScannerPhoto = {
  source: PictureRef | string;
  read: () => Promise<ArrayBuffer>;
  release: () => void;
};

export const maxPhotoBytes = 5 * 1024 * 1024;

export class PhotoTooLargeError extends Error {}

export async function readPhotoBytes(image: Pick<Blob, 'size' | 'arrayBuffer'>) {
  if (image.size > maxPhotoBytes) throw new PhotoTooLargeError();
  return image.arrayBuffer();
}

// Aborting an upload cannot stop a native file read or PictureRef conversion.
export function managePhotoReads(photo: ScannerPhoto): ScannerPhoto {
  let pending: Promise<ArrayBuffer> | null = null;
  let released = false;

  return {
    source: photo.source,
    read() {
      if (released) return Promise.reject(new Error('La foto ya no está disponible.'));
      pending ??= photo.read().finally(() => {
        pending = null;
        if (released) releasePhoto(photo);
      });
      return pending;
    },
    release() {
      if (released) return;
      if (!pending) photo.release();
      released = true;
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
