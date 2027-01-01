/* Discoteca F24 · Collector & Audiophile Edition. Loaded after insights. */
/* F24.1 — Universo musical. Index only local evidence; no API, persistence or
   inferred collaborations. IDs distinguish homonymous artist groups; the
   credit model stores names (not contributor IDs), so matches remain clues. */
function claveUniversoF24(v){
  return typeof v==='string'?v.normalize('NFC').trim().replace(/\s+/g,' ').toLowerCase():'';
}
function textoUniversoF24(v){
  var t=typeof v==='string'?v.trim().replace(/\s+/g,' '):'';return t.length<=200?t:'';
}
function creditosUniversoF24(d){
  var out=[],release=Edition.release(d);
  var roles=new Set(['producción','coproducción','producción ejecutiva','ingeniería','mezcla','masterización','grabación','composición','música','letra','arreglos','voz','voces','instrumentos','interpretación','músico','músicos','guitarra','bajo','batería','piano','teclados','percusión','director','dirección','orquesta','coros','violín','saxofón','trompeta','violonchelo']);
  function incluir(obj,fuente,referencia){
    if(!obj||typeof obj!=='object'||Array.isArray(obj))return;
    Object.keys(obj).slice(0,80).forEach(function(rol){
      var r=claveUniversoF24(rol),valor=obj[rol];if(!roles.has(r)||typeof valor!=='string')return;
      valor.slice(0,8000).split(/,\s+/).slice(0,80).forEach(function(n){
        var nombre=textoUniversoF24(n),k=claveUniversoF24(nombre);if(!k||/^(?:desconocido|unknown|various|varios|n\/a|—|-)$/.test(k)||out.length>=80)return;
        out.push({tipo:'credito',nombre:nombre,rol:textoUniversoF24(rol),fuente:fuente,referencia:referencia,clave:JSON.stringify(['credito',fuente,r,k])});
      });
    });
  }
  var t=d.tecnica||{},e=d.extra||{};
  if(release&&!Edition.contradiccionRelease(d)&&String(t.releaseId||'')===release)incluir(t.creditos,'Discogs',release);
  // Only a linked release, and only if Discogs has no usable musical credits.
  if(!out.length&&d.mbid&&e.releaseId&&String(e.releaseId).toLowerCase()===String(d.mbid).toLowerCase())incluir(e.creditos,'MusicBrainz',String(e.releaseId));
  // Older Discogs data is useful as a clue, but never claim an exact Release.
  // Reject known mismatches, including a contradictory local Release URL.
  if(!out.length&&!Edition.contradiccionRelease(d)&&(!t.releaseId||!release))incluir(t.creditos,'Discogs','');
  return out;
}
function indiceUniversoF24(ds){
  var grupos=new Map(),razones=new Map(),idsPorNombre=new Map();
  function idArtista(d){return !Edition.contradiccionRelease(d)&&/^[1-9]\d*$/.test(String(d.discogsArtistId||''))?String(d.discogsArtistId):'';}
  ds.forEach(function(d){if(!d||d.lista==='deseos'||!d.id)return;var n=claveUniversoF24(textoUniversoF24(d.artista)),id=idArtista(d);if(!n||!id)return;var ids=idsPorNombre.get(n)||new Set();ids.add(id);idsPorNombre.set(n,ids);});
  function evidencia(g,d,m){
    var r=razones.get(m.clave);
    if(!r){r={tipo:m.tipo,nombre:m.nombre,rol:m.rol,fuente:m.fuente,porGrupo:new Map(),nombres:new Set()};razones.set(m.clave,r);}
    var filas=r.porGrupo.get(g.clave);
    if(!filas){filas=new Map();r.porGrupo.set(g.clave,filas);}
    if(!filas.has(d.id))filas.set(d.id,{d:d,referencia:m.referencia||''});
    g.razones.add(m.clave);r.nombres.add(claveUniversoF24(g.nombre));
  }
  ds.forEach(function(d){
    if(!d||d.lista==='deseos'||!d.id)return;
    var nombre=textoUniversoF24(d.artista),k=claveUniversoF24(nombre);
    if(!k||/^(?:artista desconocido|sin artista|unknown artist|various artists|varios artistas|varios)$/.test(k))return;
    // Keep the entire credited album artist string, since Discogs stores
    // only the first artist ID for multi-artist releases.
    var propio=idArtista(d),ids=idsPorNombre.get(k),id=propio||(!Edition.contradiccionRelease(d)&&ids&&ids.size===1?Array.from(ids)[0]:'');
    var key=JSON.stringify([k,id]),g=grupos.get(key);
    if(!g){g={clave:key,nombre:nombre,artistId:id,discos:[],sinId:0,razones:new Set(),portada:null};grupos.set(key,g);}
    if(!propio)g.sinId++;g.discos.push(d);if(!g.portada&&arteSeguroF15(d,true))g.portada=d;
    creditosUniversoF24(d).forEach(function(m){evidencia(g,d,m);});
    var sello=textoUniversoF24(d.sello),s=claveUniversoF24(sello);
    if(s&&!/^(?:-|—|sin sello|desconocido|unknown|not on label(?:\s*\(.*\))?|independiente|varios|n\/a|self-released)$/.test(s)){
      evidencia(g,d,{tipo:'sello',nombre:sello,rol:'Sello',fuente:'Ficha local',referencia:'',clave:JSON.stringify(['sello',s])});
    }
  });
  var lista=Array.from(grupos.values()),conectados=0;
  lista.forEach(function(g){g.nexos=Array.from(g.razones).filter(function(k){return razones.get(k).nombres.size>1;}).length;if(g.nexos)conectados++;});
  lista.sort(function(a,b){return a.nombre.localeCompare(b.nombre,'es')||a.artistId.localeCompare(b.artistId);});
  return {grupos:grupos,razones:razones,lista:lista,conectados:conectados};
}
function conexionesUniversoF24(indice,clave,tipo){
  var base=indice.grupos.get(clave),resultados=new Map();if(!base)return [];
  base.razones.forEach(function(k){
    var r=indice.razones.get(k);if(tipo!=='todo'&&r.tipo!==tipo)return;
    r.porGrupo.forEach(function(filas,otro){
      if(otro===clave)return;
      // Name-only homonyms or separate unknown-ID variants cannot establish
      // an artist connection; don't present them as distinct collaborators.
      var g=indice.grupos.get(otro);if(claveUniversoF24(g.nombre)===claveUniversoF24(base.nombre))return;
      var x=resultados.get(otro);if(!x){x={grupo:g,razones:[],creditos:0,creditosIdentificados:0,creditosPendientes:0,sellos:0,discogs:0};resultados.set(otro,x);}
      x.razones.push(r);if(r.tipo==='credito'){x.creditos++;var identificado=creditoIdentificadoUniversoF24(r,clave,otro);if(identificado){x.creditosIdentificados++;if(r.fuente==='Discogs')x.discogs++;}else x.creditosPendientes++;}else x.sellos++;
    });
  });
  return Array.from(resultados.values()).sort(function(a,b){return b.discogs-a.discogs||b.creditosIdentificados-a.creditosIdentificados||b.creditos-a.creditos||b.sellos-a.sellos||a.grupo.nombre.localeCompare(b.grupo.nombre,'es')||a.grupo.clave.localeCompare(b.grupo.clave);});
}
function creditoIdentificadoUniversoF24(r,a,b){
  return r.tipo==='credito'&&[a,b].every(function(k){var filas=r.porGrupo.get(k);return filas&&Array.from(filas.values()).some(function(f){return !!f.referencia;});});
}
function labelUniversoF24(g){return g.nombre+(g.artistId?' · Discogs '+g.artistId+(g.sinId?' · agrupación por nombre':''):' · nombre local');}
function resumenConexionF24(x){
  return [x.creditosIdentificados?x.creditosIdentificados+(x.creditosIdentificados===1?' crédito de edición':' créditos de edición'):'',x.creditosPendientes?x.creditosPendientes+(x.creditosPendientes===1?' crédito por confirmar':' créditos por confirmar'):'',x.sellos?x.sellos+(x.sellos===1?' sello común':' sellos comunes'):''].filter(Boolean).join(' · ');
}
function evidenciaUniversoF24(base,x){
  var pagina=0,razones=x.razones.slice().sort(function(a,b){return (a.fuente==='Discogs'?0:a.tipo==='credito'?1:2)-(b.fuente==='Discogs'?0:b.tipo==='credito'?1:2)||a.nombre.localeCompare(b.nombre,'es');});
  var s=sheet('Por qué están conectados','<div class="f24-evidence-title"><strong>'+esc(base.nombre)+'</strong><span>↔</span><strong>'+esc(x.grupo.nombre)+'</strong></div><p class="note">Coincidencias registradas, no colaboraciones ni identidades personales demostradas. Se indica el Release cuando consta en ambos lados. Los créditos anteriores sin referencia son pistas por confirmar; los sellos proceden de la ficha local.</p><div id="f24EvidenceRows"></div><div class="f24-pager"><button type="button" class="btn" id="f24EvPrev">Anterior</button><span id="f24EvPage" role="status"></span><button type="button" class="btn" id="f24EvNext">Siguiente</button></div>',null,true);
  function paint(){
    var visibles=razones.slice(pagina*5,pagina*5+5),act=[];
    function columna(g,r){
      var filas=Array.from(r.porGrupo.get(g.clave).values()),i=act.push(function(){listaLocalF15('Discos · '+r.nombre,filas.map(function(f){return f.d;}),r.rol+' · '+r.fuente);})-1;
      return '<div class="f24-evidence-side"><h5>'+esc(g.nombre)+'</h5>'+filas.slice(0,3).map(function(f){var j=act.push(function(){openDetail(f.d.id);})-1;
        var link=r.fuente==='Discogs'&&/^[1-9]\d*$/.test(f.referencia)?'<a href="https://www.discogs.com/release/'+f.referencia+'" target="_blank" rel="noopener noreferrer">Release '+f.referencia+'</a>':r.fuente==='MusicBrainz'&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(f.referencia)?'<a href="https://musicbrainz.org/release/'+f.referencia+'" target="_blank" rel="noopener noreferrer">Release MusicBrainz</a>':'';
        return '<div class="f24-evidence-album"><button type="button" data-f24-evidence="'+j+'">'+esc(f.d.titulo||'Sin título')+'</button>'+link+(r.tipo==='credito'&&!f.referencia?'<small>Crédito anterior · Release no acreditado</small>':'')+'</div>';
      }).join('')+(filas.length>3?'<button class="btn sm" type="button" data-f24-evidence="'+i+'">Ver los '+filas.length+' discos</button>':'')+'</div>';
    }
    s.querySelector('#f24EvidenceRows').innerHTML=visibles.map(function(r){return '<article class="f24-evidence"><header><div><h4>'+esc(r.nombre)+'</h4><small>'+esc(r.rol+' · '+r.fuente)+'</small></div><span class="f24-relation-label '+(r.tipo==='credito'?'f24-credit':'f24-label')+'">'+(r.tipo==='credito'?(creditoIdentificadoUniversoF24(r,base.clave,x.grupo.clave)?'Ediciones enlazadas':'Referencia incompleta'):'Sello local')+'</span></header><div class="f24-evidence-grid">'+columna(base,r)+columna(x.grupo,r)+'</div></article>';}).join('');
    s.querySelectorAll('[data-f24-evidence]').forEach(function(b){b.onclick = act[+b.dataset.f24Evidence];});
    s.querySelector('#f24EvPrev').disabled=!pagina;s.querySelector('#f24EvNext').disabled=(pagina+1)*5>=razones.length;
    s.querySelector('#f24EvPage').textContent=(pagina*5+1)+'–'+Math.min((pagina+1)*5,razones.length)+' de '+razones.length;
  }
  s.querySelector('#f24EvPrev').onclick = function(){pagina--;paint();};s.querySelector('#f24EvNext').onclick = function(){pagina++;paint();};paint();
}
function universoMusicalF24(){
  var indice=indiceUniversoF24(coleccion()),grupos=indice.lista,
    base=grupos.slice().sort(function(a,b){return b.nexos-a.nexos||b.discos.length-a.discos.length||a.nombre.localeCompare(b.nombre,'es');})[0],
    historial=[],pagina=0;
  var s=sheet('Universo musical','<section class="f24-universe-head"><div><h3>Tu universo musical</h3><p id="f24Coverage"></p></div><button class="btn sm" type="button" id="f24Geo">Mapa geográfico</button></section><div class="f24-universe-tools"><label>Buscar artista<input type="search" id="f24UniverseSearch" placeholder="Nombre del artista…"></label><label>Artista<select id="f24UniverseArtist"></select><small id="f24SearchCount" role="status"></small></label><label>Conexiones<select id="f24UniverseType"><option value="todo">Todas</option><option value="credito">Créditos</option><option value="sello">Sellos</option></select></label></div><div class="f24-universe-nav"><button type="button" id="f24UniverseBack" class="btn sm">‹ Volver</button><button type="button" id="f24UniverseAlbums" class="btn sm">Discos del artista</button><span id="f24UniverseCount" role="status"></span></div><div id="f24UniverseGraph" class="f24-universe-graph" aria-label="Red de artistas"></div><div class="f24-legend"><span><i class="f24-credit-dot"></i>Créditos de edición</span><span><i class="f24-pending-dot"></i>Créditos por confirmar</span><span><i class="f24-label-dot"></i>Sello común</span></div><p class="f24-universe-note">Relaciones a partir de tus datos registrados, sin consultas en directo. Los créditos por nombre pueden tener homónimos; los anteriores sin Release son pistas por confirmar. No demuestran colaboraciones ni influencias.</p><div id="f24UniverseRows"></div><div class="f24-pager"><button type="button" class="btn" id="f24UniversePrev">Anterior</button><span id="f24UniversePage" role="status"></span><button type="button" class="btn" id="f24UniverseNext">Siguiente</button></div>',null,true);
  var $=function(q){return s.querySelector(q);};
  $('.sheet').classList.add('f24-universe-sheet');
  s.classList.add('f27-immersive');
  var graph=$('#f24UniverseGraph'),frame=document.createElement('div'),zoom=document.createElement('label');
  frame.className='f27-graph-frame';graph.before(frame);frame.append(graph);
  zoom.className='f27-zoom';zoom.innerHTML='Zoom de la red <input type="range" min="100" max="170" value="100" step="10" aria-label="Zoom de la red">';
  frame.before(zoom);zoom.lastChild.oninput=function(){graph.style.width=this.value+'%';};

  function opciones(){
    var q=plain($('#f24UniverseSearch').value),encontrados=grupos.filter(function(g){return !q||plain(g.nombre+' '+g.artistId).includes(q);}),vis=encontrados.slice(0,70);
    $('#f24UniverseArtist').innerHTML='<option value="">'+(vis.length?'Seleccionar artista':'Sin coincidencias')+'</option>'+vis.map(function(g,i){return '<option value="'+i+'">'+esc(labelUniversoF24(g))+'</option>';}).join('');
    var pos=vis.indexOf(base);$('#f24UniverseArtist').value=pos<0?'':String(pos);
    $('#f24UniverseArtist').onchange=function(){var v=this.value;if(v!=='')navegar(vis[+v]);};
    $('#f24SearchCount').textContent=encontrados.length>70?'70 de '+encontrados.length+' · acota tu búsqueda':encontrados.length+' artistas';
  }
  function navegar(g){
    if(!g||g===base)return;if(base){historial.push(base);if(historial.length>100)historial.shift();}
    base=g;pagina=0;$('#f24UniverseSearch').value='';opciones();pinta();$('#f24UniverseGraph').querySelector('.f24-center')?.focus({preventScroll:true});
  }
  function arte(g){return '<span class="f24-node-art">'+(g.portada?portadaLocalF15(g.portada,true):'<span class="f15-art-placeholder">'+I.disc+'</span>')+'</span>';}
  function pinta(){
    var all=base?conexionesUniversoF24(indice,base.clave,$('#f24UniverseType').value):[],vis=all.slice(pagina*6,pagina*6+6);
    $('#f24Coverage').textContent=grupos.length+' grupos de artista · '+indice.conectados+' con coincidencias registradas';
    $('#f24UniverseBack').disabled=!historial.length;$('#f24UniverseAlbums').disabled=!base;
    $('#f24UniverseCount').textContent=base?base.nombre+' · '+all.length+' conexiones':'Sin artistas disponibles';
    var puntos=[[18,20],[50,15],[82,20],[82,80],[50,85],[18,80]];
    var graf=$('#f24UniverseGraph');graf.classList.toggle('f24-no-edges',!vis.length);
    if(!base){graf.innerHTML='<div class="f24-universe-empty">Todavía no hay una colección disponible.</div>';}
    else{
      var lineas=vis.map(function(x,i){var p=puntos[i];return '<line x1="50" y1="50" x2="'+p[0]+'" y2="'+p[1]+'" class="'+(x.creditosIdentificados?'f24-edge-credit':x.creditosPendientes?'f24-edge-pending':'f24-edge-label')+'"/>';}).join('');
      graf.innerHTML='<svg class="f24-network-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+lineas+'</svg><button class="f24-node f24-center" type="button" aria-label="'+esc('Ver discos de '+labelUniversoF24(base))+'">'+arte(base)+'<strong>'+esc(base.nombre)+'</strong><small>'+base.discos.length+' discos</small></button>'+vis.map(function(x,i){var p=puntos[i],g=x.grupo;return '<button type="button" class="f24-node f24-neighbor" style="--f24-x:'+p[0]+'%;--f24-y:'+p[1]+'%" data-f24-neighbor="'+i+'" aria-label="'+esc('Explorar '+labelUniversoF24(g)+' · '+resumenConexionF24(x))+'">'+arte(g)+'<strong>'+esc(g.nombre)+'</strong><small>'+x.razones.length+(x.razones.length===1?' vínculo':' vínculos')+'</small></button>';}).join('')+(!vis.length?'<div class="f24-universe-empty">No hay conexiones registradas con este filtro.</div>':'');
      graf.querySelector('.f24-center').onclick = function(){listaLocalF15(base.nombre,base.discos,labelUniversoF24(base));};
      graf.querySelectorAll('[data-f24-neighbor]').forEach(function(b){b.onclick = function(){navegar(vis[+b.dataset.f24Neighbor].grupo);};});
    }
    $('#f24UniverseRows').innerHTML=vis.map(function(x,i){
      var muestras=x.razones.slice(0,2).map(function(r){return r.nombre+' · '+r.rol;}).join(' / ');
      return '<article class="f24-related"><div><strong>'+esc(labelUniversoF24(x.grupo))+'</strong><small>'+esc(resumenConexionF24(x))+'</small><p>'+esc(muestras)+'</p></div><div class="f24-related-actions"><button type="button" class="btn sm" data-f24-why="'+i+'">Ver conexión</button><button type="button" class="btn sm" data-f24-go="'+i+'">Explorar</button></div></article>';
    }).join('')||'<p class="note">Prueba otro artista o tipo de conexión. Los créditos incompatibles con la edición se descartan.</p>';
    s.querySelectorAll('[data-f24-why]').forEach(function(b){b.onclick = function(){evidenciaUniversoF24(base,vis[+b.dataset.f24Why]);};});
    s.querySelectorAll('[data-f24-go]').forEach(function(b){b.onclick = function(){navegar(vis[+b.dataset.f24Go].grupo);};});
    $('#f24UniversePrev').disabled=!pagina;$('#f24UniverseNext').disabled=(pagina+1)*6>=all.length;
    $('#f24UniversePage').textContent=all.length?(pagina*6+1)+'–'+Math.min((pagina+1)*6,all.length)+' de '+all.length:'0 conexiones';
  }
  $('#f24UniverseSearch').oninput=opciones;$('#f24UniverseType').onchange=function(){pagina=0;pinta();};
  $('#f24UniverseBack').onclick = function(){if(historial.length){base=historial.pop();pagina=0;$('#f24UniverseSearch').value='';opciones();pinta();$('#f24UniverseGraph').querySelector('.f24-center')?.focus({preventScroll:true});}};
  $('#f24UniverseAlbums').onclick = function(){if(base)listaLocalF15(base.nombre,base.discos,labelUniversoF24(base));};
  $('#f24UniversePrev').onclick = function(){pagina--;pinta();};$('#f24UniverseNext').onclick = function(){pagina++;pinta();};
  $('#f24Geo').onclick = function(){s.querySelector('[data-close]').click();mapaMusicalF15();};opciones();pinta();
}

