# Estado F15 — 2026-12-24
Rama: codex/f15-private-edition. Base/rollback: 4f3a1948b144596522e7ee3d67e430a909726bf9.
datos.json: 306 registros, SHA-256 3d2a33b63068f8e7a39fea5c4a616fd441a6a2266b5e32c8403107efa7fbdca7.
- W0 PASS: checkpoint inicial 26733149f5ac7b4fbb668957615495f3e2111c5c, baseline CI verde en 188550606e3a1fc367eedfd2d45b4bdc785cddb7, run 51559694242.
- W1 EN CURSO: F15.31 candidato — transacción IndexedDB conjunta, captura inmutable y fallback mantiene recuperación anterior si falla el principal. Pruebas estáticas verdes; nuevo test Chromium pendiente de CI. No acreditar F15.31 completa hasta probar el resto de rutas de escritura.
- Hallazgos W0: escritura abortada después de lastKnownGood divergente; pestaña antigua puede resucitar secretos desconectados. Segundo hallazgo pendiente W1.
- W2–W8: pendientes de gate W1. Las 60 mejoras se mantienen en el plan; ninguna se acredita integralmente terminada todavía.
- Producción sin modificar. No hay commit de producción F15.
- W1 checkpoint a382739611fc2eac47cdf8d6b3048a2bf2e2df19: atomicidad real PASS, CI total no verde por nombre antiguo de caché en prueba offline. Segundo candidato arregla este contrato y añade revisión de credenciales, bloqueo entre pestañas y fallback persistente; gate CI completo pendiente.
