# Discoteca F15 Private Edition — informe de aceptación
Fecha: 25/12/2026. Repositorio chollomaton/discoteca. PR #26.

## Estado y custodia

60/60 criterios del plan cubiertos en checkpoints W1–W7. No equivalen a 60 funciones independientes: se reutilizaron funciones F14 compatibles y se descartaron mecanismos injustificados por medición. W8 validó la entrega completa: CI #613 SUCCESS 68/68. El commit de código aceptado W7 es `34e9cd51f567e2ddb965c7573499b56aebc5d560`; el checkpoint de validación integral es `fb5f40f72e7312b2edf0c282414cee79b20ea87f`. El commit de producción será el merge de PR #26 y se consignará en su cierre verificable. No se escribe ni incluye datos.json en el diff de F15.

| Gate | Checkpoint | CI |
| --- | --- | --- |
| W0 | 2673314 / 1885506 | #578 |
| W1 | 7aaf7e7 | #589 · 56 pasos |
| W2 | 7bee93b | #592 · 58/58 |
| W3 | d657da7 | #598 · 59/59 |
| W4 | 292c62a | #599 · 60/60 |
| W5 | a7245a2 | #604 · 62/62 |
| W6 | 36248c2 | #607 · 64/64 |
| W7 | 34e9cd5 | #609 · 66/66 |
| W8 | fb5f40f | #613 · 68/68 |

## Matriz de los 60 criterios

| ID | Entrega | Gate de aceptación | Alcance / decisión |
| --- | --- | --- | --- |
| 01 | Biblioteca visual y densidad adaptable | #599 · diseño y navegación | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 02 | Ficha premium con ambiente derivado de portada | #599 · diseño y navegación | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 03 | Vista de artista y navegación local | #599 · diseño y navegación | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 04 | Buscador universal y comando ⌘K | #599 · diseño y navegación | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 05 | Interfaz móvil y zonas táctiles | #599 · diseño y navegación | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 06 | Colecciones inteligentes optativas | #604 · colección/compra | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 07 | Pendientes de escucha | #604 · colección/compra | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 08 | Radar de conciertos y novedades voluntario | #604 · colección/compra | Consulta voluntaria; sin GPS/notificaciones automáticas. |
| 09 | Ayuda de compra con edición verificada | #604 · colección/compra | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 10 | Valor de colección con fuente, fecha y moneda | #604 · colección/compra | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 11 | Mapa musical personal sin geolocalización forzada | #607 · experiencia musical | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 12 | Cronología de adquisiciones | #604 · colección/compra | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 13 | Comparación de ediciones sin fusionar ejemplares | #604 · colección/compra | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 14 | Créditos relacionados con fuente | #607 · experiencia musical | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 15 | Revista musical local | #607 · experiencia musical | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 16 | Exportación visual sin secretos | #607 · experiencia musical | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 17 | Pantalla de escucha Hi-Fi, sin reproducción de música | #607 · experiencia musical | Pantalla manual, no reproduce ni controla el equipo. |
| 18 | Reconocimiento por foto voluntario, alternativas locales | #604 · colección/compra | Alternativa local gratuita; reconocimiento remoto solo con clave propia y consentimiento explícito, puede tener coste por uso. |
| 19 | Seguimiento de deseos | #604 · colección/compra | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 20 | Huecos de discografía con incertidumbre explícita | #604 · colección/compra | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 21 | Índices de búsqueda con invalidación correcta | #592 · benchmark pareado | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 22 | Render acotado y virtualización solo si benchmark la justifica | #592 · benchmark pareado | Render acotado y paginación; sin nueva virtualización innecesaria. |
| 23 | Caché acotada de arte público | #592 · benchmark pareado | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 24 | Precarga de ficha adyacente sin peticiones indiscriminadas | #592 · benchmark pareado | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 25 | Deduplicación de peticiones | #592 · benchmark pareado | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 26 | Worker solo donde mediciones justifiquen | #592 · benchmark pareado | Evaluado: no introducir Worker adicional sin justificación medida. |
| 27 | Sincronización incremental y agrupada sin alterar formato remoto | #592 · benchmark pareado | Coalescencia e incremental local, no API delta incompatible con GitHub Contents. |
| 28 | Caché de proveedores con aislamiento y TTL | #592 · benchmark pareado | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 29 | Instrumentación local de rendimiento sin telemetría | #592 · benchmark pareado | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 30 | Inicio local inmediato y sincronización en segundo plano segura | #592 · benchmark pareado | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 31 | Escrituras locales atómicas | #589 · seguridad y recuperación | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 32 | Historial versionado acotado | #589 · seguridad y recuperación | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 33 | Deshacer con protección de concurrencia | #589 · seguridad y recuperación | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 34 | Copias versionadas, límites y verificación | #589 · seguridad y recuperación | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 35 | Restauración por disco sin sobrescribir cambios ajenos | #589 · seguridad y recuperación | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 36 | Hashes e integridad | #589 · seguridad y recuperación | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 37 | Conflictos de sincronización, impedir pérdida silenciosa | #589 · seguridad y recuperación | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 38 | Actualización PWA recuperable | #589 · seguridad y recuperación | Recarga/PWA y rollback anterior verificados; W8 amplía a F14 exacta. |
| 39 | Backup de credenciales cifrado opcional e independiente | #589 · seguridad y recuperación | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 40 | Diagnóstico y recuperación sin secretos | #589 · seguridad y recuperación | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 41 | Autoridad de Discogs sobre Release exacto | #598 · identidad y datos | Release explícito o versión de la cuenta personal Discogs; ambigüedad no se adivina. |
| 42 | Procedencia de campos | #598 · identidad y datos | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 43 | Conflicto de campos visible | #598 · identidad y datos | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 44 | Normalización conservadora | #598 · identidad y datos | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 45 | Enriquecimiento idempotente y manual protegido | #598 · identidad y datos | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 46 | Reparación de incompletos sin bucles | #598 · identidad y datos | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 47 | Duplicados físicos frente a ejemplares | #598 · identidad y datos | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 48 | Portadas con fuente y resolución | #598 · identidad y datos | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 49 | Adaptadores independientes de proveedores | #598 · identidad y datos | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 50 | Auditorías silenciosas de calidad | #598 · identidad y datos | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 51 | Iconografía SVG unificada | #609 · acabados | Biblioteca SVG existente unificada por estilo y semántica decorativa. |
| 52 | Microanimaciones y reduced motion | #609 · acabados | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 53 | Skeletons que no simulan colección vacía | #609 · acabados | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 54 | Transiciones no bloqueantes | #609 · acabados | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 55 | Menús contextuales accesibles | #609 · acabados | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 56 | Atajos sin interferir con entrada de texto | #609 · acabados | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 57 | Multiselección con confirmación y undo | #609 · acabados | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 58 | Vistas persistentes | #609 · acabados | Preferencias visuales, filtros y orden locales; búsqueda no persiste por privacidad. |
| 59 | Modo concentración voluntario | #609 · acabados | Criterio cubierto; detalle de pruebas en F15-TESTS.md. |
| 60 | Accesibilidad, teclado y VoiceOver | #609 · acabados | Teclado, semántica y Chromium; VoiceOver/Safari físicos no certificados. |

