import type { PictureRef } from 'expo-camera';

export type ScannerPhoto = PictureRef | string;

export function releasePhoto(photo: ScannerPhoto): boolean {
  try {
    if (typeof photo !== 'string') {
      photo.release();
    } else if (photo.startsWith('blob:')) {
      URL.revokeObjectURL(photo);
    }
    return true;
  } catch {
    console.warn('No se pudo liberar la fotografía temporal del escáner.');
    return false;
  }
}
