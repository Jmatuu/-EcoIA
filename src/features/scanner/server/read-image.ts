/// <reference types="node" />
import { Buffer } from 'node:buffer';

import { maxPhotoBytes, type ClassificationErrorCode, type ClassificationRequest } from '../classification-contract';
import { parseImageMimeType } from '../classification-validation';
import { normalizeImage } from './normalize-image';

export class ImageRequestError extends Error {
  constructor(readonly status: number, readonly code: ClassificationErrorCode, message: string) {
    super(message);
  }
}

function tooLarge() {
  return new ImageRequestError(413, 'IMAGE_TOO_LARGE', 'La imagen supera el máximo de 5 MiB.');
}

export async function readImage(request: Request): Promise<ClassificationRequest> {
  const lengthHeader = request.headers.get('content-length');
  const declared = lengthHeader === null ? null : Number(lengthHeader);
  if (lengthHeader !== null && !/^\d+$/.test(lengthHeader)) {
    throw new ImageRequestError(400, 'INVALID_REQUEST', 'La longitud declarada no es válida.');
  }
  if (declared !== null && declared > maxPhotoBytes) throw tooLarge();
  if (!request.body || declared === 0) {
    throw new ImageRequestError(400, 'MISSING_IMAGE', 'Envía los bytes de una fotografía.');
  }
  const mimeType = parseImageMimeType(request.headers.get('content-type'));
  const encoding = request.headers.get('content-encoding')?.toLowerCase();
  if (!mimeType || (encoding && encoding !== 'identity')) {
    throw new ImageRequestError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Envía un JPEG o PNG como cuerpo binario sin compresión HTTP.');
  }

  // Bound the actual stream even when Content-Length is absent.
  const reader = request.body.getReader();
  let bytes = Buffer.alloc(0);
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      const nextSize = size + value.byteLength;
      if (nextSize > maxPhotoBytes) throw tooLarge();
      if (declared !== null && nextSize > declared) {
        throw new ImageRequestError(400, 'INVALID_REQUEST', 'La longitud del cuerpo no coincide con la declarada.');
      }
      if (nextSize > bytes.length) {
        const capacity = declared ?? Math.min(maxPhotoBytes, Math.max(nextSize, bytes.length * 2));
        const grown = Buffer.allocUnsafe(capacity);
        bytes.copy(grown, 0, 0, size);
        bytes = grown;
      }
      bytes.set(value, size);
      size = nextSize;
    }
  } catch (error) {
    // Cancelling Node's request stream can reset the socket before the 413 is sent.
    // Stop reading here. The size-limit response closes the HTTP/1 connection.
    if (error instanceof ImageRequestError) throw error;
    throw new ImageRequestError(400, 'INVALID_REQUEST', 'No se pudo leer el cuerpo de la solicitud.');
  } finally {
    reader.releaseLock();
  }
  if (!size) throw new ImageRequestError(400, 'MISSING_IMAGE', 'Envía los bytes de una fotografía.');
  if (declared !== null && size !== declared) {
    throw new ImageRequestError(400, 'INVALID_REQUEST', 'La fotografía se recibió incompleta.');
  }

  const image = await normalizeImage(bytes.subarray(0, size), mimeType);
  if (!image) {
    throw new ImageRequestError(422, 'INVALID_IMAGE', 'Imagen inválida. Usa un JPEG o PNG estático de hasta 16 megapíxeles que coincida con el tipo declarado.');
  }
  return { mimeType: 'image/jpeg', bytes: image };
}
