# Hospitalito v352 · 29/12/2026

En Cuenta → Configuración → Miembros, usá la cámara del chat individual para una llamada privada o el ícono de grupo junto a Conversaciones para invitar a varios profesionales. La sala grupal sigue abierta a la institución. Solo quienes fueron invitados reciben el timbre. ADMIN vinculado conserva llamadas individuales. Al compartir, verificá la pestaña elegida y los participantes antes de mostrar información. El navegador puede impedir compartir en algunos equipos.

La alerta funciona mientras la sesión institucional esté activa y la página pueda ejecutarse. El timbre usa audio local y la vibración depende del equipo. Si el navegador bloquea el sonido, tocá Activar timbre. No incluye avisos push con la aplicación cerrada ni se garantiza la recepción con el equipo suspendido. El relevo de conexiones depende de la configuración TURN disponible. No se modificó Supabase.

Se eliminó el acceso directo del encabezado de los espacios profesionales y Traslados. Personalización continúa en Configuración.

## Verificación

Ejecutar python3 v352/build.py desde la raíz y comparar index.html con Hospitalito_v352.html. Con Node 24, Playwright y Chromium, ejecutar node tests/calls-v352.cjs, node tests/phone-v345.cjs y node tests/settings-v352.cjs. Con @electric-sql/pglite 0.3.15, ejecutar node tests/setup-v347.cjs para las reglas de señalización individual. Las pruebas WebRTC usan navegadores aislados, medios sintéticos y un servidor simulado. La prueba de compartir reemplaza el selector del sistema por un flujo sintético. Faltan equipos físicos en redes distintas, en particular wifi y telefonía móvil con NAT.

## Publicación y reversión

Publicar index.html, version.json y service-worker.js juntos. Base v351 en 21f2c3a1264f22ad32d4a3500ecc1b7d70a9d65a. Para revertir, recuperar esos tres archivos del commit base y publicar con un número de versión y caché nuevos. No hay migración.
