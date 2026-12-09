# API local de clasificación de EcoIA

`POST /api/classify` valida una fotografía y devuelve una respuesta simulada. El proveedor de prueba funciona sin cuenta, clave ni conexión con Gemini. El escáner todavía no llama al endpoint.

## Ejecutar y probar

Desde la raíz del repositorio, con Node 24 y las dependencias del proyecto instaladas, inicia Expo en la interfaz de loopback.

```powershell
npx.cmd expo start --localhost --port 8081
```

En una segunda terminal, envía una imagen de prueba del repositorio o ejecuta la suite HTTP. El último argumento del script permite indicar otro puerto local.

```powershell
curl.exe -i -X POST http://127.0.0.1:8081/api/classify -H "Content-Type: image/jpeg" --data-binary "@assets/images/botanical-leaves.jpg"
curl.exe -i -X POST http://127.0.0.1:8081/api/classify -H "Content-Type: image/png" --data-binary "@assets/images/favicon.png"
node scripts/test-classify.mjs 8081
```

## Solicitud y respuesta

El cuerpo contiene los bytes de una sola imagen JPEG o PNG estática. El encabezado `Content-Type` debe ser `image/jpeg` o `image/png`. El servidor cuenta los bytes recibidos incluso sin `Content-Length`. El límite inclusivo es **5 MiB (5 242 880 bytes)** y **16 millones de píxeles**. Envía la imagen directamente, sin multipart, JSON, base64, rutas locales ni URL del navegador.

Una solicitud válida devuelve HTTP 200 con `Cache-Control: no-store`.

```json
{
  "source": { "provider": "mock", "simulated": true },
  "classification": {
    "wasteName": null,
    "category": null,
    "probableMaterial": null,
    "recyclability": "desconocida",
    "description": "Simulación de EcoIA. La imagen recibida no se ha clasificado.",
    "instructions": [],
    "warnings": [],
    "uncertain": true
  }
}
```

| Campo | Significado |
| --- | --- |
| `source` | Identifica al proveedor y distingue los datos simulados. Lo establece el servidor. |
| `wasteName`, `probableMaterial` | Nombre del residuo y material probable. Ambos admiten `null` ante una identificación incierta. |
| `category` | `plastico`, `papel`, `carton`, `vidrio`, `metal`, `organico`, `electronico`, `peligroso` u `otros`. `null` indica que no se pudo determinar la categoría. |
| `recyclability` | `reciclable`, `condicional`, `no_reciclable` o `desconocida`. |
| `description` | Explicación en español. |
| `instructions`, `warnings` | Listas de pasos y advertencias en español. Una lista vacía indica que no hay indicaciones. |
| `uncertain` | Vale `true` cuando la identificación sea dudosa o no concluyente. |

Los errores de POST usan la forma `{"error":{"code":"MISSING_IMAGE","message":"Envía los bytes de una fotografía."}}`.

| HTTP | Código | Cuándo ocurre |
| --- | --- | --- |
| 400 | `MISSING_IMAGE`, `INVALID_REQUEST` | Cuerpo vacío, incompleto o ilegible. |
| 413 | `IMAGE_TOO_LARGE` | El tamaño declarado o recibido supera 5 MiB. |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | Tipo de contenido ausente o incompatible, o compresión HTTP no admitida. |
| 422 | `INVALID_IMAGE` | Datos dañados, MIME discordante, animación o dimensiones excesivas. |
| 502 | `INVALID_PROVIDER_RESPONSE`, `PROVIDER_UNAVAILABLE` | Salida fuera del contrato o fallo al invocar al proveedor. |
| 500 | `INTERNAL_ERROR` | Fallo interno. La respuesta omite los detalles técnicos. |

Expo Router responde 405 a los métodos sin handler, con su propio cuerpo de error.

## Servidor y siguiente integración

La ruta delega en `src/features/scanner/server/`. El contrato TypeScript está en `src/features/scanner/classification-contract.ts`. El cliente podrá importar sus tipos con `import type`.

El servidor comprueba el formato y decodifica los píxeles con `sharp`. Aplica la orientación, aplana la transparencia sobre blanco y produce un JPEG de hasta 1600 píxeles por lado con los metadatos originales eliminados. El proveedor recibe únicamente esos bytes en memoria. La ruta no escribe las fotos ni registra su contenido. El runtime debe ser Node con el binario de `sharp` correspondiente a su plataforma, ejecutado desde la raíz de la aplicación con sus dependencias de producción instaladas.

Para integrar Gemini, implementa `ClassificationProvider` dentro de `server/`. Lee `GEMINI_API_KEY` en ese proveedor desde el entorno privado del servidor. Conserva la clave fuera de `EXPO_PUBLIC_*`, la configuración pública de Expo, el código cliente y Git. Envía el JPEG normalizado como datos de imagen y solicita una salida con el esquema del contrato. Mantén la validación de la respuesta como `unknown`, los mensajes públicos genéricos y la opción de devolver una identificación incierta. [Imágenes en Gemini](https://ai.google.dev/gemini-api/docs/image-understanding) · [Salida estructurada](https://ai.google.dev/gemini-api/docs/structured-output)

Antes de exponer el endpoint, añade autenticación, cuotas por usuario, límites de frecuencia y concurrencia, y límites de cuerpo y tiempo de lectura en la entrada al servidor. Para el proveedor externo, define un tiempo máximo de respuesta y un presupuesto de uso. Revisa el tratamiento de imágenes conforme a las condiciones del proveedor y evita registrar cuerpos, claves o respuestas sin filtrar.
