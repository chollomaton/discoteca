# Discoteca · Eversolo Play CD — puente experimental (F22)
Estado: preparado y probado con respuestas sintéticas; **no conectado al Play CD real**. La API local no es un contrato público confirmado para este modelo. Las referencias comunitarias se verificaron sobre otros Eversolo; no garantizan los mismos campos ni control del CD.

## Primer día con el equipo
1. Conecta Mac y Eversolo a tu red doméstica. En la pantalla del Eversolo consulta su IPv4 privada.
2. Descarga este archivo y [bridge.py](bridge.py) desde el repositorio. Requiere Python 3 (solo biblioteca estándar). No necesita instalar agentes, dependencias, iniciar sesión ni abrir puertos del router.
3. En Terminal, desde la carpeta descargada: `python3 bridge.py --ip IP_DEL_EQUIPO` (sustituye el marcador por la IPv4 privada de tu Eversolo).
4. Abre Discoteca → Escucha Hi-Fi → Eversolo. Copia el código efímero que muestra Terminal, pulsa Conectar. Permite conexión a red local si tu navegador la solicita.
5. El panel consulta mientras está abierto y visible. Cierra la ventana o pulsa Desconectar; Ctrl+C detiene el puente de forma completa.

Si el navegador bloquea la conexión HTTPS → loopback HTTP, no desactives protecciones del navegador. Ejecuta `python3 bridge.py --ip IP_DEL_EQUIPO --snapshot` y pega el JSON recién generado en «Leer captura». Una captura caduca después de 60 s; no es una transmisión continua.

## Seguridad
Escucha únicamente en 127.0.0.1:8765; IP de destino privada RFC1918 explícita, sin escaneo ni DNS; puerto 9529 fijo; GET de tres rutas de lectura exactas; sin redirecciones ni proxy. CORS limitado al origen HTTPS de Discoteca; Host exacto, código aleatorio efímero y Authorization obligatoria. No envía tokens de Discogs/GitHub, no lee archivos de colección, no almacena escuchas, no tiene endpoints de control, no modifica ajustes y no expone direcciones MAC. No instalar en red pública ni abrir puertos.

## Funciones
- Estado, fuente y firmware/modelo cuando aparecen en campos reconocidos; pista/artista/álbum; progreso y volumen relativo si hay datos.
- La vista busca coincidencias de obra en la colección, presenta carátula de dicha obra y permite seleccionar el ejemplar manualmente. Metadatos de audio no demuestran un Release exacto. No atribuye metadatos cuando la fuente identificada es analógica.
- Vista ampliada; avance observado conservador en memoria a partir de lecturas consecutivas de la misma pista.
- Registro manual confirmado mediante la función existente, sin duplicar la escucha del día. Solo con colección editable. Nunca registra solo por detectar una pista.
- No hay reproducción, cambios de volumen, cambio de entrada ni encendido/apagado automáticos. Se evaluarán solo tras validación de hardware.

## Prueba de aceptación cuando llegue el Play CD
- Modelo/firmware, Ethernet/Wi-Fi, lectura en pausa, sin CD y en standby; ningún dato obsoleto tras desconexión.
- CD con metadatos, CD sin metadatos, streaming, phono; comprobar identificación de fuente, salto de pista, duración y progreso. No atribuir una edición concreta al CD.
- Verificar permisos de red local en Safari/Chromium/Firefox del Mac. Snapshot manual si el navegador no autoriza el puente.
- Probar cambio de álbum, diferentes ediciones y confirmación de escucha, incluso apertura sin token.
- Solo después: decidir si existe evidencia suficiente para habilitar registro automático, comandos del equipo o integración de historial nativo.

Fuentes: [producto y prestaciones oficiales](https://www.eversolo.com/en/products/play), [manual](https://music.eversolo.com/dmp/instruction/EVERSOLO-PLAY-User-Manual-v1.0.pdf), [implementación comunitaria de Home Assistant](https://github.com/hchris1/Eversolo). El puente es una implementación independiente de solo lectura y no incorpora código de bibliotecas externas.
