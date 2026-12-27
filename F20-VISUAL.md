# F20 — corrección visual compacta
- Petición específica: reducir la separación vertical del menú y mejorar el acabado sin aumentar funciones.
- Escritorio con ratón: filas de 32 px y separación de 1 px, cabecera y acciones principales más compactas, secciones y pie de estado discretos. Objetivo de las pruebas: todas las acciones y estado visibles sin desplazamiento a 1280×720. En pantalla táctil se mantienen objetivos de 44 px.
- Biblioteca: cabecera menos alta, CTA de escucha más visible, búsqueda secundaria en la misma zona, carátulas y filtros más arriba; sin retirar accesos ni alterar datos. Claro y oscuro tienen ambientes grafito/marfil propios; las paletas opcionales siguen funcionando.
- Panel mensual y deseos: reducidos tamaños, márgenes y bloques; los precios y su procedencia se mantienen. En móvil se evita la cabecera desproporcionada.
- Cambios visuales circunscritos a Signature; no nuevas funcionalidades, dependencias, credenciales, automatizaciones, proveedores ni modificaciones de datos.json.
- Validación: contratos de F15–F19, geometría real del menú (32–34 px, gaps ≤3, viewport 720 px), acceso a búsqueda, claro/oscuro y capturas reales en tres motores. PWA v72, publicar solo con CI completa y revisión visual.
