# API local de clasificación de EcoIA

`POST /api/classify` valida una fotografía y utiliza el proveedor seleccionado en el servidor. El modo predeterminado, `mock`, funciona sin cuenta ni conexión con Gemini. Antes de analizar, la vista previa explica quién recibe la imagen. El escáner solo la envía al pulsar **Analizar residuo** o **Reintentar análisis**.

**Resultado del análisis** muestra la misma fotografía y la procedencia de la respuesta validada. En **Modo de demostración**, la interfaz aclara que el residuo quedó sin identificar y muestra la reciclabilidad como desconocida. Para Gemini, indica la incertidumbre cuando corresponde y presenta los pasos y las advertencias recibidos. La reciclabilidad orienta al usuario y la aceptación depende del servicio municipal.

## Conexión del escáner

En web, la aplicación solicita `/api/classify` en el mismo origen. En Android e iOS, configura `EXPO_PUBLIC_API_URL` en `.env.local` con el origen accesible desde el dispositivo, sin ruta, parámetros ni credenciales. La aplicación añade `/api/classify`. La variable es pública. Si falta o es inválida, el cliente móvil detiene el análisis antes de leer la foto. Reinicia Expo después de cambiarla. En producción las tres plataformas requieren HTTPS.

| Entorno de desarrollo | Origen de ejemplo |
| --- | --- |
| Emulador de Android Studio | `http://10.0.2.2:8081` |
| Android por USB con `adb reverse tcp:8081 tcp:8081` | `http://127.0.0.1:8081` |
| Simulador de iOS en el Mac que ejecuta Expo | `http://127.0.0.1:8081` |

En un teléfono físico, el bucle local apunta al teléfono. Sin redirección por USB, utiliza un origen HTTPS privado y accesible desde el dispositivo. Un servidor iniciado con `--localhost` no admite conexiones directas desde la red local. El cliente móvil solo admite HTTP en desarrollo para el bucle local y direcciones IPv4 privadas, sujeto a las restricciones de red del sistema operativo. No publiques el servidor de desarrollo.

El cliente comprueba el tamaño antes y después de la lectura y verifica que el tipo MIME coincida con la firma JPEG o PNG. Espera hasta 45 segundos para preparar, enviar y leer la respuesta. **Cancelar análisis**, repetir la captura, descartarla o abandonar la pantalla interrumpe la solicitud del cliente. Una petición ya recibida puede seguir procesándose en el servidor.

En web, la vista previa y el envío comparten el mismo `Blob`. En Android, la cámara genera un JPEG en caché para la vista previa y los reintentos. En iOS, la vista previa usa `PictureRef` y el JPEG temporal se elimina al terminar de leerlo. El resultado conserva la foto hasta pulsar **Escanear otro residuo**, **Volver al inicio** o desmontar la pantalla. Al liberar la captura se revoca la URL web, se elimina el archivo de Android o se libera la referencia de iOS.

## Configuración del servidor

En un checkout nuevo, copia `.env.example` a `.env.local` si el archivo local aún no existe. Edita los valores en ese archivo privado y reinicia Expo tras cambiarlos. Git ignora `.env.local`.

| Variable | Valor inicial | Uso |
| --- | --- | --- |
| `CLASSIFICATION_PROVIDER` | `mock` | Acepta `mock` o `gemini`. Un valor inválido produce un error de configuración. |
| `GEMINI_API_KEY` | Vacío | Clave privada requerida en modo `gemini`. Evita el prefijo `EXPO_PUBLIC_`. |
| `GEMINI_MODEL` | `gemini-3.8-flash` | Identificador del modelo que recibe la imagen y el esquema. |
| `GEMINI_TIMEOUT_MS` | `30000` | Plazo en milisegundos, entero positivo, que abarca la petición y la lectura de la respuesta de Gemini. |

