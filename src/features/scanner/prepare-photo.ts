import type { PictureRef } from 'expo-camera';
import type { File } from 'expo-file-system';

import type { ClassificationRequest } from './classification-contract';
import type { ScannerPhoto } from './scanner-photo';

type TemporaryFile = Pick<File, 'uri' | 'size' | 'type' | 'bytes' | 'delete' | 'exists'>;

const signatures = {
  'image/jpeg': [0xff, 0xd8, 0xff],
  'image/png': [137, 80, 78, 71, 13, 10, 26, 10],
};

export class PhotoError extends Error {}

function checkSize(size: number) {
  if (!Number.isSafeInteger(size) || size <= 0) throw new PhotoError('La foto está vacía o no se puede leer.');
  if (size > 5 * 1024 * 1024) throw new PhotoError('La foto supera el máximo de 5 MiB. Toma otra foto.');
}

export async function preparePhoto(input: Blob | TemporaryFile): Promise<ClassificationRequest> {
  checkSize(input.size);
  const mimeType = input.type.split(';', 1)[0].trim().toLowerCase();
  if (mimeType !== 'image/jpeg' && mimeType !== 'image/png') {
    throw new PhotoError('Solo se admiten fotos JPEG o PNG.');
  }
  const bytes = 'delete' in input ? await input.bytes() : new Uint8Array(await input.arrayBuffer());
  checkSize(bytes.byteLength);
  if (bytes.byteLength !== input.size || !signatures[mimeType].every((byte, i) => bytes[i] === byte)) {
    throw new PhotoError('La foto está incompleta o no coincide con su formato. Toma otra foto.');
  }
  return { mimeType, bytes };
}

// One capture owns its preview and shares a single read across taps and network retries.
function capture(source: ScannerPhoto['source'], read: ScannerPhoto['prepare'], dispose: () => void): ScannerPhoto {
  let prepared: Promise<ClassificationRequest> | undefined;
  let pending = false;
  let released = false;

  return {
    source,
    prepare() {
      if (released) return Promise.reject(new PhotoError('La foto ya se descartó.'));
      if (!prepared) {
        pending = true;
        prepared = read().catch((error: unknown) => {
          prepared = undefined;
          throw error;
        }).finally(() => {
          pending = false;
          if (released) dispose();
        });
      }
      return prepared;
    },
    release() {
      if (released) return;
      if (!pending) dispose();
      released = true;
      prepared = undefined;
    },
  };
}

export function fromBlob(blob: Blob) {
  const url = URL.createObjectURL(blob);
  return capture(url, () => preparePhoto(blob), () => URL.revokeObjectURL(url));
}

export function fromTemporaryFile(file: TemporaryFile) {
  return capture(file.uri, () => preparePhoto(file), () => {
    if (file.exists) file.delete();
  });
}

export function fromPictureRef(picture: PictureRef, openFile: (uri: string) => TemporaryFile) {
  let temporary: TemporaryFile | undefined;
  function cleanup() {
    if (temporary?.exists) temporary.delete();
    temporary = undefined;
  }

  return capture(picture, async () => {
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
  }, () => {
    cleanup();
    picture.release();
  });
}