## Rendimiento e integridad

Benchmark W2 #592 frente a W1, misma máquina y Chromium, 5000 fichas sintéticas: inicio 461→324 ms; búsqueda 21,5→2,8 ms; render 33→20,3 ms; 80 nodos iniciales, cero tráfico externo inicial; heap 31,2→32,7 MiB. Entrar a estadísticas sube de 28,4 a 76 ms por cálculo diferido. Magnitudes no extrapolables a todos los dispositivos. CI integral #613: 5000 fichas, inicio 365→328 ms, búsqueda 16,3→2,4 ms, render 27,6→17,9 ms, orden 3,9→2,2 ms, heap 31,2→33,8 MiB, estadísticas 19,8→55,3 ms, 80 nodos, cero tráfico externo inicial y datos iguales.

La prueba Chromium de release ejecutó exacta F14 productiva v64, F15 v65, recarga, offline, reconexión, rollback F14, regreso F15 y reapertura de perfil persistente; seis tokens sintéticos y configuración de destino intactos, notas, estado, escuchas, distintas ediciones y deseos conservados, cero PUT. Guardián PR #613: 306 registros, SHA-256 1d41dcd84219cd8273e5896d91401576b77529eb06f4b54d3c9f88cbff9e533b conservado en merge virtual.

MCI PRO: reutilizado el aprendizaje de transacciones y journal COMMITTED, control de versiones/estado obsoleto y pruebas con dos conexiones reales; adaptación al modelo sin framework, no incorporación de código comercial ni dependencias de escritorio. 

El repositorio contiene una colección existente de 306 fichas en el momento de revisar. Durante el desarrollo main recibió sincronizaciones legítimas. Se conserva el blob más reciente en la fusión; no se copia de vuelta la versión histórica de la rama. El baseline F14 es 4f3a194; el rollback de código se realiza sin revertir cambios posteriores de datos. No se usaron claves reales.

## Límites deliberados

- F15 Private Edition es de uso personal, no convierte un repositorio público en privado. La visibilidad existente del repositorio y Pages no se modifica; no incluir credenciales ni datos privados adicionales.
- Las pruebas reales de navegador se ejecutan en Chromium automatizado con fixtures. No se certifican Safari/VoiceOver físicos ni proveedores con credenciales personales. La primera recarga real en el dispositivo del propietario queda fuera del test automatizado.
- Los datos de proveedores pueden ser incompletos, las relaciones de crédito no identifican homónimos, cotizaciones no son tasaciones garantizadas y Discogs puede limitar peticiones. Se indica incertidumbre sin inventar edición.
- No hay reproducción musical, integración de control Hi-Fi, geolocalización forzada, servicios recurrentes nuevos, analítica remota ni notificaciones automáticas. Reconocimiento remoto de foto conserva su opt-in y posible cargo por uso de la clave propia.
- No se garantiza recuperación frente a pérdida física de todos los almacenes sin backup exportado; el hash comprueba integridad, no autenticidad criptográfica.
- Si se revierte, restaurar solamente el código mediante el merge de F15 y mantener los commits posteriores de datos; para volver a publicar usar versión SW distinta y verificar hashes. No borrar localStorage/IndexedDB como método de actualización.

Evidencia detallada y fallos corregidos: F15-STATUS.md, F15-TESTS.md y F15-DECISIONS.md. Las CI no verdes no se aceptaron como gates.
