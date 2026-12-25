/* Discoteca — service worker
   Guarda la aplicación en caché para que abra al instante y sin conexión.
   Los datos NUNCA se cachean: siempre se piden a GitHub. */
var CACHE = 'discoteca-v65';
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
var SHELL_HASHES = {"./index.html":"2bae94b4363c1dfad7d9038a915643acc8b58ef50bfca3133c68a201d4934e98","./styles.css":"21965ff05b565544f32c53e978812111374b3f28924450bdf01a59b87ddce4a7","./js/edition.js":"05a9179522ab5600f4a4725c1397b6576b27db8a1dd9fb015e7ddd56199d2e91","./js/core.js":"45acd6bf78e8c47616ad1b246b2ea47184528e137c5fb67f0909c629d965324c","./js/library.js":"e613f3d9bd76caf680d5e349f0ad0a9ca217a57886a1a321c10e7f797adb923e","./js/transfer.js":"3f792fccded2464ebddebd7b7e24fb91a2be6564ade08da9e1a7c11e492386a1","./js/features.js":"58d41764a4bee603a170f2c9a1d449e222fc4d94d1b64f15a790065911d1012e","./js/metadata.js":"10ac73f41cdaaa8ef3650448376fe90a1db894d3bd2f23555a3c1606bf6a9fd8","./js/insights.js":"3ca6f225bf3103b8e8eedd5a6932f491f5318693ee50989bfe3a9b0aacc0a85c","./js/stats.js":"3b17e5e91c76403037e1086b8284160094c0bc92a24508735247ae4fb485de87","./js/settings.js":"11dab931fd8b2b392f08ef9479e8182e2819fbe832072d8e27dad5c1319ac523","./js/quality.js":"2eaa674ed77001e02acc13c0605f82f837dd8b4b6edb9a8e8eff86605694b2d6","./js/bootstrap.js":"7d5bd0502d3e6189f613e391e6944ecd8a546368c722fe8785e18d0774396743","./manifest.webmanifest":"6822de0b53c61950604936028b2bf68b8b808489beb9f83a1d58cb6ae9e675ef","./icon-192-v2.png":"30e6ca39a01723e31b07279b16218460bec66e56873cfe57d7e11f96751b36c3","./icon-512-v2.png":"d0999059f09cb76533ae26d70afbdbbb3f47b6beb7bbc95cf0e1868b05989dbb","./icon-512-maskable.png":"c9e9bf1037baab7a6715fb5cd3ef9ee29c51914ee7ef0b391c73a5e10c7216f6","./apple-touch-icon-v2.png":"ceaaf14c4e4fb852ceaf8db8720b67096242a960fc6b5f61a2be10a4d57482cb"};
var SHELL_PATHS = SHELL.map(function(s){ return new URL(s, self.registration.scope).pathname; });

self.addEventListener('install', function(e){
  /* Sin skipWaiting() aquí: el service worker nuevo se queda "esperando" hasta
     que la propia app (tras avisar al usuario) le pida saltar con el mensaje
     'saltar' de abajo. Así nunca se activa una versión nueva sin que la persona
     lo sepa y lo confirme. */
  e.waitUntil(Promise.all(SHELL.map(function(asset){
    return fetch(new Request(asset, {cache:'no-store'})).then(function(response){
      if(!response.ok || response.type === 'opaque') throw new Error('Shell incompleto');
      return response.clone().arrayBuffer().then(function(bytes){
        return crypto.subtle.digest('SHA-256', bytes).then(function(hash){
          var digest = Array.from(new Uint8Array(hash)).map(function(b){ return b.toString(16).padStart(2,'0'); }).join('');
          if(digest !== SHELL_HASHES[asset]) throw new Error('Versión de asset incoherente');
          return {asset:asset, response:response};
        });
      });
    });
  })).then(function(assets){
    return caches.open(CACHE).then(function(c){ return Promise.all(assets.map(function(a){ return c.put(a.asset, a.response); })); });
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
    e.respondWith(
      caches.open(CACHE).then(function(c){
        return c.match('./index.html');
      }).then(function(cacheado){
        if(cacheado) return cacheado;
        return fetch(e.request).catch(function(){ return Promise.reject('offline'); });
      })
    );
    return;
  }
  if(SHELL_PATHS.indexOf(url.pathname) < 0 && url.pathname !== new URL('./zxing-0.21.3.js', self.registration.scope).pathname) return;
  var esArchivoShell = SHELL_PATHS.indexOf(url.pathname) >= 0;
  e.respondWith(
    caches.open(CACHE).then(function(c){ return c.match(e.request); }).then(function(cacheado){
      if(esArchivoShell) return cacheado || Promise.reject(new Error('Shell incompleto'));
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