Google identifica `gemini-3.8-flash` como estable y documenta su compatibilidad con imágenes y salida estructurada. [Ficha del modelo](https://aistudio.google.com/docs/models/gemini-3.8-flash) · [Salida estructurada con generateContent](https://aistudio.google.com/docs/structured-output?generate-content=true)

## Ejecutar y probar

Desde la raíz del repositorio, con Node 24 y las dependencias instaladas, inicia Expo en la interfaz de loopback. Para las pruebas HTTP y de integración, utiliza `CLASSIFICATION_PROVIDER=mock` en el proceso que ejecuta el servidor.

```powershell
$env:CLASSIFICATION_PROVIDER = 'mock'
npx.cmd expo start --localhost --port 8081
```

En una segunda terminal, envía una imagen de prueba del repositorio o ejecuta la suite HTTP. El último argumento del script permite indicar otro puerto local.

```powershell
curl.exe -i -X POST http://127.0.0.1:8081/api/classify -H "Content-Type: image/jpeg" --data-binary "@assets/images/botanical-leaves.jpg"
curl.exe -i -X POST http://127.0.0.1:8081/api/classify -H "Content-Type: image/png" --data-binary "@assets/images/favicon.png"
node scripts/test-classify.mjs 8081
node scripts/test-classification-integration.mjs 8081
```

Las pruebas de preparación, cliente con transporte simulado y presentación con React Native Web se ejecutan sin servidor.

```powershell
node scripts/test-prepare-photo.mjs
node scripts/test-classification-client.mjs
node scripts/test-classification-result.mjs
```

Detén Expo y exporta las tres plataformas con mapas de fuentes. En CI, el paso de exportación usa una clave ficticia como marcador adicional para detectar filtraciones. La prueba de Gemini configura su propia clave ficticia y utiliza transporte simulado.

```powershell
npx.cmd expo export --platform all --source-maps
node scripts/check-client-bundles.mjs
node scripts/test-gemini.mjs
```

## Solicitud y respuesta

El cuerpo contiene los bytes de una sola imagen JPEG o PNG estática. El encabezado `Content-Type` debe ser `image/jpeg` o `image/png`. El servidor cuenta los bytes recibidos incluso sin `Content-Length`. El límite inclusivo es **5 MiB (5 242 880 bytes)** y **16 millones de píxeles**. Envía la imagen directamente, sin multipart, JSON, base64, rutas locales ni URL del navegador.

Una clasificación satisfactoria devuelve HTTP 200 con `Cache-Control: no-store`. En modo `gemini`, `source` vale `{"provider":"gemini","simulated":false}` y los campos de clasificación proceden de la salida validada. Este ejemplo corresponde a `mock`.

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
| 422 | `PROVIDER_BLOCKED` | Gemini bloqueó la entrada o la respuesta. |
| 429 | `PROVIDER_QUOTA` | Límite de frecuencia o cuota del proveedor alcanzados. |
| 500 | `PROVIDER_CONFIGURATION` | Selector inválido, clave ausente o parámetros de Gemini inválidos. |
| 502 | `PROVIDER_AUTH` | Gemini rechazó la clave o los permisos del servidor. |
| 502 | `INVALID_PROVIDER_RESPONSE`, `PROVIDER_UNAVAILABLE` | Salida fuera del contrato o fallo al invocar al proveedor. |
| 504 | `PROVIDER_TIMEOUT` | Expiró el plazo de la solicitud a Gemini. |
| 500 | `INTERNAL_ERROR` | Fallo interno. La respuesta omite los detalles técnicos. |

Expo Router responde 405 a los métodos sin handler, con su propio cuerpo de error.

## Funcionamiento del servidor

La ruta delega en `src/features/scanner/server/`. El contrato TypeScript está en `src/features/scanner/classification-contract.ts`. El cliente y el servidor comparten el validador de `classification-validation.ts`. El cliente también verifica que el indicador de simulación coincida con el proveedor.

El servidor comprueba el formato y decodifica los píxeles con `sharp`. Aplica la orientación, aplana la transparencia sobre blanco y produce un JPEG de hasta 1600 píxeles por lado con los metadatos originales eliminados. El proveedor recibe únicamente esos bytes en memoria. La ruta no escribe las fotos ni registra su contenido. El runtime debe ser Node con el binario de `sharp` correspondiente a su plataforma, ejecutado desde la raíz de la aplicación con sus dependencias de producción instaladas.

`gemini-provider.ts` implementa `ClassificationProvider`. Usa `fetch` con la clave en la cabecera `x-goog-api-key`. El servidor envía el JPEG como `inlineData` en la misma solicitud REST y pide JSON con los campos y las categorías de EcoIA. Solo acepta un candidato terminado, omite las partes de pensamiento y valida el objeto mediante el mismo contrato que el proveedor simulado. Los fallos de Gemini devuelven un error explícito. La aplicación no registra cuerpos, respuestas privadas ni credenciales. [Referencia REST](https://aistudio.google.com/api-reference/generate-content)

## Primera clasificación real autorizada

1. En `.env.local`, configura `CLASSIFICATION_PROVIDER=gemini` e introduce tu clave en `GEMINI_API_KEY`. Conserva el modelo predeterminado para la primera prueba.
2. Reinicia `npx.cmd expo start --localhost --port 8081`. Comprueba que el proceso no tenga una variable de entorno que fuerce `mock`.
3. Envía una foto de un residuo que tengas autorización para compartir con Google. En la segunda terminal, sustituye la ruta por la de la foto.

```powershell
curl.exe -i -X POST http://127.0.0.1:8081/api/classify -H "Content-Type: image/jpeg" --data-binary "@C:/ruta/residuo.jpg"
```

4. Comprueba `source.provider`, `source.simulated` y `classification.uncertain`. Una identificación incierta es una respuesta válida. Para volver a las pruebas locales, restaura `CLASSIFICATION_PROVIDER=mock` y reinicia Expo.

Antes de exponer el endpoint, añade autenticación, cuotas por usuario, límites de frecuencia y concurrencia, y límites de cuerpo y tiempo de lectura en la entrada al servidor. Define un presupuesto de uso y revisa el tratamiento de imágenes conforme a las condiciones del proveedor.
