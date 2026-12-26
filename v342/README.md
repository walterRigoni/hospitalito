# Hospitalito v342

## Inicio y cuenta

El login usa el logotipo del proyecto incluido en el HTML. En escritorio se ubica a la izquierda y en pantallas angostas pasa arriba. Los botones responden al mouse con un cambio leve de luminosidad. Se mantienen el foco por teclado y los controles táctiles.

ADMIN comparte con las demás cuentas la barra superior, el avatar, el menú, la ventana de Configuración y los controles de personalización y accesibilidad. Conserva las preferencias de v341 en el navegador. Salir termina la visita y conserva la vinculación. Desvincular quita el vínculo del equipo.

## Usuarios

En la v336 la pantalla Usuarios llamaba a upsertUserAccess y removeUserAccess con autorización institucional. La v341 había dejado la cuenta compartida fuera de esas operaciones incluso con una institución vinculada. La v342 recupera las funciones de personal sin emitir credenciales clínicas ni abrir el censo.

- Tras vincular la institución se habilita Usuarios en la misma visita. En un navegador ya vinculado se confirma la clave institucional una vez antes de gestionar el personal. La autorización dura como máximo los 15 minutos de la visita de ADMIN.
- En Dar acceso se ingresa el usuario, alias, correo de registro o CUIL. El rol clínico debe corresponder al del profesional. Se puede buscar entre los accesos propios, cambiar un rol o quitar el acceso en esa institución. El cambio no modifica contraseñas ni elimina cuentas.
- Crear usuario registra una cuenta administrativa, de contabilidad, de observación o de administración institucional y concede acceso en una transacción. Para una cuenta existente se usa Dar acceso.
- Nuevo profesional reutiliza el registro con el titular, correo verificado, matrícula, firma y declaración. Tras el alta se solicita el acceso institucional. Son dos operaciones. Si falla la segunda se puede recuperar con Dar acceso sin duplicar el alta.
- Nuevo cliente permite completar el alta con el paciente o tutor, las fotos de documento y la verificación del correo. Se omiten identificador de institución y sesión de personal. No se crea una membresía ni se abre el portal en el equipo del administrador.

## Alcance y verificación

El servidor deduce la institución del vínculo, exige una autorización de la visita para el dispositivo y verifica la vigencia, el estado institucional y el rol en cada operación. Registra las acciones sobre el usuario afectado. ADMIN es un actor compartido y no identifica a una persona. Para uso con datos reales se requiere trazabilidad individual. Se mantienen los accesos personales. Esta versión no certifica aptitud clínica.

Reproducir con Node 24, Playwright, Chromium y @electric-sql/pglite 0.3.15. La compilación parte del HTML v341 verificado. No se necesitan credenciales de producción para los ensayos.

```sh
python3 v342/build.py
cmp index.html Hospitalito_v342.html
node probar-v342.cjs
HC306_BROWSER=1 node tests/workflow-v306.cjs
```

Pruebas con instituciones y usuarios ficticios, incluido el caso de la misma cuenta en A y B, revocación de equipos, rechazo de roles incorrectos y cliente, altas y navegación móvil y de escritorio. Las pruebas del navegador simulan el servidor, el correo y los documentos. La prueba de servidor ejecuta el manejador y las funciones SQL localmente con un adaptador y un limitador simulado. No se comprobó la entrega real de correos ni se gestionaron cuentas reales.

## Despliegue

Conservar un respaldo de v341 y del esquema. Aplicar la migración 20261226060744, publicar hospitalito-setup y luego el HTML, versión y service worker de v342. Verificar permisos de hc342_staff y probar altas con dos instituciones sintéticas en un entorno aislado.

Para revertir restaurar el HTML, el manifiesto, el service worker y hospitalito-setup desde el commit 4f33bde3cf121df2c1f3ae5a73ee0d75b6a6280a. Luego ejecutar v342/rollback.sql. Las cuentas, membresías y auditoría se conservan. Una reversión de código no deshace altas ni revocaciones.
