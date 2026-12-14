# Guía de desarrollo de EcoIA

Estas instrucciones se aplican a todo el repositorio. EcoIA permite fotografiar residuos y consultar su clasificación. El modo predeterminado es una demostración sin identificación real. El historial y las estadísticas personales están pendientes.

## Estructura y arquitectura

El proyecto utiliza Expo SDK 58, React Native, TypeScript en modo estricto y Expo Router. El layout de `src/app/_layout.tsx` organiza Inicio, Escáner, Historial y Estadísticas. La ruta `src/app/api/classify+api.ts` delega en `src/features/scanner/server/`. Los recursos gráficos están en `assets/`. Consulta [la arquitectura](docs/architecture.md) y [el contrato de clasificación](docs/classification-api.md).

- Aplica Vertical Slicing. Agrupa cada funcionalidad en `src/features/<feature>/` y mantén juntos sus pantallas, componentes, tipos y lógica de datos.
- Coloca los elementos reutilizables entre funcionalidades en `src/shared/`. Crea los directorios cuando una tarea los necesite.
- Reserva `src/app/` para las rutas y los layouts de Expo Router. Haz que cada ruta delegue la pantalla y la lógica de negocio a la funcionalidad correspondiente.
- Limita los cambios a la tarea asignada. Conserva la estructura del proyecto fuera de ese alcance.

## Código e integraciones

- Escribe código modular, legible y reutilizable en TypeScript. Evita los `any` innecesarios. Para datos externos de tipo desconocido, usa `unknown` y valida su contenido antes de utilizarlo.
- Usa nombres en inglés para archivos, variables y funciones. Escribe en español los textos de la interfaz, incluidos los errores de validación y las etiquetas de accesibilidad.
- Usa `useState` para el estado local y `useEffect` cuando un componente deba sincronizarse con un sistema externo.
- El stack previsto incluye React Hook Form para formularios, Zod para validación y Expo SQLite para persistencia local. Antes de instalar una dependencia, justifica su necesidad y obtén aprobación.
- El servidor admite `mock` y `gemini`. Usa `mock` y respuestas sintéticas en las pruebas automatizadas. Identifica siempre las simulaciones en la interfaz. Respeta las condiciones de uso de Gemini y mantén las claves y las llamadas al proveedor en el servidor. Nunca expongas claves en el frontend, en variables `EXPO_PUBLIC_*` ni en GitHub.
- Mantén la compatibilidad con Android e iOS al elegir APIs, implementar pantallas y modificar el almacenamiento local.

## Flujo de trabajo y verificación

- Trabaja en una rama de Git independiente para cada tarea. Usa Pull Requests en GitHub para revisar cambios y GitHub Releases para publicar versiones.
- En cada tarea, revisa y actualiza la documentación afectada, incluidos `README.md`, `AGENTS.md` y las guías de `docs/` cuando corresponda. Distingue las funciones disponibles de las previstas y conserva la versión actual hasta que se autorice el lanzamiento.
- Sigue Conventional Commits cuando se autorice un commit. Para esta guía, un mensaje válido sería `docs: add development guidelines`.
- Obtén autorización explícita antes de realizar un commit, un push o un merge.
- Antes de finalizar cada tarea, revisa el contenido de los archivos nuevos, los cambios en archivos existentes y el resultado de `git status --short`. Para cambios de código, comprueba los tipos y el comportamiento afectado en Android e iOS. Indica qué verificaste y qué quedó pendiente.

## Roadmap

| Versión | Hito |
| --- | --- |
| v0.1.0 | Foundation |
| v1.0.0 | Smart Scanner |
| v2.0.0 | Eco Guide |
| v3.0.0 | Eco Analytics |
