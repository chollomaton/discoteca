# Discoteca F24 — Collector & Audiophile Edition
- F24.1: Universo musical (rama independiente, sin escrituras). Implementado.
- F24.2: Galería Studio Display, implementado.
- F24.3: Laboratorio de escucha Hi-Fi, implementado.
- F24.4: Colección tridimensional, implementado.
- F24.5: Pasaporte del disco, implementado.

## F24.1
- Entrada directa desde Biblioteca (reemplaza el acceso de mapa, conservando el mapa geográfico en la ventana y el buscador universal). No añadir filas al menú.
- Constelación centrada en un artista, hasta seis vecinos por página, selección/búsqueda, filtro créditos/sellos, historial de exploración, listado accesible y evidencia por disco.
- Discogs: prioridad a créditos musicales de la edición exacta identificada. MusicBrainz: solo Release enlazado y sin créditos musicales utilizables de Discogs exactos. Los antiguos créditos Discogs sin referencia se conservan como pistas por confirmar, nunca como Release acreditado; se descartan contradicciones, deseos y roles no musicales. No se cruzan proveedores ni se inventan colaboraciones, identidades o influencias. Los homónimos se separan si hay IDs distintos, y los ejemplares sin ID solo se agrupan por nombre si no hay IDs en conflicto. Sellos por coincidencia del texto de ficha local; no identidad corporativa acreditada.
- Evidencia auditable (nombre, rol, fuente, discos de ambos lados y enlace a Release cuando procede, pistas antiguas señaladas individualmente), sin consultar servicios externos en directo. Arte ya registrado; sin nuevas credenciales, automatismos, costes ni dependencias. Se usa índice invertido y no se materializa un grafo de todos contra todos.
- PWA v76. Gate: tests de identidad/procedencia y escala, navegador real tres motores con fixtures sintéticos, capturas escritorio/móvil/claro/oscuro, regresión integral, garantía de no modificar datos.json ni credenciales. Publicación después de CI y revisión visual.

## F24.2 · Studio
- Galería individual y tríptico, luz ambiental, navegación por teclado y controles explícitos de rotación (10/20/45 segundos), modo ampliado y Fullscreen API cuando el navegador lo permite. Se pausa al ocultar la página, abrir ficha o navegar manualmente; se limpia al cerrar. Dimensiones de los archivos reales disponibles, no se inventa una fuente 4K.
## F24.3 · Laboratorio
- Comparación de dos ejemplares físicos distintos; identificación Discogs de Release si es coherente, pista de referencia, cinco escalas subjetivas de 1–5 con opción sin calificar, preferencia, fecha, equipo, ajustes, impresiones e historial.
## F24.4 · Estantería
- Acceso opcional Vista 3D desde Biblioteca. Hasta cinco carátulas en perspectiva, búsqueda, teclado, acceso directo a ficha, pasaporte y galería. Sin animación automática; respeta movimiento reducido.
## F24.5 · Pasaporte
- Datos existentes del ejemplar en lectura, enlace al Release coherente, lugar de compra, recuerdos fechados (escucha, conservación, impresión, valoración), dos fotos opcionales por ejemplar comprimidas a JPEG y sin metadatos de origen. Se conserva la separación física de copias.
## Custodia y aceptación
- Módulo separado js/studio.js, declarado en HTML, manifiesto PWA y contratos de módulos; no se amplían los límites existentes. Ninguna modificación de datos.json, código de credenciales, sincronización, proveedores o rutas de edición.
- Estudio privado guardado localmente por destino. Exportación, recuperación del contenido ilegible, importación estricta, copia previa a restaurar, protección ante cuota y escrituras concurrentes. Límite 1,5 millones de caracteres; 300 sesiones, 120 recuerdos y 2 fotos por ejemplar. No sincroniza automáticamente entre dispositivos; exportar/importar para trasladar datos. No credenciales en el respaldo.
- Sin costes recurrentes, pistas inventadas ni conexiones nuevas. Eversolo pendiente de dispositivo real.
- Validación: pruebas estáticas y unitarias; tres motores de navegador con fixtures sintéticos, resolución disponible, responsive, galería, teclado, laboratorio, persistencia, fotos, exportación, recarga y ausencia de escrituras de colección. No publicar hasta CI integral verde.
