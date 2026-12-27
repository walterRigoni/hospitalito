# Hospitalito v347 · 27/12/2026

Versión para ensayo con datos ficticios. No certifica uso asistencial. Base de GitHub 635bd82fbf2aa2c82ff7e22ce4458bbd8add163e (v346). Se contrastaron la simulación SIM27 y las pruebas de la versión anterior. No se consultaron ni corrigieron fichas reales ni se borraron los ensayos previos.

## Perfil y comunicación

- Mi perfil tiene un solo encabezado. Los campos editables pendientes se agrupan en Completar perfil. La flecha de Cuenta clásica vuelve al perfil. El menú de usuario sigue disponible por hover, flechas del teclado o pulsación prolongada.
- El signo + abre una ventana que admite arrastre. Se pueden agregar varios accesos del mismo tipo, con vista previa, contacto directo y aviso dentro del programa. Para teléfonos nacionales se interpreta el formato argentino. Se normaliza el formato y se valida el destino, sin verificar titularidad ni inventar dígitos locales faltantes. El cliente del dispositivo decide si abre la aplicación.
- Los teléfonos y correos preexistentes se muestran al titular como iconos. Quitarlos oculta esos accesos y preserva las credenciales y el registro. Solo los contactos agregados explícitamente se comparten con compañeros activos de instituciones comunes. Un perfil personal comparte los mismos enlaces con sus sedes. El perfil ADMIN es distinto por sede. No publicar datos sensibles. Los vínculos se limitan a 32 entradas por perfil, incluidos los indicadores de ocultación.
- Miembros abre con la barra lateral cerrada. El agregado de contacto se recoge al perder el foco y la foto abre el perfil. Los comunicados de ADMIN distinguen descarga del mensaje y confirmación explícita de lectura. Los recuentos necesitan que el destinatario abra la conversación. Una confirmación no prueba comprensión ni disponibilidad de guardia. En contingencias se debe verificar por el canal alternativo institucional. Se separan las altas pendientes y la respuesta cita el texto inmediato. Hospitalito no participa de los chats de la sede.

## Casos de SIM27

- Se unificó la conversión de U_h y UI_h. Se controlan los límites en los ajustes manuales y al guardar. En la prueba 7 → 8 → intento de 9, se conservó el máximo configurado de 8. Esto comprueba el comportamiento del programa, no prescribe una dosis.
- Ingreso y Evolución comienzan con examen físico vacío. Quedan intactos los registros y borradores anteriores, que requieren revisión. El IMC se clasifica antes del redondeo y se omite la categoría adulta en menores de 20 años o sin edad fiable. No se implementó una curva pediátrica. Se normalizan los decimales en las escalas. Referencia para categorías adultas https://www.cdc.gov/bmi/adult-calculator/bmi-categories.html
- Guardia deja confirmar la hora real, registra aparte la recepción y permite recibir sin clasificar. Avisar al personal capacitado de inmediato. Se habilitó la clasificación en la vista médica. Se separó el detalle del pase del diagnóstico de ingreso y se evitó generar una evolución por el solo motivo del pase. Se conserva la selección de destino al redibujar el mismo formulario. La clasificación y el pase siguen necesitando comprobar la sincronización.
- El censo agrega dígitos del documento como ayuda para distinguir homónimos. Confirmar siempre la identidad completa. La plataforma informa ocupación a partir de internaciones activas, sin nombres y con estado sin confirmar cuando falta la fuente. Se revisaron etiquetas de Historia, título de Consultorios, membrete, espacio para sincronización y texto de Guardar jornada.
- Se requiere confirmar traslados e intercambios. La operación comprueba el estado previo con bloqueo transaccional y un identificador para recuperar confirmaciones. La agenda vuelve a hoy al cambiar de contexto, advierte fechas históricas, verifica intervalos y exige motivo de excepción fuera de horario. Sin duración disponible se toma una referencia de 30 minutos. Revisar con responsables de cada agenda. En el ensayo de clientes se impiden choques y se quitó el corte de 100 turnos.
- Las altas de acceso por plataforma requieren rol explícito y se envían los cambios de sede modificados. El alta de contrato requiere confirmar que inicia la prueba. Se aclara el enlace de verificación por correo. No se cambiaron las plantillas de correo del proveedor ni las credenciales. Se actualizaron los dobles de prueba de correo, portal y autenticación y se alineó la comprobación de acceso antigua con el reintento manual.

## Evidencia y límites

Se utilizaron PGlite, las funciones de la aplicación y Chromium aislado con red simulada. Dos sedes, 52 cuentas de equipo, 312 mensajes, 109 turnos recuperados en una agenda y 12 rechazos por simultaneidad del mismo cliente. Se probaron aislamiento de enlaces entre sedes, rechazo de borrado ajeno, confirmaciones de lectura, permisos SQL, reversión, traslados, colisiones, perfil y navegación. Hubo una ejecución intermitente en la comprobación de ADMIN personal. Se corrigió la sesión de la prueba para conservarla también en el almacenamiento de la aplicación y se repitió el caso. No se extrapolan tiempos del emulador a internet ni a teléfonos reales.

Pendientes de aceptación presencial y remota con cuentas ficticias y responsables de cada servicio

- Cortes, latencia, sincronización entre puestos y recuperación desde copias. No dar por vigente un dato pendiente. Conciliar con el registro de contingencia antes de volver a operar.
- Dosis, escalas, triaje y decisiones clínicas con revisión médica y farmacéutica. Homónimos y flujos de guardia completos en dos equipos, incluido el caso de medianoche.
- Entrega de correo real, apertura de aplicaciones instaladas, llamada en redes distintas, red móvil y gestos en equipos físicos. No se reprodujo de manera estable el salto de Imágenes a Escalas.
- No hay seguimiento de guardia por destinatario, escalamiento automático de comunicados ni salto desde una cita a un mensaje fuera del historial cargado. La confirmación del contrato no permite conservar una ficha comercial sin iniciar la prueba. Revisar políticas de acceso y retención de mensajes, datos personales y confirmaciones antes de uso institucional.

## Reproducción y reversión

Node 24, Python 3, Playwright con Chromium y @electric-sql/pglite 0.3.15. BROWSER_EXECUTABLE permite indicar la ruta del navegador.

    python3 v347/build.py
    node probar-v347.cjs
    HC346_SIMULATION=1 node tests/setup-v347.cjs
    node tests/rounds-v346.cjs
    HC306_BROWSER=1 node tests/workflow-v306.cjs
    node tests/usability-v310.cjs
    node tests/portal-camera.cjs

Orden de despliegue en una copia de v346 con respaldo verificado

1. Aplicar una sola vez 20261227230456_hospitalito_v347_profile_and_confirmations.sql. Incluye commit.sql. No repetir los fragmentos.
2. Desplegar hospitalito-setup y hospitalito-auth con su configuración anterior, conservando email323.ts.
3. Distribuir index.html, service-worker.js y version.json juntos y cotejar la versión y el contenido.
4. Para volver atrás detener escrituras, restaurar la web y las dos funciones de la base de GitHub, aplicar v347/rollback.sql y comprobar con datos de ensayo. La reversión conserva las tablas privadas de enlaces y confirmaciones. No deshace registros operativos.

