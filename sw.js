/* Discoteca — service worker
   Guarda la aplicación en caché para que abra al instante y sin conexión.
   Los datos NUNCA se cachean: siempre se piden a GitHub. */
var CACHE = 'discoteca-v68';
/* zxing-0.21.3.js (336 KB) NO va aquí a propósito: solo lo carga quien usa el
   escáner de códigos de barras, y forzar su descarga en la instalación penaliza
   a todo el mundo. Se cachea solo (como cualquier otro archivo) la primera vez
   que de verdad se pide, vía el gestor de "fetch" de abajo. */
/* './' NO se incluye a propósito: es la misma página que './index.html' (GitHub
   Pages sirve ese archivo para la raíz), así que precachear las dos duplicaría
   el HTML entero (~650 KB) en la instalación. El respaldo sin conexión de más
   abajo ya sirve './index.html' para cualquier navegación, incluida la raíz. */
var SHELL = ['./index.html', './styles.css', './js/edition.js', './js/core.js', './js/library.js', './js/transfer.js', './js/features.js', './js/metadata.js', './js/insights.js', './js/stats.js', './js/settings.js', './js/quality.js', './js/bootstrap.js', './manifest.webmanifest', './icon-192-v2.png', './icon-512-v2.png', './icon-512-maskable.png', './apple-touch-icon-v2.png'];
/* Rutas absolutas del SHELL, para reconocerlas en el "fetch" de abajo sin
   depender de cómo esté escrita la URL de la petición (con o sin "./"). */
var SHELL_HASHES = {"./index.html":"2bae94b4363c1dfad7d9038a915643acc8b58ef50bfca3133c68a201d4934e98","./styles.css":"c4a10b1c57708a0aa6b06a0116f00d558f83583112fd030d69ecc468ee5b0b84","./js/edition.js":"05a9179522ab5600f4a4725c1397b6576b27db8a1dd9fb015e7ddd56199d2e91","./js/core.js":"dc7e2b753293a3a2ba9026b94d7b5677d84bddc25598e3449af3047025e16c50","./js/library.js":"d8ec5e900ec0a234f0d9c80347cdfc94274c7d4e2f4b20ae199eba061221a19c","./js/transfer.js":"9ba14c5e8d2d75b732abfbf456398b504c7fbc3df29934c74be15cd93b721c81","./js/features.js":"5eaaad01af72d8a4c87fbe768cf8c26635e32747e7a36415c9487569e3084f3d","./js/metadata.js":"89379c8f3c76f610393e249d8d45fac407c07051c61fd09cf58726e19eed697e","./js/insights.js":"38f2ed609d66a9fa646db1775943f1077aea05ece148571b14feba0897e6f312","./js/stats.js":"881a255742df76ae07c265d7e0336d1060191d55c49525d6143c40fea343adec","./js/settings.js":"e795d9e4778da10d5fb8a81095f88321bc644a0a8a8a3c879308f9b4bb4f75e0","./js/quality.js":"2eaa674ed77001e02acc13c0605f82f837dd8b4b6edb9a8e8eff86605694b2d6","./js/bootstrap.js":"c8b01bd698a5db15b808b49dc00584439b9e4290803eae8ba7f81e3578a2e484","./manifest.webmanifest":"6822de0b53c61950604936028b2bf68b8b808489beb9f83a1d58cb6ae9e675ef","./icon-192-v2.png":"30e6ca39a01723e31b07279b16218460bec66e56873cfe57d7e11f96751b36c3","./icon-512-v2.png":"d0999059f09cb76533ae26d70afbdbbb3f47b6beb7bbc95cf0e1868b05989dbb","./icon-512-maskable.png":"c9e9bf1037baab7a6715fb5cd3ef9ee29c51914ee7ef0b391c73a5e10c7216f6","./apple-touch-icon-v2.png":"ceaaf14c4e4fb852ceaf8db8720b67096242a960fc6b5f61a2be10a4d57482cb"};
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
