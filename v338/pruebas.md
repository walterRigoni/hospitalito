# Hospitalito v338 · Verificación

Ensayo aislado con datos inventados. Las solicitudes HTTP del navegador se interceptaron localmente. No se evaluaron la red real del establecimiento, una sesión de producción ni la entrega entre equipos.

## Rendimiento

Chromium 131 en modo sin interfaz, ventana móvil de 390 × 844, CPU ralentizada cuatro veces con DevTools. Se cargaron 80 registros ficticios con texto repetitivo y tres solicitudes por registro. Se ejecutó una secuencia de diez clics programáticos con instrumentación de llamadas. Las cifras son milisegundos entre el inicio de cada clic y la siguiente llamada de animación. No miden el tiempo físico desde el dedo hasta la pantalla.

| Módulo | v337 | v338 |
|---|---:|---:|
| Laboratorio | 696 | 180 |
| Microbiología | 693 | 196 |
| Imágenes | 623 | 289 |
| Signos vitales | 629 | 123 |
| Prescripciones con plan vacío | 16897 | 329 |
| Evolución | 620 | 131 |
| Laboratorio | 600 | 164 |
| Microbiología | 651 | 196 |
| Imágenes | 667 | 264 |
| Signos vitales | 547 | 114 |
| Mediana | 640 | 188 |

El caso extremo estuvo dominado por la compresión y la relectura de datos al crear una copia del plan vacío. La prueba de compresión compara los códigos emitidos con los de v337 y verifica la independencia de cada copia leída. Los planes con cambios efectivos siguen requiriendo persistencia. Una sola secuencia no alcanza para estimar percentiles de producción.

## Listas

Con seis solicitudes cortas a 390 px de ancho, la altura máxima pasó de 107 a 62 px en Laboratorio, de 137 a 62 en Microbiología y de 99 a 62 en Imágenes. Las líneas crecen según el contenido. También se revisaron 320 y 1280 px, el cambio de hora con la ventana abierta, los estados de movimiento reducido y la selección del pedido. Las señales no reemplazan el procedimiento de comunicación de urgencias.

## Ejecución

Usar Node 24, Playwright, Chromium y @electric-sql/pglite. Si Chromium no es el gestionado por Playwright, indicar la ruta del ejecutable en BROWSER_EXECUTABLE.

```sh
node probar-v338.cjs
N=80 SIZE=7000 CPU=4 PROFILE=antes node tests/latency-v338.cjs Hospitalito_v337.html
N=80 SIZE=7000 CPU=4 PROFILE=despues node tests/latency-v338.cjs index.html
node tests/queues-v338.cjs Hospitalito_v337.html
node tests/queues-v338.cjs
```
