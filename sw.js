/* Discoteca — service worker
   Guarda la aplicación en caché para que abra al instante y sin conexión.
   Los datos NUNCA se cachean: siempre se piden a GitHub. */
var CACHE = 'discoteca-v79';
/* zxing-0.21.3.js (336 KB) NO va aquí a propósito: solo lo carga quien usa el
   escáner de códigos de barras, y forzar su descarga en la instalación penaliza
   a todo el mundo. Se cachea solo (como cualquier otro archivo) la primera vez
   que de verdad se pide, vía el gestor de "fetch" de abajo. */
/* './' NO se incluye a propósito: es la misma página que './index.html' (GitHub
   Pages sirve ese archivo para la raíz), así que precachear las dos duplicaría
   el HTML entero (~650 KB) en la instalación. El respaldo sin conexión de más
   abajo ya sirve './index.html' para cualquier navegación, incluida la raíz. */
var SHELL = ['./index.html', './styles.css', './js/edition.js', './js/core.js', './js/library.js', './js/transfer.js', './js/features.js', './js/metadata.js', './js/insights.js', './js/studio.js', './js/stats.js', './js/settings.js', './js/quality.js', './js/bootstrap.js', './manifest.webmanifest', './icon-192-v2.png', './icon-512-v2.png', './icon-512-maskable.png', './apple-touch-icon-v2.png'];
/* Rutas absolutas del SHELL, para reconocerlas en el "fetch" de abajo sin
   depender de cómo esté escrita la URL de la petición (con o sin "./"). */
var SHELL_HASHES = {"./index.html":"527bb6c8d6d5d57113ef440c4abdc60a40bf8c9ec08ac982d883bbd490c95545","./styles.css":"e66f3530058cd0fa3bb54af9ef49144a7f0338aebc7cb3b8280df27e93cd0544","./js/edition.js":"1a81ef2f7ba3d48cf10d76408ee7a7e3819d6efed70e4445985ecfdd6a5ff14d","./js/core.js":"7d0fd53f070e717ea53a584fb124369ae78799f790cf523f9b4030064f2474ec","./js/library.js":"43e8bc0140d81833e038c9e1ba171110fcc7e532b25e4d67675264b3c4d84375","./js/transfer.js":"9ba14c5e8d2d75b732abfbf456398b504c7fbc3df29934c74be15cd93b721c81","./js/features.js":"b8a3c91c66c8f18b6f140d58d7e153da0230684cd3817bc778b87ab127a697d6","./js/metadata.js":"04ee15aa1b11c7eec8906d2a91e12ae7064bb5ef0110276ae0f0b0804b35ab2c","./js/insights.js":"373a5348472c01e62c9d68c6f8ebfc09c9897b5b4a1e022d0a5ebe5d9009aac2","./js/studio.js":"af90d1be3d3a4dc58e5621db8c3bcde957ed07684ec8cefc8d52e07e80b696c2","./js/stats.js":"6da9bb1ee3e964ac767a2318f14d408e7f10f087e57c30a9fe2db7be407cce29","./js/settings.js":"3414943664ef5ddd084bb00aae7c087982f4a2f4843df396d4f31cb6b008a2d0","./js/quality.js":"2eaa674ed77001e02acc13c0605f82f837dd8b4b6edb9a8e8eff86605694b2d6","./js/bootstrap.js":"7a43b807a14a3ceebbf5d7b95debd1a20c0b71787671aa449d8a3cff8e4f044b","./manifest.webmanifest":"6822de0b53c61950604936028b2bf68b8b808489beb9f83a1d58cb6ae9e675ef","./icon-192-v2.png":"30e6ca39a01723e31b07279b16218460bec66e56873cfe57d7e11f96751b36c3","./icon-512-v2.png":"d0999059f09cb76533ae26d70afbdbbb3f47b6beb7bbc95cf0e1868b05989dbb","./icon-512-maskable.png":"c9e9bf1037baab7a6715fb5cd3ef9ee29c51914ee7ef0b391c73a5e10c7216f6","./apple-touch-icon-v2.png":"ceaaf14c4e4fb852ceaf8db8720b67096242a960fc6b5f61a2be10a4d57482cb"};
var SHELL_PATHS = SHELL.map(function(s){ return new URL(s, self.registration.scope).pathname; });

/* Solo se sirve código de la generación activa, incluso si Safari/una cuota
   elimina entradas del Cache Storage. Se verifica antes de escribir o servir. */
