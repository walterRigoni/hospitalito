# Hospitalito v353 · 31/12/2026

Base v352 en 15798fe7e87a044bcc63ebb0bb665235b638d3cc. El archivo publicado incluye el cliente. La optimización adicional de hospitalito-auth está en el repositorio para validación y despliegue por separado. No requiere migración ni cambios de credenciales. No se implementó aún la arquitectura híbrida.

## Qué consume menos

- Los directorios se consultan al abrir Miembros o invitar a una llamada. En la sala de invitaciones abierta, la actualización automática del directorio se espacia a 30 segundos después de una lectura correcta. Abrir la sala fuerza la lectura. Se mantiene el control frecuente de llamadas entrantes.
- Se agrupan eventos simultáneos de actualización del contador de avisos durante 800 ms tras una respuesta correcta. Abrir la bandeja o marcar como leído conserva la actualización explícita. No cambian alarmas, guardados, confirmaciones ni intervalos de sincronización clínica.
- Un mensaje directo entre profesionales se envía una vez y, tras la confirmación, se lee una sola vez la conversación. Aún se descarga el historial del chat abierto en cada actualización. Próximo paso propuesto, traer solo cambios y cargar adjuntos bajo demanda con autorización por participante.
- El navegador puede revalidar la interfaz pública usando su caché HTTP. Las APIs y los datos de pacientes quedan fuera del almacenamiento del trabajador de servicio. Poder cargar la interfaz sin conexión no habilita la atención local.
- Cambio propuesto en hospitalito-auth, separado del cliente. Para comprobar permisos, una consulta pequeña evita leer dos veces el perfil completo. Para armar la lista de contactos, la primera consulta de miembros trae solo la identificación y el estado del usuario asociado. La segunda sigue trayendo el perfil de los contactos. Mantiene las respuestas de la API.

## Evidencia reproducible

Con Node 24, Playwright, Chromium y PGlite 0.3.15, desde la raíz del proyecto, ejecutar python3 v353/build.py y node probar-v353.cjs. El archivo HTML v352 de entrada se verifica antes de construir.

| Prueba | v352 | v353 |
|---|---:|---:|
| tests/egress-v353.cjs · directorios en Personalización | 6 | 0 |
| JSON de esos directorios sin comprimir | 1.986.012 bytes | 0 bytes |
| Lecturas del hilo tras enviar un mensaje | 2 | 1 |
| Clic a mensaje visible en el DOM, mediana de tres pruebas | 827 ms | 327 ms |
| tests/authority-v353.cjs · lecturas del usuario para permisos en getNotifications | 2 | 1 |
| JSON de esos registros de usuario simulados | 49.446 bytes | 85 bytes |

Chromium de escritorio en vista de 390 px, 20 perfiles ficticios con cadena de foto de 16 KiB. Se ejecutaron cuatro ciclos del temporizador de colaboración y un evento de foco en cada versión. No se midió tiempo real de inactividad. Se agregaron 100 ms por solicitud de mensaje o aviso. Los tiempos incluyen la espera del selector de Playwright. Corridas en ms de v352 y v353, respectivamente, 817/327, 853/318 y 827/327. Se verificaron también envío de imagen, directorio bajo demanda y consulta de llamadas.

La prueba del servidor ejecuta el manejador con una base simulada y proyección de columnas. Foto de 16 KiB y firma de 8 KiB. Para comparar, extraer supabase/functions/hospitalito-auth/index.ts del commit base y pasar su ruta como argumento a node tests/authority-v353.cjs. Se comprueban permisos de A y B, cuenta cliente, usuario ausente o inactivo, sesión vencida y fallo de consulta. tests/revalidate-v353.cjs usa un servidor HTTP local y el trabajador real para verificar 304, 200 al cambiar la versión y recuperación de la interfaz en caché.

Son mediciones de componentes específicos, sin facturación real, compresión de red ni carga clínica. No permiten extrapolar porcentajes de ahorro mensual, garantizar el funcionamiento de la plataforma o confirmar que se restableció el acceso.

## Publicación y vuelta atrás

Publicar juntos index.html, version.json y service-worker.js. Para revertir, recuperar esos tres archivos de la base y emitir una versión de caché y manifiesto superior. Ningún cambio de esquema.

La versión 15 de hospitalito-auth se cotejó con el código de la base. Para aplicar el cambio, verificar otra vez ambas fuentes, respaldar la versión vigente y desplegar primero en un proyecto de ensayo con la misma configuración de autenticación. Verificar login, sesión revocada, permisos entre instituciones, bandeja, alta de contactos y mensajería con cuentas sintéticas. Solo entonces desplegar la misma función con email323.ts conservando los controles de acceso. Volver a las fuentes respaldadas si se alteran los permisos, las respuestas o aumenta la tasa de errores. No hacer pruebas con datos asistenciales.

Durante el piloto, medir por separado tráfico de base de datos y funciones por puesto y hora, percentiles de ingreso, apertura y guardado confirmado, errores y cola pendiente. Comparar períodos equivalentes. Revisar los consumos antes de sumar puestos y de elegir un plan.
