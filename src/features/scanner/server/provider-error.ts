const failures = {
  PROVIDER_CONFIGURATION: [500, 'La configuración del proveedor de clasificación está incompleta o es inválida.'],
  PROVIDER_AUTH: [502, 'Gemini rechazó las credenciales o los permisos del servidor.'],
  PROVIDER_QUOTA: [429, 'Se alcanzó el límite de solicitudes o la cuota de Gemini.'],
  PROVIDER_BLOCKED: [422, 'Gemini bloqueó la clasificación de esta imagen.'],
  PROVIDER_TIMEOUT: [504, 'Gemini superó el tiempo máximo de respuesta.'],
  PROVIDER_UNAVAILABLE: [502, 'El proveedor de clasificación no está disponible.'],
  INVALID_PROVIDER_RESPONSE: [502, 'El proveedor devolvió una clasificación inválida.'],
} as const;

export class ProviderError extends Error {
  readonly status: number;

  constructor(readonly code: keyof typeof failures) {
    const [status, message] = failures[code];
    super(message);
    this.status = status;
  }
}
