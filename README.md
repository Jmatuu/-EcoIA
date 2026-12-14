# EcoIA

EcoIA es una aplicación para Android, iOS y web que permite fotografiar un residuo, solicitar su clasificación y consultar las instrucciones de reciclaje disponibles. De forma predeterminada usa una demostración sin identificación real.

## Ficha de la primera entrega funcional

| Datos de la entrega | Detalle |
| --- | --- |
| Nombre de la aplicación | EcoIA |
| Integrantes | Jonnathan Guamán y Alejandra Pesantes |
| Versión de desarrollo | `0.1.0`, previa al lanzamiento de `v1.0.0` |
| Problemática social | Las dudas sobre cómo separar los residuos llevan a mezclar materiales reciclables con otros desechos y dificultan su recuperación. |
| Objetivo de la aplicación | Ayudar a las personas a identificar un residuo a partir de una fotografía y a decidir cómo separarlo para su reciclaje. |

### Módulos y funcionalidades completados

- **Inicio** ofrece un consejo ecológico diario y acceso directo al escáner.
- **Escáner** permite tomar, revisar, repetir o descartar una foto. Al pulsar **Analizar residuo**, la aplicación envía la imagen al servidor. El usuario puede cancelar el análisis, reintentarlo si falla, consultar el resultado y volver a escanear o regresar al inicio.

### Estado actual y limitaciones

Se verificó el recorrido completo en web con una cámara simulada y el servidor local en **Modo de demostración**. En este modo, EcoIA muestra la fotografía y aclara que el residuo quedó sin identificar. La pantalla de resultados se probó con datos sintéticos para comprobar cómo presenta la categoría, el material, la reciclabilidad, las instrucciones, las advertencias y la incertidumbre.

Quedan pendientes la verificación con Gemini real y las pruebas en dispositivos físicos Android e iOS. **Historial** y **Estadísticas** cuentan únicamente con pantallas iniciales. La aplicación aún no guarda escaneos ni calcula métricas personales.

## Problemática social

La incorrecta clasificación de los residuos sólidos y el desconocimiento de los procesos de reciclaje contribuyen a la contaminación ambiental y dificultan el aprovechamiento de materiales reutilizables.

EcoIA busca atender esta problemática mediante una herramienta tecnológica accesible que facilite la identificación de residuos, proporcione información sobre su correcta disposición y promueva hábitos sostenibles en la sociedad.

## Estado del proyecto

La versión de desarrollo sigue siendo `0.1.0`. El objetivo actual es **Smart Scanner**. La versión `1.0.0` está pendiente de lanzamiento.

### Funcionalidades implementadas

- Inicio con un resumen inicial de actividad y un consejo ecológico que cambia según la fecha local.
- Navegación inferior entre Inicio, Escáner, Historial y Estadísticas, con tema claro y diseño adaptable.
- Gestión de permisos, cámara en directo, captura, vista previa, repetición y descarte de la foto.
- Aviso de privacidad antes del envío. La foto se envía al pulsar **Analizar residuo** o **Reintentar análisis**, con indicador de carga, cancelación y manejo de errores.
- Clasificación en el servidor mediante un proveedor de demostración o la integración opcional con Gemini.
- Resultado con foto, procedencia, nombre, categoría, material probable, reciclabilidad y descripción. Si la respuesta incluye instrucciones o advertencias, se muestran junto con la indicación de incertidumbre cuando corresponde.
- Foco accesible al pasar a la vista previa y al resultado. **Escanear otro residuo** y **Volver al inicio** liberan la fotografía temporal y reinician el análisis.

En **Modo de demostración** la aplicación indica que no identificó el residuo. La categoría y el material quedan sin determinar y la reciclabilidad figura como desconocida. Cuando se usa Gemini, la información sobre reciclabilidad es orientativa. Consulta qué materiales acepta tu municipio.

### Funcionalidades pendientes

- Historial persistente de escaneos.
- Estadísticas personales basadas en escaneos guardados.
- Autenticación y controles de uso antes de exponer la API a internet.

## Tecnologías

- **Aplicación** · Expo SDK 58, React Native 0.88, React 19, React Native Web, TypeScript en modo estricto y Expo Router.
- **Cámara e interfaz** · Expo Camera, Expo Image, Expo FileSystem y Expo Symbols.
- **Clasificación** · `expo/fetch` en el cliente, rutas API de Expo Router sobre Node.js, Sharp para procesar imágenes y una integración REST opcional con Gemini en el servidor.
- **Verificación** · TypeScript, `node:test`, React DOM para las pruebas de presentación y GitHub Actions para integración continua.

## Instalación y ejecución

Usa Git, Node.js 24.3 o posterior de la serie 24 y npm. El entorno verificado usa Node.js 24.22.0 y npm 11.19.1. Instala las dependencias en la plataforma que ejecutará el servidor para que Sharp disponga de su binario nativo.

```bash
git clone https://github.com/Jmatuu/-EcoIA.git ecoia
cd ecoia
npm ci
npx expo start --localhost --port 8081
```

En una instalación nueva, pulsa `w` en la terminal de Expo para probar la versión web con el proveedor de demostración. Concede permiso a la cámara. Para Android, configura la conexión móvil y pulsa `a` con un emulador disponible. Para iOS, usa `i` en macOS con Xcode. En PowerShell puedes usar `npm.cmd` y `npx.cmd`.

### Configuración del backend

Expo sirve la aplicación y `POST /api/classify` en el mismo proceso de desarrollo. La API acepta una imagen JPEG o PNG de hasta 5 MiB y 16 millones de píxeles. El servidor valida la imagen y elimina sus metadatos antes de entregarla al proveedor.

Para cambiar la configuración, copia [`.env.example`](.env.example) a `.env.local` si ese archivo todavía no existe. Reinicia Expo después de editarlo.

