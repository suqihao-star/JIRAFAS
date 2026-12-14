# Bocetos de Turbine en Figma

Las 28 pantallas del diseño de la interfaz (UI-01 a UI-28) y la versión móvil de UI-03, convertidas desde `prototipos/fuentes/*.html` en capas editables: rectángulos, líneas y textos reales en fuente Inter, agrupados por bloques con nombre.

## Opción A · Plugin (recomendada): pantallas y navegación de una vez

Crea una página «Bocetos Turbine (Entrega 3)» con las 29 pantallas colocadas en una cuadrícula y 277 enlaces de prototipo:
- 234 del menú lateral, el botón «Avisos» y «Cerrar sesión» (que vuelve a UI-01), en todas las pantallas que los tienen (salvo las que muestran un diálogo encima);
- 43 enlaces propios de cada pantalla, sacados de los diagramas de navegación: por ejemplo, «Nuevo borrador» → UI-12, «Vista previa y emitir» → UI-13 y «Baja o pausa» → UI-08.

Necesita la aplicación de escritorio de Figma (los plugins en desarrollo no se pueden importar desde el navegador).

1. Abrir o crear un archivo de diseño en Figma.
2. Menú **Plugins → Development → Import plugin from manifest…** y elegir `plugin/manifest.json`.
3. Menú **Plugins → Development → Turbine - importar bocetos**.
4. Al terminar, un mensaje indica cuántas pantallas y enlaces se han creado.
5. Para probar la navegación: pulsar **Present** (▶). El flujo empieza en «Inicio de sesión».

## Opción B · Arrastrar los SVG (sin enlaces)

Funciona también en Figma en el navegador. Seleccionar todos los archivos de la carpeta `svg/` y arrastrarlos al lienzo: cada archivo se convierte en un frame con el nombre de la pantalla y sus capas editables. Los enlaces entre pantallas habría que hacerlos a mano en la pestaña **Prototype**.

## Diferencias con los PNG originales
- La sombra de los diálogos modales no se exporta.
- Las capas se llaman según la clase del HTML y el primer texto del bloque (por ejemplo, «card · Facturas que vencen pronto»).

`html2svg.py` es el script que genera los SVG a partir de los HTML. Si se corrigen los bocetos, se vuelve a ejecutar con `python html2svg.py prototipos/fuentes salida/` (necesita Python con Playwright).