/* F24.2 · gallery: local collection, available artwork, explicitly controlled rotation. */
function discosStudioF24(){
  return coleccion().slice().sort(function(a,b){return String(a.artista||'').localeCompare(String(b.artista||''),'es')||String(a.titulo||'').localeCompare(String(b.titulo||''),'es');});
}
function tituloStudioF24(d){return String(d.artista||'')+' — '+String(d.titulo||'');}
function edicionStudioF24(d){
  var release=Edition.contradiccionRelease(d)?'':Edition.release(d);
  return [d.formato,d.anioEdicion,d.pais,d.numeroCatalogo,release?'Discogs #'+release:'Release sin verificar'].filter(Boolean).join(' · ');
}
function teclaStudioF24(s,e){
  return s.isConnected&&s===Array.from(document.querySelectorAll('.scrim')).pop()&&!document.querySelector('.pal')&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)&&!e.target.isContentEditable;
}
function galeriaStudioF24(id){
  var ds=discosStudioF24(),pos=Math.max(0,ds.findIndex(function(d){return d.id===id;})),timer=0,playing=false,disposed=false,s;
  function parar(){clearInterval(timer);timer=0;playing=false;if(s&&s.isConnected){s.querySelector('#f24GalleryPlay').textContent='Iniciar rotación';s.querySelector('#f24GalleryPlay').setAttribute('aria-pressed','false');}}
  function cerrar(){disposed=true;parar();document.removeEventListener('keydown',keys);document.removeEventListener('visibilitychange',visibility);if(document.fullscreenElement===s&&document.exitFullscreen)document.exitFullscreen().catch(function(){});}
  s=sheet('Galería Studio','<div class="f24-gallery-toolbar"><div class="f24-controls"><button type="button" class="btn" id="f24GalleryPlay" aria-pressed="false">Iniciar rotación</button><label>Intervalo <select id="f24GalleryInterval"><option value="10">10 s</option><option value="20" selected>20 s</option><option value="45">45 s</option></select></label><label>Composición <select id="f24GalleryLayout"><option value="solo">Individual</option><option value="trio">Tríptico</option></select></label></div><div class="f24-controls"><button type="button" class="btn" id="f24GalleryFull">Pantalla completa</button><button type="button" class="btn" id="f24GalleryQuiet" aria-pressed="false">Ocultar controles</button></div></div><div class="f24-gallery-stage" id="f24GalleryStage"></div><div class="f24-gallery-caption" id="f24GalleryCaption" aria-live="polite"></div><div class="f24-gallery-nav"><button type="button" class="btn" id="f24GalleryPrev" aria-label="Disco anterior">‹</button><span id="f24GalleryPos"></span><button type="button" class="btn" id="f24GalleryNext" aria-label="Disco siguiente">›</button><button type="button" class="btn" id="f24GalleryDetail">Ver ficha</button><button type="button" class="btn" id="f24GalleryOriginal">Carátula original</button></div><div class="f24-gallery-status" id="f24GalleryStatus" role="status"></div>',null,true,cerrar);
  s.classList.add('f24-gallery');var stage=s.querySelector('#f24GalleryStage'),status=s.querySelector('#f24GalleryStatus');
  var galleryNodes=new Map(),ambientNode=null,ambientArt='';
  function paint(){
    if(!ds.length){stage.innerHTML='<div class="tl-empty">No hay ejemplares disponibles para la galería.</div>';s.querySelectorAll('#f24GalleryPlay,#f24GalleryPrev,#f24GalleryNext,#f24GalleryDetail,#f24GalleryOriginal').forEach(function(b){b.disabled=true;});return;}
    var d=ds[pos],trio=s.querySelector('#f24GalleryLayout').value==='trio'&&ds.length>2,art=arteSeguroF15(d,true);
    stage.classList.toggle('trio',trio);
    var desired=[];
    if(art){if(!ambientNode){ambientNode=document.createElement('div');ambientNode.className='f24-gallery-ambient';ambientNode.setAttribute('aria-hidden','true');}
      if(ambientArt!==art){ambientNode.innerHTML=portadaLocalF15(d,true);ambientArt=art;}desired.push(ambientNode);
    }else if(ambientNode){ambientNode.remove();ambientNode=null;ambientArt='';}
    var visible=trio?[ds[(pos+ds.length-1)%ds.length],d,ds[(pos+1)%ds.length]]:[d],ids=new Set();
    visible.forEach(function(album){
      ids.add(album.id);var node=galleryNodes.get(album.id),src=arteSeguroF15(album,true);
      if(!node){node=document.createElement('div');node._artF27=null;galleryNodes.set(album.id,node);}
      if(node._artF27!==src){node.innerHTML=portadaLocalF15(album,true);node._artF27=src;}
      node.className=album===d?'f24-gallery-main':'f24-gallery-side';desired.push(node);
    });
    galleryNodes.forEach(function(node,id){if(!ids.has(id)){node.remove();galleryNodes.delete(id);}});
    desired.forEach(function(node,i){if(stage.children[i]!==node)stage.insertBefore(node,stage.children[i]||null);});
    // Keep only current and adjacent artwork; no hidden album cache or new network calls.
    while(stage.children.length>desired.length)stage.lastElementChild.remove();
    s.querySelector('#f24GalleryCaption').innerHTML='<strong>'+esc(d.titulo)+'</strong><span>'+esc(d.artista)+'</span><small>'+esc(edicionStudioF24(d))+'</small><small id="f24GalleryRes">Resolución de la imagen disponible</small>';
    var img=stage.querySelector('.f24-gallery-main img'),res=s.querySelector('#f24GalleryRes');
    if(img){var size=function(){if(res.isConnected)res.textContent=img.naturalWidth?img.naturalWidth+' × '+img.naturalHeight+' px · archivo disponible':'Carátula no disponible';};if(img.complete)size();else{img.addEventListener('load',size,{once:true});img.addEventListener('error',size,{once:true});}}else res.textContent='Sin carátula disponible';
    s.querySelector('#f24GalleryPos').textContent=(pos+1)+' / '+ds.length;
    s.querySelector('#f24GalleryPrev').disabled=s.querySelector('#f24GalleryNext').disabled=s.querySelector('#f24GalleryPlay').disabled=ds.length<2;
  }
  function step(n){if(ds.length){pos=(pos+n+ds.length)%ds.length;paint();}}
  function arrancar(){parar();if(disposed||document.hidden||ds.length<2)return;playing=true;s.querySelector('#f24GalleryPlay').textContent='Pausar rotación';s.querySelector('#f24GalleryPlay').setAttribute('aria-pressed','true');timer=setInterval(function(){if(!s.isConnected||document.hidden||s!==Array.from(document.querySelectorAll('.scrim')).pop()){parar();return;}step(1);},Number(s.querySelector('#f24GalleryInterval').value)*1000);}
  function visibility(){if(document.hidden)parar();}
  function keys(e){if(!teclaStudioF24(s,e))return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();parar();step(e.key==='ArrowRight'?1:-1);}}
  s.querySelector('#f24GalleryPlay').onclick = function(){if(playing)parar();else arrancar();};
  s.querySelector('#f24GalleryInterval').onchange = function(){if(playing)arrancar();};
  s.querySelector('#f24GalleryLayout').onchange = paint;
  s.querySelector('#f24GalleryPrev').onclick = function(){parar();step(-1);};
  s.querySelector('#f24GalleryNext').onclick = function(){parar();step(1);};
  s.querySelector('#f24GalleryDetail').onclick = async function(){parar();var d=ds[pos];if(!d)return;if(document.fullscreenElement===s&&document.exitFullscreen){try{await document.exitFullscreen();}catch(e){status.textContent='Sal de pantalla completa para abrir la ficha.';return;}}if(!disposed)openDetail(d.id);};
  s.querySelector('#f24GalleryOriginal').onclick = async function(){parar();var d=ds[pos];if(!d)return;if(document.fullscreenElement===s&&document.exitFullscreen){try{await document.exitFullscreen();}catch(e){status.textContent='Sal de pantalla completa para consultar la carátula.';return;}}if(!disposed)portadaF16(d);};
  s.querySelector('#f24GalleryFull').onclick = async function(){try{if(document.fullscreenElement===s){await document.exitFullscreen();return;}if(!s.requestFullscreen)throw Error();await s.requestFullscreen();}catch(e){if(!disposed)status.textContent='Modo ampliado activo. El navegador no permite pantalla completa.';}};
  s.querySelector('#f24GalleryQuiet').onclick = function(){var quiet=s.classList.toggle('quiet');this.textContent=quiet?'Mostrar controles':'Ocultar controles';this.setAttribute('aria-pressed',String(quiet));};
  document.addEventListener('keydown',keys);document.addEventListener('visibilitychange',visibility);paint();
}

