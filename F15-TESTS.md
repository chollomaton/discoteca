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
