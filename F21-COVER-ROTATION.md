# F21 — Rotación de la cabecera Signature
- Causa: `cabeceraPremiumF15` empezaba siempre por `listaRecienAnadidos()`; las tres primeras portadas se repetían hasta cambiar las altas.
- Una selección de hasta tres portadas válidas y distintas por apertura/recarga. Recorre toda la colección en un orden mezclado y estable, sin repetir entre aperturas consecutivas cuando hay al menos seis portadas diferentes. No intervienen la fecha de alta, deseos ni servicios externos adicionales.
- En la misma sesión, conserva la selección al repintar, cambiar filtros/tema y sincronizar; sustituye una portada si el ejemplar desaparece o deja de tener arte válido. Si hay menos de tres, muestra las disponibles. Con dos o tres alterna el álbum principal.
- Solo persiste el ID siguiente en `discoteca.portadas.f21`. Si el almacenamiento está bloqueado, permite una selección local estable sin garantía de continuidad entre recargas. No modifica datos.json, Discogs, credenciales ni la configuración de sincronización.
- PWA v73; prueba 265 discos sintéticos y 89 aperturas, y tres recargas en navegadores reales con nueve portadas diferentes; conserva las regresiones visuales de F20.
