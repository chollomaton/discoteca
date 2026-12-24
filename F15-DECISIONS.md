# Decisiones F15
- Base real 4f3a194 (306 discos), no el checkpoint antiguo de 265. Último cambio de core: 6ee12d5 (hotfix credenciales). Mantener persistencia al recargar, desconexión explícita y secretos fuera de colección/logs.
- Repo público según metadatos GitHub: Private Edition denota uso personal, no privacidad del alojamiento. No alterar visibilidad ni configuración Pages; no publicar copias de colección ni claves.
- Arquitectura actual: HTML/CSS/JS sin bundler, IndexedDB y fallback localStorage, PWA con hashes de shell, GitHub Contents API, pruebas Node/Playwright. Evitar migración de framework o dependencias nuevas salvo justificación.
- MCI PRO: historial recuperado reporta RC14 f7739a1, RC16 9230d9a local divergente, correcciones 16b764e y 2a953b0 sin push. No tomar estos resultados como pruebas de Discoteca.
- Código consultado en musiccollection main 5e155eef636f4d4b90a0935b938d19576170c517: src/backup/restore.ts y src/backup/concurrency.test.ts. Reutilizar patrón de journal COMMITTED en misma transacción, detección de snapshot obsoleto y barreras deterministas de dos conexiones. Adaptar al modelo key-value existente, no importar dependencias Dexie/TypeScript ni código comercial/licencias.
- Las pruebas con datos sintéticos deben simular credenciales, no consultar ni modificar GitHub/Discogs del usuario. Mantener el fichero datos.json byte a byte; los cambios legítimos del propietario durante el desarrollo son independientes.
- Rendimiento: comparar antes de optimizar. No introducir virtualización ni worker por apariencia de avance.
- Fijar ubuntu-24.04 en CI para evitar deriva de ubuntu-latest hacia 26.04 incompatible con Playwright fijado. No rebajar controles ni deshabilitar pruebas.
