/* Diagnóstico puro: no normaliza, persiste ni corrige fichas. */
function diagnosticoColeccion(discos){
  var ids = new Set(discos.map(function(d){ return d.id; }));
  var exactos = new Map(), catalogos = new Map(), nucleos = new Map(), releases=new Map(), idRelease=new Map();
  var resultados = [], porArtista = new Map(), avisados = new Set();
  function texto(v){ return plain(String(v || '')).trim(); }
  function grupo(mapa, clave, id){
    if(!clave) return;
    if(!mapa.has(clave)) mapa.set(clave, []);
    mapa.get(clave).push(id);
  }
  function aviso(id, tipo){ var clave = id + '\u0000' + tipo; if(!avisados.has(clave)){ avisados.add(clave); resultados.push({id:id, tipo:tipo}); } }
  discos.forEach(function(d){
    var artista = texto(d.artista), titulo = texto(d.titulo);
    var rid=typeof Edition!=='undefined' && !Edition.contradiccionRelease(d)?Edition.release(d):'';
    if(rid){idRelease.set(d.id,rid);grupo(releases,rid,d.id);}
    if(typeof Edition!=='undefined' && Edition.contradiccionRelease(d))aviso(d.id,'Release contradictorio');
    if(d.ejemplares>1)aviso(d.id,'Varios ejemplares declarados');
    var sinDatos=typeof Edition!=='undefined'?Edition.ausencias(d):[];
    if(sinDatos.length)aviso(d.id,'Datos no publicados por Discogs');
    if(artista && titulo){
      grupo(exactos, artista + '\u0000' + titulo + '\u0000' + texto(d.formato), d.id);
      grupo(nucleos, artista + '\u0000' + nucleoTitulo(d.titulo), d.id);
      if(!porArtista.has(artista)) porArtista.set(artista, new Map());
      grupo(porArtista.get(artista), titulo, d.id);
    }
    if(artista && d.numeroCatalogo) grupo(catalogos, artista + '\u0000' + texto(d.numeroCatalogo), d.id);
    if(!d.portada && sinDatos.indexOf('portada')<0) aviso(d.id, 'Portada ausente');
    if(!artista || !titulo || !d['año'] || !d.formato) aviso(d.id, 'Metadatos incompletos');
    if(d['año'] && (!/^\d{4}$/.test(String(d['año'])) || +d['año'] < 1877 || +d['año'] > new Date().getFullYear() + 1)) aviso(d.id, 'Año inválido');
    if(!Array.isArray(d.tracklist) || !d.tracklist.length){if(sinDatos.indexOf('tracklist')<0)aviso(d.id, 'Tracklist vacío');}
    else if(d.tracklist.some(function(t){ return !t || !texto(t.titulo); })) aviso(d.id, 'Pistas sin título');
    if((d.mbid && !/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(d.mbid)) ||
      (d.rgid && !/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(d.rgid)) ||
      (d.discogs && !/^https:\/\/(www\.)?discogs\.com\/(?:[a-z]{2}\/)?(?:release|master)\/\d+/i.test(d.discogs))) aviso(d.id, 'Identificador externo incoherente');
    if(d.enlazado && !ids.has(d.enlazado)) aviso(d.id, 'Edición enlazada ausente');
  });
  releases.forEach(function(g){if(g.length>1)g.forEach(function(i){aviso(i,'Mismo Release · posibles ejemplares adicionales');});});
  [[exactos,'Misma obra · comprobar edición'],[catalogos,'Catálogo coincidente'],[nucleos,'Posible duplicado']].forEach(function(par){
    par[0].forEach(function(g){if(g.length<2)return;
      var diferentes=new Set(g.map(function(i){return idRelease.get(i);}).filter(Boolean));
      g.forEach(function(i){
        if(!idRelease.has(i))aviso(i,par[1]);
        else if(diferentes.size>1 && par[0]===exactos)aviso(i,'Ediciones distintas de la misma obra');
      });
    });
  });
  porArtista.forEach(function(titulos){
    var entradas = Array.from(titulos.entries()), parecidos = new Set();
    for(var i = 0; i < entradas.length; i++) for(var j = i + 1; j < entradas.length; j++){
      if(parecidos.has(i) && parecidos.has(j)) continue;
      var a = entradas[i][0], b = entradas[j][0];
      if(2 * Math.min(a.length - 1, b.length - 1) / Math.max(1, a.length + b.length - 2) < 0.72) continue;
      if(similitud(a,b) >= 0.72){ parecidos.add(i); parecidos.add(j); }
    }
    parecidos.forEach(function(i){ entradas[i][1].forEach(function(id){ if(!idRelease.has(id))aviso(id, 'Posible duplicado'); }); });
  });
  return resultados;
}
function abrirDiagnostico(){
  var resultados = diagnosticoColeccion(DB.discos), porId = new Map(DB.discos.map(function(d){ return [d.id,d]; }));
  var s = sheet('Diagnóstico de colección', '<p role="status">' + resultados.length + ' avisos. No se ha modificado ningún dato.</p><div id="calidadResultados"></div>', '', true);
  var offset = 0;
  function pagina(){
    var caja = s.querySelector('#calidadResultados');
    var mas = caja.querySelector('[data-mas]'); if(mas) mas.remove();
    resultados.slice(offset, offset + 80).forEach(function(r){
      var d = porId.get(r.id), b = document.createElement('button');
      b.type = 'button'; b.className = 'btn calidad-aviso';
      b.textContent = r.tipo + ' · ' + (d.artista || 'Sin artista') + ' — ' + (d.titulo || 'Sin título');
      b.onclick = function(){ s.querySelector('[data-close]').click(); openDetail(r.id, null, abrirDiagnostico); };
      caja.appendChild(b);
    });
    offset += 80;
    if(offset < resultados.length){
      var b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.dataset.mas = '1'; b.textContent = 'Ver más avisos'; b.onclick = pagina; caja.appendChild(b);
    }
  }
  pagina();
}
