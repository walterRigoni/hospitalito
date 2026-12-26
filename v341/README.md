# Hospitalito v341

## Acceso

- La opción ADMIN del inicio de sesión usa una autorización acotada de 15 minutos. Muestra el encabezado, las pestañas administrativas, Salir y preferencias de este navegador. Las secciones con datos de personas requieren un usuario personal autorizado. La ruta de administración personal conserva su validación independiente.
- En Institución se verifica el identificador o nombre y la clave institucional. Se conserva un identificador aleatorio de equipo en este navegador. Cada nueva entrada consulta su validez al servidor. La base guarda el resumen del identificador. La visita y las contraseñas no se guardan en el navegador por esta función. La vista recibe exclusivamente identificador, nombre, tres líneas del membrete, presencia de logotipo y revisión.
- ADMIN puede cambiar el membrete, cargar un logotipo o rotar la clave confirmando la vigente. Se controla la revisión al guardar. La rotación revoca los demás equipos. El equipo que la hizo recibe un vínculo nuevo. Desvincular exige confirmación del servidor. Salir conserva el vínculo. Borrar el almacenamiento del sitio o cambiar de navegador exige volver a vincular.
- Hospitalito puede dejar vacía la contraseña inicial al registrar una institución. Se genera en el servidor, con 18 bytes aleatorios. Las manuales nuevas requieren de 10 a 160 caracteres y cinco caracteres distintos como mínimo. En la ficha se confirma la contraseña personal de Hospitalito para mostrar la clave histórica, con evento de auditoría y cierre al minuto. La consulta no devuelve el estado de rotación. Las anteriores al nuevo flujo no son recuperables.
- El cambio de clave no modifica la copia inicial cifrada. Los verificadores de contraseña se generan con PBKDF2 SHA-256, sal aleatoria y 210000 iteraciones. La clave inicial también es la vigente hasta que se cambia. Se recomienda cambiarla al recibirla. La contraseña compartida de entrada indicada para la prueba es débil. Rotarla antes de utilizar el sistema con información real. Nunca usar una cuenta compartida para atención o gestión de usuarios.
- El celular omite el bloqueo local por inactividad en la aplicación y el portal. Se mantienen el bloqueo manual, la salida, la caducidad y la revocación en servidor. Se recomienda bloqueo de pantalla del teléfono. La PC conserva el intervalo configurado.

## Interfaz

- Fondos diferenciados en lugar de bordes decorativos en pantalla. Se preservan el foco, la validación, los gráficos, la impresión y los modos de alto contraste. Corrección del contraste en diálogos y Monitoreo.
- Monitoreos → Cámaras permite preparar vistas de 1, 2, 4 o 6 canales sin activar equipos, acceder a la cámara ni grabar.
- Ampliación del diccionario de tildes y tratamiento de mayúsculas. Se conservan los cambios manuales. No garantiza corrección de todo el texto clínico. Revisar antes de firmar.

## Reproducción y pruebas

Usar Node 24, Playwright con Chromium y @electric-sql/pglite 0.3.15. Se admite BROWSER_EXECUTABLE para Chromium. Ejecutar desde la raíz.

```sh
python3 v341/build.py
cmp Hospitalito_v341.html index.html
node probar-v341.cjs
HC306_BROWSER=1 node tests/workflow-v306.cjs
```

Se ejecutaron las 45 suites del listado en grupos de tres y el flujo adicional de navegador. Las pruebas usan registros ficticios. El ensayo del servidor ejecuta la función con un adaptador local para Postgres, simula el limitador y verifica la migración y su reversión. Incluye creación manual y automática, acceso fallido, aislamiento A/B, concurrencia por revisión, dos equipos, cambio de clave, consulta inicial, revocación, salida y deshabilitación. La prueba de contraste recorre 20 pestañas médicas con dos temas y ocho acentos en Chromium a 390 px. Evalúa colores calculados sobre fondos planos. No abarca todos los roles, imágenes, degradados ni cada estado posible. En escritorio y móvil se verificaron navegación ADMIN y cámaras en sesiones locales con respuestas simuladas.

En el servicio publicado se comprobó la configuración de permisos de la función SQL y se abrió y cerró el espacio limitado dos veces, sin vincularse ni consultar registros. Duraciones de entrada puntuales de 9,43 s y 3,87 s desde el entorno de trabajo, con 2,60 s acumulados hasta completar TLS en la segunda solicitud. No constituyen mediciones representativas de dispositivos ni evidencia de estabilidad. Faltan aceptación en equipos físicos y validación del circuito completo en un proyecto aislado antes del uso clínico.

## Despliegue y reversión

1. Verificar respaldo y versión previa. Aplicar una sola vez la migración 20261226052719 en supabase/migrations, idéntica a v341/setup.sql. Requiere las tablas y el limitador de v337. El procedimiento SQL solo admite ejecución del rol de servicio y el esquema privado tiene RLS. El acceso de la función pública se comprueba dentro del manejador.
2. En un gestor seguro, generar sal de 16 bytes y derivar 32 bytes con los parámetros indicados. Mediante el administrador de la base, configurar la fila única hc341.gate con id verdadero, sal y resumen en hexadecimal. Para rotarla reemplazar los dos valores y eliminar las visitas en la misma transacción. No incluir valores en el repositorio.
3. Desplegar hospitalito-setup desde supabase/functions con verify_jwt desactivado. Valida la clave pública de aplicación y las autorizaciones de cada acción. La clave AES-GCM se deriva con HKDF por institución desde HC341_HISTORY_SECRET o, si falta, desde SUPABASE_SERVICE_ROLE_KEY del entorno. Antes de cambiar el secreto de origen o introducir otro, respaldar la clave fuera de la base y recifrar el historial en un entorno seguro. De otro modo se perderá el acceso a las iniciales. Confirmar en staging el alta, los límites y el cambio de claves con dos equipos.
4. Publicar el frontend, el service worker y el manifiesto de versión juntos. Para volver, restaurar esos archivos desde v340, retirar la función de borde y ejecutar v341/rollback.sql. Se preservan las configuraciones, el historial cifrado, la auditoría y la revocación. Una reversión no restaura claves rotadas ni sesiones revocadas. Para reactivar, restaurar únicamente la definición de hc341_setup y sus permisos, y volver a desplegar la función.
