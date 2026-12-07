# Arquitectura de EcoIA

EcoIA organiza su código por funcionalidad (Vertical Slicing). Para cambiar una pantalla, empieza por su archivo en `src/app/` y sigue la exportación hasta el módulo que la implementa.

| Ubicación | Responsabilidad actual |
| --- | --- |
| `src/app/` | Expo Router publica `/` desde `index.tsx` y `/explore` desde `explore.tsx`. El layout raíz compone el tema, la animación de inicio y las pestañas. |
| `src/features/home/` | Pantalla de inicio y componente local `HintRow` que muestra las indicaciones de la plantilla. |
| `src/features/explore/` | Pantalla de ejemplos de Expo que se abre en la pestaña Explore. |
| `src/shared/components/` | Componentes reutilizables de interfaz y navegación, incluidas las variantes nativa y web de las pestañas y del icono animado. |
| `src/shared/hooks/` y `src/shared/constants/` | Selección del tema, colores, tipografía y espaciado comunes. |
| `src/global.css` y `assets/` | Estilos globales de la web y recursos gráficos, respectivamente. |

## Cómo añadir una funcionalidad

1. Crea `src/features/<feature>/` cuando empiece su implementación. Después de `home`, las funcionalidades previstas son `scanner` para identificar residuos, `history` para consultar registros, `statistics` para las estadísticas personales y `tips` para los consejos de reciclaje.
2. Coloca la pantalla junto a sus componentes, tipos y lógica de datos. Crea subdirectorios a medida que haya archivos que agrupar. Si una pieza se reutiliza entre funcionalidades, extráela a `src/shared/` y mantén sus dependencias independientes de las pantallas.
3. Cuando la pantalla necesite una ruta, añade un archivo en `src/app/` que exporte la pantalla del módulo. Por ejemplo, `src/app/index.tsx` exporta `@/features/home/home-screen`. Ajusta el layout si cambia la navegación.
4. Importa los módulos compartidos mediante `@/shared/…` y los archivos vecinos mediante rutas relativas. Para variantes de plataforma, importa el nombre base para que Metro seleccione la implementación correspondiente.
