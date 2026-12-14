import type { ClassificationRequest } from './classification-contract';
import { parseClassificationResponse } from './classification-validation';
import { maxPhotoBytes, PhotoTooLargeError, type ScannerPhoto } from './scanner-photo';

export class ClassificationError extends Error {}

const path = '/api/classify';
const tooLarge = 'La foto supera el límite de 5 MiB. Toma otra foto.';
const invalidResponse = 'El servidor devolvió una respuesta inválida. Inténtalo de nuevo.';
const timeoutMessage = 'El análisis tardó demasiado. Inténtalo de nuevo.';

export function classificationEndpoint(platform: string, origin: string | undefined, development: boolean) {
  if (platform === 'web') return path;
  try {
    const url = new URL(origin?.trim() ?? '');
    const allowed = url.protocol === 'https:' || (development && url.protocol === 'http:');
    if (allowed && url.hostname && !url.username && !url.password && url.pathname === '/' && !url.search && !url.hash) {
      return url.origin + path;
    }
  } catch {
    // A native build needs an explicit backend origin.
  }
  throw new ClassificationError('Falta una dirección válida para el servidor de clasificación.');
}

function imageType(body: ArrayBuffer): ClassificationRequest['mimeType'] {
  if (body.byteLength > maxPhotoBytes) throw new ClassificationError(tooLarge);
  const bytes = new Uint8Array(body);
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if ([137, 80, 78, 71, 13, 10, 26, 10].every((byte, i) => bytes[i] === byte)) return 'image/png';
  throw new ClassificationError('La foto debe ser una imagen JPEG o PNG válida.');
}

function httpMessage(status: number) {
  switch (status) {
    case 413: return tooLarge;
    case 400:
    case 415:
    case 422: return 'No se pudo analizar esta imagen. Prueba con otra foto.';
    case 429: return 'Hay demasiadas solicitudes. Inténtalo más tarde.';
    case 408:
    case 504: return timeoutMessage;
    default: return 'El servicio de clasificación no está disponible. Inténtalo más tarde.';
  }
}

type RequestOptions = {
  endpoint: string;
  signal: AbortSignal;
  send: (url: string, init: RequestInit) => Promise<Response>;
};

async function postPhoto(photo: ScannerPhoto, { endpoint, signal, send }: RequestOptions) {
  const body = await photo.read().catch((error: unknown) => {
    throw new ClassificationError(error instanceof PhotoTooLargeError
      ? tooLarge : 'No se pudo preparar la imagen. Vuelve a tomar la foto.');
  });
  // Native encoding cannot be interrupted. Never upload its result after cancellation.
  signal.throwIfAborted();
  const response = await send(endpoint, {
    method: 'POST', body, headers: { 'Content-Type': imageType(body) },
    signal, redirect: 'error', credentials: 'omit',
  });
  if (signal.aborted || response.status !== 200) {
    // The client only needs the status, never private error bodies or late results.
    void response.body?.cancel().catch(() => {});
    signal.throwIfAborted();
    throw new ClassificationError(httpMessage(response.status));
  }
  const json: unknown = await response.json();
  const result = parseClassificationResponse(json);
  if (!result) throw new ClassificationError(invalidResponse);
  return result;
}

export async function classifyPhoto(photo: ScannerPhoto, options: RequestOptions) {
  const { signal } = options;
  signal.throwIfAborted();
  const request = new AbortController();
  const aborted = new Promise<never>((_, reject) => {
    request.signal.onabort = () => reject(request.signal.reason);
  });
  const cancel = () => request.abort();
  signal.addEventListener('abort', cancel);
  const timer = setTimeout(cancel, 45_000);
  try {
    return await Promise.race([postPhoto(photo, { ...options, signal: request.signal }), aborted]);
  } catch (error) {
    signal.throwIfAborted();
    if (request.signal.aborted) throw new ClassificationError(timeoutMessage);
    if (error instanceof ClassificationError) throw error;
    if (error instanceof SyntaxError) throw new ClassificationError(invalidResponse);
    throw new ClassificationError('No se pudo conectar con el servidor. Comprueba tu conexión e inténtalo de nuevo.');
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', cancel);
    request.signal.onabort = null;
  }
}
