# Arquitectura de EcoIA

EcoIA organiza su código por funcionalidad (Vertical Slicing). Para cambiar una pantalla, empieza por su archivo en `src/app/` y sigue la exportación hasta el módulo que la implementa.

| Ubicación | Responsabilidad actual |
| --- | --- |
| `src/app/` | Publica `/`, `/scanner`, `/history` y `/statistics`. El layout raíz aplica el tema claro y monta las pestañas. |
| `src/features/home/` | Portada de EcoIA, resumen de actividad inicial y consejo que cambia con la fecha local. |
| `src/features/scanner/`, `history/` y `statistics/` | Cada módulo define el contenido de su pantalla en desarrollo. |
| `src/shared/components/` | Navegación inferior, encabezado de marca, iconos y presentación común de las secciones en desarrollo. |
| `src/shared/constants/theme.ts` | Define la paleta, tipografía, espaciado, radios y medidas de la interfaz. |
| `assets/` | Recursos gráficos locales que se incluyen con la aplicación. |

## Cómo añadir una funcionalidad

1. Amplía el módulo de la funcionalidad que vayas a implementar. Crea `src/features/<feature>/` cuando una nueva funcionalidad necesite su propio módulo, por ejemplo una futura guía de consejos de reciclaje.
2. Coloca la pantalla junto a sus componentes, tipos y lógica de datos. Crea subdirectorios a medida que haya archivos que agrupar. Si una pieza se reutiliza entre funcionalidades, extráela a `src/shared/` y mantén sus dependencias independientes de las pantallas.
3. Cuando la pantalla necesite una ruta, añade un archivo en `src/app/` que exporte la pantalla del módulo. Por ejemplo, `src/app/index.tsx` exporta `@/features/home/home-screen`. Ajusta el layout si cambia la navegación.
4. Importa los módulos compartidos mediante `@/shared/…` y los archivos vecinos mediante rutas relativas. Para variantes de plataforma, importa el nombre base para que Metro seleccione la implementación correspondiente.
