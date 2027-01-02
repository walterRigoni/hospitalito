# Hospitalito v357 · Puestos de prueba de una institución

**Uso exclusivo con datos inventados. La habilitación asistencial sigue pendiente.** No cargues identificadores reales, informes, fotografías ni contraseñas de personal. La web habitual de Hospitalito conserva su backend. Esta edición sólo actualiza allí la referencia al ensayo. Los dos procesos del paquete comparten una sede ficticia y usan bases SQLite independientes. No hay intercambio entre instituciones. La réplica de ensayo no se conecta al Supabase de la web ni importa pacientes del sanatorio.

## Primer recorrido para Administración

1. Usá una computadora de ensayo en una red aislada, con Node.js 24 actualizado y zona horaria de Argentina. Descomprimí Ensayo_Hospitalito_v357.zip por completo. Conservá index.html junto a la carpeta v357. Abrí **v357 → Iniciar.cmd** en Windows o ejecutá `node v357/ensayo.mjs ambos` en una terminal privada.
2. Elegí un nombre de fantasía. Conservá las claves aleatorias en privado. Se imprimen en la primera ejecución. La consola debe quedar abierta. Las dos direcciones predeterminadas se limitan a esa computadora.
3. Abrí [la sede](http://127.0.0.1:7366) con **admin1**. Seleccioná una cama libre en UTI, UCO o UCE. Marcá **medico1**, **enfermero1** y los demás integrantes necesarios. Pulsá **Internar**. El sistema asigna una identidad ficticia por internación. Administración ve camas, equipos y eventos, sin textos clínicos.
4. En otro perfil del navegador usá **medico1** en la sede. En un tercero abrí [la réplica](http://127.0.0.1:7367). Seleccioná la internación. **Guardar dentro del formulario prepara un borrador en memoria. Hay que confirmar arriba con Guardar en sede o Proponer cambio.** Un borrador se pierde al cerrar. Una propuesta remota permanece pendiente hasta que la sede la evalúa.
5. En Administración simulá un corte de Internet. Probá un registro ficticio local. Reconectá, comprobá el número de revisión y los pendientes en ambos lados. Una diferencia entre versiones requiere revisión del autor. Una indicación pendiente o en conflicto no debe interpretarse como aplicada.
6. Probá traslado, cambio de equipo y alta. Confirmá que una edición anterior no reemplace la versión nueva y que el profesional removido pierda el acceso al recibir el cambio. La suspensión se aplica a todas las asignaciones del usuario. En este ensayo no hay reactivación desde la interfaz. Las internaciones cerradas quedan sólo para consulta del equipo asignado.
7. Finalizá los borradores, verificá conflictos y colas, cerrá las cuentas y detené con Ctrl+C. Volvé a iniciar en la misma carpeta. No compartas privado357, historiales de consola, configuraciones, claves ni copias. Para otro ensayo independiente elegí una carpeta HC357_DIR distinta y puertos libres.

## Trabajo para Sistemas

Para dos equipos distintos usá `node v357/ensayo.mjs preparar` en un entorno privado. Entregá por un canal protegido sólo local.json a la sede y sólo cloud.json a la réplica, en directorios privados indicados con HC357_DIR. Contienen material de autenticación. Una sede requiere su propio par. No pegues secretos en el navegador. El ensayo no incluye enrolamiento de servidores productivos.

En la réplica ejecutá `node v357/ensayo.mjs cloud`. En la sede usá `node v357/ensayo.mjs local`. Cada proceso usa HC357_ORIGIN con su origen HTTPS exacto sin barra al final, HC357_BIND con la interfaz privada, HC357_TLS_KEY y HC357_TLS_CERT con rutas a la clave y el certificado. Configurá HC357_LOCAL_PORT o HC357_CLOUD_PORT de acuerdo con el origen. En la sede fijá HC357_REMOTE al origen HTTPS de la réplica. Para una CA interna configurá NODE_EXTRA_CA_CERTS con su certificado público. Nunca desactives la validación TLS. Restringí la red a los puestos de ensayo. La sede inicia el enlace saliente. No expongas el servicio a Internet.

La sesión dura 30 minutos. Exigí relojes sincronizados y la misma zona horaria en ambos servidores y todos los puestos. Después del primer enlace se permiten cambios locales por un máximo de 8 horas desde la última confirmación. Una incoherencia de réplica bloquea los envíos. La nube deja de servir historias si el último enlace supera 65 segundos o llega un lote parcial. Una revocación local puede tardar en llegar a la réplica. Las propuestas de más de 15 minutos se rechazan al procesarlas. Los límites son parámetros de simulación pendientes de aceptación.

## Respaldo y recuperación

Desde la raíz del paquete, en un volumen de prueba privado y cifrado con soporte de enlaces físicos, usá rutas nuevas. Los siguientes comandos suponen carpetas privadas ya creadas. Repetí para cloud con sus propios archivos. Guardá además las configuraciones del par por separado en un gestor protegido. Una copia sin la clave o la configuración no alcanza.

```sh
node v357/vault.mjs keygen /claves/sede.key
node v357/vault.mjs save local /claves/sede.key /respaldo/local-001.hc357
node v357/vault.mjs restore local /claves/sede.key /respaldo/local-001.hc357 /pruebas/recuperada.sqlite
```

La clave de 32 bytes debe conservarse fuera de la base y de la carpeta del programa. La instantánea usa AES-256-GCM. El proceso usa archivos temporales sin cifrar en el volumen de destino y mantiene la copia en memoria. Para el ensayo usá bases pequeñas. La recuperación verifica autenticación, par, lado, integridad SQLite, secuencia, referencias y huellas de adjuntos. Nunca reemplaza un archivo. Descarta la marca de enlace para exigir una nueva sincronización. En una red de recuperación aislada, compará la secuencia contra la última confirmación independiente y conciliá todas las operaciones pendientes antes de cualquier promoción manual. Una copia auténtica puede estar desactualizada. No arranques una copia restaurada contra una sede activa.

El módulo vault.mjs exporta deposit y obtain para un cliente PostgreSQL de servidor. vault.sql prepara un depósito opcional vacío para staging con políticas de filas, sin publicar APIs. Un responsable de base debe crear una identidad PostgreSQL independiente por sede y lado, sin superusuario ni BYPASSRLS, otorgarle hc357_writer y asociar su nombre, UUID de par y lado en hc357_vault.bindings. Usá conexión cifrada verificada, sin credenciales en el cliente web. No uses una identidad común para distintos pares. Máximo de 64 MiB por sobre cifrado. Sólo se permite agregar y leer las copias de la propia asignación. No hay programación automática. La prueba se hizo en PostgreSQL embebido con PGlite. No se aplicó SQL remoto.

## Pruebas y reversión

En el paquete completo, con Node 24 actualizado, Playwright 1.56.1 con Chromium, OpenSSL, PGlite 0.3.15 y TZ=America/Argentina/Buenos_Aires, ejecutá `node probar-v357.cjs`. Las cuatro verificaciones nuevas pueden correrse por separado.

| Prueba | Qué comprueba |
|---|---|
| tests/ward-v357.cjs | Camas y permisos de internación, dos puestos de Enfermería en simultáneo por HTTP, registro único, reintento, alta, traslado, adjunto, revocación y navegador móvil simulado |
| tests/cutover-v357.cjs | Dos pares separados, 60 internaciones, 600 escrituras secuenciales, 60 conflictos, reinicio, lote incompleto, confirmación perdida, corte simulado de 8 h y recuperación |
| tests/tls-v357.cjs | Dos procesos HTTPS en la misma máquina, propuesta desde la nube, terminación forzada del proceso remoto, escritura local, reinicio y conciliación |
| tests/vault-v357.cjs | Copia cifrada, rechazo de alteraciones, restauración y reenvío, aislamiento por rol en PGlite y reversión |

Para deshacer, detené ambos procesos y conservá las bases y sus registros. No abras estas bases con v356. Para revertir la web, revertí el commit de publicación, verificá index.html, version.json y service-worker.js contra la versión anterior y actualizá los clientes sin borradores. No hace falta modificar la BD de la web. En el depósito aislado opcional, rollback.sql se detiene si hay archivos. Exportá, verificá la recuperación y obtené autorización de conservación o retiro antes de vaciarlo. No borres datos para forzar la reversión.

## Condiciones pendientes antes de usar historias reales

- Identificación inequívoca de personas, reingresos y episodios. Mapeo íntegro de cada módulo, documentos y adjuntos, reconciliación de cantidades, autores, fechas y contenido con el sistema de origen.
- Identidades institucionales individuales, permisos mínimos por tarea y turno, acceso excepcional auditado, autenticación reforzada y revocación probadas también durante cortes. Auditoría protegida externamente y firma conforme a la política institucional.
- Validación funcional por Medicina, Enfermería, Farmacia y demás servicios. La comprobación de una dosis programada no valida infusiones, cálculos, prescripciones, dispensación ni alertas en general. Los permisos de escritura por sección no equivalen a una validación clínica de cada dato. El adjunto de ensayo admite PDF, PNG y JPEG hasta 256 KiB con comprobación básica, sin análisis antimalware ni DICOM.
- Servidores y puestos separados de la institución, nube de staging, monitoreo, copias automáticas, plan de recuperación comprobado, saturación y cortes eléctricos. Medir latencia completa y objetivos de recuperación acordados. Las mediciones locales de SQLite no miden el tiempo de respuesta del sanatorio.
- Ensayo integral con datos inventados, revisión de seguridad, privacidad y responsables clínicos, aprobación documentada y ensayo del regreso al circuito anterior. Hasta entonces mantené el sistema asistencial autorizado y el procedimiento de contingencia de la institución como referencia. No uses Hospitalito en paralelo con historias identificables.
