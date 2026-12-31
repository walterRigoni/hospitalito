# Propuesta de piloto híbrido para Sistemas del sanatorio

## Qué hay que confirmar

¿La red tiene salida a Internet autorizada desde un servidor o está físicamente aislada? ¿Qué sistema operativo, memoria, procesadores, almacenamiento libre y virtualización hay? ¿Cuántos puestos concurrentes y qué volumen de imágenes por día? ¿Hay alimentación de respaldo, servidor de reemplazo y copias cuya restauración se haya ensayado? ¿El proveedor actual ofrece una interfaz documentada, HL7, FHIR o exportación autorizada? No se necesitan claves ni historias reales para esta evaluación.

## Montaje de ensayo

1. Reservar una máquina virtual independiente o un equipo de ensayo en la red interna. Mantener el sistema actual intacto. Usar un nombre interno con HTTPS y certificados reconocidos por los dispositivos autorizados. Probar desde dos PC y un teléfono por wifi institucional.
2. Servir allí Hospitalito, fuentes y dependencias, API, identidad individual, base y almacenamiento. Supabase permite autohospedaje con Docker. Adaptar las direcciones hoy fijas de funciones, archivos, login y actualizaciones a una configuración de sede verificada. Mantener separados los permisos, credenciales, sesiones y caché de cada entorno. Probar que iniciar sesión, consultar y registrar en sala no dependan de correo, DNS externo ni servicios remotos.
3. Dar a la sede autoridad sobre escrituras clínicas. Usar la nube para el portal y solo los datos que la institución autorice. Publicar un resultado cuando esté firmado y autorizado. Si falta conexión, mostrar en el portal la hora de la última actualización. Una reserva remota sujeta a confirmación local queda pendiente hasta recibir respuesta. Evitar dos agendas que acepten el mismo turno.
4. Con autorización de Sistemas, usar una pasarela con conexión cifrada iniciada desde la sede, destino limitado y permisos mínimos. Nunca publicar la base interna en Internet. Si la red debe permanecer totalmente aislada, no habrá sincronización automática en línea. Evaluar transferencias controladas por Sistemas si están autorizadas.
5. Registrar cada cambio y su envío pendiente en una misma transacción. Incluir sede, identificador único de operación, autor, revisión y fecha. Enviar solo cambios permitidos. El receptor deduplica y confirma después de guardar. Un reintento por respuesta perdida debe devolver la misma confirmación. Ante versiones incompatibles, detener esa operación y solicitar revisión. Nunca resolver prescripciones por el último reloj. Señalar por separado guardado local confirmado, pendiente de nube y error de guardado.
6. Definir mantenimiento, alertas, revisión de accesos, copias cifradas independientes y recuperación ante falla del servidor. La sincronización también puede propagar un borrado. Ensayar contingencia en papel y posterior conciliación con responsables identificados. No habilitar escritura clínica simultánea en la nube si falla el servidor local.

## Criterios de ensayo antes de usar datos reales

- Con datos sintéticos, probar apertura de sesión, ingreso, prescripción, administración, resultado y publicación autorizada. Verificar que otro centro no pueda leer ni modificar nada.
- Cortar Internet con la red interna activa. Reabrir desde otro puesto, guardar y comprobar que el resto ve el cambio confirmado. Reconectar, perder una confirmación intencionalmente y confirmar que no se duplica el registro.
- Probar caída de la red local y luego del servidor por separado. Restaurar una copia en un equipo limpio y documentar cuánto se perdió y cuánto tardó la recuperación. Acordar límites con la institución.
- Medir 1, 5 y el número previsto de puestos en simultáneo. Objetivos iniciales, respuesta visual en menos de 200 ms, percentil 95 inferior a 3 s para ingreso y a 1 s para acciones comunes. Registrar también guardado confirmado, demora entre puestos, consumo diario, errores, antigüedad de la cola y tiempo de puesta al día.
- Requerir aceptación de los responsables asistenciales y de Sistemas antes de usar el sistema para atención.

Referencia de instalación y responsabilidades de operación
https://supabase.com/docs/guides/self-hosting
