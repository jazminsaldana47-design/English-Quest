# English Quest — versión 0.1

Prototipo PWA para practicar inglés en primaria desde tabletas Android, iPad y computadora.

## Incluye
- Navegación Inicio / Classroom Battle / Practice / Teacher.
- Competencia local por equipos con temporizador y puntuación automática.
- Actividad de listening con voz del dispositivo cuando el navegador lo soporta.
- Speaking con grabación y reproducción local cuando hay HTTPS y permiso de micrófono.
- Actividades sencillas de reading y writing.
- Panel docente con resultados locales y exportación CSV.
- Manifiesto PWA y service worker para caché básica.

## Importante: límites de esta versión
- Los equipos se turnan en **una misma tableta**. Aún no existe sincronización en vivo entre cinco tabletas.
- Los datos se guardan en el dispositivo/navegador donde se realiza la actividad; no se comparten automáticamente con el iPad docente.
- La grabación de speaking se reproduce localmente y no se sube a un servidor ni se califica automáticamente.
- La síntesis de voz y la grabación dependen del navegador, permisos y voces instaladas.
- El caché offline requiere abrir primero la app desde una dirección HTTPS y cargarla una vez.
- La fuente tipográfica externa puede no aparecer sin internet; se usan fuentes de respaldo.

## Cómo probarla gratis
1. Descomprime la carpeta.
2. Publica sus archivos en un alojamiento HTTPS estático, por ejemplo GitHub Pages.
3. Abre la URL en Chrome de Android o Safari/iPadOS.
4. En Android: menú de Chrome > **Instalar aplicación** o **Añadir a pantalla de inicio**.
5. Abre la app una vez con internet para que el service worker guarde los archivos.
6. Después prueba el modo avión para verificar qué partes siguen disponibles.

También puedes probarla en una computadora con un servidor local (por ejemplo `python -m http.server 8000`) y abrir `http://localhost:8000`. Para probar micrófono, usa HTTPS o localhost.

## Próximas fases recomendadas
- v0.2: conexión de sala con código, sincronización de preguntas y marcador entre 5 tabletas y el dispositivo docente.
- v0.3: banco editable de preguntas por grado, unidad y habilidad; importación/exportación.
- v0.4: evaluación de speaking con rúbrica docente, y reconocimiento de voz opcional tras pruebas de compatibilidad.
- v0.5: cuentas docentes, reportes por grupo y respaldo en Supabase.
- Fase posterior: empaquetado Android APK si la PWA ya cubre las necesidades.

## Privacidad
No introducir nombres completos, fotografías, datos sensibles ni información identificable de menores en este prototipo. Las grabaciones no se guardan permanentemente; se mantienen en memoria durante la sesión.
