export const materialCategories = [
  'plastico', 'papel', 'carton', 'vidrio', 'metal', 'organico', 'electronico', 'peligroso', 'otros',
] as const;

export const recyclabilityStates = ['reciclable', 'condicional', 'no_reciclable', 'desconocida'] as const;

export const maxPhotoBytes = 5 * 1024 * 1024;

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
