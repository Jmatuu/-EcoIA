import {
  materialCategories, recyclabilityStates, type Classification, type ClassificationResponse,
} from './classification-contract';

export function parseImageMimeType(type: string | null) {
  const mime = type?.split(';', 1)[0].trim().toLowerCase();
  return mime === 'image/jpeg' || mime === 'image/png' ? mime : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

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
  if (!isRecord(value)) return null;

  const { wasteName, category, probableMaterial, recyclability, description, instructions, warnings, uncertain }
    = value;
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
  if (!isRecord(value) || !isRecord(value.source)) return null;
  const { provider, simulated } = value.source;
  const classification = parseClassification(value.classification);
  if (!classification) return null;
  if (provider === 'mock' && simulated === true) return { source: { provider, simulated }, classification };
  if (provider === 'gemini' && simulated === false) return { source: { provider, simulated }, classification };
  return null;
}
