# Hospitalito v343 · 26 de diciembre de 2026

Base de publicación en GitHub 5666b2b0ce5797ac317b2c1a9b28f5cc054f5774. El constructor comprueba el identificador de la portada de v342 antes de generar index.html y Hospitalito_v343.html.

## Accesos

- ADMIN utiliza la visita del servidor y el vínculo vigente del equipo. Solo puede abrir Usuarios e Institución. En Configuración → Seguridad y privacidad puede iniciar el cambio de clave o desvincular. Guardar el membrete sigue exigiendo confirmar la clave.
- El administrador personal ve la ficha institucional en lectura y el directorio con altas de clientes. Los clientes tienen una asociación de portal pendiente de verificación y ningún permiso de personal. El directorio incluye los clientes pendientes y verificados de la institución.
- Nuevo profesional busca coincidencias exactas. Solo devuelve datos identificatorios y profesionales para confirmar el alta. Para las cuentas existentes, el rol clínico debe coincidir con la profesión de la cuenta. Verificar identidad y habilitación profesional antes de otorgar acceso. El alta administrativa no acredita una matrícula.
- Para una cuenta creada por ADMIN entregar el código por un canal privado tras verificar al destinatario. El titular debe elegir Activar cuenta nueva, escribir el usuario, el CUIL y el código de un uso, y fijar una contraseña personal. El código dura 24 horas. Si se pierde, Nuevo código invalida el anterior. Nunca usar el CUIL como único secreto.
- Hospitalito → Profesionales abre el registro con correo, matrícula y firma. Las cuentas personales cambian el nombre de acceso y contraseña en Seguridad. El identificador interno se conserva.
- La actividad renueva las autorizaciones vigentes. Se mantiene el bloqueo de escritorio y se respeta la revocación. Una falla de transporte durante la selección institucional permite volver a verificar. Ninguna respuesta tardía debe cerrar la cuenta que la reemplazó.

## Prueba y entrega

Con Python 3, Node 24, Playwright, Chromium y @electric-sql/pglite, ejecutar `python v343/build.py`, `node probar-v343.cjs` y `node tests/workflow-v306.cjs`. Definir BROWSER_EXECUTABLE para usar un Chromium ya instalado. Las pruebas utilizan datos sintéticos y servicios simulados. El ensayo de SQL usa PostgreSQL local en PGlite. No mide disponibilidad productiva ni reemplaza una aceptación con dispositivos reales.

Aplicar una vez la migración 20261226164957_hospitalito_v343_access.sql. Verificar permisos de ejecución exclusivos del servidor y RLS en la nueva tabla. Publicar las funciones hospitalito-auth, hospitalito-portal, hospitalito-sync y hospitalito-setup con sus dependencias y su verificación interna de credenciales. Publicar los HTML, version.json y service-worker.js juntos. Verificar la portada publicada y refrescar los equipos con pestañas antiguas.

Para revertir, restaurar los cuatro servicios y los archivos web del commit base y luego ejecutar v343/rollback.sql. Conservar los expedientes de alta, vínculos, credenciales modificadas y auditoría. La versión anterior no activa cuentas pendientes. Reaplicar solo la función y sus permisos de access.sql para reanudar con la tabla conservada. No restaurar una copia antigua de la base sobre operaciones posteriores.
