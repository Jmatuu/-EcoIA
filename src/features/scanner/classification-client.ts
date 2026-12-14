import type { ClassificationErrorCode, ClassificationResponse } from './classification-contract';
import { parseClassificationResponse } from './classification-validation';
import { PhotoError } from './prepare-photo';
import type { ScannerPhoto } from './scanner-photo';

type Environment = {
  platform: string;
  development: boolean;
  device: boolean;
  origin?: string;
  hostUri?: string;
};

const path = '/api/classify';
const invalidOrigin = 'Configura la dirección del servidor de EcoIA para este dispositivo.';

export function classificationEndpoint({ platform, development, device, origin, hostUri }: Environment) {
  if (platform === 'web') return path;
  let base = origin?.trim();
  if (!base && development) {
    const port = hostUri?.match(/:(\d+)$/)?.[1] ?? '8081';
    // Preserve the loopback route when Metro already runs over adb reverse.
    const loopback = hostUri && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(hostUri);
    if (!device) base = 'http://' + (platform === 'android' && !loopback ? '10.0.2.2' : '127.0.0.1') + ':' + port;
    else if (hostUri) base = 'http://' + hostUri;
  }
  if (!base) return null;
  try {
    const url = new URL(base);
    const local = /^(localhost|127\.0\.0\.1|\[::1\]|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/.test(url.hostname);
    if (url.protocol !== 'https:' && !(development && local && url.protocol === 'http:')) return null;
    if (url.username || url.password || url.search || url.hash || url.pathname !== '/') return null;
    return url.origin + path;
  } catch {
    return null;
  }
}

const errors = {
  INVALID_REQUEST: 'No se pudo enviar la foto. Inténtalo de nuevo.',
  MISSING_IMAGE: 'No se recibió la foto. Inténtalo de nuevo.',
  UNSUPPORTED_MEDIA_TYPE: 'Solo se admiten fotos JPEG o PNG.',
  IMAGE_TOO_LARGE: 'La foto supera el máximo de 5 MiB. Toma otra foto.',
  INVALID_IMAGE: 'La foto no es válida o supera los 16 megapíxeles. Toma otra foto.',
  INVALID_PROVIDER_RESPONSE: 'El servicio devolvió un resultado inválido. Inténtalo de nuevo.',
  PROVIDER_UNAVAILABLE: 'El servicio de análisis no está disponible. Inténtalo más tarde.',
  INTERNAL_ERROR: 'El servidor no pudo procesar la foto. Inténtalo de nuevo.',
  PROVIDER_CONFIGURATION: 'El servicio de análisis no está configurado.',
  PROVIDER_AUTH: 'El servidor no tiene acceso al servicio de análisis.',
  PROVIDER_QUOTA: 'Se alcanzó el límite de análisis. Inténtalo más tarde.',
  PROVIDER_BLOCKED: 'El proveedor bloqueó el análisis de esta imagen. Prueba con otra foto.',
  PROVIDER_TIMEOUT: 'El análisis tardó demasiado. Inténtalo de nuevo.',
} satisfies Record<ClassificationErrorCode, string>;

function httpMessage(status: number) {
  switch (status) {
    case 413: return errors.IMAGE_TOO_LARGE;
    case 400:
    case 415:
    case 422: return 'No se pudo analizar esta imagen. Prueba con otra foto.';
    case 429: return errors.PROVIDER_QUOTA;
    case 408:
    case 504: return errors.PROVIDER_TIMEOUT;
    default: return errors.PROVIDER_UNAVAILABLE;
  }
}

async function responseError(response: Response) {
  // Only use known codes from JSON. Never show messages supplied by a proxy or provider.
  if (response.headers.get('content-type')?.split(';', 1)[0].trim().toLowerCase() === 'application/json') {
    const body: unknown = await response.json().catch(() => null);
    if (body && typeof body === 'object' && 'error' in body && body.error && typeof body.error === 'object') {
      const error = body.error;
      if ('code' in error && typeof error.code === 'string' && Object.hasOwn(errors, error.code)
        && 'message' in error && typeof error.message === 'string') {
        return errors[error.code as ClassificationErrorCode];
      }
    }
  } else {
    void response.body?.cancel().catch(() => {});
  }
  return httpMessage(response.status);
}

export type AnalysisState =
  | { status: 'idle' | 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; result: ClassificationResponse };

type Transport = (url: string, init: RequestInit) => Promise<Response>;

async function classifyPhoto(photo: ScannerPhoto, endpoint: string, send: Transport, signal: AbortSignal): Promise<AnalysisState> {
  const { mimeType, bytes } = await photo.prepare().catch((error: unknown) => {
    if (error instanceof PhotoError) throw error;
    throw new PhotoError('No se pudo preparar la foto. Inténtalo de nuevo.');
  });
  // A cancelled capture may finish encoding after a retry has started.
  if (signal.aborted) return { status: 'idle' };
  const response = await send(endpoint, {
    method: 'POST', headers: { 'Content-Type': mimeType }, body: bytes.slice(),
    signal, redirect: 'error', credentials: 'omit',
  });
  if (signal.aborted) {
    void response.body?.cancel().catch(() => {});
    return { status: 'idle' };
  }
  if (response.status !== 200) return { status: 'error', message: await responseError(response) };
  const body: unknown = await response.json().catch(() => null);
  const result = parseClassificationResponse(body);
  return result ? { status: 'success', result } : { status: 'error', message: errors.INVALID_PROVIDER_RESPONSE };
}

export function createAnalysis(
  endpoint: string | null,
  send: Transport,
  update: (state: AnalysisState) => void,
  timeoutMs = 45_000,
) {
  let active: AbortController | undefined;

  function cancel() {
    const previous = active;
    active = undefined;
    previous?.abort();
  }

  async function start(photo: ScannerPhoto) {
    if (active) return;
    if (!endpoint) return update({ status: 'error', message: invalidOrigin });
    const request = new AbortController();
    active = request;
    update({ status: 'loading' });

    // Settle even when a native read or transport ignores the abort signal.
    const aborted = new Promise<AnalysisState>((resolve) => {
      request.signal.onabort = () => resolve({ status: 'error', message: errors.PROVIDER_TIMEOUT });
    });
    const timer = setTimeout(() => request.abort(), timeoutMs);
    try {
      const state = await Promise.race([classifyPhoto(photo, endpoint, send, request.signal), aborted]);
      if (active === request) update(state);
    } catch (error) {
      if (active !== request) return;
      const message = error instanceof PhotoError ? error.message
        : 'No se pudo conectar con EcoIA. Comprueba tu conexión e inténtalo de nuevo.';
      update({ status: 'error', message });
    } finally {
      clearTimeout(timer);
      request.signal.onabort = null;
      if (active === request) active = undefined;
    }
  }

  return { start, cancel };
}
