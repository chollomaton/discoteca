# Estado F15 — 2026-12-25
Rama: codex/f15-private-edition. Base/rollback: 4f3a1948b144596522e7ee3d67e430a909726bf9.
datos.json: 306 registros, SHA-256 3d2a33b63068f8e7a39fea5c4a616fd441a6a2266b5e32c8403107efa7fbdca7.
PR #26. W8 aceptado. Fusión autorizada tras revalidación de este cierre documental sin cambiar la aplicación.

| Gate | Estado |
|---|---|
| W0 | PASS: checkpoint 2673314 y baseline 1885506, CI #578 verde |
| W1 | PASS: checkpoint 7aaf7e7271c1b4f67ab1cd27656c20611496bc7d, CI #589 verde (56 pasos) |
| W2 | PASS: checkpoint 7bee93b41daa5efac1ee2e89552b9913c25bb241, CI #592 verde 58/58 |
| W3 | PASS: checkpoint d657da78f13f4042f4483edaf6f296d349f72930, CI #598 verde 59/59 |
| W4 | PASS: checkpoint 292c62a814fe94b9da08e48d4b2f0aa2c503a4e5, CI #599 verde 60/60 |
| W5 | PASS: checkpoint a7245a2537da26e80288f17e9d674d6f5f0d22d0, CI #604 verde 62/62 |
| W6 | PASS: checkpoint 36248c24d34d47f5039f381abcf71f2791dfd8b2, CI #607 verde 64/64 |
| W7 | PASS: checkpoint 34e9cd51f567e2ddb965c7573499b56aebc5d560, CI #609 verde 66/66 |
| W8 | PASS: checkpoint fb5f40f72e7312b2edf0c282414cee79b20ea87f, CI #613 verde 68/68 |

## Historial de aceptación y decisiones

| ID | Estado W1 |
|---|---|
| 31 | Transacción primaria + recuperación IndexedDB, captura inmutable y fallback reciente validados. CAS ordinario y cola verificados en Chromium. |
| 32 | Historial de operaciones (hasta 6 y 8 MiB), verificado en dos pestañas. |
| 33 | Undo con CAS y bloqueo ante estado obsoleto; probado en Chromium. |
| 34 | Copias versionadas, verificadas y exportables; último punto grande fuera del historial. |
| 35 | Restauración individual de ID borrado sin reemplazar otros; probado. |
| 36 | SHA-256 para snapshots de operaciones y shell; hash no es firma. |
| 37 | Credenciales revisionadas, conflictos en operaciones protegidas CAS; CAS ordinario, preflight PUT y bloqueo de conflicto verificados; cero PUT tras conflicto. |
| 38 | Recarga y actualización PWA probadas; Rollback al checkpoint F15 anterior, shell incoherente rechazado y regreso a candidato verificados. |
| 39 | Copia cifrada opcional de credenciales; descifrar solo rellena formulario, sin guardado automático. |
| 40 | Recuperación local y diagnóstico existente; Borrador conflictivo exportable desde Archivo, registro existente saneado; recuperación del borrador tras recarga verificada. |

Vaciado total y reemplazo: tres rutas de vaciado confirmadas con checkpoint + CAS, rechazo sin confirmación y obsoleto, undo, empty_confirmed y límite de 400 tombstones verificados. No se ha operado sobre la colección real.

W1 y W2 cerrados. Metodología W2: medir por separado inicio, búsqueda, render, CPU/memoria y operaciones de escritura bajo condiciones equivalentes; priorizar índices, evitar recomputaciones y reducir solicitudes. No adoptar Worker/virtualización adicional sin mediciones. Restantes IDs 01–20 y 41–60 pendientes de desarrollo/auditoría F15; no marcar como completados aunque existan parcialmente en F14.

Producción sin modificar. No hay commit de producción F15. No se han usado credenciales reales ni escrito datos.json.

Producción avanzada independientemente por sincronización de usuario: main b1a7636dcfb95691c643d20d610639ac05fd020c (solo datos.json, SHA-256 ba2a11054a739bfa0d956169be51404af89b3da9eef0a88263e0b2764f1439a3 al comprobar). La rama F15 mantiene intacta la copia W0; para publicación, preservar la versión más reciente de main y verificar que el PR no cambia datos.json respecto al ancestro común. CI #586 no aceptado (fallo de montaje del test nuevo); corregido y CI #589 pasa.

