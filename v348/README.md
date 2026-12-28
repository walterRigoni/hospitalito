# Hospitalito v348 · 28 de diciembre de 2026

Actualización visual sobre la v347 publicada (e4cf43ed677100af8e2d79ee4294f2af1003dfda). Conserva los flujos anteriores y no requiere cambios en Supabase.

## Diagnóstico

En la prueba de escritorio a 1520 × 880 píxeles CSS con texto grande, la regla de accesibilidad tomaba el tamaño del contenedor. El censo seguía reservando 30 px para nombres que ocupaban 37 px. En Laboratorio, solicitudes y valores tenían tamaños de 17 y 10,5 px respectivamente. La opción grande ahora usa tamaños definidos por tipo de contenido. Se conservan las preferencias de cada usuario.

## Ajustes

- El nombre del paciente ocupa una columna flexible. La cama y la terminación del DNI comparten otra columna. Se reservó espacio para alarmas y se permite que una fila crezca para mostrar nombres largos. Confirmar la identidad en el membrete completo.
- El buscador, las pestañas y los títulos clínicos recuperan proporciones compactas. Las campanas de pestaña miden como mínimo 17 px.
- Los nombres de los análisis y sus resultados usan 13 px en modo normal y 14,5 px en modo grande con escala de navegador predeterminada. Se conservan las unidades y referencias. En pantalla se omite el título repetido únicamente cuando el grupo contiene una determinación con el mismo nombre.
- Ajustes de legibilidad en Microbiología e Imágenes. En Monitoreos, el panel angosto distribuye sus valores en dos columnas.
- La lógica clínica y los datos guardados quedan sin cambios.

## Control reproducible

Usar Node 24, Playwright, Chromium, Python 3 y @electric-sql/pglite 0.3.15. Se puede indicar el navegador mediante BROWSER_EXECUTABLE. Ejecutar desde la carpeta del proyecto.

    python3 v348/build.py
    node tests/layout-v348.cjs
    node probar-v348.cjs
    node tests/usability-v310.cjs
    HC306_BROWSER=1 node tests/workflow-v306.cjs
    node tests/rounds-v346.cjs
    node tests/portal-camera.cjs

La prueba de disposición usa diez pacientes inventados y peticiones interceptadas. Controla el censo y Laboratorio en ambos temas, con y sin ampliación, en anchos de 320, 390, 820, 1024, 1366, 1520 y 1920 px. También recorre 20 módulos médicos por ancho, comprobando el desborde de la página y del panel, las pestañas, las opciones de estudio y las filas de resultados. En el control de escritorio a partir de 1366 × 768 entraron las diez camas de ensayo. Con más nombres largos puede requerirse desplazamiento vertical.

Las capturas son de la prueba aislada, por lo que pueden mostrar avisos de sincronización. No se comprobó cada combinación de tipografía o zoom, ni teléfonos físicos. Estas pruebas no acreditan sincronización entre equipos ni aptitud asistencial.

Para revertir, restaurar index.html, version.json y service-worker.js del commit de origen y volver a publicar juntos.