/* F24.3/5 · private studio data. Explicit local writes, independent from GitHub/sync. */
var F24_PROFILE_MAX=1500000,F24_SCORES=['Dinámica','Escena','Voces','Graves','Detalle'];
function claveStudioF24(){return 'discoteca.f24.studio|'+destinoConfig(CFG);}
function perfilVacioF24(){return {version:1,destination:destinoConfig(CFG),sessions:[],passports:[]};}
function textoStudioValidoF24(v,max){return typeof v==='string'&&v.length<=max;}
function idStudioValidoF24(v){return textoStudioValidoF24(v,150)&&v.length>0;}
function fechaStudioValidaF24(v){
  if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v)||v<'1900-01-01'||v>hoyISO())return false;
  var t=new Date(v+'T00:00:00Z');return !isNaN(t.getTime())&&t.toISOString().slice(0,10)===v;
}
function clavesStudioF24(o,ks){return !!o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===ks.length&&ks.every(function(k){return Object.prototype.hasOwnProperty.call(o,k);});}
function listaUnicaStudioF24(xs,max,fn){
  if(!Array.isArray(xs)||xs.length>max)return false;
  var ids=new Set();return xs.every(function(x){if(!fn(x)||ids.has(x.id))return false;ids.add(x.id);return true;});
}
function referenciaStudioF24(x){return clavesStudioF24(x,['id','title','edition','track'])&&idStudioValidoF24(x.id)&&textoStudioValidoF24(x.title,400)&&textoStudioValidoF24(x.edition,500)&&textoStudioValidoF24(x.track,240);}
function puntosStudioF24(x){return Array.isArray(x)&&x.length===5&&x.every(function(n){return Number.isInteger(n)&&n>=0&&n<=5;});}
function sesionValidaF24(s){
  return clavesStudioF24(s,['id','date','a','b','scoreA','scoreB','equipment','notes','preference'])&&idStudioValidoF24(s.id)&&fechaStudioValidaF24(s.date)&&referenciaStudioF24(s.a)&&referenciaStudioF24(s.b)&&s.a.id!==s.b.id&&puntosStudioF24(s.scoreA)&&puntosStudioF24(s.scoreB)&&textoStudioValidoF24(s.equipment,500)&&textoStudioValidoF24(s.notes,2000)&&['','a','b','tie'].includes(s.preference);
}
function eventoValidoF24(e){return clavesStudioF24(e,['id','date','type','text','rating'])&&idStudioValidoF24(e.id)&&fechaStudioValidaF24(e.date)&&['escucha','estado','impresión','valoración'].includes(e.type)&&textoStudioValidoF24(e.text,1000)&&Number.isInteger(e.rating)&&e.rating>=0&&e.rating<=5&&(e.type==='valoración'?e.rating>0:e.rating===0);}
function fotoValidaF24(f){return clavesStudioF24(f,['id','data'])&&idStudioValidoF24(f.id)&&textoStudioValidoF24(f.data,350000)&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(f.data);}
function pasaporteValidoF24(p){
  return clavesStudioF24(p,['id','place','events','photos'])&&idStudioValidoF24(p.id)&&textoStudioValidoF24(p.place,300)&&listaUnicaStudioF24(p.events,120,eventoValidoF24)&&listaUnicaStudioF24(p.photos,2,fotoValidaF24);
}
function validarPerfilF24(p){
  if(!clavesStudioF24(p,['version','destination','sessions','passports'])||p.version!==1||p.destination!==destinoConfig(CFG)||!listaUnicaStudioF24(p.sessions,300,sesionValidaF24)||!listaUnicaStudioF24(p.passports,1000,pasaporteValidoF24))throw Error('Copia incompatible o datos personales no válidos.');
  var raw=JSON.stringify(p);if(raw.length>F24_PROFILE_MAX)throw Error('Espacio del estudio agotado. Exporta una copia antes de reducir el contenido.');
  return raw;
}
function leerStudioF24(){
  var raw;
  try{raw=localStorage.getItem(claveStudioF24());}catch(e){throw Error('Almacenamiento local no disponible.');}
  if(raw===null)return {raw:null,data:perfilVacioF24()};
  if(raw.length>F24_PROFILE_MAX)throw Error('El estudio local supera el límite. Se conserva sin modificar.');
  try{var data=JSON.parse(raw);validarPerfilF24(data);return {raw:raw,data:data};}catch(e){throw Error('El estudio local no se puede leer. Se conserva sin modificar; restaura una copia válida.');}
}
function guardarStudioF24(data,expected){
  var raw=validarPerfilF24(data),key=claveStudioF24();
  if(localStorage.getItem(key)!==expected)throw Error('El estudio cambió en otra ventana. Cierra y vuelve a abrir para conservar ambas modificaciones.');
  localStorage.setItem(key,raw);if(localStorage.getItem(key)!==raw)throw Error('No se pudo confirmar el guardado local.');
  return {raw:raw,data:data};
}
function backupStudioF24(){
  var s=sheet('Datos privados del estudio','<div class="note">Laboratorio y pasaportes se guardan solo en este navegador, separados de GitHub, Discogs y los datos de colección. Exporta una copia privada antes de borrar datos del navegador o cambiar de dispositivo.</div><div class="f24-controls"><button type="button" class="btn" id="f24Export">Exportar copia privada</button><button type="button" class="btn" id="f24Raw">Rescatar archivo local</button></div><label class="f24-field">Restaurar una copia de este destino<input type="file" id="f24Import" accept="application/json,.json"></label><div class="note">La importación sustituye únicamente el estudio local, no la colección. La copia contiene notas y fotos personales; no contiene credenciales.</div><p role="status" id="f24BackupStatus"></p>',null,false);
  var status=s.querySelector('#f24BackupStatus');
  s.querySelector('#f24Export').onclick = function(){try{var p=leerStudioF24();download('discoteca-estudio-'+hoyISO()+'.json',validarPerfilF24(p.data),'application/json');status.textContent='Copia privada preparada.';}catch(e){status.textContent=e.message;}};
  s.querySelector('#f24Raw').onclick = function(){try{var raw=localStorage.getItem(claveStudioF24());if(raw===null)throw Error('No hay archivo local que rescatar.');download('discoteca-estudio-rescate.json',raw,'application/json');status.textContent='Archivo local rescatado sin modificar.';}catch(e){status.textContent=e.message;}};
  s.querySelector('#f24Import').onchange = async function(){var f=this.files[0];this.value='';if(!f)return;try{
    if(f.size>F24_PROFILE_MAX*3)throw Error('Archivo demasiado grande.');
    var p=JSON.parse(await f.text());validarPerfilF24(p);if(!s.isConnected)return;
    var old=localStorage.getItem(claveStudioF24());if(old!==null&&!confirm('¿Sustituir el estudio local por esta copia? Exporta antes el actual si deseas conservarlo.'))return;
    if(old!==null)download('discoteca-estudio-antes-de-restaurar.json',old,'application/json');
    guardarStudioF24(p,old);status.textContent='Copia restaurada. Cierra y abre el laboratorio o pasaporte.';
  }catch(e){status.textContent=e.message;}};
}
function referenciaDiscoF24(d,track){return {id:String(d.id),title:tituloStudioF24(d).slice(0,400),edition:edicionStudioF24(d).slice(0,500),track:String(track||'').slice(0,240)};}
function pistasStudioF24(d){return (d&&Array.isArray(d.tracklist)?d.tracklist:[]).map(function(t){return String(t&&(t.titulo||t.title||t.n)||'').slice(0,240);}).filter(Boolean);}
function laboratorioF24(idA){
  var ds=discosStudioF24(),p;
  try{p=leerStudioF24();}catch(e){var err=sheet('Laboratorio Hi-Fi','<div class="note">'+esc(e.message)+'</div><button type="button" class="btn" id="f24Recover">Datos privados</button>');err.querySelector('#f24Recover').onclick = backupStudioF24;return;}
  var opciones='<option value="">Seleccionar ejemplar</option>'+ds.map(function(d,i){return '<option value="'+i+'">'+esc(tituloStudioF24(d)+' · '+edicionStudioF24(d))+'</option>';}).join('');
  var s=sheet('Laboratorio Hi-Fi','<div class="f24-lab-intro"><div><h3>Comparar ediciones</h3><p>Valoraciones subjetivas de tu escucha, no mediciones acústicas.</p></div><button type="button" class="btn" id="f24LabBackup">Datos privados</button></div><div class="f24-two"><div class="f24-lab-edition"><label class="f24-field">Ejemplar A<select id="f24LabA">'+opciones+'</select></label><div id="f24LabArtA" class="f24-lab-art"></div><label class="f24-field">Pista de referencia<select id="f24LabTrackA"><option value="">Sin indicar</option></select></label></div><div class="f24-lab-edition"><label class="f24-field">Ejemplar B<select id="f24LabB">'+opciones+'</select></label><div id="f24LabArtB" class="f24-lab-art"></div><label class="f24-field">Pista de referencia<select id="f24LabTrackB"><option value="">Sin indicar</option></select></label></div></div><div class="f24-score-table"><span></span><b>A</b><b>B</b>'+F24_SCORES.map(function(n,i){return '<span>'+n+'</span>'+['A','B'].map(function(side){return '<select id="f24Score'+side+i+'" aria-label="'+n+' '+side+'"><option value="0">—</option>'+[1,2,3,4,5].map(function(v){return '<option value="'+v+'">'+v+' / 5</option>';}).join('')+'</select>';}).join('');}).join('')+'</div><div class="f24-two"><label class="f24-field">Fecha<input type="date" id="f24LabDate" max="'+hoyISO()+'" value="'+hoyISO()+'"></label><label class="f24-field">Preferencia<select id="f24LabPreference"><option value="">Sin decidir</option><option value="a">A</option><option value="b">B</option><option value="tie">Empate</option></select></label></div><label class="f24-field">Equipo y ajustes<input id="f24LabEquipment" maxlength="500" placeholder="Amplificador, cápsula, volumen…"></label><label class="f24-field">Impresiones<textarea id="f24LabNotes" maxlength="2000" rows="3"></textarea></label><div class="f24-controls"><button type="button" class="btn pri" id="f24LabSave">Guardar comparación</button><span id="f24LabStatus" role="status"></span></div><h3 class="f24-subhead">Comparaciones guardadas</h3><div id="f24LabHistory" class="f24-history"></div><button type="button" class="btn" id="f24LabMore">Ver más</button>',null,true);
  var $=function(id){return s.querySelector('#'+id);},limit=10;
  function selected(side){var value=$('f24Lab'+side).value;return value===''?null:ds[Number(value)];}
  function edition(side){var d=selected(side);$('f24LabArt'+side).innerHTML=d?portadaLocalF15(d,true)+'<div>'+esc(edicionStudioF24(d))+'</div>':'<div class="tl-empty">Selecciona un ejemplar</div>';$('f24LabTrack'+side).innerHTML='<option value="">Sin indicar</option>'+pistasStudioF24(d).map(function(t){return '<option value="'+esc(t)+'">'+esc(t)+'</option>';}).join('');}
  function history(){
    var rows=p.data.sessions.slice().sort(function(a,b){return b.date.localeCompare(a.date)||b.id.localeCompare(a.id);});
    $('f24LabHistory').innerHTML=rows.slice(0,limit).map(function(v){return '<details><summary><span>'+esc(v.date)+' · '+esc(v.a.title)+'</span><small>vs. '+esc(v.b.title)+'</small></summary><div class="f24-history-body"><p><b>A:</b> '+esc(v.a.edition)+' · '+esc(v.a.track||'Sin pista')+'</p><p><b>B:</b> '+esc(v.b.edition)+' · '+esc(v.b.track||'Sin pista')+'</p><div class="f24-score-table"><span></span><b>A</b><b>B</b>'+F24_SCORES.map(function(n,i){return '<span>'+n+'</span><span>'+ (v.scoreA[i]||'—')+'</span><span>'+(v.scoreB[i]||'—')+'</span>';}).join('')+'</div><p>Preferencia: '+esc(({a:'A',b:'B',tie:'Empate'})[v.preference]||'Sin decidir')+'</p><p>'+esc(v.equipment)+'</p><p class="f24-pre">'+esc(v.notes)+'</p><button type="button" class="btn sm" data-f24-delete-session="'+esc(v.id)+'">Eliminar comparación</button></div></details>';}).join('')||'<div class="tl-empty">Todavía no hay comparaciones.</div>';
    $('f24LabMore').hidden=rows.length<=limit;
    s.querySelectorAll('[data-f24-delete-session]').forEach(function(b){b.onclick = function(){if(!confirm('¿Eliminar esta comparación local?'))return;try{var next=JSON.parse(p.raw);next.sessions=next.sessions.filter(function(x){return x.id!==b.dataset.f24DeleteSession;});p=guardarStudioF24(next,p.raw);history();}catch(e){$('f24LabStatus').textContent=e.message;}};});
  }
  var first=ds.findIndex(function(d){return d.id===idA;});if(first>=0)$('f24LabA').value=String(first);
  ['A','B'].forEach(function(side){$('f24Lab'+side).onchange = function(){edition(side);};edition(side);});
  $('f24LabBackup').onclick = backupStudioF24;$('f24LabMore').onclick = function(){limit+=10;history();};
  $('f24LabSave').onclick = function(){try{
    var a=selected('A'),b=selected('B');if(!a||!b||a.id===b.id)throw Error('Selecciona dos ejemplares físicos distintos.');
    var v={id:uid(),date:$('f24LabDate').value,a:referenciaDiscoF24(a,$('f24LabTrackA').value),b:referenciaDiscoF24(b,$('f24LabTrackB').value),scoreA:[],scoreB:[],equipment:$('f24LabEquipment').value.trim(),notes:$('f24LabNotes').value.trim(),preference:$('f24LabPreference').value};
    F24_SCORES.forEach(function(n,i){v.scoreA.push(Number($('f24ScoreA'+i).value));v.scoreB.push(Number($('f24ScoreB'+i).value));});
    if(!sesionValidaF24(v))throw Error('Comprueba la fecha y los campos de la comparación.');
    var next=JSON.parse(JSON.stringify(p.data));next.sessions.push(v);p=guardarStudioF24(next,p.raw);$('f24LabStatus').textContent='Comparación guardada en este navegador.';$('f24LabNotes').value='';history();
  }catch(e){$('f24LabStatus').textContent=e.message;}};
  history();
}

