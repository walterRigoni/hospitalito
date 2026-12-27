# Hospitalito v346 · Informe de prueba

**Dictamen de desarrollo. Mantener el uso en piloto con datos ficticios.** No hay evidencia suficiente para depender de Hospitalito en una urgencia. La simulación fue local y no accedió a historias reales.

## Qué cambia

- Configuración → Reportar un error envía un texto y categoría a Hospitalito. Solo la plataforma revisa pendientes o resueltos en Clientes y servicios → Reportes de errores. Se registra el usuario y la hora del servidor. Evitar toda información clínica o identificatoria de pacientes. No se adjuntan pantallas, historias ni credenciales. Los envíos se confirman tras recibir respuesta, con identificador para evitar duplicados al reintentar.
- Configuración → Notificaciones reúne sonido, vibración y prueba de alarma para Enfermería. Se puede ocultar el aviso amarillo repetido. Se mantienen el indicador de sincronización y los errores de actualización de historias. Una alerta pendiente requiere verificar el dato antes de usarlo.
- Las solicitudes de Laboratorio, Microbiología e Imágenes usan el renglón completo, con rojo para urgentes, verde para programadas y aviso al vencer el horario. Se reforzaron las alarmas, se reservó espacio para la campana y se corrigieron contrastes, selectores de fecha y botones de archivo. El navegador controla los diálogos nativos.
- Evolución tiene Guardar después de los adjuntos en ambos modos y un desplegable animado para evoluciones previas. Las pestañas administrativas admiten deslizamiento horizontal en celular.
- Hospitalito → Profesionales o Pacientes y tutores → Nuevo profesional o Nuevo cliente → Usuario de prueba. Completá el usuario, la contraseña y, para profesionales, el rol. El ingreso se realiza como prueba/usuario. El correo opcional no recibe verificación. El nombre omitido toma el usuario. El DNI admite números, incluso 0, y se genera si falta. Se controlan duplicados al crear y se normalizan ceros iniciales. Hay límites técnicos de tamaño, incluido un máximo de 1024 dígitos para el DNI.
- Las cuentas de prueba tienen una agenda compartida separada para solicitar y confirmar turnos y un formulario de soporte. No ingresan al portal clínico completo, no tienen permisos institucionales y no crean usuarios en el directorio real. Solo usar datos ficticios. Las cuentas ordinarias conservan sus controles.

## Tres tipos de hallazgos

| Área | Hallazgo y corrección | Comprobación |
|---|---|---|
| Visual | En Prescripciones el aviso manual tenía color fijo claro. La campana estaba posicionada encima del contenido. | Reglas de tema, separación del icono, vistas de 320, 390 y 1280 px. |
| Cálculo | El IMC aceptaba 60a como 60 kg y calculaba 242214,5 para 70 kg con 1,70 en el campo de centímetros. | Validación de entradas de Ingreso y Prescripciones. Se rechazan unidades ambiguas y entradas incompletas no numéricas. No se convierten metros automáticamente. Las medidas ausentes son opcionales en Ingreso. No se modificaron registros históricos. |
| Funcionamiento | Sin paciente seleccionado, Imágenes ofrecía 20 pestañas, varias volvían a Imágenes. La botonera administrativa no permitía desplazarse en vertical. | Se ofrecen las tres vistas disponibles sin paciente y se comprobó el gesto horizontal en Chromium táctil. |

## Ensayo aislado

- Dos instituciones sintéticas, una con clave asignada y otra generada. Dos administradores semilla vinculados. Se probaron también vínculos equivocados, revocación, cambio de clave, desconexión, recuperación y separación entre instituciones.
- 52 cuentas de personal. Dos por cada uno de los 13 roles en cada sede. Se hicieron 34 altas administrativas con activación y 18 registros profesionales con acceso posterior. El correo y la imagen de firma se simularon. Se autenticaron y se validaron institución y rol.
- Se enviaron dos comunicados sobre un corte eléctrico ficticio y se comprobó su lectura en las 52 cuentas. Hubo seis tandas de 52 mensajes directos, 260 entre miembros y 52 hacia ADMIN. Se comprobaron rechazos entre instituciones. En esa ejecución, p50, p95 y p99 locales de envío fueron 62, 145 y 166 ms. Miden funciones TypeScript y un adaptador local a PostgreSQL en memoria, sin red ni servicio alojado. No son tiempos de producción.
- En la agenda de ensayo, 12 clientes y cuatro profesionales adicionales. Se confirmaron 12 turnos y se rechazaron 12 colisiones y 12 intentos de confirmación por otro profesional. Hubo cuatro reportes de las instituciones y una prueba de envío duplicado, cierre y permisos.
- Se recorrieron 268 aperturas de pestañas visibles entre 10 roles y dos anchos. Bioquímica abre directamente su cola. No hubo excepciones del navegador en la última pasada. El recorrido verifica apertura y ancho del documento. No comprueba cada operación ni todos los elementos interiores. Hubo 73 comprobaciones numéricas válidas, 30 de IMC, 25 de PaO₂/FiO₂ con FiO₂ expresada en porcentaje y 18 de conversión y retorno de caudal de infusión. También se comprobaron cinco entradas inválidas. Los límites numéricos de entrada son controles técnicos y requieren revisión clínica por población.
- Pasaron 52 pruebas de regresión locales, el flujo clínico adicional en Chromium, el recorrido del portal en tres anchos y 41 controles de cámara simulada. Se actualizaron pruebas antiguas que buscaban el número de versión en un elemento retirado, el menú de cuenta anterior, el DNI sin rotar y una reserva sin condiciones de cancelación. Los dobles de prueba interceptan red, verificación por correo y dispositivos. No se hicieron cobros ni se enviaron comunicaciones reales.
- El ensayo no certifica todas las funciones. Faltan una prueba multisede sobre staging remoto con latencia y pérdida de conexión, equipos físicos, bloqueo y restauración de datos, correo y autenticación reales de prueba, monitoreo y alertas, trazabilidad individual, validación de dosis y escalas por profesionales y aceptación de cada servicio. Las pruebas de la otra cuenta no están incluidas. Si la información queda pendiente, aplicar el circuito de contingencia de la institución y conciliar antes de volver al sistema.

## Reproducción y reversión

Base de GitHub ba03073601c362e42ae407403e1c5b857e30f5a7. Reconstruir desde la raíz con Python 3 y python v346/build.py. Usar Node 24, Playwright con Chromium y @electric-sql/pglite 0.3.15. BROWSER_EXECUTABLE puede señalar un Chromium local.

    node probar-v346.cjs
    HC346_SIMULATION=1 node tests/setup-v346.cjs
    node tests/rounds-v346.cjs
    HC306_BROWSER=1 node tests/workflow-v306.cjs
    node tests/usability-v310.cjs
    node tests/portal-camera.cjs

Publicar en orden la migración 20261227030626_hospitalito_v346_support.sql una sola vez, la función hospitalito-setup y los archivos estáticos. La función verifica las credenciales de la aplicación y las sesiones en el servidor. Las tablas nuevas son privadas con RLS. La función SQL solo admite llamadas de service_role.

Para revertir, restaurar los archivos web de v345 y su función hospitalito-setup v5 desde la base indicada. Ejecutar v346/rollback.sql para retirar el acceso al servicio nuevo. Los reportes y datos sintéticos quedan preservados en tablas privadas. No volver a crear las tablas existentes al reactivar. Revisar retención y eliminación de pruebas y reportes antes de adoptar en una institución.