function assetSeguro(asset){
  var url=new URL(asset,self.registration.scope).href;
  return fetch(new Request(url,{cache:'no-store'})).then(function(response){
    if(!response.ok||response.type==='opaque')throw new Error('Shell incompleto');
    return response.clone().arrayBuffer().then(function(bytes){
      return crypto.subtle.digest('SHA-256',bytes).then(function(hash){
        var digest=Array.from(new Uint8Array(hash)).map(function(b){return b.toString(16).padStart(2,'0');}).join('');
        if(digest!==SHELL_HASHES[asset])throw new Error('Versión de asset incoherente');
        return response;
      });
    });
  });
}
function almacenarShell(c,asset,response){
  /* URL canónica y escrituras serializadas evitan carreras de CacheStorage. */
  return c.put(new URL(asset,self.registration.scope).href,response);
}
function obtenerShell(asset){
  return caches.open(CACHE).then(function(c){
    return c.match(new URL(asset,self.registration.scope).href).catch(function(){return null;}).then(function(r){
      if(r)return r;
      return assetSeguro(asset).then(function(response){
        /* Si se supera la cuota, sigue siendo posible abrir online con bytes
           comprobados; nunca se remedia con datos.json ni otra generación. */
        return almacenarShell(c,asset,response.clone()).catch(function(){}).then(function(){return response;});
      });
    });
  },function(){return assetSeguro(asset);});
}
self.addEventListener('install', function(e){
  /* La actualización queda en waiting hasta la confirmación de usuario.
     Descargar y validar todo antes de escribir; no instalar un shell mixto. */
  e.waitUntil(Promise.all(SHELL.map(function(asset){
    return assetSeguro(asset).then(function(response){return {asset:asset,response:response};});
  })).then(function(assets){
    return caches.open(CACHE).then(function(c){
      return assets.reduce(function(p,a){return p.then(function(){return almacenarShell(c,a.asset,a.response);});},Promise.resolve());
    });
  }));
});
self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.map(function(k){ return k === CACHE || k.indexOf('discoteca-v') !== 0 ? null : caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener('message', function(e){
  if(e.data === 'saltar') self.skipWaiting();
});
/* Caché primero, para que abra al instante de verdad; en paralelo se pide la
   red y se deja guardada para la próxima vez. Si no hay nada en caché aún
   (primera visita), se espera a la red como antes.
   EXCEPCIÓN: los archivos del SHELL (el HTML, el manifest, los iconos -todo
   lo versionado por la propia instalación del service worker) NUNCA se
   refrescan así en caliente. Si se hiciera, un service worker todavía
   ACTIVO (el viejo, mientras el nuevo espera a que el usuario pulse
   "Actualizar") iría escribiendo silenciosamente el index.html nuevo dentro
   de su propia caché -mezclando HTML nuevo con lógica de sw.js vieja, que es
   justo lo que el aviso de actualización quiere evitar-. La única forma de
   que estos archivos cambien es una versión nueva del propio service worker,
   con su propio CACHE y su propio ciclo install→waiting→(usuario pulsa
   Actualizar)→activate. */
self.addEventListener('fetch', function(e){
  var url = new URL(e.request.url);
  if(e.request.method !== 'GET') return;
  if(url.origin !== location.origin || /datos\.json/.test(url.pathname)) return;
  if(e.request.headers.has('Authorization')) return;
  if(e.request.mode === 'navigate'){
    e.respondWith(obtenerShell('./index.html'));
    return;
  }
  if(SHELL_PATHS.indexOf(url.pathname) < 0 && url.pathname !== new URL('./zxing-0.21.3.js', self.registration.scope).pathname) return;
  var indexShell=SHELL_PATHS.indexOf(url.pathname);
  if(indexShell>=0){e.respondWith(obtenerShell(SHELL[indexShell]));return;}
  e.respondWith(
    caches.open(CACHE).then(function(c){ return c.match(e.request); }).then(function(cacheado){
      var actualizar = fetch(e.request).then(function(r){
        if(r && r.ok){
          var copia = r.clone();
          caches.open(CACHE).then(function(c){ c.put(e.request, copia); });
        }
        return r;
      }).catch(function(){
        if(cacheado) return cacheado;
        return Promise.reject('offline');
      });
      return cacheado || actualizar;
    })
  );
});
