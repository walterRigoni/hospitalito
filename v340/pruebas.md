# Hospitalito v340

Base v339, revisión `f8de873b549c35a3bc8e3e23814e82e671aa9dbe`. El generador verifica el archivo de partida y escribe las dos copias del HTML. Ejecutar `python3 v340/build.py` y `cmp index.html Hospitalito_v340.html`.

## Nutrición

Cada vía usa una solicitud independiente. El lápiz abre la solicitud vinculada y bloquea el selector de vía durante la edición. Para sumar otra vía, terminar la edición y usar Guardar solicitud. Las vías por bomba ya no heredan por omisión las cuatro comidas orales. Las opciones guardadas anteriormente se conservan al editar. La sincronización de una selección nueva admite quitar características y comidas.

El plan actual, el resumen por servicio, la impresión y las tareas de enfermería consultan el vínculo. Una solicitud suspendida nunca debe presentarse como activa por una copia antigua de la prescripción. El historial se conserva. Si hay un vínculo ausente o ambiguo, se muestra una advertencia para revisar la diferencia. El programa no infiere vínculos por nombre ni reconstruye órdenes automáticamente. No se ejecutó una reparación masiva de historias.

## Comprobaciones reproducibles

Usar Node 24 con Playwright, Chromium y @electric-sql/pglite disponibles. Ejecutar `node probar-v340.cjs`. Los escenarios de navegador interceptan el tráfico y usan datos ficticios.

- `node tests/nutrition-v340.cjs` comprueba las tres vías, la edición por lápiz, la independencia de solicitudes, la pausa y reactivación, la suspensión, una prescripción desactualizada, un vínculo faltante y anchos de 320, 390 y 1280 píxeles.
- `node tests/wire-v340.cjs` ejecuta el controlador TypeScript con una base simulada. Ensaya compatibilidad, identidad del emisor, institución, rol, solo lectura, longitud, datos truncados, confirmación y preservación de listas de selección actualizadas. El ejemplo repetitivo pasó de 6.058.965 a 132.970 bytes y la carga se recuperó íntegra. El tamaño depende del contenido.
- `node tests/latency-v340.cjs` mide 24 llamadas sucesivas a la función de render de Prescripciones sin cambios de datos, después de abrir el plan con 6.005.800 bytes sintéticos. En Chromium local el percentil 95 de esa operación pasó de 32,6 a 0,1 ms. La medición excluye el primer render, la red y el tiempo de interacción en dispositivos reales.
- Siguen pendientes la aceptación en una red móvil y la confirmación de extremo a extremo entre dos equipos en una institución aislada. No repetir órdenes pendientes ni borrar el almacenamiento local hasta verificar su estado. Si la sincronización no está confirmada, utilizar el circuito alternativo de la institución.

## Despliegue y reversión

Primero publicar la función hospitalito-care con los mismos permisos y verificación de sesión del servidor anterior. El navegador comienza a comprimir solo después de recibir la confirmación de compatibilidad. La función comprueba la sesión antes de descomprimir las filas y aplica las mismas autorizaciones y confirmaciones del canal normal. No hay migraciones, cambios de permisos ni cambios de credenciales. Publicar luego index.html, Hospitalito_v340.html, service-worker.js y version.json juntos.

Para revertir, restaurar el frontend de la revisión base y después la función hospitalito-care de esa misma revisión. Mantener los envíos pendientes y verificar las confirmaciones. La reversión de código no revierte órdenes registradas.
