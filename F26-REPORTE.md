# F26 — La colección es protagonista
- Solicitud: en la captura a 1366 × 800 la colección empezaba fuera de pantalla. Mantener opciones, disminuir cabecera y zonas de control.
- Tres portadas destacadas del mismo tamaño en una franja editorial; renovación, apertura de ficha y selección F21 intactas. Título, acciones, menú y estilo conservados.
- Nueve destinos accesibles en una barra compacta que agrupa las acciones en una sola fila cuando el ancho lo permite; indicadores en línea, campos y filtros más densos, resultados y resumen móvil compactados. En móvil los nueve destinos están en un desplegable explícito, accesible con un toque; no se elimina ninguna opción.
- Presupuesto visual comprobable: cabecera <=155 px de escritorio; comienzo de carátulas <=440 px a 1366 × 800 con biblioteca completa; fila de carátulas visible. En consulta <=530 px; móvil <=710 px. Se prueba el estado conectado sin banner sin usar credenciales reales.
- No se cambia la densidad de rejilla elegida, colección, credenciales, Discogs ni lógica de sincronización.
- PWA v78: hashes del shell regenerados.
- Primera candidata descartada: Firefox midió 456 px hasta las carátulas, fila completa visible, pero superaba el objetivo de 440 px. Cabecera y barra de destinos reducidas de nuevo.
- Segunda candidata: Firefox escritorio 394,4 px hasta la colección, primera fila completa a 642,9 px; cabecera 107 px. Descartada solo por exceso de altura en móvil (791,8 px). Desplegable explícito de herramientas móvil y cabecera móvil reorganizada; prueba de los nueve destinos visible al desplegar.
- Pruebas de navegador: suite F18 ampliada para 1366×800, móvil, rotación y regresiones. Publicar solo con CI íntegra.
