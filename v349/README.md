# Hospitalito v349 · 28/12/2026

Se restauró el menú de cuenta a partir de la v348 publicada en 9db9754264975104b2b758ee7b384f0a1cab1eee. El cambio se limita a la interfaz y sus pruebas.

- Al pasar el mouse por el nombre o el avatar aparece el menú. Se puede mover el puntero al desplegable. El clic directo sobre la foto con mouse en escritorio conserva el acceso al perfil.
- Un toque en la foto abre el menú. Un segundo toque o tocar afuera lo cierra. Para abrir el perfil se elige Perfil.
- En equipos híbridos se reconoce el uso del mouse aunque el navegador anuncie que la pantalla es táctil. Al cerrar un panel con el cursor quieto sobre la cuenta se evita reabrir el desplegable.
- Se mantienen los accesos de cada rol y los controles de teclado. No se modificaron los datos, el servidor ni los permisos.

## Comprobación

Con Chromium y Playwright se probaron cuentas ficticias y peticiones interceptadas. Los recorridos usan el mouse y eventos táctiles del navegador en vez de llamar directamente a la función interna del menú. Se incluyeron administración, profesionales, portal, orientación horizontal y un equipo híbrido emulado. Falta verificar los dispositivos físicos.

    python3 v349/build.py
    node tests/account-alerts-v349.cjs
    node tests/hybrid-v349.cjs
    node tests/usability-v310.cjs
    node probar-v349.cjs

Entorno de referencia con Node 24, Python 3, @electric-sql/pglite 0.3.15 y Playwright. BROWSER_EXECUTABLE permite seleccionar Chromium. Para volver a la versión anterior, restaurar index.html, service-worker.js y version.json juntos desde el commit de origen.
