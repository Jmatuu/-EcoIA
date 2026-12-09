import type { ClassificationErrorResponse, ClassificationResponse } from '../classification-contract';
import { mockProvider, parseClassification, type ClassificationProvider } from './classification-provider';
import { ImageRequestError, readImage } from './read-image';

function json(body: ClassificationResponse | ClassificationErrorResponse, status: number) {
  const headers = new Headers({ 'Cache-Control': 'no-store' });
  if (status === 413) headers.set('Connection', 'close');
  return Response.json(body, { status, headers });
}

export async function classifyRequest(request: Request, provider: ClassificationProvider = mockProvider) {
  try {
    const image = await readImage(request);
    let output: unknown;
    try {
      output = await provider.classify(image);
    } catch {
      return json({ error: { code: 'PROVIDER_UNAVAILABLE', message: 'El proveedor de clasificación no está disponible.' } }, 502);
    }
    const classification = parseClassification(output);
    if (!classification) {
      return json({ error: { code: 'INVALID_PROVIDER_RESPONSE', message: 'El proveedor devolvió una clasificación inválida.' } }, 502);
    }
    return json({ source: provider.source, classification }, 200);
  } catch (error) {
    if (error instanceof ImageRequestError) {
      return json({ error: { code: error.code, message: error.message } }, error.status);
    }
    return json({ error: { code: 'INTERNAL_ERROR', message: 'No se pudo procesar la clasificación.' } }, 500);
  }
}
