# Arquitectura de EcoIA

EcoIA organiza su código por funcionalidad (Vertical Slicing). Para cambiar una pantalla, empieza por su archivo en `src/app/` y sigue la exportación hasta el módulo que la implementa.

| Ubicación | Responsabilidad actual |
| --- | --- |
| `src/app/` | Publica `/`, `/scanner`, `/history` y `/statistics`. El layout raíz aplica el tema claro y monta las pestañas. `+html.tsx` configura el documento web. |
| `src/app/api/classify+api.ts` | Expone `POST /api/classify` y delega la solicitud en el servidor del escáner. |
| `src/features/home/` | Portada de EcoIA, resumen de actividad inicial y consejo que cambia con la fecha local. |
| `src/features/scanner/` | Permisos, cámara, captura temporal, vista previa, cliente HTTP, validación y presentación del resultado. |
| `src/features/scanner/server/` | Validación y normalización de la imagen con Sharp, selección del proveedor y llamadas a Gemini. Solo se ejecuta en el servidor. |
| `src/features/history/` y `src/features/statistics/` | Pantallas iniciales sin registros persistidos ni métricas personales. |
| `src/shared/components/` | Navegación inferior, encabezado de marca, iconos y presentación común de las secciones en desarrollo. |
| `src/shared/constants/theme.ts` | Define la paleta, tipografía, espaciado, radios y medidas de la interfaz. |
| `assets/` | Recursos gráficos locales que se incluyen con la aplicación. |

## Ciclo de una clasificación

1. En `/scanner`, `ScannerScreen` conserva una `ScannerPhoto` con `source`, `read()` y `release()`. `PhotoPreview` muestra la foto y el aviso de privacidad. La solicitud se inicia al pulsar **Analizar residuo** o **Reintentar análisis**. `prepare-photo.ts` comprueba tamaño, tipo MIME y firma antes del envío.
2. `useClassification` conecta la pantalla con el controlador `createAnalysis` de `classification-client.ts` y cancela al perder el foco. El controlador evita envíos simultáneos e ignora respuestas tardías. Cliente y servidor comparten el límite de tamaño, los tipos y los validadores de `classification-contract.ts` y `classification-validation.ts`.
3. La [API de clasificación](classification-api.md) acepta bytes JPEG o PNG. El servidor usa `mock` de forma predeterminada. Solo el proveedor `gemini` envía la imagen normalizada a Google.
4. En `success`, la pantalla pasa la misma foto y `analysis.result` a `ClassificationResult` y dirige el foco al encabezado. La vista utiliza la respuesta ya validada sin abrir otra ruta ni repetir la solicitud. El modo de demostración omite cualquier identificación o consejo simulado.
5. **Escanear otro residuo** y **Volver al inicio** liberan la foto y reinician el análisis. La pantalla también libera la foto al desmontarse. Si aún hay una lectura en curso, `scanner-photo.ts` aplaza la liberación hasta que termine.

## Cómo añadir una funcionalidad

1. Amplía el módulo de la funcionalidad que vayas a implementar. Crea `src/features/<feature>/` cuando una nueva funcionalidad necesite su propio módulo, por ejemplo una futura guía de consejos de reciclaje.
2. Coloca la pantalla junto a sus componentes, tipos y lógica de datos. Crea subdirectorios a medida que haya archivos que agrupar. Si una pieza se reutiliza entre funcionalidades, extráela a `src/shared/` y mantén sus dependencias independientes de las pantallas.
3. Cuando la pantalla necesite una ruta, añade un archivo en `src/app/` que exporte la pantalla del módulo. Por ejemplo, `src/app/index.tsx` exporta `@/features/home/home-screen`. Ajusta el layout si cambia la navegación.
4. Importa los módulos compartidos mediante `@/shared/…` y los archivos vecinos mediante rutas relativas. Para variantes de plataforma, importa el nombre base para que Metro seleccione la implementación correspondiente.