W2 candidato A: 21, 22 y 30 probados, medición pareada 29. Candidato B: 23, 24, 25, 27, 28, panel 29; 26 evaluado sin Worker (no justificado). CI #592 completa PASS; limitaciones: imágenes públicas CORS anónimo en memoria, API GitHub JSON completo, no cambios en esquema. El estado de producción ha avanzado independientemente a 036a48058de225e6e1ce8f675f3ecaf66205b85f; no alterar datos reales.

W3 candidato A en validación: 41–45 y 48 parcialmente cubiertos; procedencia, conflictos, autoridad Release exacto, normalización conservadora e idempotencia. W3 no cerrado.

W3 A: 15769d6, CI #594 no aceptada por dos comparaciones visuales históricas; nueva prueba de autoridad exacta y demás regresiones pasan. Candidato B: ausencias explícitas según Release, diagnóstico diferenciando ejemplares y ediciones, formulario borrador con fuente y manual, complemento separado; nueva CI pendiente. No avanzar a W4 hasta superar W3.

Candidato B 849cfaf: CI #595 SUCCESS 59/59; W3 C cierra rutas alternativas Apple/MusicBrainz y guardias de consulta. W3 todavía pendiente CI C.

W3 D: cierre de rutas antiguas de fusión e importación; tras validación integral de este bloque, detener el trabajo según indicación de Carlos. W4–W8 no se iniciarán.

W3 C validado en #596 59/59. D pasó su regresión de identidad/fusión, pero #597 no se acepta por carrera en desconexión. E corrección acotada a confirmación tras escrituras; detener al concluir su CI. Último checkpoint totalmente verde: 2f94387.

Reanudado 2026-12-25 por indicación de Carlos. W3 cerrado en #598, d657da7 (59/59); 30/60 criterios de mejora de W1–W3 cubiertos, incluyendo decisiones de no introducir Worker/protocolo delta incompatible. W4 candidato A: cinco mejoras implementadas, pruebas estáticas PASS, Chromium pendiente. Producción sin modificar.

W4 cerrado: checkpoint 292c62a814fe94b9da08e48d4b2f0aa2c503a4e5, CI #599 SUCCESS 60/60; 35/60 criterios cubiertos. W5 candidato A pendiente de CI: 06, 07, 09, 10, 12, 13, 19. Prioridad expresa reiterada por Carlos: el Release de su propia colección en Discogs prevalece sobre coincidencias por título. Corrección del importador de cuenta: contar Releases/ejemplares exactos, no ignorar distintas ediciones por título, seleccionar candidatos dudosos, no sustituir fichas personales, checkpoint transaccional. 08, 18, 20 siguen pendientes de gate W5 B; W6–W8 no iniciados. No publicar.
W5 A2: la resolución sin Release explícito consulta primero la cuenta Discogs, no únicamente el catálogo público; ambigüedad y fallos de cuenta dejan identidad en revisión. Estáticas y nueva VM PASS. Pendiente navegador remoto. No se avanza a W6.
CI #601 cancelada por tiempo de instalación de dependencias de Chromium, no por una regresión acreditada. Candidato A2.1: corregir preparación del navegador, conservar la matriz íntegra. No se avanza a otra fase antes de CI verde.
W5 A2.1: CI #602 SUCCESS 62/62, checkpoint 10c20dd7ad66c18ee375a714cbe427ab59dd1332. Preferencia por Release de la cuenta Discogs e importación real en navegador validadas; 42/60 criterios cubiertos. W5 B candidato: 08, 18, 20 implementados, estáticas PASS; pendiente CI con regresión ampliada. Por indicación de Carlos, detener tras cerrar W5 y reportar fases restantes. W6, W7, W8 no iniciados.
W5 B #603 no aceptado por timeout de la prueba de novedades. B2 corrige localización de la fila (título y tipo juntos) y mejora diagnóstico; CI completa requerida.

W5 cerrado: a7245a2537da26e80288f17e9d674d6f5f0d22d0 CI #604 SUCCESS 62/62. 45/60 criterios cubiertos (75% por cantidad, no por esfuerzo). Restan W6 (5 mejoras), W7 (10 mejoras) y W8 (validación integral/publicación). Se detiene por indicación de Carlos. Producción sin modificar, datos.json idéntico al checkpoint W0.

W6 candidato: 11, 14, 15, 16, 17 implementados. Mapa local, créditos exactos y procedencia, revista, postal PNG privada por defecto y pantalla Hi-Fi manual. No reproducir audio ni controlar equipos; no geolocalizar ni consultar automáticamente. Gate pendiente de Chromium completo. Carlos autoriza continuar W7–W8 y publicar únicamente tras validación integral.