/* F24.4 · optional record sleeves, only five covers rendered at any time. */
function estanteriaF24(id){
  var all=discosStudioF24(),ds=all.slice(),pos=Math.max(0,all.findIndex(function(d){return d.id===id;})),s;
  function cerrar(){document.removeEventListener('keydown',keys);}
  s=sheet('Estantería 3D','<label class="f24-field">Buscar en mi colección<input id="f24ShelfSearch" type="search" placeholder="Artista, disco, sello…"></label><div class="f24-shelf" id="f24ShelfStage"></div><div class="f24-shelf-caption" id="f24ShelfCaption" aria-live="polite"></div><div class="f24-shelf-nav"><button type="button" class="btn" id="f24ShelfPrev" aria-label="Disco anterior">‹</button><span id="f24ShelfPosition"></span><button type="button" class="btn" id="f24ShelfNext" aria-label="Disco siguiente">›</button></div><div class="f24-controls f24-shelf-actions"><button type="button" class="btn pri" id="f24ShelfDetail">Abrir ficha</button><button type="button" class="btn" id="f24ShelfPassport">Pasaporte</button><button type="button" class="btn" id="f24ShelfGallery">Galería</button></div>',null,true,cerrar);
  s.classList.add('f24-shelf-dialog','f27-immersive');var $=function(id){return s.querySelector('#'+id);};
  var stage=$('f24ShelfStage'),nodes=new Map(),gesture=null,ignoreClickUntil=0,lastWheel=0;
  function render(){
    var d=ds[pos],wanted=new Set();
    if(d){var color=colorSeguro(colorAmbienteLocal(d));stage.style.setProperty('--f27-light',color||'116,87,66');}
    for(var off=-2;off<=2;off++){
      var i=pos+off,v=ds[i];if(!v)continue;wanted.add(v.id);
      var node=nodes.get(v.id);
      if(!node){node=document.createElement('button');node.type='button';node.className='f24-sleeve';node.innerHTML=portadaLocalF15(v,true);node.dataset.medium=v.formato==='CD'?'cd':v.formato==='Vinilo'?'vinilo':'otro';nodes.set(v.id,node);node.dataset.slot=String(off<0?-3:off>0?3:0);stage.append(node);}
      node.dataset.sleeve=String(i);node.setAttribute('aria-label',(off===0?'Abrir ficha: ':'Seleccionar: ')+tituloStudioF24(v));node.tabIndex=off===0?0:-1;
      if(off===0)node.setAttribute('aria-current','true');else node.removeAttribute('aria-current');
      // Keep shared covers in the DOM. Only slot changes are animated.
      node.dataset.slot=String(off);
    }
    nodes.forEach(function(node,id){if(!wanted.has(id)){node.remove();nodes.delete(id);}});
    var empty=stage.querySelector('.tl-empty');if(!d&&!empty){empty=document.createElement('div');empty.className='tl-empty';empty.textContent='No hay ejemplares con esta búsqueda.';stage.append(empty);}else if(d&&empty)empty.remove();
    $('f24ShelfCaption').innerHTML=d?'<strong>'+esc(d.titulo)+'</strong><span>'+esc(d.artista)+'</span><small>'+esc(edicionStudioF24(d))+'</small>':'';
    $('f24ShelfPosition').textContent=d?(pos+1)+' / '+ds.length:'0 discos';
    $('f24ShelfPrev').disabled=pos<=0;$('f24ShelfNext').disabled=pos>=ds.length-1;
    ['f24ShelfDetail','f24ShelfPassport','f24ShelfGallery'].forEach(function(k){$(k).disabled=!d;});
  }
  function step(n){var next=Math.max(0,Math.min(ds.length-1,pos+n));if(ds.length&&next!==pos){pos=next;render();}}
  stage.onclick = function(e){var b=e.target.closest('[data-sleeve]');if(!b||performance.now()<ignoreClickUntil)return;var next=+b.dataset.sleeve;if(next===pos){if(ds[pos])openDetail(ds[pos].id);return;}pos=next;render();stage.querySelector('[data-slot="0"]')?.focus({preventScroll:true});};
  stage.addEventListener('pointerdown',function(e){if(!e.isPrimary||e.button!==0)return;gesture={id:e.pointerId,x:e.clientX,y:e.clientY};});
  stage.addEventListener('pointerup',function(e){if(!gesture||gesture.id!==e.pointerId)return;var dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;gesture=null;if(Math.abs(dx)>=45&&Math.abs(dx)>Math.abs(dy)*1.3){ignoreClickUntil=performance.now()+400;step(dx<0?1:-1);}});
  stage.addEventListener('pointercancel',function(){gesture=null;});
  stage.addEventListener('pointerleave',function(e){if(e.pointerType==='mouse'&&e.buttons===0)gesture=null;});
  stage.addEventListener('wheel',function(e){if(Math.abs(e.deltaX)<Math.abs(e.deltaY)||Math.abs(e.deltaX)<12)return;e.preventDefault();var now=performance.now();if(now-lastWheel>320){step(e.deltaX>0?1:-1);lastWheel=now;}},{passive:false});
  function keys(e){if(!teclaStudioF24(s,e))return;if(['ArrowRight','ArrowLeft','Home','End'].includes(e.key)){e.preventDefault();var wasSleeve=e.target.matches('[data-sleeve]');if(e.key==='Home')step(-ds.length);else if(e.key==='End')step(ds.length);else step(e.key==='ArrowRight'?1:-1);if(wasSleeve)stage.querySelector('[data-slot="0"]')?.focus({preventScroll:true});}}
  $('f24ShelfSearch').oninput=function(){var current=ds[pos]?.id,words=plain(this.value).split(/\s+/).filter(Boolean);ds=all.filter(function(d){var t=plain([d.artista,d.titulo,d.sello,d.formato,d.numeroCatalogo].join(' '));return words.every(function(w){return t.includes(w);});});pos=Math.max(0,ds.findIndex(function(d){return d.id===current;}));render();};
  $('f24ShelfPrev').onclick = function(){step(-1);};$('f24ShelfNext').onclick = function(){step(1);};
  $('f24ShelfDetail').onclick = function(){if(ds[pos])openDetail(ds[pos].id);};
  $('f24ShelfPassport').onclick = function(){if(ds[pos])pasaporteF24(ds[pos].id);};
  $('f24ShelfGallery').onclick = function(){if(ds[pos])galeriaStudioF24(ds[pos].id);};
  document.addEventListener('keydown',keys);render();
}

