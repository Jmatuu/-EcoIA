import type { PictureRef } from 'expo-camera';

import type { ClassificationRequest } from './classification-contract';

export type ScannerPhoto = {
  source: PictureRef | string;
  prepare: () => Promise<ClassificationRequest>;
  release: () => void;
};

export function releasePhoto(photo: ScannerPhoto): boolean {
  try {
    photo.release();
    return true;
  } catch {
    console.warn('No se pudo liberar la fotografía temporal del escáner.');
    return false;
  }
}