W6 cerrado: 36248c24d34d47f5039f381abcf71f2791dfd8b2, CI #607 SUCCESS 64/64. 50/60 criterios cubiertos. W7 candidato: lote con CAS, checkpoint, confirmación y undo; estado de carga honesto, menú contextual accesible y foco, reducción de movimiento, iconos decorativos, persistencia de vista y concentración opcional. Estáticas PASS. Pendiente navegador remoto. No publicar.

W7 CI #608, cab550c: 63 pasos exitosos, dos fallos de pruebas no aceptados. Colección: había dos roles button con nombre de disco tras hacer accesible la ficha (selector global); acotar al diálogo correcto. W7: fixture sin fechas generaba fechaAlta/mod distintos en cada reload; fijar fechas de origen conservando la comparación byte a byte. Revalidación completa necesaria.

W7 cerrado: 34e9cd51f567e2ddb965c7573499b56aebc5d560, CI #609 SUCCESS 66/66. 60/60 criterios de mejora cubiertos, incluyendo alternativas sin Worker/protocolo delta y reutilización de sistemas existentes, no 60 funciones nuevas aisladas. W8 candidato: prueba de transición de shell productivo F14 exacto (v64) a F15 (v65), offline, rollback y regreso; protección de datos de la fusión por comparación de blobs y hash. No publicar antes del resultado íntegro.

W8 #611 no aceptada: el evento PR suministró base.sha de apertura (blob 5837a67), mientras el checkout de merge contenía correctamente el blob más reciente a2d7dda. El guardián detectó diferencia de base y abortó antes de instalar Playwright; los pasos posteriores que exigían Chromium fallaron por no estar instalado. B valida la identidad del segundo padre (head F15) y la ascendencia del base.sha de evento, y compara el blob con el primer padre real del merge. No se rebaja la protección; CI completa pendiente.

W8 B #612: 66 pasos exitosos, única prueba nueva de transición detenida al conectar inicialmente F14 (timeout en espera loaded). F14 exige confirmar cambio de ubicación; el harness no aceptaba el diálogo y Chromium lo descartó. C acepta explícitamente esa confirmación solo en el perfil sintético y añade diagnóstico de estado sin credenciales. Resto de regresiones, guardián de merge y benchmarks PASS; gate aún no aceptado.

W8 C cerrado: fb5f40f72e7312b2edf0c282414cee79b20ea87f, CI #613 SUCCESS 68/68. F14 productiva v64 → F15 v65 → recarga → offline → reconexión → F14 v64 → de nuevo F15 v65 → reapertura del perfil: PASS. Seis tokens sintéticos y destino, notas, estado, escuchas, ediciones diferenciadas y deseos intactos, cero PUT. Guardián de merge: 306 registros base y blob idéntico, SHA-256 1d41dcd84219cd8273e5896d91401576b77529eb06f4b54d3c9f88cbff9e533b. 60/60 criterios de mejora cubiertos, W0–W8 gates PASS. Este cierre solo modifica documentos; revalidar HEAD y preservar el padre remoto actual al fusionar. SHA de producción se consignará en la PR.

## 25/12/2026 · revisión visual Private Edition
Rama `codex/f15-visual-premium`, checkpoint `5dc61a17c425b4b728c20ec037b0bff35303398f`. El diseño anterior no satisfizo la revisión visual del usuario. Candidato: presentación editorial por defecto, retorno explícito a clásica, fichas con secciones edición/ejemplar, mosaico de artistas, buscador y ajustes móviles. Sin publicación hasta validar Chromium y revisar capturas. Datos: 306 registros, SHA-256 `cdaf2528ff9563d31690b3238ba590473187d4f5f7bce5a822d379575c7e7d46`.

Revisión de capturas de la primera ejecución (68/68): detectada anchura de ficha insuficiente y biblioteca desplazada bajo el primer pliegue. Segunda iteración incorpora navegación lateral, ficha realmente amplia y cabecera más compacta; el único fallo CI fue una variable del fixture visual (no un fallo de la aplicación). Corregido fixture con cuatro imágenes de prueba diferenciadas; pendiente nueva ejecución integral.

