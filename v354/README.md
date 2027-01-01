# Hospitalito v354 · Piloto de conexión local

1 de enero de 2027. Se conserva el funcionamiento en la nube de la v353. Esta versión prueba la vinculación y el envío de señales técnicas desde un equipo de la institución. No permite atender sin Internet ni copiar datos clínicos. No instalar en el sistema asistencial ni conectar a su base de datos.

## Guía para ADMIN

Una vez que Sistemas haya habilitado el equipo de ensayo, seguí estos pasos.

1. En ese equipo, abrí **Vincular** con doble clic. Dejá la ventana abierta. Mostrará el identificador de la institución y un código de 12 caracteres que dura 10 minutos.
2. Desde tu PC o celular, ingresá como ADMIN vinculado a esa institución y abrí **Institución → Servidor local**. Comprobá que sea tu sede. Escribí el código y pulsá **Vincular servidor**. Si solo ves la explicación de preparación, la sede todavía no tiene habilitado el piloto.
3. Esperá la primera señal. El panel consulta el resultado una vez a los 15 segundos. Si todavía está pendiente, pulsá **Consultar estado**. La fecha y hora corresponden al último diagnóstico recibido. Consultá de nuevo para ver el estado más reciente.
4. Si cerrás el conector, abrí **Iniciar** con doble clic para continuar con la misma vinculación. Usá una sola instancia a la vez. Si hubo un corte, consultá el estado antes de repetir un paso.
5. Para revocar, elegí **Desvincular servidor** y confirmá. Tu equipo sigue vinculado a ADMIN. Para enlazar el servidor otra vez, necesitás un código nuevo.

El nombre de la institución y el control de acceso provienen de la cuenta ya vinculada. Un administrativo personal no puede modificar el servidor. La confirmación acredita que el conector se comunicó con el servicio de ensayo, no que la base clínica local esté funcionando.

## Preparación única por Sistemas

Usar dos instituciones ficticias en un proyecto de ensayo. La aplicación de producción queda con la configuración actual. El alta del servidor requiere preparación de Sistemas y del responsable de la nube.

- En una máquina o VM de ensayo, instalar Node.js 24. Usar una cuenta restringida y almacenamiento cifrado. Colocar el conector en una carpeta privada, fuera de la web, las carpetas compartidas y Drive. Permitir solo salida HTTPS al proyecto de ensayo. No se necesita abrir un puerto entrante. El equipo debe permanecer encendido durante el piloto.
- Copiar sede.env.ejemplo como sede.env. Indicar en HC354_SITE el identificador exacto de la institución en hc_auth_institutions, en HC354_ORIGIN el origen HTTPS del proyecto de ensayo sin rutas y en HC354_KEY su clave publicable. Nunca usar una clave de servicio. Elegir en HC354_DIR una carpeta privada persistente exclusiva de esa sede, con permisos de lectura y escritura solo para la cuenta del conector.
- Desde la carpeta del conector ejecutar `node --env-file=sede.env servidor.mjs preparar`. Se genera una identidad aleatoria en SQLite. Entregar al responsable de la nube únicamente la salida JSON con el identificador y la huella. No copiar el archivo SQLite, que contiene la identidad privada del equipo. Evitar clonarlo a otros equipos.
- En el proyecto aislado, con el esquema v353 y el gestor de ADMIN v344 o posterior, respaldar la función y la base. Aplicar v354/bridge.sql una vez y desplegar la versión incluida de hospitalito-setup conservando sus controles actuales. Configurar HC354_SITES como objeto JSON de identificadores y huellas obtenidas con preparar. Por ejemplo, combinar las entradas de las dos sedes en un único objeto. Si no se define, el piloto permanece apagado. Al cambiar de equipo, revocar el vínculo antes de cambiar la huella. La rotación de la clave institucional o la desactivación de la institución revoca el enlace.
- Usar una compilación de ensayo configurada para ese proyecto. El HTML público sigue apuntando a la nube existente. No usar las credenciales del entorno real en el ensayo. El ejemplo local automatizado que sigue no necesita conexión a ningún proyecto.
- En Linux o macOS, ejecutar `node --env-file=sede.env servidor.mjs vincular` desde una terminal privada. Para reanudar usar `node --env-file=sede.env servidor.mjs iniciar`. En Windows se incluyen los dos accesos .cmd. El doble clic requiere que Sistemas haya completado la configuración. No se instala un servicio de arranque automático.

## Qué se prueba

El conector conserva un número pendiente antes de enviarlo. Si se pierde la respuesta, reenvía el mismo número incluso tras reiniciar. El receptor confirma una sola vez cada incremento y una repetición no actualiza el horario de la última señal. El flujo usa una solicitud a la vez, espera progresiva y un máximo de una señal ordinaria cada 90 segundos por servidor. Mientras se espera la primera vinculación, consulta cada 12 segundos. El estado queda desactualizado tras 3 minutos sin señal nueva. El panel solo consulta al abrirlo con el piloto autorizado, al pedir una acción o para comprobar la primera señal. No hay consultas de este piloto en las pantallas clínicas.

## Validación y reversión

Desde la raíz, con Node 24, PGlite 0.3.15, Playwright y Chromium, ejecutar `python3 v354/build.py` y `node tests/bridge-v354.cjs`. Para el conjunto de regresión existe `node probar-v354.cjs`. La prueba usa una base PostgreSQL local de PGlite, SQLite, un adaptador simulado de Supabase y el código del manejador. Simula el transporte sin conexiones externas, con dos instituciones habilitadas y una excluida. Cubre aislamiento, denegación de roles públicos, caducidad, reuso, sesión mezclada, desconexión, respuesta perdida, 25 envíos simultáneos, revocación y reversión. Se comprueba la interfaz en 390 y 1280 píxeles. Faltan pruebas físicas en Windows, en redes de la institución y con Supabase de ensayo.

Para retirar el piloto, desvincular desde ADMIN, detener el proceso, deshabilitar HC354_SITES y restaurar la función previa. Tras resguardar la configuración, aplicar v354/rollback.sql para retirar solo las tablas y funciones de prueba. Para revertir el cliente, recuperar index.html, version.json y service-worker.js de e5296f205f1153ab023bf01f88e989bd49b219c6 y publicar con un número de versión y caché superior.

## Antes de la atención sin Internet

Se requiere implementar el inicio de sesión local, almacenamiento clínico local, autorización individual, sincronización incremental cifrada, conflictos y conciliación por módulo, respaldos independientes, restauración y contingencia ante caída del servidor local. Nunca alternar automáticamente entre dos bases clínicas con escrituras independientes. Probar con varios puestos, cortar Internet y la red interna por separado, medir respuesta y validar con Sistemas y los responsables asistenciales. Ver v353/Sanatorio.md.
