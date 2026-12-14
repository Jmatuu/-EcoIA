import type { Classification, ClassificationRequest, ClassificationResponse } from '../classification-contract';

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
