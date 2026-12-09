import {
  materialCategories, recyclabilityStates, type Classification, type ClassificationRequest,
  type ClassificationResponse,
} from '../classification-contract';

export interface ClassificationProvider {
  source: ClassificationResponse['source'];
  classify(image: ClassificationRequest): Promise<unknown>;
}

export const mockProvider: ClassificationProvider = {
  source: { provider: 'mock', simulated: true },
  async classify() {
    return {
      wasteName: null,
      category: null,
      probableMaterial: null,
      recyclability: 'desconocida',
      description: 'Simulación de EcoIA. La imagen recibida no se ha clasificado.',
      instructions: [],
      warnings: [],
      uncertain: true,
    } satisfies Classification;
  },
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
