# Hospitalito v358 · Puestos de prueba de una institución

**Uso exclusivo con datos inventados. La habilitación asistencial sigue pendiente.** No cargues identificadores reales, informes, fotografías ni contraseñas de personal. La web habitual de Hospitalito conserva su backend. Este paquete usa los formularios de v357 dentro del entorno de ensayo v358. No cambia la web publicada. Abrí el ensayo con el iniciador, no con doble clic en index.html. Los dos procesos del paquete comparten una sede ficticia y usan bases SQLite independientes. No hay intercambio entre instituciones. La réplica de ensayo no se conecta al Supabase de la web ni importa pacientes del sanatorio.

## Primer recorrido para Administración

1. Usá una computadora de ensayo en una red aislada, con Node.js 24 actualizado y zona horaria de Argentina. Descomprimí Ensayo_Hospitalito_v358.zip por completo. Conservá index.html junto a la carpeta v358. Abrí **v358 → Iniciar.cmd** en Windows o ejecutá `node v358/ensayo.mjs ambos` en una terminal privada.
2. Elegí un nombre de fantasía. Conservá las claves aleatorias en privado. Se imprimen en la primera ejecución. La consola debe quedar abierta. Las dos direcciones predeterminadas se limitan a esa computadora.
3. Abrí [la sede](http://127.0.0.1:7366) con **admin1**. Seleccioná una cama libre en UTI, UCO o UCE. Marcá **medico1**, **enfermero1** y los demás integrantes necesarios. Pulsá **Internar**. La opción Paciente nuevo crea una historia de prueba y su primera internación. Administración ve camas, equipos y eventos, sin textos clínicos.
4. En otro perfil del navegador usá **medico1** en la sede. En un tercero abrí [la réplica](http://127.0.0.1:7367). Seleccioná la internación. **Guardar dentro del formulario prepara un borrador en memoria. Hay que confirmar arriba con Guardar en sede o Proponer cambio.** Un borrador se pierde al cerrar. Una propuesta remota permanece pendiente hasta que la sede la evalúa.
5. En Administración simulá un corte de Internet. Probá un registro ficticio local. Reconectá, comprobá el número de revisión y los pendientes en ambos lados. Una diferencia entre versiones requiere revisión del autor. Una indicación pendiente o en conflicto no debe interpretarse como aplicada.
6. Probá traslado, cambio de equipo y alta. Confirmá que una edición anterior no reemplace la versión nueva y que el profesional removido pierda el acceso al recibir el cambio. La suspensión se aplica a todas las asignaciones del usuario. En este ensayo no hay reactivación desde la interfaz. Las internaciones cerradas quedan sólo para consulta del equipo asignado.
7. Finalizá los borradores, verificá conflictos y colas, cerrá las cuentas y detené con Ctrl+C. Volvé a iniciar en la misma carpeta. No compartas privado358, historiales de consola, configuraciones, claves ni copias. Para otro ensayo independiente elegí una carpeta HC358_DIR distinta y puertos libres.

## Reingreso y consulta de episodios anteriores

1. Desde la sede, en Administración, elegí la internación y pulsá **Dar de alta**. Para volver a internar a esa persona, seleccioná su última internación cerrada y pulsá **Reingresar paciente**. Si seleccionaste un episodio anterior, el botón te lleva al último.
2. Verificá el número de HC, ingresá los dígitos posteriores a QA-, elegí una cama libre y seleccioná el equipo nuevo. Confirmá el reingreso. El sistema conserva la HC y crea otro número de internación. Cada historia admite una sola internación abierta. La opción Paciente nuevo siempre crea otra identidad, aunque represente a la misma persona. El ensayo no busca coincidencias por documento.
3. Desde el puesto clínico abrí **Internaciones con acceso** para consultar las que te correspondan. La internación cerrada se abre en lectura. No se trasladan órdenes, administraciones, adjuntos, diagnósticos ni permisos. Para ver dos episodios tenés que pertenecer al equipo de ambos. Una propuesta remota del episodio anterior que llegue después del alta queda sin aplicar.

Los códigos QA son locales al par de servidores. No los uses para combinar instituciones. Al iniciar la versión 358 se crea un entorno nuevo. Mantené los archivos 357 por separado.

## Trabajo para Sistemas

Para dos equipos distintos usá `node v358/ensayo.mjs preparar` en un entorno privado. Entregá por un canal protegido sólo local.json a la sede y sólo cloud.json a la réplica, en directorios privados indicados con HC358_DIR. Contienen material de autenticación. Una sede requiere su propio par. No pegues secretos en el navegador. El ensayo no incluye enrolamiento de servidores productivos.

En la réplica ejecutá `node v358/ensayo.mjs cloud`. En la sede usá `node v358/ensayo.mjs local`. Cada proceso usa HC358_ORIGIN con su origen HTTPS exacto sin barra al final, HC358_BIND con la interfaz privada, HC358_TLS_KEY y HC358_TLS_CERT con rutas a la clave y el certificado. Configurá HC358_LOCAL_PORT o HC358_CLOUD_PORT de acuerdo con el origen. En la sede fijá HC358_REMOTE al origen HTTPS de la réplica. Para una CA interna configurá NODE_EXTRA_CA_CERTS con su certificado público. Nunca desactives la validación TLS. Restringí la red a los puestos de ensayo. La sede inicia el enlace saliente. No expongas el servicio a Internet.

La sesión dura 30 minutos. Exigí relojes sincronizados y la misma zona horaria en ambos servidores y todos los puestos. Después del primer enlace se permiten cambios locales por un máximo de 8 horas desde la última confirmación. Una incoherencia de réplica bloquea los envíos. La nube deja de servir historias si el último enlace supera 65 segundos o llega un lote parcial. Una revocación local puede tardar en llegar a la réplica. Las propuestas de más de 15 minutos se rechazan al procesarlas. Los límites son parámetros de simulación pendientes de aceptación.

## Respaldo y recuperación

Desde la raíz del paquete, en un volumen de prueba privado y cifrado con soporte de enlaces físicos, usá rutas nuevas. Los siguientes comandos suponen carpetas privadas ya creadas. Repetí para cloud con sus propios archivos. Guardá además las configuraciones del par por separado en un gestor protegido. Una copia sin la clave o la configuración no alcanza.

```sh
node v358/vault.mjs keygen /claves/sede.key
node v358/vault.mjs save local /claves/sede.key /respaldo/local-001.hc358
node v358/vault.mjs restore local /claves/sede.key /respaldo/local-001.hc358 /pruebas/recuperada.sqlite
```

La clave de 32 bytes debe conservarse fuera de la base y de la carpeta del programa. La instantánea usa AES-256-GCM. El proceso usa archivos temporales sin cifrar en el volumen de destino y mantiene la copia en memoria. Para el ensayo usá bases pequeñas. La recuperación verifica autenticación, par, lado, integridad SQLite, secuencia, referencias y huellas de adjuntos. Nunca reemplaza un archivo. Descarta la marca de enlace para exigir una nueva sincronización. En una red de recuperación aislada, compará la secuencia contra la última confirmación independiente y conciliá todas las operaciones pendientes antes de cualquier promoción manual. Una copia auténtica puede estar desactualizada. No arranques una copia restaurada contra una sede activa.

El módulo vault.mjs exporta deposit y obtain para un cliente PostgreSQL de servidor. vault.sql prepara un depósito opcional vacío para staging con políticas de filas, sin publicar APIs. Un responsable de base debe crear una identidad PostgreSQL independiente por sede y lado, sin superusuario ni BYPASSRLS, otorgarle hc358_writer y asociar su nombre, UUID de par y lado en hc358_vault.bindings. Usá conexión cifrada verificada, sin credenciales en el cliente web. No uses una identidad común para distintos pares. Máximo de 64 MiB por sobre cifrado. Sólo se permite agregar y leer las copias de la propia asignación. El depósito PostgreSQL requiere transferencia explícita. La programación de archivos locales se describe abajo. La prueba se hizo en PostgreSQL embebido con PGlite. No se aplicó SQL remoto.

## Conciliación y copias verificadas

En un par detenido y sin envíos pendientes, con ambos archivos de configuración y bases de la misma sede reunidos en una carpeta aislada indicada por HC358_DIR, ejecutá desde la raíz del paquete

```sh
node v358/control.mjs comparar
```

Se reconstruyen las historias de cada lado a partir de sus decisiones en orden. Se cotejan identidad, episodios, contenido de formularios, adjuntos, equipos y usuarios. Se comparan la secuencia de decisiones y los totales de ambos lados. Una diferencia o una cola pendiente interrumpe la comprobación. El total «sin aplicar» cuenta decisiones históricas rechazadas, vencidas o en conflicto. Revisalas desde las cuentas autorizadas. Una conciliación satisfactoria no garantiza que se hayan resuelto. El control no valida la exactitud clínica ni examina la integridad del registro de accesos externo. No reemplaza ni fusiona bases.

Para una copia local verificada o para iniciar una cada 15 minutos, con la clave del apartado anterior y un directorio privado independiente, elegí uno de estos comandos

```sh
node v358/control.mjs copia local /claves/sede.key /respaldo
node v358/control.mjs programar local /claves/sede.key /respaldo 15
```

El segundo comando comienza inmediatamente y programa el siguiente intento al terminar cada ciclo. Repetí con cloud y su propia clave en la réplica. El proceso debe quedar abierto. No se instala como servicio. Los intervalos admitidos van de 1 a 1440 minutos. En Linux las claves y el directorio de destino deben ser privados, por ejemplo 600 y 700 respectivamente. En Windows restringí el acceso desde las propiedades de seguridad.

Se comprueba cada instantánea, se cifra, se recupera en un directorio temporal privado y se publica el archivo nuevo sólo después del control. Usá un volumen cifrado, con espacio suficiente para la base, el archivo y los temporales. No se hace limpieza de copias anteriores ni se las envía a otra máquina. Supervisá la consola, la fecha de la última copia correcta y el espacio libre. Un cierre brusco puede dejar temporales sensibles. La restauración operativa siempre exige comprobar la vigencia y conciliar las operaciones pendientes. No uses una carpeta del repositorio para datos o claves.

## Pruebas y reversión

En el paquete completo, con Node 24 actualizado, Playwright 1.56.1 con Chromium, OpenSSL, PGlite 0.3.15 y TZ=America/Argentina/Buenos_Aires, ejecutá `node probar-v358.cjs`. El comando ejecuta las seis pruebas de la rama. Las verificaciones anteriores se conservan en el repositorio y se ejecutan con node probar-v357.cjs.

| Prueba | Qué comprueba |
|---|---|
| tests/identity-v358.cjs | Reingreso simultáneo, corte, propuesta tardía, historial por equipo, celular y formulario vacío |
| tests/control-v358.cjs | Conciliación y recuperación del par, cambios inconsistentes y primera ejecución del programador |
| tests/ward-v358.cjs | Camas y permisos de internación, dos puestos de Enfermería en simultáneo por HTTP, registro único, reintento, alta, traslado, adjunto, revocación y navegador móvil simulado |
| tests/cutover-v358.cjs | Dos pares separados, 60 internaciones, 600 escrituras secuenciales, 60 conflictos, reinicio, lote incompleto, confirmación perdida, corte simulado de 8 h y recuperación |
| tests/tls-v358.cjs | Dos procesos HTTPS en la misma máquina, propuesta desde la nube, terminación forzada del proceso remoto, escritura local, reinicio y conciliación |
| tests/vault-v358.cjs | Copia cifrada, rechazo de alteraciones, restauración y reenvío, aislamiento por rol en PGlite y reversión |

Para deshacer, detené ambos procesos y conservá las bases y sus registros. Para volver a v357 usá su propia carpeta y su par original. Las bases son incompatibles. La web y Supabase permanecen sin cambios. En el depósito aislado opcional, rollback.sql se detiene si hay archivos. Exportá, verificá la recuperación y obtené autorización de conservación o retiro antes de vaciarlo. No borres datos para forzar la reversión.

## Condiciones pendientes antes de usar historias reales

- Validación de identidad institucional, detección de duplicados, reingresos y episodios con el padrón de origen. Mapeo íntegro de cada módulo, documentos y adjuntos, reconciliación de cantidades, autores, fechas y contenido con el sistema de origen.
- Identidades institucionales individuales, permisos mínimos por tarea y turno, acceso excepcional auditado, autenticación reforzada y revocación probadas también durante cortes. Auditoría protegida externamente y firma conforme a la política institucional.
- Validación funcional por Medicina, Enfermería, Farmacia y demás servicios. La comprobación de una dosis programada no valida infusiones, cálculos, prescripciones, dispensación ni alertas en general. Los permisos de escritura por sección no equivalen a una validación clínica de cada dato. El adjunto de ensayo admite PDF, PNG y JPEG hasta 256 KiB con comprobación básica, sin análisis antimalware ni DICOM.
- Servidores y puestos separados de la institución, nube de staging, monitoreo, copias automáticas externas, plan de recuperación comprobado, saturación y cortes eléctricos. Medir latencia completa y objetivos de recuperación acordados. Las mediciones locales de SQLite no miden el tiempo de respuesta del sanatorio.
- Ensayo integral con datos inventados, revisión de seguridad, privacidad y responsables clínicos, aprobación documentada y ensayo del regreso al circuito anterior. Hasta entonces mantené el sistema asistencial autorizado y el procedimiento de contingencia de la institución como referencia. No uses Hospitalito en paralelo con historias identificables.
