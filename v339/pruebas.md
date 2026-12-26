# Verificación de Hospitalito v339

Base publicada v338, commit `11deb3790560bcbfeebfb07e4ddf2be020b9655c`. Ejecutar desde la raíz del repositorio `python3 v339/build.py` y comparar `index.html` con `Hospitalito_v339.html`. El generador valida primero el identificador Git del HTML base.

## Pruebas aisladas

Con Node, Playwright y Chromium disponibles, instalar también `@electric-sql/pglite` en el entorno de pruebas y ejecutar `node probar-v339.cjs`. Se puede especificar la ruta de Chromium mediante BROWSER_EXECUTABLE. Los casos nuevos se pueden ejecutar de manera individual.

- `node tests/nutrition-v339.cjs` usa un navegador con datos ficticios y tráfico interceptado. Comprueba botones a 320 y 390 píxeles, identificador numérico, pausa, reactivación, suspensión, conservación de otras indicaciones y rechazo ante edición concurrente o historia sin verificar. Al repetir el escenario en v338, la solicitud sin vínculo siguió activa al intentar pausarla.
- `node tests/sync-v339.cjs` simula el transporte y la sesión dentro de una copia temporal. Verifica espera agotada, rechazo de otra institución y otro paciente, una consulta compartida, reintento, envío sin confirmación, confirmación posterior y cambio de usuario.
- `node tests/sql-v339.cjs` compara los resultados de las cuatro funciones en PostgreSQL local con 84 entradas sintéticas antes, después y tras revertir. En una ejecución con doce listas diarias repetidas, después de calentar la consulta, se midieron 44, 44 y 41 ms antes y 12, 11 y 11 ms después. Esta medición se limita a la transformación en memoria. No mide una conexión móvil, tiempos de bloqueo de escrituras ni disponibilidad de Supabase.

## Publicación y reversión

1. Confirmar que las funciones existentes y permisos corresponden a la base esperada. Aplicar una sola vez la [migración de lectura](../supabase/migrations/20261226000742_hospitalito_v339_sync.sql) en una transacción. Conservar el propietario y los permisos restringidos. No se actualizan filas ni se alteran credenciales.
2. Publicar juntos ambos HTML, version.json y service-worker.js. Verificar que la portada coincida byte por byte con el HTML probado. Evitar actualizar la pestaña con cambios pendientes.
3. Si hace falta revertir, restaurar el frontend, el manifiesto y el service worker de la revisión base. Para revertir solo las funciones ejecutar [rollback.sql](rollback.sql) dentro de una transacción si siguen en la revisión v339. Comprobar de nuevo los permisos. No borrar el almacenamiento de los equipos con envíos pendientes.

## Límites

Un error por tiempo de espera no permite deducir si se confirmó una acción previa. Evitar repetir una indicación hasta conciliar el estado de Nutrición y Prescripciones en una sesión sincronizada. Utilizar el circuito de contingencia de la institución si no se puede verificar. El ensayo no confirma el recorrido de guardado real entre dos equipos ni corrige automáticamente vínculos faltantes en registros anteriores. Validar en un entorno aislado con cuentas de prueba, dos puestos y carga representativa, y controlar por separado errores de lectura y de escritura.
