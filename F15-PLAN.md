# Discoteca F15 Private Edition

Objetivo: evolucionar sin reescribir ni poner en riesgo la aplicación publicada. Discogs manda sobre la edición física; datos personales/manuales son soberanos. Sin costes recurrentes, sin recomendaciones automáticas intrusivas, sin publicar antes de W8. Las funciones existentes se auditan antes de ampliarlas. Cada entrega requiere pruebas funcionales, no solo detección de símbolos.

## Matriz de las 60 mejoras
| ID | Entrega | Fase |
|---|---|---|
| 01 | Biblioteca visual y densidad adaptable | W4 |
| 02 | Ficha premium con ambiente derivado de portada | W4 |
| 03 | Vista de artista y navegación local | W4 |
| 04 | Buscador universal y comando ⌘K | W4 |
| 05 | Interfaz móvil y zonas táctiles | W4 |
| 06 | Colecciones inteligentes optativas | W5 |
| 07 | Pendientes de escucha | W5 |
| 08 | Radar de conciertos y novedades voluntario | W5 |
| 09 | Ayuda de compra con edición verificada | W5 |
| 10 | Valor de colección con fuente, fecha y moneda | W5 |
| 11 | Mapa musical personal sin geolocalización forzada | W6 |
| 12 | Cronología de adquisiciones | W5 |
| 13 | Comparación de ediciones sin fusionar ejemplares | W5 |
| 14 | Créditos relacionados con fuente | W6 |
| 15 | Revista musical local | W6 |
| 16 | Exportación visual sin secretos | W6 |
| 17 | Pantalla de escucha Hi-Fi, sin reproducción de música | W6 |
| 18 | Reconocimiento por foto voluntario, alternativas locales | W5 |
| 19 | Seguimiento de deseos | W5 |
| 20 | Huecos de discografía con incertidumbre explícita | W5 |
| 21 | Índices de búsqueda con invalidación correcta | W2 |
| 22 | Render acotado y virtualización solo si benchmark la justifica | W2 |
| 23 | Caché acotada de arte público | W2 |
| 24 | Precarga de ficha adyacente sin peticiones indiscriminadas | W2 |
| 25 | Deduplicación de peticiones | W2 |
| 26 | Worker solo donde mediciones justifiquen | W2 |
| 27 | Sincronización incremental y agrupada sin alterar formato remoto | W2 |
| 28 | Caché de proveedores con aislamiento y TTL | W2 |
| 29 | Instrumentación local de rendimiento sin telemetría | W2 |
| 30 | Inicio local inmediato y sincronización en segundo plano segura | W2 |
| 31 | Escrituras locales atómicas | W1 |
| 32 | Historial versionado acotado | W1 |
| 33 | Deshacer con protección de concurrencia | W1 |
| 34 | Copias versionadas, límites y verificación | W1 |
| 35 | Restauración por disco sin sobrescribir cambios ajenos | W1 |
| 36 | Hashes e integridad | W1 |
| 37 | Conflictos de sincronización, impedir pérdida silenciosa | W1 |
| 38 | Actualización PWA recuperable | W1 |
| 39 | Backup de credenciales cifrado opcional e independiente | W1 |
| 40 | Diagnóstico y recuperación sin secretos | W1 |
| 41 | Autoridad de Discogs sobre Release exacto | W3 |
| 42 | Procedencia de campos | W3 |
| 43 | Conflicto de campos visible | W3 |
| 44 | Normalización conservadora | W3 |
| 45 | Enriquecimiento idempotente y manual protegido | W3 |
| 46 | Reparación de incompletos sin bucles | W3 |
| 47 | Duplicados físicos frente a ejemplares | W3 |
| 48 | Portadas con fuente y resolución | W3 |
| 49 | Adaptadores independientes de proveedores | W3 |
| 50 | Auditorías silenciosas de calidad | W3 |
| 51 | Iconografía SVG unificada | W7 |
| 52 | Microanimaciones y reduced motion | W7 |
| 53 | Skeletons que no simulan colección vacía | W7 |
| 54 | Transiciones no bloqueantes | W7 |
| 55 | Menús contextuales accesibles | W7 |
| 56 | Atajos sin interferir con entrada de texto | W7 |
| 57 | Multiselección con confirmación y undo | W7 |
| 58 | Vistas persistentes | W7 |
| 59 | Modo concentración voluntario | W7 |
| 60 | Accesibilidad, teclado y VoiceOver | W7 |

## Gates secuenciales
- W0: identidad del HEAD, rama separada, inventario, revisión MCI, baseline estática y navegador.
- W1: fallo de escritura/quota, interrupción, conflictos entre pestañas, recarga, recovery, PWA, credenciales; datos intactos.
- W2: medir inicio, búsqueda, render y memoria con 250/1000/5000 fichas sintéticas; comparar bajo condiciones equivalentes.
- W3: fixtures de Release/Master, ediciones parecidas, campo manual, errores/rate limit, repetición sin efectos.
- W4–W7: pruebas de navegador por función, escritorio/móvil, teclado, offline, screenshots visuales, no peticiones/escrituras inesperadas.
- W8: CI completa, revisión de cuatro documentos, comparación con main actualizado y hash exacto de datos.json, pruebas de actualización desde F14 y rollback recuperable. Publicación solo tras gates; no aceptar un resultado no ejecutado como PASS.

Si main cambia por sincronización personal, incorporar su versión de datos sin mezclar ni revertir el archivo. No usar credenciales reales en fixtures.
