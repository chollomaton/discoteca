# F17 — navegación y acabado visual
Checkpoint: a631131 (producción F16, 306 fichas en el momento de abrir la rama).
- Menú lateral ampliado/compacto con misma identidad visual, iconos coherentes, búsqueda, añadir, navegación, recuentos, accesos a Hi-Fi/Audiophile/tienda/selección/azar y estado de sincronización.
- Se reutilizan exactamente los nodos y handlers existentes. El menú compacto es una preferencia local separada, no toca credenciales ni datos.
- Filtros rápidos usan los criterios de colección ya establecidos (favoritos >=4, escuchas registradas). El filtro rápido mantiene orden, agrupación y modo; restablece otros filtros para una selección inequívoca. Pulsarlo otra vez vuelve a Todo.
- Ajustes buscables por palabras, título, descripción y sección; estado de conexión y avisos permanecen visibles y zona delicada no se abre automáticamente.
- Navegación móvil mantiene los cuatro destinos y el modo tienda identificado; conserva modo clásico.
- Pruebas con fixtures aislados, 320/390/768/1099/1100/1440, Chromium/WebKit/Firefox, sin acceder a secretos ni datos reales. Previene colección vacía aparente: sin copia válida se indica «Sin confirmar» y los contadores no aparecen.
- No se añaden proveedores, costes, telemetría ni escrituras de red. Publicación solo con CI integral verde.
