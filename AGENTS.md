# Guía de desarrollo de EcoIA

Estas instrucciones se aplican a todo el repositorio. EcoIA es una aplicación móvil que utiliza inteligencia artificial para identificar y clasificar residuos, ofrecer instrucciones de reciclaje y registrar estadísticas personales.

## Estructura y arquitectura

El proyecto parte de la plantilla de Expo SDK 58 con React Native, TypeScript en modo estricto y Expo Router. Las rutas actuales son `src/app/index.tsx` y `src/app/explore.tsx`, con el layout en `src/app/_layout.tsx`. La plantilla también contiene `src/components/`, `src/hooks/` y `src/constants/`. Los recursos gráficos están en `assets/`.

- Aplica Vertical Slicing. Agrupa cada funcionalidad en `src/features/<feature>/` y mantén juntos sus pantallas, componentes, tipos y lógica de datos.
- Coloca los elementos reutilizables entre funcionalidades en `src/shared/`. Crea los directorios cuando una tarea los necesite.
- Reserva `src/app/` para las rutas y los layouts de Expo Router. Haz que cada ruta delegue la pantalla y la lógica de negocio a la funcionalidad correspondiente.
- Limita los cambios a la tarea asignada. Conserva la estructura de la plantilla fuera de ese alcance.

## Código e integraciones

- Escribe código modular, legible y reutilizable en TypeScript. Evita los `any` innecesarios. Para datos externos de tipo desconocido, usa `unknown` y valida su contenido antes de utilizarlo.
- Usa nombres en inglés para archivos, variables y funciones. Escribe en español los textos de la interfaz, incluidos los errores de validación y las etiquetas de accesibilidad.
- Usa `useState` para el estado local y `useEffect` cuando un componente deba sincronizarse con un sistema externo.
- El stack previsto incluye React Hook Form para formularios, Zod para validación y Expo SQLite para persistencia local. Antes de instalar una dependencia, justifica su necesidad y obtén aprobación.
- Gemini API es el proveedor de IA previsto. Su integración está sujeta a sus condiciones de uso. Mantén las claves de API en un servicio de servidor y realiza desde allí las llamadas que las requieran. Nunca expongas claves en el frontend, en variables `EXPO_PUBLIC_*` ni en GitHub.
- Mantén la compatibilidad con Android e iOS al elegir APIs, implementar pantallas y modificar el almacenamiento local.

## Flujo de trabajo y verificación

- Trabaja en una rama de Git independiente para cada tarea. Usa Pull Requests en GitHub para revisar cambios y GitHub Releases para publicar versiones.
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
