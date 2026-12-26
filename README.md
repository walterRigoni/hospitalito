# Hospitalito

Sistema Digital de Historia Clínica. Versión actual **v342**.

- [Abrir Hospitalito](https://walterrigoni.github.io/hospitalito/)
- [Archivo HTML v342](Hospitalito_v342.html)
- [Guía v307](Hospitalito_v307_guia.md)
- [Arquitectura del Portal y comprobaciones](PORTAL.md)
- [Escalas clínicas conservadas](ESCALAS.md)

## Novedades de v342

- Gestión de usuarios institucionales desde ADMIN y alta separada de clientes del portal.
- Barra de cuenta y Configuración comunes, logotipo en el inicio, mejor contraste y respuesta al mouse.
- [Uso, pruebas, alcance y reversión](v342/README.md)

## Novedades de v341

- Espacio ADMIN con vinculación por navegador y preferencias antes y después de vincularse.
- Consulta protegida de la clave inicial para altas nuevas desde Hospitalito.
- Fondos diferenciados en ambos temas, corrección de tildes, vistas de cámaras futuras y ajuste de inactividad en celulares.
- [Alcance, pruebas, límites y reversión](v341/README.md)

## Novedades de v340

- Nutrición y Prescripciones verifican el vínculo por solicitud dentro de la historia seleccionada. Las solicitudes suspendidas quedan en el historial y las discrepancias sin resolver se señalan para revisión.
- Para indicar simultáneamente vía oral, enteral y parenteral, crear una solicitud por vía. El lápiz permite editar la elegida sin cambiar de vía. Cada una se pausa, reactiva o suspende por separado.
- Se evitan comprobaciones repetidas del mismo plan sin cambios y se comprimen los envíos grandes a la función de sincronización compatible.
- [Alcance, pruebas y reversión de la versión](v340/pruebas.md)

## Novedades de v339

- Nutrición distingue entre una solicitud y su indicación vinculada. Se puede pausar o suspender una solicitud sin vínculo sin crear una prescripción. Si falta el vínculo, revisar por separado Prescripciones. Una activación explícita puede generar una indicación.
- Cuando falla la actualización de la historia, Nutrición bloquea los cambios hasta recuperar la lectura. Los dos botones de reintento vuelven a consultar el servidor. Si faltan confirmaciones de escritura se conserva el envío pendiente.
- Se optimizó la preparación de Prescripciones en Supabase y se redujeron las lecturas duplicadas. El guardado local por sí solo no confirma la sincronización.
- [Pruebas, límites y reversión de v339](v339/pruebas.md)

## Novedades de v338

- Menos lecturas del censo y de las copias clínicas. Abrir Prescripciones con un plan vacío ya no crea una copia diaria vacía. Se siguen registrando las bajas de un plan que tenía indicaciones.
- Laboratorio, Microbiología e Imágenes muestran solicitudes compactas. La etiqueta urgente pulsa en rojo. La programada es verde y empieza a pulsar al llegar la hora. Con movimiento reducido la señal es fija.
- Las nuevas solicitudes programadas requieren fecha y hora local, incluso cuando se elige un turno. Las anteriores sin hora explícita se identifican sin asignarles un horario. La señal visual depende del reloj del equipo y de que la solicitud esté cargada en pantalla.

### Reproducción y reversión de v338

Para generar ambos HTML desde el archivo v337 verificado, ejecutar `python3 v338/build.py`. El manifiesto y el service worker del repositorio deben acompañar al sitio. La reversión consiste en restaurar el sitio y ambos archivos de la versión v337. No se requieren cambios de base de datos. Ver [mediciones y pruebas](v338/pruebas.md).

## Novedades de v337

En el celular, la cuenta Hospitalito reúne los accesos secundarios en **Gestión**. La lista de clientes separa las pruebas identificadas y mantiene sus fichas disponibles en **Ver pruebas**.

Para administrar un equipo, elegí **Administrar este equipo** o escribí `admin` y tocá **Entrar**. Usá tu cuenta personal de administrador o la cuenta Hospitalito. Al vincular por primera vez también se solicitan el nombre o identificador y la clave de la institución. El acceso no usa una contraseña universal. Si cambiás la clave institucional, volvé a vincular los equipos.

**Mi actividad** muestra accesos registrados a partir de esta versión. La comprobación de versiones usa un manifiesto pequeño y evita recargar la página mientras trabajás.

### Despliegue y reversión

Aplicar la migración de acceso v337, publicar las funciones login, auth, care, sync y seed-bind y finalmente el sitio. Para volver, restaurar el sitio y las cinco funciones de la revisión anterior antes de ejecutar `v337/rollback.sql`. Se conserva el historial archivado. La reversión no restituye vínculos revocados. Verificar con cuentas de ensayo antes de usar en un entorno clínico.

## Novedades de v336

El membrete prioriza la identificación del paciente. Al cambiar de área se deselecciona la ficha que queda fuera del censo. En Invasiones se puede especificar «Otro». Evolución admite la PaO₂ arterial estructurada del episodio actual dentro de las 24 horas desde la extracción. Verificá que la FiO₂ corresponda a esa muestra. El ingreso manual sigue disponible. La limpieza de firma y sello requiere revisar los trazos resultantes.

Los cambios de recepción, turno, internación y transferencia incorporan confirmación del servidor. Guardar el borrador de epicrisis conserva la cama. Los informes privados de Imágenes pueden seleccionarse en la epicrisis sin publicar en el portal. El acceso de administración del equipo requiere un administrador autorizado con conexión.

Versión en evaluación. Falta validar la concurrencia en varios puestos reales y los circuitos asistenciales. Ante un aviso de sincronización pendiente, verificá el registro en el otro puesto antes de repetir la acción.

Para pruebas locales con datos ficticios, usar Node 24, Playwright, Chromium y @electric-sql/pglite. Ejecutar `node probar-v336.cjs`. Si se usa un Chromium local, indicar su ruta con `BROWSER_EXECUTABLE`.

## Cambios previos

En v335 el guardado de Ingreso verifica la copia local y muestra el texto. Si falla la recepción de la historia o el envío, revisá el aviso de sincronización y verificá los datos antes de usarlos. Prescripciones permite actualizar peso y talla por internación. Las órdenes existentes no se modifican y deben revisarse individualmente.

El editor guarda la entrada original en memoria durante la edición. ABC✓ o Alt+Z alternan entre el original y la corrección. Las reglas de español son conservadoras. Revisá las notas antes de confirmar. Los efectos se silencian en Configuración → Personalización.

La cuenta Hospitalito abre Clientes y servicios. Las fichas permiten configurar contrato, tarifa mensual en ARS, cuenta, prueba y días de gracia. El cobro requiere habilitación general e individual. Revisá la fecha de fin de prueba antes de habilitarlo porque se generan liquidaciones desde esa fecha. Las liquidaciones y las cuentas receptoras no autorizan débitos. Una suspensión institucional deja la historia en consulta. Para particulares vinculados afecta nuevas reservas, preservando turnos e informes. Los comercios cuentan con ficha, oferta y estado comercial.

Pruebas de v335 con Node 24 y datos ficticios en tests/access-v335.cjs, tests/clinical-v335.cjs (Playwright) y tests/billing-v335.mjs (@electric-sql/pglite).

v334 corrige el guardado de Nutrición, la vista de servicio, la presentación de dietas en celular, las alertas de Enfermería, la impresión y la agenda profesional. Podés mover la ventana de impresión desde la barra superior y centrarla con doble clic. Cada recetario abre la plataforma oficial. Los accesos adicionales se guardan para el profesional en este dispositivo.

Los resultados clínicos de Laboratorio e Imágenes solo aparecen en Mis Estudios con autorización expresa de quien informó. Si el informe cambia, el autor debe volver a autorizarlo. Los informes clínicos anteriores sin autorización registrada quedan privados. Los informes médicos de la versión 324 publicados explícitamente conservan su estado. En cada informe, «Portal del paciente» permite consultar o retirar la autorización. Los enlaces a visores externos no se comparten.

Para comprobar esta versión con datos simulados, ejecutá `node tests/clinical-v334.cjs` con Playwright y `node tests/portal-approval-v334.cjs` con Node 24.

v333 incorpora un editor de texto que se despliega al escribir y una vista de hoja ampliada. El Portal vuelve a mostrar Nuevo Turno y reúne sus cuatro secciones en el encabezado. Mejora el contraste de Laboratorio, los antecedentes marcados y las acciones de las listas. Configuración incorpora 32 fuentes alojadas en Hospitalito. Las fotos nuevas del DNI se orientan antes de subirlas. Para fotos anteriores se conserva el original y se crea una copia privada orientada cuando la lectura es concluyente.

Para reconstruir las fuentes de esta versión, ejecutá `python tools/fonts333/build.py`. Para comprobar la interfaz con Playwright, ejecutá `node tests/editor-v333.cjs`. El ensayo usa datos simulados y bloquea el tráfico hacia los servicios reales.

v332 señala las novedades con una campana naranja en el censo, el membrete del paciente y los módulos. Pasá el mouse sobre Cuenta para ver el menú compacto y hacé clic para abrir el perfil. En pantallas táctiles, tocá Cuenta para ver el menú y elegí Perfil o volvé a tocar Cuenta.

v331 recupera los nombres y descripciones en Configuración. El botón ☰ muestra u oculta las secciones. En escritorio, arrastrá la división vertical para ajustar el ancho o hacé doble clic para restaurarlo.

v330 permite ingresar con Enter y mejora el contraste de textos y fondos en pantallas clínicas, administrativas y de cuenta.

v329 muestra «Olvidé mi contraseña» como texto en el inicio de sesión.

v328 amplía la vista compacta del censo para pantallas de poca altura.

v327 corrige la actualización automática de los equipos y coloca el ícono de impresión sobre el censo. Incluye el censo compacto, las alarmas visibles y los accesos del Portal del paciente incorporados en v326.

v313 usa DD/MM/AAAA y 24 horas de forma predeterminada. Cada cuenta puede cambiar los formatos en Configuración → Apariencia o Personalización.

v311 corrige los mensajes y reintentos de acceso, abre Cuenta a pantalla completa y agrega Mis Recetas al Portal. El médico publica el PDF firmado desde Documentos de la consulta. La lista requiere la versión actualizada de la función `hospitalito-telemed`.

v310 reúne los turnos del paciente en el lateral y abre el calendario al ingresar. Nuevo Turno permite elegir día y modalidad antes de buscar. Las agendas privadas muestran los turnos por día y abren la historia del paciente. Atención a Domicilio utiliza los horarios publicados del profesional y, si hay cobros habilitados, el pago completo al reservar. Los avisos de nuevas solicitudes se muestran en Hospitalito.

v309 guía el registro del paciente en tres pasos. Nuevo turno muestra Telemedicina, Consultorio Privado e Instituciones en la misma pantalla. La agenda profesional señala los campos que hay que corregir para guardar y la historia privada conserva los cambios escritos durante un guardado.

v308 conserva el texto de las acciones, reúne el acceso en una sola tarjeta y organiza Cuenta por función. En celular, Módulos permite saltar a una sección de la historia clínica. Evolución conserva los campos y adjuntos al cambiar de modo. El Portal invalida el horario al cambiar la selección.

v307 recupera las luces de las infusiones (verde activa, celeste pausa, rojo glóbulos rojos y amarillo plasma), reduce la altura de las prescripciones y permite desplazar las tablas de Balances hasta Balance acumulado. La barra superior y el Portal muestran v307.

v306 conserva el módulo y paciente al retomar la sesión, reconoce jornadas nocturnas, ofrece activación directa de huella/rostro/PIN, compacta Cuenta y Prescripciones, mejora el tema Claro y mantiene fijos los membretes y la botonera. Permite guardar escalas por paciente y adjuntarlas a Evolución junto con informes parciales y definitivos de Microbiología. Nutrición incluye programación por comidas. Se verifica con datos ficticios en escritorio y celular.

v291 agrega **Usar cámara**, con captura directa, preferencia por la cámara trasera y cierre automático al terminar. **Elegir del álbum** abre un selector nuevo cada vez y admite todos los formatos de imagen que pueda abrir el navegador. **Buscar en archivos** permite localizar fotos recientes que el álbum del dispositivo no muestre. El orden y la disponibilidad del álbum dependen del sistema y sus permisos.

v290 mejora el registro del paciente: frente y dorso del DNI con vista previa, cambio y eliminación de fotos, lectura con mensajes claros cuando faltan datos y fotografías privadas en **Cuenta → Datos personales**. El registro acepta correo o usuario y conserva el formulario ante errores.

La v289 incorporó el Portal de clientes, registro con lectura local de DNI y verificación institucional, agendas publicadas voluntariamente, reservas y bloqueos comprobados en el servidor e informes ambulatorios de Laboratorio, Microbiología e Imágenes. Cuenta reúne la navegación personal y agrega colores, iluminación y fuentes separados.

Las instituciones y los profesionales deben publicar expresamente sus datos y horarios. Una identidad aprobada en una institución no habilita otra. Los clientes sólo reciben sus resultados publicados y datos permitidos de su ficha verificada. Los documentos están en un depósito privado; no se incluyen historias, DNI ni credenciales privadas en los archivos publicados.

Los turnos del Portal quedan pendientes de confirmación y reservan el horario internamente. Los turneros externos todavía no están conectados: se combinan únicamente las agendas, los turnos y los bloqueos registrados en Hospitalito. La ubicación se usa con permiso y no se inventan distancias cuando faltan coordenadas.

Se conserva la sincronización clínica, los borradores, la historia por internación, dieta, avisos al médico, portales de imágenes, 18 herramientas de Escalas y la revisión médica de vancomicina por AUC. Los cobros continúan desactivados hasta configurar los acuerdos y proveedores. Las liquidaciones internas no son comprobantes fiscales. TURN e integración de IA continúan pendientes.

`supabase` contiene funciones y migraciones. `tests` conserva comprobaciones de historia, sincronización, permisos y cálculos y agrega pruebas de interfaz del Portal con datos ficticios. Las pruebas reales del servidor se hicieron con cuentas ficticias aisladas, deshabilitadas al finalizar.
