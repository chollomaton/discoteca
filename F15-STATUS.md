# Estado F15 — 2026-12-24
Rama: codex/f15-private-edition. Base/rollback: 4f3a1948b144596522e7ee3d67e430a909726bf9.
datos.json: 306 registros, SHA-256 3d2a33b63068f8e7a39fea5c4a616fd441a6a2266b5e32c8403107efa7fbdca7.
PR borrador #26, no fusionar.

| Gate | Estado |
|---|---|
| W0 | PASS: checkpoint 2673314 y baseline 1885506, CI #578 verde |
| W1 | EN CURSO: checkpoint de código aa17770, CI #580 verde. Atomicidad, credenciales y fallback validados en el alcance de pruebas descrito |
| W2–W8 | Pendientes de cerrar W1; no implementadas como F15 |

F15.31: implementada y validada la transacción primaria + recuperación IndexedDB, captura inmutable y fallback reciente. Pendiente auditar todas las rutas de escritura y concurrencia de colección.
F15.37: parcialmente reforzada la invalidación de conexión y credenciales obsoletas; no se ha resuelto aún edición simultánea de colección entre pestañas.
F15.38: regresión del mecanismo PWA anterior superada con nuevo shell; no se acredita nuevo rollback PWA integral.
F15.40: diagnósticos existentes conservados, nueva recuperación validada, sin nuevo panel integral.
Restantes IDs 01–30, 32–36, 39 y 41–60 pendientes de desarrollo/auditoría F15; no marcar como completados aunque existan parcialmente en F14.

Siguiente gate W1: historial/versionado con hash y límites, undo y restauración por disco compatibles con cambios concurrentes, backup de credenciales cifrado opcional, diagnóstico de recuperación y pruebas de interrupción/concurrencia. Después W2.

Producción sin modificar. No hay commit de producción F15. No se han usado credenciales reales ni escrito datos.json.
- W1 tercer candidato: F15.32/34/36 historial de operaciones y hash local, F15.39 backup cifrado de credenciales con importación explícita. Pruebas estáticas PASS; navegador pendiente. Todavía no se cierra W1 ni se publica.
- W1 e32a829: CI #582 íntegramente verde, historial acotado y cifrado validados en navegador. F15.32/34/36/39 funcionalidad concreta verificada; falta cobertura integral de todas las vías de recuperación.
- Cuarto candidato: F15.33/35 undo e individual con CAS real, pendiente de CI. Pendiente W1: concurrencia general de colección, restauración integral/vaciado (incluidos caminos de borrado masivo), UI diagnóstico y rollback PWA integral. No avanzar a W2 hasta cierre W1.
- W1 0c45793: CI #583 íntegramente verde; F15.33 y F15.35 protegidos en el alcance descrito.
- Quinto candidato: reemplazo integral y tres rutas de vaciado confirmadas con checkpoint + CAS, estáticas PASS, navegador pendiente.
