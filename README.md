# EcoIA

EcoIA es una aplicación móvil en desarrollo para ayudar a las personas a identificar residuos, consultar cómo reciclarlos y dar seguimiento a sus hábitos de reciclaje.

## Estado del proyecto

La versión de desarrollo `0.1.0` incluye cuatro pestañas en español. Inicio muestra un resumen de actividad vacío, un consejo ecológico diario y un acceso a Escáner. Las pantallas de Escáner, Historial y Estadísticas indican que sus funcionalidades están en desarrollo. La configuración móvil establece la orientación vertical y el tema claro.

El escaneo con cámara, la clasificación mediante IA, las instrucciones de reciclaje, el historial local y las estadísticas personales están planificados.

## Tecnologías

La aplicación utiliza Expo SDK 58, React Native, React, TypeScript en modo estricto y Expo Router. Los componentes emplean `useState` para el estado local y `useEffect` para sincronizarse con sistemas externos.

Para las próximas funcionalidades se prevén React Hook Form y Zod para formularios y validación, y Expo SQLite para la persistencia local. Gemini API es el proveedor de IA previsto, sujeto a sus condiciones de uso. Las llamadas que requieran una clave se harán desde un servicio de servidor.

## Instalación y ejecución

Con Git, Node.js 24.3 o posterior de la serie 24 y npm instalados, clona el repositorio e inicia el servidor de desarrollo.

```bash
git clone https://github.com/Jmatuu/-EcoIA.git ecoia
cd ecoia
npm ci
npm start
```

Desde la terminal de Expo, pulsa `a` para abrir Android en un emulador configurado, `i` para abrir el simulador de iOS en macOS con Xcode, o `w` para abrir la versión web.

## Arquitectura

EcoIA organiza el código por funcionalidad mediante Vertical Slicing.

| Directorio | Responsabilidad |
| --- | --- |
| `src/app/` | Define las rutas y el layout de Expo Router. Cada ruta delega en la pantalla correspondiente. |
| `src/features/` | Agrupa cada pantalla con sus componentes y lógica. Los módulos actuales son `home`, `scanner`, `history` y `statistics`. |
| `src/shared/` | Reúne componentes, hooks y constantes que se comparten entre funcionalidades. |
| `assets/` | Contiene los recursos gráficos de la aplicación. |

La [guía de arquitectura](docs/architecture.md) describe cómo incorporar nuevas funcionalidades.

## Roadmap

| Versión | Hito | Alcance |
| --- | --- | --- |
| v0.1.0 | Foundation | Base en desarrollo. Identidad de la aplicación, navegación y arquitectura. |
| v1.0.0 | Smart Scanner | Escaneo y clasificación de residuos mediante IA. |
| v2.0.0 | Eco Guide | Instrucciones y consejos de reciclaje. |
| v3.0.0 | Eco Analytics | Estadísticas personales de reciclaje. |

## Flujo de trabajo colaborativo

1. Lee [AGENTS.md](AGENTS.md) y trabaja en una rama independiente para cada tarea.
2. Limita los cambios al alcance acordado. Justifica cualquier dependencia nueva y solicita aprobación antes de instalarla.
3. Revisa el diff y `git status --short`. Ejecuta `npx tsc --noEmit` para validar los tipos y comprueba el comportamiento afectado en Android e iOS. Para cambios de configuración, revisa también `npx expo config --type public`.
4. Solicita autorización explícita antes de cada commit, push o merge. Usa Conventional Commits y somete los cambios a revisión mediante un Pull Request en GitHub.
5. Publica las versiones del proyecto mediante GitHub Releases.
