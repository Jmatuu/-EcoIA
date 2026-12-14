import {
  parseClassificationResponse, type ClassificationErrorCode, type ClassificationResponse,
} from './classification-contract';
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

function responseError(body: unknown) {
  if (body && typeof body === 'object' && 'error' in body && body.error && typeof body.error === 'object') {
    const error = body.error;
    if ('code' in error && typeof error.code === 'string' && Object.hasOwn(errors, error.code)
      && 'message' in error && typeof error.message === 'string') {
      return errors[error.code as ClassificationErrorCode];
    }
  }
  return errors.INVALID_PROVIDER_RESPONSE;
}

export type AnalysisState =
  | { status: 'idle' | 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; result: ClassificationResponse };

type Transport = (url: string, init: RequestInit) => Promise<Pick<Response, 'status' | 'json'>>;

export function createAnalysis(
  endpoint: string | null,
  send: Transport,
  update: (state: AnalysisState) => void,
  timeoutMs = 45_000,
) {
  let active: AbortController | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function cancel() {
    const previous = active;
    active = undefined;
    clearTimeout(timer);
    previous?.abort();
  }

  async function start(photo: ScannerPhoto) {
    if (active) return;
    if (!endpoint) return update({ status: 'error', message: invalidOrigin });
    const request = new AbortController();
    active = request;
    update({ status: 'loading' });
    timer = setTimeout(() => {
      cancel();
      update({ status: 'error', message: errors.PROVIDER_TIMEOUT });
    }, timeoutMs);

    let failure = 'No se pudo preparar la foto. Inténtalo de nuevo.';
    try {
      const { mimeType, bytes } = await photo.prepare();
      if (active !== request) return;
      failure = 'No se pudo conectar con EcoIA. Comprueba tu conexión e inténtalo de nuevo.';
      const response = await send(endpoint, {
        method: 'POST', headers: { 'Content-Type': mimeType }, body: bytes.slice(),
        signal: request.signal, redirect: 'error', credentials: 'omit',
      });
      if (active !== request) return;
      failure = errors.INVALID_PROVIDER_RESPONSE;
      const body: unknown = await response.json();
      if (active !== request) return;
      const result = response.status === 200 ? parseClassificationResponse(body) : null;
      if (result) update({ status: 'success', result });
      else update({ status: 'error', message: responseError(body) });
    } catch (error) {
      if (active === request) update({ status: 'error', message: error instanceof PhotoError ? error.message : failure });
    } finally {
      if (active === request) {
        active = undefined;
        clearTimeout(timer);
      }
    }
  }

  return { start, cancel };
}
