# Registro de pruebas F15
Fecha: 2026-12-24.
Baseline 4f3a1948b144596522e7ee3d67e430a909726bf9.
- datos.json: 306 registros; SHA-256 3d2a33b63068f8e7a39fea5c4a616fd441a6a2266b5e32c8403107efa7fbdca7.
- Node v24.24.0: pruebas estáticas CI hasta step10-2-tests incluidas, PASS (validate, credenciales, F14, sync, transfer, recuperación, arquitectura, UX, regresión).
- phase13-contract-tests y phase13-shell-hashes --check: ejecutadas localmente; comprobar salida completa del registro.
- visual-compare-tests: BLOQUEO INFRA, Playwright 1.62.1 disponible pero Chromium headless no instalado. /usr/bin/chromium apunta a binario ausente. No es un fallo funcional confirmado.
- Pendiente CI completa incluyendo Chromium, escala y recarga. No se asignan timings inventados.
- W1–W8: sin resultados todavía.
- W0 CI #577 (2673314): todos los pasos estáticos y contratos/shell PASS. Fallo de infraestructura: runner ubuntu-latest = Ubuntu 26.04, Playwright 1.58.2 no admite Chromium en dicho sistema. Pruebas posteriores de navegador no ejecutadas o fallan por ejecutable ausente. Descarga local también bloqueada por HTTP 403. Se fija runner ubuntu-24.04 compatible y se vuelve a ejecutar.
- W0 CI #578 (1885506): SUCCESS integral en ubuntu-24.04, Playwright, credenciales reales de prueba tras reload, 3 actualizaciones SW, layouts, accesibilidad, tienda, cámara, 250/1000/5000, fase13, shell. Control histórico falla como se esperaba.
- Baseline escala CI: 250 discos carga 310 ms, rerender 45 ms; 1000 carga 259 ms, rerender 47 ms; 5000 carga 460 ms, rerender 93 ms. 80 nodos iniciales y tras rerender en todos los tamaños. Una única medición por tamaño, no mediana.
- Auditoría con VM ejecutando código real: A) si falla idbSet(datos) después de idbSet(lastKnownGood) y falla localStorage, datos queda Old y lastKnownGood New. B) tab A guarda token sintético, tab B lo lee, A desconecta, B guarda config antigua y token reaparece. Ambos reproducidos.
- W1 primer candidato: pruebas estáticas de todas las familias CI pasan localmente; nuevo test nativo scripts/f15-atomic-browser.mjs (aborto transaccional, commit conjunto, captura, cuota fallback) pendiente ejecución CI. Hash colección intacto.
- W1 CI #579 a382739: prueba F15 IndexedDB PASS en Chromium real. Resto de navegador PASS excepto UX/PWA offline por prueba que abría literalmente caché v64 tras subir a v65. No se acepta CI parcial. Corregida prueba para verificar caché exacta declarada por worker y que exista, manteniendo exclusión de datos.
- W1 segundo candidato: pruebas VM config (tombstone, pestaña obsoleta, actualización, reconexión explícita, fallo asimétrico), credenciales anteriores y todas las familias estáticas PASS. Nuevo test Chromium real: fallback más reciente que IDB sobrevive recarga, dos pestañas reales no reactivan claves desconectadas. CI pendiente.
