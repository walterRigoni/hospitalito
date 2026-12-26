# Hospitalito v344

Base de publicación v343, commit 0298a26e3e5a6be92ac0467da1179e9510c7d59e. El generador comprueba el archivo de partida. Ejecutar desde la raíz con Python 3 `python v344/build.py` y comparar index.html con Hospitalito_v344.html.

## Acceso y continuidad

- Entrar es el único inicio. Para un alta de personal pendiente, usar usuario y CUIL, confirmar el código privado de alta entregado por la institución y crear contraseña personal. El CUIL por sí solo no habilita datos. Administración está disponible en Registrarme y requiere vinculación para obtener permisos.
- En el mismo navegador y perfil se recupera el acceso después de cerrar la app. El portal y la plataforma se restauran. Una cuenta profesional que cerró en el espacio particular vuelve al selector. Cada sede vuelve a validar su membresía. El cierre explícito elimina el acceso local e intenta revocar en servidor. Si el equipo está sin conexión la revocación remota no se puede garantizar. Evitar sesiones compartidas y usar Salir antes de abandonar el puesto.
- La ventana renovable de las cuentas personales y del comprobante de ADMIN es de 30 días. Una sesión anterior a la actualización debe continuar vigente al abrir. Las visitas de ADMIN siguen siendo de 15 min, con comprobante separado ligado al equipo cuando se vincula. En PC se conserva el bloqueo por inactividad. El ingreso correcto reinicia el contador. Revocación, cambio de vínculo, vencimiento o eliminación del almacenamiento pueden exigir identificación. Recuperar no guarda contraseñas. Ante error de red usar Reintentar.
- Jornada se cierra con × sin salir ni guardar. El login hereda modo y color de la última cuenta. Foto de cuenta abre perfil. Menú de cuenta contiene los accesos y la salida.
- ADMIN vinculado tiene perfil de sede, miembros, chat y comunicados. El perfil se separa por institución. Institución muestra logo y datos, con edición explícita para ADMIN. El alta asistida de cliente no exige foto del DNI. El titular puede aportarla desde su perfil del portal.

## Pruebas y operación

Con Node 24, Playwright, Chromium y @electric-sql/pglite 0.3.15 disponibles, ejecutar `node probar-v344.cjs` y `HC306_BROWSER=1 node tests/workflow-v306.cjs`. Las pruebas usan personas y sedes ficticias, respuestas de red simuladas y SQL aislado. Incluyen reapertura, error de conexión, salida, revocación, separación A/B, rotación, código de un uso, alta asistida, vista móvil, jornada, chat y reversión de SQL. No equivalen a validar dispositivos físicos, mensajería entre dos puestos reales ni uso clínico.

Orden de despliegue

1. Conservar v343 y las funciones anteriores. Aplicar una sola vez la migración hospitalito_v344_workspace, copia de workspace.sql. Verificar RLS, acceso exclusivo de service_role y funciones.
2. Actualizar hospitalito-auth, hospitalito-portal y hospitalito-setup conservando sus módulos auxiliares, validación interna y secretos. Publicar HTML, service-worker.js y version.json juntos.
3. Verificar versión, contenido del sitio y funciones activas. En entorno de prueba usar una cuenta de cada tipo, cerrar y abrir, confirmar identidad, probar revocar desde otro equipo y verificar aislamiento de sedes en perfiles y mensajes. Comprobar cámara, DNI opcional y notificaciones con recursos sintéticos.

Reversión

Restaurar los archivos v343 por un commit inverso y las tres funciones previas desde esa revisión. Tras retirar clientes v344, aplicar v344/rollback.sql. La reversión retira las funciones nuevas y comprobantes, conserva perfiles privados y comunicaciones. Antes de reintentar la migración conciliar la tabla de perfiles conservada. No se eliminan usuarios ni se revierten sesiones ya extendidas.