Run 628 (commit 3734b6b): validación integral verde (68 pasos). Capturas descargadas y revisadas: carátulas distinguibles, biblioteca, búsqueda, ficha y artista responden al nuevo diseño. Detectado backdrop limitado al ancho de la hoja de ficha/artista y oportunidad de compactar móvil. Corregidos sin tocar persistencia; añadida paginación premium consistente con posición, flechas, estados límites, foco y objetivos táctiles de 48px. Pendiente nueva ejecución tras la solicitud de paginación.

## Cierre integral posterior a publicación
El rediseño v66 fue publicado en `6635014c35cf2a271d20afd1d072edecc3ec9120`: CI 631/634 68/68 y Pages 1954 exitosos; assets 18/18 servidos verificados y colección idéntica al padre de producción. Checkpoint de cierre `9d47b916a76e26616ef6bd1126c3d0aa11bf3dd6`; cambios concurrentes de main solo en datos.json. Candidato v67: cabeceras adaptadas a 0–3 carátulas, mosaicos de artista sin huecos, filtros de arte coherentes, paginación compacta y scroll de navegación en ventanas bajas. Validación estática 41/41; pendiente gate Chromium, WebKit y Firefox, revisión de capturas y publicación. No usar credenciales reales ni modificar colección.

Auditoría de datos (solo lectura): 306 registros/306 IDs únicos; 297 colección y 9 deseos; 220 CD y 86 vinilos, ningún título/artista/portada ausente. Edition.normalize reconoce 255 Releases por ID o URL; en el checkpoint, 32 verificados, 232 en revisión y 42 sin identificar. No se modifican fichas reales ni se presupone que una URL antigua sea una edición verificada. CI 641 detecta desbordamiento de biblioteca a 768px en WebKit/Firefox; se ajusta el grupo largo de filtros para envolver en tablet/escritorio y se conserva la prueba extrema.

CI 643 WebKit supera los seis tamaños y variantes de carátulas; la comparación de persistencia detecta fechas de alta/mod inexistentes en el fixture, materializadas por normDisc en cada apertura. Los 306 registros reales ya poseen ambas fechas. Fixture con fechas deterministas y doble comparación SHA-256 de DB y snapshot local; se mantiene la igualdad íntegra, sin tocar producción.

26/12/2026: CI 644 Chromium 69/69 y Firefox completos; WebKit supera la batería visual, pero la prueba de actualización se interrumpe en la conexión F14 por HTTP 401 del token sintético. Se aísla el transporte GitHub del fixture en WebKit mediante endpoint local, conservando el shell exacto, Service Worker, cachés, API de persistencia y todos los asserts. Se exige tráfico real al fixture y cero PUT. Chromium conserva la interceptación original.

Inspección de capturas CI 644 (tres motores): WebKit muestra accidentalmente el reverso del soporte en ficha aunque la cara frontal está seleccionada, y el foco de diálogo puede desplazar su cabecera. La ficha premium emplea transición plana entre caras, portada frontal por defecto, controles de 44px y giro por teclado; foco inicial sin scroll. Se compacta la cabecera móvil y se impide enriquecimiento automático de la ficha en consulta. Nueva regresión comprueba portada frontal, reverso solo a petición, cierre visible y ausencia de tráfico/ediciones en consulta incluso con MBID.

CI 646 conecta correctamente F14 en WebKit con el transporte aislado; en la primera recarga, waitForFunction evalúa DB antes de que exista y lanza ReferenceError. Se añade espera por inicialización explícita antes de evaluar los mismos criterios de carga, caché y credenciales.

CI 647: Firefox y batería visual WebKit verdes (portada frontal y giro voluntario). El gate histórico WebKit F14 se detiene tras el primer reload por ausencia de inicialización completa; se añade diagnóstico explícito de errores JS, recursos fallidos, estado de controlador SW y rutas cacheadas, sin registrar tokens. Se limita el nuevo foco sin scroll a vista premium para mantener la comparación histórica clásica.

CI 648: regresiones clásica y visual superadas. Diagnóstico WebKit: F14 v64 activo con Cache Storage vacío, los JS fallan con Shell incompleto; no se trata de borrado de credenciales. v67 serializa escrituras de assets, usa claves canónicas y recupera una entrada ausente exclusivamente por SHA-256 de la generación activa (también index.html); no mezcla versiones ni solicita datos.json. Chromium mantiene F14 histórico exacto. WebKit prueba el shell v67 real en dos generaciones de caché, con expulsión simulada de caché y vuelta al candidato; el F14 histórico no se presenta como validado en ese motor. El gate unitario ejecuta el worker real y exige recuperación exacta o rechazo de bytes divergentes.
