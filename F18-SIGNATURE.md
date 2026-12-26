# F18 — Signature Edition
## Checkpoint y alcance
- Producción de partida: 9b21e3663e88dbc0e489ef338ff258943f9aa63e (F17); los cambios posteriores a ese checkpoint en main son de la colección, no del código. La rama no modifica datos.json.
- Identidad cálida grafito/marfil/champán (claro y oscuro); conserva la semántica de éxito/error/advertencia y la apariencia clásica. Las paletas de portada de F16 aún son opcionales.
- Cabecera editorial, portada principal y dos secundarias, artista bajo portada, acción de escucha protagonista, siete accesos secundarios agrupados sin clonar handlers. Sin imágenes de terceros nuevas.
- Controles, KPIs, tarjetas, biblioteca, ficha, artista, estadísticas, buscador, ajustes, paginación, Hi-Fi y navegación móvil refinados.
- Selector de densidad a pie de biblioteca, recuento real del resultado y del rango de página, limpiar filtros sin cambiar orden/agrupación/modo. Acciones contextuales con el menú rápido ya existente; no aparecen en selección múltiple.
- Última sección pública (colección/deseos/estadísticas), posición y página, localmente; preferencia reversible. Los filtros siguen utilizando el almacenamiento previo. No se guarda búsqueda escrita, modal, credenciales ni datos de colección en el nuevo almacenamiento de vista. Arranque sin copia válida siempre en colección y avisos en deseos/estadísticas.
- Decodificación asíncrona de imágenes premium, dimensiones reservadas y carga incremental conservada. No se inventa resolución ni se modifica la portada registrada. La consulta de carátula original Discogs sigue siendo voluntaria.
- No se cambia el motor de sincronización, autoridad Discogs ni configuración. No se añaden servicios, costes, fuentes remotas, audio, telemetría ni dependencias runtime.
## Pruebas
- Batería de contratos original y F18: esquema de reanudación, límites y opt-out.
- Navegadores Chromium/WebKit/Firefox: fixtures sintéticos originales, controles, claro/oscuro, reanudación, filtros, no token, ausencia de mutaciones, capturas de escritorio/móvil/ficha/ajustes/Hi-Fi/estadísticas.
- PWA v70 con integridad del shell. Publicar únicamente cuando toda la CI y la revisión visual resulten correctas.