| Variable | Uso |
| --- | --- |
| `CLASSIFICATION_PROVIDER` | `mock` por defecto. Permite probar el flujo completo sin claves ni llamadas a Google. `gemini` habilita el envío de la foto procesada a Google. |
| `EXPO_PUBLIC_API_URL` | Obligatoria para analizar en móvil. Indica el origen sin rutas ni credenciales. En el emulador de Android Studio usa `http://10.0.2.2:8081` y en el simulador de iOS del mismo Mac, `http://127.0.0.1:8081`. La web usa su propio origen. En producción se exige HTTPS en todas las plataformas. |
| `GEMINI_API_KEY` | Clave privada del servidor, necesaria solo para `gemini`. Nunca la incluyas en Git ni en una variable `EXPO_PUBLIC_*`. |
| `GEMINI_MODEL` y `GEMINI_TIMEOUT_MS` | Modelo y plazo de respuesta del proveedor. Los valores predeterminados figuran en `.env.example`. |

En un teléfono físico, `localhost` apunta al propio teléfono. Consulta la [guía de la API](docs/classification-api.md) para configurar la redirección USB en Android o un origen HTTPS privado accesible desde el dispositivo. Mantén el servidor de desarrollo fuera de internet. Usa Gemini únicamente con fotos que tengas autorización para compartir.

## Arquitectura

EcoIA organiza el código por funcionalidad mediante Vertical Slicing.

| Directorio | Responsabilidad |
| --- | --- |
| `src/app/` | Rutas de pantalla, layout y ruta API de Expo Router. |
| `src/features/` | Pantallas, componentes y lógica de `home`, `scanner`, `history` y `statistics`. |
| `src/features/scanner/server/` | Procesamiento de imágenes, configuración y proveedores de clasificación. |
| `src/shared/` | Componentes, hooks y constantes que se comparten entre funcionalidades. |
| `assets/` | Recursos gráficos locales. |
| `scripts/` | Pruebas automatizadas y herramientas del proyecto. |

La [guía de arquitectura](docs/architecture.md) describe el ciclo de una clasificación y cómo incorporar nuevas funcionalidades.

## Módulos de la aplicación

| Módulo | Funcionalidad actual | Estado |
| --- | --- | --- |
| Inicio | Portada, resumen inicial sin datos persistidos, consejo diario y acceso al escáner. | Implementado |
| Escáner | Captura, vista previa, análisis bajo demanda y resultado con procedencia. | Implementado con demostración predeterminada y Gemini opcional |
| Historial | Pantalla inicial sin escaneos guardados. | Pendiente de persistencia |
| Estadísticas | Pantalla inicial sin cálculo de métricas personales. | Pendiente de implementación |

## Pruebas automatizadas

El [workflow de CI](.github/workflows/ci.yml) ejecuta el check **EcoIA checks** en los Pull Requests hacia `main`, en los pushes a `main` y al iniciarlo manualmente. Comprueba TypeScript, ejecuta las pruebas sin solicitudes reales a Gemini y revisa las exportaciones de Android, iOS y web.

Para reproducirlas, inicia una instancia de Expo en el puerto 8081 con el proveedor simulado. Si ya tienes Expo abierto en ese puerto, detenlo antes de continuar.

```bash
CLASSIFICATION_PROVIDER=mock npx expo start --localhost --port 8081
```

En PowerShell, ejecuta `$env:CLASSIFICATION_PROVIDER = 'mock'` y luego `npx.cmd expo start --localhost --port 8081`. Cuando Metro esté listo, ejecuta en otra terminal desde la raíz del proyecto los siguientes comandos.

```bash
npx tsc --noEmit
node scripts/test-prepare-photo.mjs
node scripts/test-classification-client.mjs
node scripts/test-classification-result.mjs
node scripts/test-classify.mjs 8081
node scripts/test-classification-integration.mjs 8081
```

Detén Expo con Ctrl+C y exporta la aplicación y las rutas API con mapas de fuentes.

```bash
npx expo export --platform all --source-maps
node scripts/check-client-bundles.mjs
node scripts/test-gemini.mjs
```

Las pruebas de integración envían imágenes del repositorio desde el cliente al servidor local en modo `mock`. Las pruebas de Gemini sustituyen el transporte HTTP. En CI, la exportación usa una clave ficticia para detectar filtraciones junto con otras señales de credenciales o código del servidor en los bundles y sus mapas. La cámara y los lectores de pantalla requieren también comprobaciones en dispositivos físicos.

## Roadmap

| Versión | Hito | Alcance |
| --- | --- | --- |
| v0.1.0 | Foundation | Identidad de la aplicación, navegación, arquitectura y captura de fotografías. |
| v1.0.0 | Smart Scanner | Escaneo y clasificación de residuos mediante IA. |
| v2.0.0 | Eco Guide | Instrucciones y consejos de reciclaje. |
| v3.0.0 | Eco Analytics | Estadísticas personales de reciclaje. |

## Flujo de trabajo colaborativo

1. Lee [AGENTS.md](AGENTS.md) y trabaja en una rama independiente para cada tarea.
2. Limita los cambios al alcance acordado. Justifica cualquier dependencia nueva y solicita aprobación antes de instalarla.
3. Revisa y actualiza la documentación afectada en cada tarea. Revisa el diff y `git status --short`. Ejecuta `npx tsc --noEmit` para validar los tipos y comprueba el comportamiento afectado en Android e iOS. Para cambios de configuración, revisa también `npx expo config --type public`.
4. Solicita autorización explícita antes de cada commit, push o merge. Usa Conventional Commits y somete los cambios a revisión mediante un Pull Request en GitHub.
5. Conserva la versión actual hasta que se autorice el lanzamiento mediante GitHub Releases.