/* F24.5 · passport tied to the physical exemplar id, never to the master. */
function comprimirFotoStudioF24(file){
  return new Promise(function(resolve,reject){
    if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>12000000){reject(Error('Selecciona JPG, PNG o WebP de hasta 12 MB.'));return;}
    var url=URL.createObjectURL(file),img=new Image();
    img.onload = function(){try{
      if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>50000000)throw Error('Imagen demasiado grande.');
      var factor=Math.min(1,800/Math.max(img.naturalWidth,img.naturalHeight)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.naturalWidth*factor));c.height=Math.max(1,Math.round(img.naturalHeight*factor));
      var ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);
      var data=c.toDataURL('image/jpeg',.76);if(data.length>350000)data=c.toDataURL('image/jpeg',.50);if(!fotoValidaF24({id:'photo',data:data}))throw Error('No se pudo reducir la foto al tamaño admitido.');resolve(data);
    }catch(e){reject(e);}finally{URL.revokeObjectURL(url);}};
    img.onerror = function(){URL.revokeObjectURL(url);reject(Error('No se pudo leer la imagen.'));};img.src=url;
  });
}
function pasaporteF24(id){
  var d=coleccion().find(function(x){return x.id===id;});if(!d)return;
  var p;try{p=leerStudioF24();}catch(e){var err=sheet('Pasaporte del disco','<div class="note">'+esc(e.message)+'</div><button type="button" class="btn" id="f24RecoverPassport">Datos privados</button>');err.querySelector('#f24RecoverPassport').onclick = backupStudioF24;return;}
  var release=Edition.contradiccionRelease(d)?'':Edition.release(d);
  var s=sheet('Pasaporte del disco','<div class="f24-passport-hero"><div>'+portadaLocalF15(d,true)+'</div><div><h3>'+esc(d.titulo)+'</h3><span>'+esc(d.artista)+'</span><p>'+esc(edicionStudioF24(d))+'</p>'+(release?'<a class="btn sm" href="https://www.discogs.com/release/'+esc(release)+'" target="_blank" rel="noopener noreferrer">Release Discogs</a>':'<small>Edición exacta no confirmada</small>')+'</div></div><h3 class="f24-subhead">Datos del ejemplar</h3><div class="f24-passport-specs">'+[['Adquirido',d.fechaCompra],['Disco',d.estado],['Funda',d.estadoFunda],['Ubicación',d.ubicacion],['Valoración',d.valoracion?d.valoracion+' / 5':''],['Escuchas registradas',totalEscuchas(d)]].map(function(v){return filaF16(v[0],v[1]);}).join('')+'</div>'+(d.notas?'<p class="f24-pre">'+esc(d.notas)+'</p>':'')+((d.escuchasFechas||[]).length?'<details class="f24-listen-record"><summary>Últimas escuchas registradas</summary><ul>'+d.escuchasFechas.slice().sort().reverse().slice(0,12).map(function(f){return '<li>'+esc(String(f).slice(0,10))+'</li>';}).join('')+'</ul></details>':'')+'<div class="f24-controls"><button type="button" class="btn" id="f24PassportBackup">Datos privados</button><button type="button" class="btn" id="f24PassportLab">Comparar en Hi-Fi</button></div><h3 class="f24-subhead">Mi historia</h3><p class="note">Espacio personal del ejemplar. Guardado local independiente; no modifica la ficha, las escuchas ni Discogs.</p><label class="f24-field">Lugar de compra<input id="f24PassportPlace" maxlength="300" placeholder="Tienda, ciudad o feria"></label><button type="button" class="btn" id="f24PlaceSave">Guardar lugar</button><div class="f24-two"><label class="f24-field">Fecha<input type="date" id="f24EventDate" max="'+hoyISO()+'" value="'+hoyISO()+'"></label><label class="f24-field">Tipo<select id="f24EventType"><option value="escucha">Escucha memorable</option><option value="estado">Conservación</option><option value="impresión">Impresión</option><option value="valoración">Valoración</option></select></label></div><label class="f24-field" id="f24RatingField" hidden>Valoración<select id="f24EventRating"><option value="1">1 / 5</option><option value="2">2 / 5</option><option value="3">3 / 5</option><option value="4">4 / 5</option><option value="5">5 / 5</option></select></label><label class="f24-field">Recuerdo o anotación<textarea id="f24EventText" rows="3" maxlength="1000"></textarea></label><button type="button" class="btn pri" id="f24EventSave">Añadir recuerdo</button><h3 class="f24-subhead">Fotos de mi ejemplar</h3><div class="f24-photo-grid" id="f24PassportPhotos"></div><label class="f24-field">Añadir foto (hasta dos por disco)<input type="file" id="f24PhotoInput" accept="image/jpeg,image/png,image/webp"></label><p class="note">Fotos reducidas para conservarlas en este navegador. No se envían a ningún servicio.</p><p id="f24PassportStatus" role="status"></p><h3 class="f24-subhead">Cronología personal</h3><div id="f24PassportEvents" class="f24-history"></div><button type="button" class="btn" id="f24PassportMore">Ver más</button>',null,true);
  var $=function(k){return s.querySelector('#'+k);},limit=15;
  function actual(data){return data.passports.find(function(x){return x.id===id;})||{id:id,place:'',events:[],photos:[]};}
  function update(fn){var next=JSON.parse(JSON.stringify(p.data)),v=actual(next);if(!next.passports.includes(v))next.passports.push(v);fn(v);p=guardarStudioF24(next,p.raw);render();}
  function report(t){$('f24PassportStatus').textContent=t;}
  function render(){
    var v=actual(p.data),events=v.events.slice().sort(function(a,b){return b.date.localeCompare(a.date)||b.id.localeCompare(a.id);});
    $('f24PassportPhotos').innerHTML=v.photos.map(function(f){return '<figure><img src="'+esc(f.data)+'" alt="Foto personal del ejemplar"><button type="button" class="btn sm" data-f24-remove-photo="'+esc(f.id)+'">Eliminar foto</button></figure>';}).join('')||'<div class="tl-empty">Sin fotos personales.</div>';
    $('f24PhotoInput').disabled=v.photos.length>=2;
    $('f24PassportEvents').innerHTML=events.slice(0,limit).map(function(e){return '<article class="f24-event"><div><b>'+esc(e.date)+'</b><span>'+esc(e.type)+(e.rating?' · '+e.rating+'/5':'')+'</span></div><p class="f24-pre">'+esc(e.text)+'</p><button type="button" class="btn sm" data-f24-remove-event="'+esc(e.id)+'">Eliminar recuerdo</button></article>';}).join('')||'<div class="tl-empty">Aún no hay recuerdos personales.</div>';
    $('f24PassportMore').hidden=events.length<=limit;
    s.querySelectorAll('[data-f24-remove-photo],[data-f24-remove-event]').forEach(function(b){b.onclick = function(){if(!confirm('¿Eliminar este elemento del pasaporte local?'))return;try{update(function(x){if(b.dataset.f24RemovePhoto)x.photos=x.photos.filter(function(f){return f.id!==b.dataset.f24RemovePhoto;});else x.events=x.events.filter(function(e){return e.id!==b.dataset.f24RemoveEvent;});});report('Elemento eliminado del estudio local.');}catch(e){report(e.message);}};});
  }
  $('f24PassportPlace').value=actual(p.data).place;
  $('f24PassportBackup').onclick = backupStudioF24;$('f24PassportLab').onclick = function(){laboratorioF24(id);};
  $('f24PlaceSave').onclick = function(){try{update(function(v){v.place=$('f24PassportPlace').value.trim();});report('Lugar guardado en este navegador.');}catch(e){report(e.message);}};
  $('f24EventType').onchange = function(){$('f24RatingField').hidden=this.value!=='valoración';};
  $('f24EventSave').onclick = function(){try{var type=$('f24EventType').value,e={id:uid(),date:$('f24EventDate').value,type:type,text:$('f24EventText').value.trim(),rating:type==='valoración'?Number($('f24EventRating').value):0};if(!eventoValidoF24(e)||!e.text&&!e.rating)throw Error('Indica una fecha válida y un recuerdo o valoración.');update(function(v){v.events.push(e);});$('f24EventText').value='';report('Recuerdo guardado.');}catch(e){report(e.message);}};
  $('f24PhotoInput').onchange = async function(){var file=this.files[0];this.value='';if(!file)return;this.disabled=true;report('Preparando foto…');try{var data=await comprimirFotoStudioF24(file);if(!s.isConnected)return;update(function(v){if(v.photos.length>=2)throw Error('El pasaporte admite dos fotos.');v.photos.push({id:uid(),data:data});});report('Foto guardada localmente.');}catch(e){if(s.isConnected)report(e.message);}finally{if(s.isConnected)this.disabled=actual(p.data).photos.length>=2;}};
  $('f24PassportMore').onclick = function(){limit+=15;render();};render();
}

