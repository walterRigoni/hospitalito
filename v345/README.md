# Hospitalito v345

Base de desarrollo y restauración en GitHub — b55e9a03bc3438d31d9386da879fa0ca8107065a (v344).

## Qué cambia

- Miembros y chats institucionales comparten buscador, panel de conversación, burbujas, fecha, respuesta citada, copiar, emojis, filtro de mensajes y borradores temporales por conversación. En PC, Enter envía y Mayús + Enter agrega una línea. En teléfono se envía con el botón. La tilde indica aceptación del servidor. Las imágenes siguen disponibles entre cuentas personales compatibles, hasta 120 KB. Las conversaciones de ADMIN usan texto.
- En los chats privados de la institución, el teléfono inicia audio y la cámara inicia video. El receptor elige atender o rechazar. La llamada puede minimizarse. La sala grupal del personal se identifica como abierta a la institución. ADMIN vinculado llama de a uno. Los contactos externos no tienen llamadas institucionales.
- Para recibir llamadas hay que tener la app en primer plano, con sesión válida, micrófono y cámara disponibles cuando corresponda. No hay avisos push con la app cerrada. La conexión usa WebRTC y aprovecha el relevo existente cuando está configurado. En redes restrictivas podría no conectarse. La función no graba la llamada.
- Nuevo cliente se abre en una ventana adaptable, con DNI sin foto, verificación de correo y autorización del titular. El administrador personal entra con sus credenciales individuales. El vínculo institucional sigue a cargo de ADMIN. Con más de una sede se puede cambiar lugar de atención desde Cuenta y Configuración.

## Validación y operación

Desde la raíz, generar con python v345/build.py. Comprobar que index.html y Hospitalito_v345.html sean idénticos. Para probar, usar Node 24 con Playwright, Chromium y @electric-sql/pglite 0.3.15. Ejecutar node probar-v345.cjs y HC306_BROWSER=1 node tests/workflow-v306.cjs. El navegador se puede indicar mediante BROWSER_EXECUTABLE. El test phone-v345 conecta dos contextos del mismo navegador por la interfaz local con dispositivos simulados y respuestas HTTP de prueba. setup-v345 ejecuta la función con PostgreSQL aislado y comprueba permisos, sede, receptor, caducidad y reversión. No prueba redes físicas ni TURN de producción.

Aplicar una sola vez la migración hospitalito_v345_phone (copia de phone.sql), actualizar hospitalito-setup conservando la verificación propia y publicar el HTML, service-worker.js y version.json juntos. Verificar RLS y ejecución reservada a service_role. Las ofertas y respuestas de conexión caducan y se eliminan al colgar o con la limpieza de invitaciones posteriores. No guardar descripciones de sesión en logs. Probar en dos equipos de ensayo, con cuentas de prueba en una misma sede, luego verificar rechazo desde una sede distinta.

Para volver, revertir el commit de la versión y restaurar hospitalito-setup desde la base v344. Aplicar v345/rollback.sql cuando no haya llamadas activas. Solo se quitan la función de llamadas privadas y su tabla de señalización. No se elimina el historial de mensajes.
