# EcoIA

EcoIA es una aplicación móvil en desarrollo orientada a fomentar el reciclaje responsable, facilitar la identificación de residuos, consultar cómo reciclarlos y dar seguimiento a los hábitos de reciclaje de las personas.

## Problemática social

La incorrecta clasificación de los residuos sólidos y el desconocimiento de los procesos de reciclaje contribuyen a la contaminación ambiental y dificultan el aprovechamiento de materiales reutilizables.

EcoIA busca atender esta problemática mediante una herramienta tecnológica accesible que facilite la identificación de residuos, proporcione información sobre su correcta disposición y promueva hábitos sostenibles en la sociedad.

## Estado del proyecto

La versión de desarrollo `0.1.0` corresponde al primer avance funcional de EcoIA, previo al lanzamiento de la versión `1.0.0`.

### Funcionalidades implementadas

- Identidad visual y sistema de diseño propio de EcoIA.
- Pantalla de inicio con resumen inicial de actividad.
- Consejo ecológico diario que se actualiza según la fecha local.
- Navegación entre cuatro pestañas: Inicio, Escáner, Historial y Estadísticas.
- Gestión de permisos de acceso a la cámara.
- Visualización de la cámara en tiempo real.
- Captura de fotografías de residuos.
- Vista previa de las fotografías capturadas.
- Opciones para repetir una fotografía o descartarla y regresar al inicio.
- Manejo de errores durante el acceso y uso de la cámara.
- Liberación de recursos temporales de las fotografías.
- Interfaces iniciales de los módulos de Historial y Estadísticas.
- Diseño adaptable a diferentes tamaños de pantalla.
- Configuración móvil con orientación vertical y tema claro.

### Funcionalidades pendientes

- Integración de inteligencia artificial mediante Gemini API.
- Identificación y clasificación automática de residuos.
- Generación de instrucciones específicas de reciclaje.
- Persistencia local del historial de escaneos.
- Generación de estadísticas personales de reciclaje.

El alcance de este primer avance corresponde a las funcionalidades integradas hasta el [Pull Request #5](https://github.com/Jmatuu/-EcoIA/pull/5). La clasificación automática mediante inteligencia artificial constituye el siguiente objetivo de desarrollo para alcanzar la versión `1.0.0`.

## Tecnologías

La aplicación utiliza Expo SDK 58, React Native, React, TypeScript en modo estricto, Expo Router y Expo Camera.

Los componentes emplean `useState` para el estado local y `useEffect` para sincronizarse con sistemas externos. Expo Camera permite gestionar los permisos y realizar la captura de fotografías en dispositivos móviles.

Para las próximas funcionalidades se prevén React Hook Form y Zod para formularios y validación, y Expo SQLite para la persistencia local.

Gemini API es el proveedor de IA previsto, sujeto a sus condiciones de uso. Las llamadas que requieran una clave se harán desde un servicio de servidor.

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

EcoIA organiza el código por funcionalidad mediante Vertical Slicing, facilitando la modularidad, el mantenimiento y la incorporación de nuevas funcionalidades.

| Directorio | Responsabilidad |
| --- | --- |
| `src/app/` | Define las rutas y el layout de Expo Router. Cada ruta delega en la pantalla correspondiente. |
| `src/features/` | Agrupa cada pantalla con sus componentes y lógica. Los módulos actuales son `home`, `scanner`, `history` y `statistics`. |
| `src/shared/` | Reúne componentes, hooks y constantes que se comparten entre funcionalidades. |
| `assets/` | Contiene los recursos gráficos de la aplicación. |

La [guía de arquitectura](docs/architecture.md) describe cómo incorporar nuevas funcionalidades.

## Módulos de la aplicación

| Módulo | Funcionalidad actual | Estado |
| --- | --- | --- |
| Inicio | Pantalla principal, resumen inicial de actividad, consejo ecológico diario y acceso al escáner. | Implementado |
| Escáner | Permisos de cámara, captura, vista previa, repetición y descarte de fotografías. | Parcialmente implementado |
| Historial | Interfaz inicial para la futura consulta de escaneos anteriores. | En desarrollo |
| Estadísticas | Interfaz inicial para la futura visualización de hábitos de reciclaje. | En desarrollo |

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
3. Revisa el diff y `git status --short`. Ejecuta `npx tsc --noEmit` para validar los tipos y comprueba el comportamiento afectado en Android e iOS. Para cambios de configuración, revisa también `npx expo config --type public`.
4. Solicita autorización explícita antes de cada commit, push o merge. Usa Conventional Commits y somete los cambios a revisión mediante un Pull Request en GitHub.
5. Publica las versiones del proyecto mediante GitHub Releases.
