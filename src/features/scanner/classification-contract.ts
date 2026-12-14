export const materialCategories = [
  'plastico', 'papel', 'carton', 'vidrio', 'metal', 'organico', 'electronico', 'peligroso', 'otros',
] as const;

export const recyclabilityStates = ['reciclable', 'condicional', 'no_reciclable', 'desconocida'] as const;

export type ClassificationRequest = {
  mimeType: 'image/jpeg' | 'image/png';
  bytes: Uint8Array;
};

export type Classification = {
  wasteName: string | null;
  category: (typeof materialCategories)[number] | null;
  probableMaterial: string | null;
  recyclability: (typeof recyclabilityStates)[number];
  description: string;
  instructions: string[];
  warnings: string[];
  uncertain: boolean;
};

export type ClassificationResponse = {
  source: { provider: 'mock'; simulated: true } | { provider: 'gemini'; simulated: false };
  classification: Classification;
};

export type ClassificationErrorCode =
  | 'INVALID_REQUEST' | 'MISSING_IMAGE' | 'UNSUPPORTED_MEDIA_TYPE' | 'IMAGE_TOO_LARGE'
  | 'INVALID_IMAGE' | 'INVALID_PROVIDER_RESPONSE' | 'PROVIDER_UNAVAILABLE' | 'INTERNAL_ERROR'
  | 'PROVIDER_CONFIGURATION' | 'PROVIDER_AUTH' | 'PROVIDER_QUOTA' | 'PROVIDER_BLOCKED' | 'PROVIDER_TIMEOUT';

export type ClassificationErrorResponse = {
  error: { code: ClassificationErrorCode; message: string };
};

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 2000 && value.trim().length > 0;
}

function isTextList(value: unknown): value is string[] {
  return Array.isArray(value) && value.length <= 20 && value.every(isText);
}

function isMember<T extends string>(value: unknown, choices: readonly T[]): value is T {
  return choices.some((choice) => choice === value);
}

// Copy only the public fields. A provider response can also contain private diagnostic data.
export function parseClassification(value: unknown): Classification | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;

  const { wasteName, category, probableMaterial, recyclability, description, instructions, warnings, uncertain }
    = value as Record<string, unknown>;
  if (
    (wasteName !== null && !isText(wasteName)) ||
    (probableMaterial !== null && !isText(probableMaterial)) ||
    (category !== null && !isMember(category, materialCategories)) ||
    !isMember(recyclability, recyclabilityStates) || !isText(description) ||
    !isTextList(instructions) || !isTextList(warnings) || typeof uncertain !== 'boolean' ||
    (!uncertain && (wasteName === null || category === null || probableMaterial === null))
  ) return null;

  return { wasteName, category, probableMaterial, recyclability, description, instructions, warnings, uncertain };
}

export function parseClassificationResponse(value: unknown): ClassificationResponse | null {
  if (!value || typeof value !== 'object' || !('source' in value) || !('classification' in value)) return null;
  const { source } = value;
  if (!source || typeof source !== 'object' || !('provider' in source) || !('simulated' in source)) return null;
  const classification = parseClassification(value.classification);
  if (!classification) return null;
  if (source.provider === 'mock' && source.simulated === true) {
    return { source: { provider: 'mock', simulated: true }, classification };
  }
  if (source.provider === 'gemini' && source.simulated === false) {
    return { source: { provider: 'gemini', simulated: false }, classification };
  }
  return null;
}