/* A route only uses records present in the local collection. Every relationship
   is traceable to the same evidence used by Universo musical. */
function rutaMusicalF27(id){
  var ds=coleccion();if(!ds.length){toast('No hay discos disponibles');return;}
  var index=indiceUniversoF24(ds),seed=ds.find(function(d){return d.id===id;})||ds.find(function(d){return !totalEscuchas(d);})||ds[0];
  var grupos=index.lista,base=grupos.find(function(g){return g.discos.some(function(d){return d.id===seed.id;});}),s;
  s=sheet('Ruta musical','<p class="note">Recorre tu colección física siguiendo créditos y sellos documentados. No reproduce audio ni registra escuchas automáticamente.</p><label class="f24-field">Disco de partida<select id="f27RouteSeed"></select></label><div id="f27RouteCards"></div>',null,true);
  s.classList.add('f27-immersive');
  var select=s.querySelector('#f27RouteSeed');
  ds.slice().sort(function(a,b){return (a.artista+' '+a.titulo).localeCompare(b.artista+' '+b.titulo,'es');}).forEach(function(d){var op=document.createElement('option');op.value=d.id;op.textContent=d.artista+' · '+d.titulo;select.append(op);});
  select.value=seed.id;
  function paint(){
    seed=ds.find(function(d){return d.id===select.value;});if(!seed)return;
    base=grupos.find(function(g){return g.discos.some(function(d){return d.id===seed.id;});});
    var route=[{d:seed,why:'Punto de partida'}],used=new Set([seed.id]);
    function choose(list){return list.slice().sort(function(a,b){return totalEscuchas(a)-totalEscuchas(b)||a.titulo.localeCompare(b.titulo,'es');}).find(function(d){return !used.has(d.id);});}
    if(base){var next=choose(base.discos);if(next){used.add(next.id);route.push({d:next,why:'Mismo artista'});}
      conexionesUniversoF24(index,base.clave,'todo').filter(function(x){return x.creditosIdentificados||x.sellos;}).slice(0,8).forEach(function(x){
        if(route.length>=6)return;var reasons=x.razones.filter(function(r){var a=r.porGrupo.get(base.clave).get(seed.id);return !!a&&(r.tipo==='sello'||!!a.referencia&&creditoIdentificadoUniversoF24(r,base.clave,x.grupo.clave));}),candidates=new Map();
        reasons.forEach(function(r){r.porGrupo.get(x.grupo.clave).forEach(function(f){if(r.tipo==='sello'||f.referencia)candidates.set(f.d.id,f.d);});});
        var d=choose(Array.from(candidates.values()));if(!d)return;var r=reasons.find(function(r){var f=r.porGrupo.get(x.grupo.clave).get(d.id);return !!f&&(r.tipo==='sello'||!!f.referencia);});
        if(!r)return;used.add(d.id);route.push({d:d,why:(r.tipo==='sello'?'Sello registrado: ':'Crédito de edición: ')+r.nombre+(r.tipo==='credito'?' · '+r.fuente:'')});
      });
    }
    s.querySelector('#f27RouteCards').innerHTML='<div class="f27-route-grid">'+route.map(function(x,i){return '<article><button type="button" class="f27-route-art" data-route-i="'+i+'">'+portadaLocalF15(x.d,true)+'</button><small>'+esc(x.why)+'</small><strong>'+esc(x.d.titulo)+'</strong><span>'+esc(x.d.artista)+'</span><button type="button" class="btn sm" data-route-play="'+i+'">Escucha Hi-Fi</button></article>';}).join('')+'</div>'+(route.length===1?'<p class="note">No hay relaciones suficientemente documentadas desde este disco.</p>':'');
    s.querySelectorAll('[data-route-i]').forEach(function(b){b.onclick = function(){openDetail(route[+b.dataset.routeI].d.id);};});
    s.querySelectorAll('[data-route-play]').forEach(function(b){b.onclick = function(){pantallaHifiF15(route[+b.dataset.routePlay].d.id);};});
  }
  select.onchange=paint;paint();
}
