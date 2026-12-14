import type { PictureRef } from 'expo-camera';
import type { File } from 'expo-file-system';

import { maxPhotoBytes, type ClassificationRequest } from './classification-contract';
import { parseImageMimeType } from './classification-validation';
import { managePhotoReads, type ScannerPhoto } from './scanner-photo';

type PhotoInput = Pick<Blob, 'size' | 'type' | 'arrayBuffer'>;
type TemporaryFile = PhotoInput & Pick<File, 'uri' | 'delete' | 'exists'>;

export class PhotoError extends Error {}

function checkSize(size: number) {
  if (!Number.isSafeInteger(size) || size <= 0) throw new PhotoError('La foto está vacía o no se puede leer.');
  if (size > maxPhotoBytes) throw new PhotoError('La foto supera el máximo de 5 MiB. Toma otra foto.');
}

const jpeg = [0xff, 0xd8, 0xff];
const png = [137, 80, 78, 71, 13, 10, 26, 10];

export function photoMimeType(body: ArrayBuffer): ClassificationRequest['mimeType'] {
  checkSize(body.byteLength);
  const bytes = new Uint8Array(body);
  if (jpeg.every((byte, i) => bytes[i] === byte)) return 'image/jpeg';
  if (png.every((byte, i) => bytes[i] === byte)) return 'image/png';
  throw new PhotoError('La foto debe ser una imagen JPEG o PNG válida.');
}

export async function preparePhoto(input: PhotoInput): Promise<ArrayBuffer> {
  const { size, type } = input;
  checkSize(size);
  const mime = parseImageMimeType(type);
  if (!mime) throw new PhotoError('Solo se admiten fotos JPEG o PNG.');
  const body = await input.arrayBuffer();
  if (photoMimeType(body) !== mime || body.byteLength !== size) {
    throw new PhotoError('La foto está incompleta o no coincide con su formato. Toma otra foto.');
  }
  return body;
}

export function fromBlob(blob: Blob): ScannerPhoto {
  const url = URL.createObjectURL(blob);
  return managePhotoReads({
    source: url,
    read: () => preparePhoto(blob),
    release: () => URL.revokeObjectURL(url),
  });
}

export function fromTemporaryFile(file: TemporaryFile): ScannerPhoto {
  if (!file.uri.startsWith('file://')) throw new PhotoError('No se pudo abrir la fotografía temporal.');
  return managePhotoReads({
    source: file.uri,
    read: () => preparePhoto(file),
    release: () => { if (file.exists) file.delete(); },
  });
}

export function fromPictureRef(picture: PictureRef, openFile: (uri: string) => TemporaryFile): ScannerPhoto {
  let temporary: TemporaryFile | undefined;
  function cleanup() {
    if (temporary?.exists) temporary.delete();
    temporary = undefined;
  }

  return managePhotoReads({
    source: picture,
    async read() {
      // Retry a failed deletion before creating another intermediate JPEG.
      cleanup();
      const saved = await picture.savePictureAsync({ quality: 0.85 });
      // Expo Camera 58 on iOS returns "url" instead of the declared "uri".
      const uri = saved.uri ?? ('url' in saved && saved.url);
      if (typeof uri !== 'string' || !uri.startsWith('file://')) throw new PhotoError('No se pudo guardar la foto.');
      temporary = openFile(uri);
      try {
        return await preparePhoto(temporary);
      } finally {
        cleanup();
      }
    },
    release() {
      cleanup();
      picture.release();
    },
  });
}
