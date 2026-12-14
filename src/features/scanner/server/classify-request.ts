import type { ClassificationErrorResponse, ClassificationResponse } from '../classification-contract';
import { parseClassification } from '../classification-validation';
import { mockProvider, type ClassificationProvider } from './classification-provider';
import { geminiProvider } from './gemini-provider';
import { ProviderError } from './provider-error';
import { ImageRequestError, readImage } from './read-image';

function json(body: ClassificationResponse | ClassificationErrorResponse, status: number) {
  const headers = new Headers({ 'Cache-Control': 'no-store' });
  if (status === 413) headers.set('Connection', 'close');
  return Response.json(body, { status, headers });
}

function configuredProvider(): ClassificationProvider {
  switch (process.env.CLASSIFICATION_PROVIDER ?? 'mock') {
    case 'mock': return mockProvider;
    case 'gemini': return geminiProvider;
    default: throw new ProviderError('PROVIDER_CONFIGURATION');
  }
}

export async function classifyRequest(request: Request, override?: ClassificationProvider) {
  try {
    const image = await readImage(request);
    const provider = override ?? configuredProvider();
    let output: unknown;
    try {
      output = await provider.classify(image);
    } catch (error) {
      if (error instanceof ProviderError) throw error;
      throw new ProviderError('PROVIDER_UNAVAILABLE');
    }
    const classification = parseClassification(output);
    if (!classification) {
      throw new ProviderError('INVALID_PROVIDER_RESPONSE');
    }
    return json({ source: provider.source, classification }, 200);
  } catch (error) {
    if (error instanceof ImageRequestError || error instanceof ProviderError) {
      return json({ error: { code: error.code, message: error.message } }, error.status);
    }
    return json({ error: { code: 'INTERNAL_ERROR', message: 'No se pudo procesar la clasificación.' } }, 500);
  }
}
