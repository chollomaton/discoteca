/* ============================================================
   15. VALORACIÓN, LETRAS, WIKIPEDIA, CRÉDITOS Y CURIOSIDADES
   ============================================================ */

/* ---------- estrellas ---------- */
function estrellaSVG(llena){
  return '<svg class="ic st' + (llena ? ' on solid' : '') + '" viewBox="0 0 24 24">'
    + '<path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3-5.8 3 1.1-6.5L2.6 9.4l6.5-.9z"/></svg>';
}
function estrellasHtml(n, grande, id){
  var v = Number(n) || 0, out = '<span class="stars' + (grande ? ' big' : '') + '"' + (id ? ' data-rate="' + id + '"' : '') + '>';
  for(var i = 1; i <= 5; i++){
    out += grande ? '<span data-v="' + i + '" role="button" tabindex="' + (readOnly ? -1 : 0) + '" aria-disabled="' + !!readOnly + '" aria-pressed="' + (i === v) + '" aria-label="' + i + ' estrellas">' + estrellaSVG(i <= v) + '</span>'
                  : estrellaSVG(i <= v);
  }
  return out + '</span>';
}
var TEXTO_VALORACION = ['Sin valorar', 'Flojo', 'Correcto', 'Bueno', 'Muy bueno', 'Imprescindible'];
function montarEstrellas(caja, d, alCambiar){
  if(!caja) return;
  caja.querySelectorAll('[data-v]').forEach(function(el){
    el.onkeydown = function(e){
      if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); el.click(); }
    };
    el.onclick = function(){
      var conFoco = document.activeElement === el;
      var v = +el.dataset.v;
      d.valoracion = (d.valoracion === v) ? 0 : v;
      persist(true);
      caja.innerHTML = estrellasHtml(d.valoracion, true, d.id);
      montarEstrellas(caja, d, alCambiar);
      if(conFoco) caja.querySelector('[data-v="' + v + '"]').focus();
      if(alCambiar) alCambiar(d.valoracion);
    };
  });
}

/* ---------- letras (enlace externo: no puedo reproducirlas aquí) ---------- */
function urlLetra(artista, cancion){
  var limpio = String(cancion || '').replace(/\s*[\(\[][^\)\]]*[\)\]]/g, '').trim();
  return 'https://genius.com/search?q=' + encodeURIComponent((artista || '') + ' ' + limpio);
}

/* ---------- deseos: ya lo tengo ---------- */
/* Devuelve la otra edición del mismo álbum, si está enlazada o es evidente */
function otraEdicion(d){
  if(d.enlazado){
    var e = DB.discos.filter(function(x){ return x.id === d.enlazado; })[0];
    if(e) return e;
  }
  return DB.discos.filter(function(x){
    return x.id !== d.id && x.lista === d.lista && x.formato !== d.formato
      && plain(x.artista) === plain(d.artista) && plain(x.titulo) === plain(d.titulo);
  })[0] || null;
}
function enlazarEdiciones(a, b){
  a.enlazado = b.id;
  b.enlazado = a.id;
  persist();
}
function separarEdiciones(d){
  var o = otraEdicion(d);
  if(o) o.enlazado = '';
  d.enlazado = '';
  persist();
}
function candidatasEnlace(d){
  return DB.discos.filter(function(x){
    return x.id !== d.id && !x.enlazado && x.formato !== d.formato && x.lista === d.lista
      && plain(x.artista) === plain(d.artista)
      && (plain(x.titulo) === plain(d.titulo) || similitud(x.titulo, d.titulo) >= 0.92);
  });
}

/* Busca una ficha equivalente en la otra lista (mismo artista y título) */
function equivalenteEn(d, lista){
  return DB.discos.filter(function(x){
    return x.id !== d.id && x.lista === lista
      && plain(x.artista) === plain(d.artista)
      && (plain(x.titulo) === plain(d.titulo) || similitud(x.titulo, d.titulo) >= 0.9);
  });
}
function marcarComprado(id, padre){
  var d = DB.discos.filter(function(x){ return x.id === id; })[0];
  if(!d || readOnly || !escrituraSegura(false) || d.lista!=='deseos') return;
  var gemelos = equivalenteEn(d, 'coleccion');
  var body = (gemelos.length
      ? '<div class="warnb">' + I.warn + '<span>Ojo: ya tienes <b>' + esc(gemelos[0].titulo) + '</b> de '
        + esc(gemelos[0].artista) + ' en tu colección, en ' + gemelos[0].formato + '. '
        + 'Comprueba si es otro Release o un ejemplar adicional. Se conservará como ficha independiente.</span></div>'
      : '')
    + (hayDiscogs() ? '<div class="note">' + I.info + ' Si lo subes a Discogs, se traerá solo la próxima vez '
        + 'que consultes tu colección de allí.</div>' : '')
    + '<p style="font-size:15px;color:var(--txt2);line-height:1.5;margin:0 0 16px">Vas a mover <b style="color:var(--txt)">'
    + esc(d.titulo) + '</b> de ' + esc(d.artista) + ' a tu colección. ¿En qué formato lo has comprado?</p>'
    + '<div class="segtype" id="cFmt">'
      + '<button type="button" data-f="Vinilo" class="' + (d.formato === 'Vinilo' ? 'on' : '') + '">' + I.vinilo + 'Vinilo</button>'
      + '<button type="button" data-f="CD" class="' + (d.formato === 'CD' ? 'on' : '') + '">' + I.cdIc + 'CD</button>'
    + '</div>'
    + '<div class="note">Solo se trasladará la ficha si confirmas el mismo Release y soporte. Otra edición abre una ficha nueva y conserva el deseo.</div>'
    + '<label><input id="cExacto" type="checkbox"> Confirmo que es el Release '+esc(Edition.release(d)||'sin identificar')+' y el mismo soporte</label>'
    + '<div class="group">'
      + '<div class="grow"><label>Comprado el</label><input id="cFecha" type="date" value="' + hoyISO() + '"></div>'
      + '<div class="grow"><label>Precio (€)</label><input id="cPrecio" type="number" step="0.01" min="0" placeholder="opcional"></div>'
      + '<div class="grow"><label>Estado</label><input id="cEstado" type="text" value="' + esc(d.estado) + '" placeholder="Mint, VG+…"></div>'
    + '</div>';
  var s = sheet('¿Ya lo tienes?', body,
    '<button type="button" class="btn" data-cx>Cancelar</button><button type="button" class="btn ok" id="cOk">' + I.check + 'Añadir a la colección</button>');
  var fmt = d.formato;
  s.querySelector('[data-cx]').onclick = function(){ s.remove(); };
  s.querySelector('#cFmt').onclick = function(e){
    var b = e.target.closest('button');
    if(!b) return;
    fmt = b.dataset.f;
    s.querySelectorAll('#cFmt button').forEach(function(x){ x.className = x.dataset.f === fmt ? 'on' : ''; });
  };
  s.querySelector('#cOk').onclick = function(){
    if(readOnly || !escrituraSegura(false) || DB.discos.indexOf(d)<0 || d.lista!=='deseos'){toast('La ficha cambió; vuelve a abrirla',true);return;}
    if(d.wishScope!=='release' || Edition.status(d).identity!=='verified' || fmt!==d.formato || !s.querySelector('#cExacto').checked){
      var precio=parseFloat(s.querySelector('#cPrecio').value);var borrador={titulo:d.titulo,artista:d.artista,formato:fmt,fechaCompra:s.querySelector('#cFecha').value,precioCompra:Number.isFinite(precio)&&precio>=0?precio:0,estado:s.querySelector('#cEstado').value.trim()};s.remove();if(padre)padre.remove();openForm(null,'coleccion',borrador);return;
    }
    d.lista = 'coleccion';d.wishScope='';
    d.formato = fmt;
    d.fechaCompra = s.querySelector('#cFecha').value || '';
    var pr = parseFloat(s.querySelector('#cPrecio').value);
    if(Number.isFinite(pr) && pr>=0) d.precioCompra = pr;
    d.estado = s.querySelector('#cEstado').value.trim();
    if(!d.fechaAlta) d.fechaAlta = nowISO();
    persist();
    s.remove();
    if(padre) padre.remove();
    toast('«' + d.titulo + '» ya está en tu colección');
  };
}

/* ---------- curiosidades ---------- */
function curiosidades(){
  var ds = coleccion();
  if(ds.length < 4) return [];
  var out = [];
  var cuenta = function(fn){
    var m = {};
    ds.forEach(function(d){ var k = fn(d); if(k) m[k] = (m[k] || 0) + 1; });
    return Object.keys(m).map(function(k){ return {k:k, v:m[k]}; }).sort(function(a, b){ return b.v - a.v; });
  };
  var art = cuenta(function(d){ return d.artista; });
  var sel = cuenta(function(d){ return d.sello; });
  var dec = cuenta(function(d){ var y = parseInt(d['año']); return y ? Math.floor(y / 10) * 10 : 0; });
  var anios = cuenta(function(d){ return d['año']; });
  var pais = cuenta(function(d){ return d.pais; });
  var vin = ds.filter(function(d){ return d.formato === 'Vinilo'; }).length;
  var temas = ds.reduce(function(a, d){ return a + d.tracklist.length; }, 0);

  if(art[0] && art[0].v > 1) out.push('Tu artista más presente es <b>' + esc(art[0].k) + '</b>, con <b>' + art[0].v + ' discos</b> en la estantería.');
  if(dec[0]) out.push('La década de los <b>' + dec[0].k + '</b> domina tu colección: <b>' + dec[0].v + ' discos</b>, un ' + Math.round(dec[0].v / ds.length * 100) + '% del total.');
  if(anios[0] && anios[0].v > 2) out.push('<b>' + anios[0].k + '</b> fue un buen año para ti: tienes <b>' + anios[0].v + ' discos</b> publicados ese año.');
  if(sel[0] && sel[0].v > 2) out.push('El sello que más se repite es <b>' + esc(sel[0].k) + '</b>, con <b>' + sel[0].v + ' referencias</b>.');
  if(temas) out.push('Entre todos tus discos suman <b>' + temas + ' canciones</b>. Puestas seguidas serían más de <b>' + Math.round(temas * 4 / 60) + ' horas</b> de música.');
  out.push('Tu colección es <b>' + Math.round(vin / ds.length * 100) + '% vinilo</b> y <b>' + Math.round((ds.length - vin) / ds.length * 100) + '% CD</b>.');
  if(pais[0] && PAISES[pais[0].k]) out.push('La mayoría de tus prensados vienen de <b>' + nombrePais(pais[0].k) + '</b> ' + bandera(pais[0].k) + ': <b>' + pais[0].v + ' discos</b>.');

  var viejo = ds.filter(function(d){ return parseInt(d['año']) > 1900; }).sort(function(a, b){ return parseInt(a['año']) - parseInt(b['año']); })[0];
  if(viejo) out.push('El disco más veterano es <b>' + esc(viejo.titulo) + '</b> de ' + esc(viejo.artista) + ', de <b>' + viejo['año'] + '</b>. Tiene ya ' + (new Date().getFullYear() - parseInt(viejo['año'])) + ' años.');
  var nuevo = ds.slice().sort(function(a, b){ return parseInt(b['año'] || 0) - parseInt(a['año'] || 0); })[0];
  if(nuevo && nuevo['año']) out.push('Lo más reciente que tienes es de <b>' + nuevo['año'] + '</b>: ' + esc(nuevo.titulo) + ', de ' + esc(nuevo.artista) + '.');

  var largo = ds.filter(function(d){ return d.tracklist.length; }).sort(function(a, b){ return b.tracklist.length - a.tracklist.length; })[0];
  if(largo) out.push('<b>' + esc(largo.titulo) + '</b> es tu disco con más canciones: <b>' + largo.tracklist.length + ' temas</b>.');

  var titulos = {};
  ds.forEach(function(d){ d.tracklist.forEach(function(t){ var k = plain(t.titulo); if(k.length > 3) titulos[k] = (titulos[k] || 0) + 1; }); });
  var rep = Object.keys(titulos).filter(function(k){ return titulos[k] > 1; }).sort(function(a, b){ return titulos[b] - titulos[a]; })[0];
  if(rep){
    var nombreReal = '';
    ds.some(function(d){ return d.tracklist.some(function(t){ if(plain(t.titulo) === rep){ nombreReal = t.titulo; return true; } }); });
    out.push('Tienes <b>' + titulos[rep] + ' versiones</b> de la misma canción: <b>' + esc(nombreReal) + '</b>.');
  }

  var conNota = ds.filter(function(d){ return d.valoracion; });
  if(conNota.length > 2){
    var media = conNota.reduce(function(a, d){ return a + d.valoracion; }, 0) / conNota.length;
    out.push('Has valorado <b>' + conNota.length + ' discos</b> con una media de <b>' + media.toFixed(1) + ' estrellas</b>.');
    var cinco = conNota.filter(function(d){ return d.valoracion === 5; });
    if(cinco.length) out.push('Para ti son imprescindibles <b>' + cinco.length + ' discos</b>. El primero de la lista: ' + esc(cinco[0].titulo) + '.');
  }
  var escuchados = ds.filter(function(d){ return totalEscuchas(d) > 0; });
  if(escuchados.length){
    var top = escuchados.slice().sort(function(a, b){ return totalEscuchas(b) - totalEscuchas(a); })[0];
    out.push('El disco que más has puesto es <b>' + esc(top.titulo) + '</b>, <b>' + totalEscuchas(top) + ' veces</b>.');
    out.push('Llevas <b>' + escuchados.length + ' discos</b> estrenados de ' + ds.length + '. Te quedan <b>' + (ds.length - escuchados.length) + '</b> por poner.');
  }
  var gasto = ds.reduce(function(a, d){ return a + (d.precioCompra || 0); }, 0);
  if(gasto > 0) out.push('Lo que llevas registrado en compras suma <b>' + gasto.toFixed(0) + ' €</b>, a una media de ' + (gasto / ds.filter(function(d){ return d.precioCompra; }).length).toFixed(1) + ' € por disco.');

  var huecos = [];
  for(var y = 1960; y <= new Date().getFullYear(); y += 10){
    if(!dec.some(function(x){ return +x.k === y; })) huecos.push(y + 's');
  }
  if(huecos.length && huecos.length < 4) out.push('No tienes ningún disco de los <b>' + huecos.join(' ni de los ') + '</b>. Un hueco por llenar.');

  var solos = art.filter(function(a){ return a.v === 1; }).length;
  if(solos) out.push('De <b>' + solos + ' artistas</b> tienes un único disco. La mitad de tu colección son visitas de una sola vez.');

  var letras = {};
  ds.forEach(function(d){ var L = (d.artista || '?')[0]; if(L) letras[L.toUpperCase()] = (letras[L.toUpperCase()] || 0) + 1; });
  var topL = Object.keys(letras).sort(function(a, b){ return letras[b] - letras[a]; })[0];
  if(topL) out.push('La letra <b>' + topL + '</b> es la más poblada de tu estantería, con <b>' + letras[topL] + ' artistas o discos</b>.');

  return out;
}
function pintaCuriosidad(caja){
  if(!caja) return;
  var lista = curiosidades();
  if(!lista.length){ caja.innerHTML = ''; return; }
  var i = Math.floor(Math.random() * lista.length);
  var pinta = function(){
    caja.innerHTML = '<div class="tip"><div class="bulb">' + I.bombilla + '</div>'
      + '<div class="tx"><div class="k">¿Sabías que…?</div><div class="v">' + lista[i] + '</div></div>'
      + '<button type="button" class="otro" id="otraCur" data-tip="Otra curiosidad">' + I.refresh + '</button></div>';
    caja.querySelector('#otraCur').onclick = function(){
      i = (i + 1 + Math.floor(Math.random() * (lista.length - 1))) % lista.length;
      pinta();
    };
  };
  pinta();
}

/* ---------- compartir el disco como imagen ---------- */
function compartirDisco(d){
  var t = toast('Preparando la imagen…');
  var W = 1080, H = 1350;
  var c = document.createElement('canvas');
  c.width = W; c.height = H;
  var x = c.getContext('2d');
  var fondo = d.color ? 'rgb(' + d.color + ')' : '#1d1d1f';
  var grad = x.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, fondo);
  grad.addColorStop(1, '#0d0d10');
  x.fillStyle = grad; x.fillRect(0, 0, W, H);
  var pinta = function(img){
    if(img){
      var s = 760, px = (W - s) / 2, py = 170;
      x.save();
      x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = 60; x.shadowOffsetY = 24;
      x.beginPath(); x.roundRect(px, py, s, s, 28); x.closePath(); x.clip();
      x.drawImage(img, px, py, s, s);
      x.restore();
    }
    x.fillStyle = '#fff';
    x.textAlign = 'center';
    x.font = '700 62px -apple-system, "SF Pro Display", Helvetica, Arial';
    var tit = d.titulo.length > 26 ? d.titulo.slice(0, 25) + '…' : d.titulo;
    x.fillText(tit, W / 2, 1055);
    x.fillStyle = 'rgba(255,255,255,.72)';
    x.font = '500 42px -apple-system, "SF Pro Text", Helvetica, Arial';
    x.fillText(d.artista, W / 2, 1115);
    x.fillStyle = 'rgba(255,255,255,.5)';
    x.font = '400 32px -apple-system, "SF Pro Text", Helvetica, Arial';
    x.fillText([d['año'], d.formato, d.genero].filter(Boolean).join('  ·  '), W / 2, 1170);
    if(d.valoracion){
      x.fillStyle = '#ffb400';
      x.font = '400 46px -apple-system, Helvetica, Arial';
      var est = '';
      for(var i = 0; i < 5; i++) est += i < d.valoracion ? '★' : '☆';
      x.fillText(est, W / 2, 1245);
    }
    c.toBlob(function(blob){
      t.remove();
      if(!blob) return toast('No se pudo generar la imagen', true);
      var file = new File([blob], 'disco.png', {type:'image/png'});
      if(navigator.canShare && navigator.canShare({files:[file]})){
        navigator.share({files:[file], title: d.titulo}).catch(function(){});
      }else{
        download((d.artista + ' - ' + d.titulo).replace(/[^\w\s-]/g, '') + '.png', blob);
        toast('Imagen descargada');
      }
    }, 'image/png');
  };
  if(!d.portada) return pinta(null);
  var img = new Image(), hecho = false;
  var una = function(x){ if(hecho) return; hecho = true; pinta(x); };
  img.crossOrigin = 'anonymous';
  img.onload = function(){ una(img); };
  img.onerror = function(){ una(null); };
  setTimeout(function(){ una(null); }, 3500);
  img.src = d.portada;
}

/* ---------- menú rápido al mantener pulsado ---------- */
function menuRapido(id){
  var d=DB.discos.find(function(x){return x.id===id;});
  if(!d||selMulti||document.querySelector('.scrim,.pal,.tienda'))return;
  var botones=[['abrir',I.eye,'Abrir ficha'],['hifi',I.disc,'Escucha Hi-Fi'],['compartir',I.compartir,'Compartir disco']];
  if(!readOnly)botones.push(['oir',I.playF,escuchadoHoy(d)?'Quitar escucha de hoy':'Registrar escucha de hoy'],['editar',I.pencil,'Editar ficha']);
  var s=sheet('Acciones · '+d.titulo,'<p class="note">'+esc(d.artista)+'</p>'+(!readOnly?'<div class="quickstars" id="qStars">'+estrellasHtml(d.valoracion,true,d.id)+'</div>':'')+'<div class="f15-local-list">'+botones.map(function(x){return '<button type="button" class="trk" data-q="'+x[0]+'">'+x[1]+'<span class="nm">'+x[2]+'</span></button>';}).join('')+'</div>',null);
  if(!readOnly)montarEstrellas(s.querySelector('#qStars'),d,function(){paintCol();});
  s.querySelectorAll('[data-q]').forEach(function(b){b.onclick = function(){
    var accion=b.dataset.q,actual=DB.discos.find(function(x){return x.id===id;});s.querySelector('[data-close]').click();
    if(!actual)return;
    if(accion==='abrir')openDetail(id);
    else if(accion==='hifi')pantallaHifiF15(id);
    else if(accion==='compartir')compartirDisco(actual);
    else if(!readOnly&&escrituraSegura(false)){if(accion==='oir'){marcarEscucha(id);paintCol();}else if(accion==='editar')openForm(actual);}
  };});
}
function montarPulsacionLarga(root){
  root.querySelectorAll('.tile,.lrow,.spine').forEach(function(el){
    if(el.dataset.pulsa)return;el.dataset.pulsa='1';var t=null,abierto=false;
    function parar(){clearTimeout(t);}
    el.addEventListener('touchstart',function(e){if(selMulti||e.target.closest('button,a,input'))return;abierto=false;t=setTimeout(function(){abierto=true;menuRapido(el.dataset.id);},480);},{passive:true});
    el.addEventListener('touchmove',parar,{passive:true});el.addEventListener('touchend',parar);el.addEventListener('touchcancel',parar);
    el.addEventListener('click',function(e){if(abierto){abierto=false;e.preventDefault();e.stopImmediatePropagation();}},true);
    el.addEventListener('contextmenu',function(e){if(selMulti||e.target.closest('button,a,input'))return;e.preventDefault();menuRapido(el.dataset.id);});
  });
}

/* ============================================================
   17. RESUMEN POR PAÍS
   ============================================================ */
function verPais(cc){
  var ds = coleccion().filter(function(d){ return d.pais === cc; });
  if(!ds.length) return;
  var nv = ds.filter(function(d){ return d.formato === 'Vinilo'; }).length;
  var cuenta = function(fn){
    var m = {};
    ds.forEach(function(d){ var k = fn(d); if(k) m[k] = (m[k] || 0) + 1; });
    return Object.keys(m).map(function(k){ return {k:k, v:m[k]}; }).sort(function(a, b){ return b.v - a.v; });
  };
  var sellos = cuenta(function(d){ return d.sello; }).slice(0, 4);
  var decadas = cuenta(function(d){ var y = parseInt(d['año']); return y ? Math.floor(y / 10) * 10 + 's' : ''; })
    .sort(function(a, b){ return parseInt(a.k) - parseInt(b.k); });
  var orden = ds.slice().sort(function(a, b){
    return (a.artista || '').localeCompare(b.artista || '', 'es') || String(a['año']).localeCompare(String(b['año']));
  });
  var body =
    '<div class="paishd">' + (bandera(cc) ? '<div class="bandera">' + bandera(cc) + '</div>' : '')
    + '<div><div class="pn">' + esc(nombrePais(cc)) + '</div>'
    + '<div class="pd">' + ds.length + (ds.length === 1 ? ' disco prensado aquí' : ' discos prensados aquí') + '</div></div></div>'
    + '<div class="resumen" style="display:flex;margin-bottom:16px">'
      + '<div class="rcol"><span class="v rvin">' + nv + '</div><div class="k">vinilos</div></div>'
      + '<div><div class="v rcd">' + (ds.length - nv) + '</div><div class="k">CDs</div></div>'
      + '<div><div class="v">' + cuenta(function(d){ return d.artista; }).length + '</div><div class="k">artistas</div></div>'
      + (decadas.length ? '<div><div class="v" style="font-size:16px;padding-top:3px">' + decadas[0].k
          + '</div><div class="k">desde</div></div>' : '')
    + '</div>'
    + (sellos.length ? '<div class="tl-hd"><h4>Sellos</h4></div><div class="rowb" style="margin-bottom:16px">'
        + sellos.map(function(s){ return '<span class="tag">' + esc(s.k) + ' · ' + s.v + '</span>'; }).join('') + '</div>' : '')
    + '<div class="tl-hd"><h4>Discos<span class="n"> · ' + ds.length + '</span></h4></div>'
    + '<div class="grid paisgrid">' + orden.map(function(d){ return tileHtml(d, null); }).join('') + '</div>';
  var s = sheet(nombrePais(cc), body,
    '<span></span><button type="button" class="btn pri" id="verTodos">Ver en la colección</button>', true);
  enlazarTiles(s, null);
  s.querySelector('#verTodos').onclick = function(){
    fPais = cc;
    s.remove();
    setView('col');
    paintCol();
  };
}

/* ============================================================
   18. CALENDARIO DE ESCUCHAS
   ============================================================ */
var DIAS_SEM = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
var MESES_L = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
function todasLasEscuchas(){
  var out = [];
  coleccion().forEach(function(d){
    (d.escuchasFechas || []).forEach(function(f){ out.push({f:f, d:d}); });
  });
  return out.sort(function(a, b){ return a.f.localeCompare(b.f); });
}
function diaSemana(iso){
  var p = iso.split('-');
  var j = new Date(+p[0], +p[1] - 1, +p[2]).getDay();
  return (j + 6) % 7;   /* 0 = lunes */
}
function statsPeriodo(lista, etiqueta){
  if(!lista.length) return '<div class="tl-empty">Sin escuchas en ' + etiqueta + '</div>';
  var porDia = {}, porDisco = {}, porSem = [0,0,0,0,0,0,0];
  lista.forEach(function(x){
    porDia[x.f] = (porDia[x.f] || 0) + 1;
    porDisco[x.d.id] = (porDisco[x.d.id] || 0) + 1;
    porSem[diaSemana(x.f)]++;
  });
  var dias = Object.keys(porDia).sort();
  /* racha más larga de días consecutivos */
  var racha = 0, mejor = 0, prev = null;
  dias.forEach(function(f){
    var t = new Date(f + 'T12:00:00').getTime();
    if(prev !== null && Math.round((t - prev) / 86400000) === 1) racha++;
    else racha = 1;
    if(racha > mejor) mejor = racha;
    prev = t;
  });
  var top = Object.keys(porDisco).sort(function(a, b){ return porDisco[b] - porDisco[a]; })[0];
  var td = DB.discos.filter(function(d){ return d.id === top; })[0];
  var mejorDia = porSem.indexOf(Math.max.apply(null, porSem));
  var NOM = ['lunes','martes','miércoles','jueves','viernes','sábados','domingos'];
  var f = function(k, v){ return '<div class="cred"><span class="k">' + k + '</span><span class="v">' + v + '</span></div>'; };
  return '<div class="creds">'
    + f('Escuchas', lista.length)
    + f('Discos distintos', Object.keys(porDisco).length)
    + f('Días con música', dias.length)
    + f('Racha más larga', mejor + (mejor === 1 ? ' día' : ' días seguidos'))
    + f('Día preferido', 'los ' + NOM[mejorDia] + ' (' + porSem[mejorDia] + ')')
    + (td ? f('El más puesto', esc(td.titulo) + ' · ' + porDisco[top]) : '')
    + '</div>';
}
function calendarioEscuchas(nivel, ref){
  var todas = todasLasEscuchas();
  var hoy = new Date();
  nivel = nivel || 'anio';
  ref = ref || hoy.getFullYear() + '-' + ('0' + (hoy.getMonth() + 1)).slice(-2) + '-' + ('0' + hoy.getDate()).slice(-2);
  var s = sheet('Calendario de escuchas', '<div id="calBody"></div>', null, true);
  var caja = s.querySelector('#calBody');

  function pinta(){
    var anio = +ref.slice(0, 4), mes = +ref.slice(5, 7), dia = +ref.slice(8, 10);
    var titulo = '', lista = [], cuerpo = '';
    var seg = '<div class="seg" id="calSeg" style="margin-bottom:16px">'
      + ['anio:Año', 'mes:Mes', 'sem:Semana', 'dia:Día'].map(function(o){
          var p = o.split(':');
          return '<button type="button" data-n="' + p[0] + '"' + (nivel === p[0] ? ' class="on"' : '') + '>' + p[1] + '</button>';
        }).join('') + '</div>';

    if(nivel === 'anio'){
      titulo = anio;
      lista = todas.filter(function(x){ return +x.f.slice(0, 4) === anio; });
      var porDia = {};
      lista.forEach(function(x){ porDia[x.f] = (porDia[x.f] || 0) + 1; });
      var maxd = Math.max(1, Math.max.apply(null, Object.keys(porDia).map(function(k){ return porDia[k]; }).concat([1])));
      var meses = '';
      for(var m = 0; m < 12; m++){
        var pri = new Date(anio, m, 1), ult = new Date(anio, m + 1, 0).getDate();
        var hueco = (pri.getDay() + 6) % 7, celdas = '';
        for(var e = 0; e < hueco; e++) celdas += '<i class="cday vacia"></i>';
        for(var d2 = 1; d2 <= ult; d2++){
          var f2 = anio + '-' + ('0' + (m + 1)).slice(-2) + '-' + ('0' + d2).slice(-2);
          var n = porDia[f2] || 0;
          var nv2 = n === 0 ? 0 : Math.min(4, Math.ceil(n / maxd * 4));
          celdas += '<i class="cday n' + nv2 + '" data-dia="' + f2 + '" title="' + d2 + ' de ' + MESES_L[m] + ': '
            + (n || 'sin escuchas') + '"></i>';
        }
        meses += '<div class="calmes" data-mes="' + anio + '-' + ('0' + (m + 1)).slice(-2) + '-01">'
          + '<div class="cm">' + MESES_L[m].slice(0, 3) + '</div><div class="cg">' + celdas + '</div></div>';
      }
      cuerpo = '<div class="calanio">' + meses + '</div>'
        + '<div class="calleyenda"><span>menos</span><i class="cday n0"></i><i class="cday n1"></i><i class="cday n2"></i>'
        + '<i class="cday n3"></i><i class="cday n4"></i><span>más</span></div>';
    }
    else if(nivel === 'mes'){
      titulo = MESES_L[mes - 1] + ' de ' + anio;
      lista = todas.filter(function(x){ return x.f.slice(0, 7) === ref.slice(0, 7); });
      var porDia2 = {};
      lista.forEach(function(x){ (porDia2[x.f] = porDia2[x.f] || []).push(x.d); });
      var pri2 = new Date(anio, mes - 1, 1), ult2 = new Date(anio, mes, 0).getDate();
      var hueco2 = (pri2.getDay() + 6) % 7, celdas2 = '';
      for(var e2 = 0; e2 < hueco2; e2++) celdas2 += '<div class="cd vacia"></div>';
      for(var d3 = 1; d3 <= ult2; d3++){
        var f3 = anio + '-' + ('0' + mes).slice(-2) + '-' + ('0' + d3).slice(-2);
        var ds3 = porDia2[f3] || [];
        celdas2 += '<div class="cd' + (ds3.length ? ' con' : '') + '" data-dia="' + f3 + '">'
          + '<span class="dn">' + d3 + '</span>'
          + (ds3.length ? '<div class="minis">' + ds3.slice(0, 3).map(function(d4){
              return d4.portada ? '<img src="' + esc(d4.portada) + '" alt="" data-img-error="remove">' : '<i></i>';
            }).join('') + (ds3.length > 3 ? '<span class="mas">+' + (ds3.length - 3) + '</span>' : '') + '</div>' : '')
          + '</div>';
      }
      cuerpo = '<div class="calsem">' + DIAS_SEM.map(function(x){ return '<span>' + x + '</span>'; }).join('') + '</div>'
        + '<div class="calmesg">' + celdas2 + '</div>';
    }
    else if(nivel === 'sem'){
      var base = new Date(anio, mes - 1, dia);
      base.setDate(base.getDate() - diaSemana(ref));
      var dias7 = [];
      for(var i7 = 0; i7 < 7; i7++){
        var dd = new Date(base.getTime() + i7 * 86400000);
        dias7.push(dd.getFullYear() + '-' + ('0' + (dd.getMonth() + 1)).slice(-2) + '-' + ('0' + dd.getDate()).slice(-2));
      }
      var m1 = +dias7[0].slice(5, 7), m2 = +dias7[6].slice(5, 7);
      titulo = 'Semana del ' + (+dias7[0].slice(8)) + (m1 !== m2 ? ' de ' + MESES_L[m1 - 1] : '')
        + ' al ' + (+dias7[6].slice(8)) + ' de ' + MESES_L[m2 - 1];
      lista = todas.filter(function(x){ return dias7.indexOf(x.f) >= 0; });
      cuerpo = '<div class="calsemg">' + dias7.map(function(f4, i4){
        var ds4 = lista.filter(function(x){ return x.f === f4; });
        return '<div class="csem" data-dia="' + f4 + '"><div class="ch">' + DIAS_SEM[i4] + ' ' + (+f4.slice(8)) + '</div>'
          + (ds4.length ? ds4.map(function(x){
              return '<div class="ci">' + (x.d.portada ? '<img src="' + esc(x.d.portada) + '" alt="" data-img-error="remove">' : '')
                + '<span>' + esc(x.d.titulo) + '</span></div>';
            }).join('') : '<div class="cv">—</div>') + '</div>';
      }).join('') + '</div>';
    }
    else{
      titulo = dia + ' de ' + MESES_L[mes - 1] + ' de ' + anio;
      lista = todas.filter(function(x){ return x.f === ref; });
      cuerpo = lista.length
        ? '<div class="grid">' + lista.map(function(x){ return tileHtml(x.d, null); }).join('') + '</div>'
        : '<div class="tl-empty">Ese día no pusiste nada</div>';
    }

    caja.innerHTML = seg
      + '<div class="calnav"><button type="button" class="iconbtn" data-mov="-1"><svg class="ic" viewBox="0 0 24 24"><polyline points="15 5 8 12 15 19"/></svg></button>'
      + '<div class="calt">' + titulo + '</div>'
      + '<button type="button" class="iconbtn" data-mov="1"><svg class="ic" viewBox="0 0 24 24"><polyline points="9 5 16 12 9 19"/></svg></button></div>'
      + cuerpo
      + '<div class="tl-hd" style="margin-top:20px"><h4>Resumen</h4></div>'
      + statsPeriodo(lista, 'este periodo');

    caja.querySelectorAll('#calSeg button').forEach(function(b){
      b.onclick = function(){ nivel = b.dataset.n; pinta(); };
    });
    caja.querySelectorAll('[data-mov]').forEach(function(b){
      b.onclick = function(){
        var m = +b.dataset.mov, f = new Date(+ref.slice(0, 4), +ref.slice(5, 7) - 1, +ref.slice(8, 10));
        if(nivel === 'anio') f.setFullYear(f.getFullYear() + m);
        else if(nivel === 'mes') f.setMonth(f.getMonth() + m);
        else if(nivel === 'sem') f.setDate(f.getDate() + 7 * m);
        else f.setDate(f.getDate() + m);
        ref = f.getFullYear() + '-' + ('0' + (f.getMonth() + 1)).slice(-2) + '-' + ('0' + f.getDate()).slice(-2);
        pinta();
      };
    });
    caja.querySelectorAll('[data-mes]').forEach(function(b){
      b.onclick = function(){ ref = b.dataset.mes; nivel = 'mes'; pinta(); };
    });
    caja.querySelectorAll('[data-dia]').forEach(function(b){
      b.onclick = function(e){ e.stopPropagation(); ref = b.dataset.dia; nivel = 'dia'; pinta(); };
    });
    enlazarTiles(caja, null);
  }
  pinta();
}

/* ============================================================
   19. SELECCIÓN MÚLTIPLE Y ACCIONES EN LOTE
   ============================================================ */
var selMulti=false,seleccion=Object.create(null);
function nSel(){return Object.keys(seleccion).length;}
function alternarSeleccion(id){
  if(readOnly||!selMulti)return;
  if(seleccion[id])delete seleccion[id];else seleccion[id]=1;
  document.querySelectorAll('#board [data-id]').forEach(function(t){if(t.dataset.id===id){t.classList.toggle('sel',!!seleccion[id]);var k=t.querySelector('[data-f15-open]')||t;k.setAttribute('aria-pressed',String(!!seleccion[id]));}});
  pintarBarraSel();
}
function modoSeleccion(activo){
  selMulti=!!activo&&!readOnly&&view==='col';if(!selMulti)seleccion=Object.create(null);
  document.body.classList.toggle('modosel',selMulti);
  document.getElementById('btnSel').setAttribute('aria-pressed',String(selMulti));
  if(view==='col')paintCol();pintarBarraSel();
}
function pintarBarraSel(){
  var b=document.getElementById('selbar');
  if(!b){b=document.createElement('div');b.id='selbar';b.className='selbar';document.body.appendChild(b);}
  b.classList.toggle('on',selMulti);b.hidden=!selMulti;if(!selMulti)return;
  b.innerHTML='<button type="button" class="btn sm" id="selNada">Cancelar</button><div class="sn" role="status">'+nSel()+' discos</div><div class="rowb"><button type="button" class="btn sm" id="selTodo">Todos los resultados</button><button type="button" class="btn pri sm" id="selAcc"'+(nSel()?'':' disabled')+'>Acciones</button></div>';
  b.querySelector('#selNada').onclick = function(){modoSeleccion(false);};
  b.querySelector('#selTodo').onclick = function(){seleccion=Object.create(null);ordenVisualBiblioteca(coleccion(),Edition.duplicates(coleccion())).forEach(function(d){seleccion[d.id]=1;});paintCol();pintarBarraSel();};
  b.querySelector('#selAcc').onclick = accionesLote;
}
function accionesLote(){
  if(readOnly||!escrituraSegura(true))return;
  var ids=Object.keys(seleccion),ds=coleccion().filter(function(d){return seleccion[d.id];}),esperado=huellaEstadoLocal(DB);
  if(!ds.length||ds.length!==ids.length)return;
  var body='<p class="note">Se aplicará a '+ds.length+' discos seleccionados. Se guardará un checkpoint antes de cambiar nada.</p><div class="group">'
    +'<div class="grow"><label for="lUb">Dónde está</label><input id="lUb" type="text"></div><div class="grow"><label for="lEt">Añadir etiqueta</label><input id="lEt" type="text"></div>'
    +'<div class="grow"><label for="lEs">Estado</label><select id="lEs"><option value="">Sin cambios</option>'+ESTADOS.map(function(e){return '<option>'+esc(e)+'</option>';}).join('')+'</select></div>'
    +'<div class="grow"><label for="lGe">Género</label><select id="lGe"><option value="">Sin cambios</option>'+GENEROS.map(function(g){return '<option>'+esc(g)+'</option>';}).join('')+'</select></div></div><div class="dbact">'
    +accion(I.playF,'Marcar escucha de hoy','Solo añade las que falten.','oir','','Marcar')
    +accion(I.heart,'Mover a deseos','Conserva datos personales.','wish','','Mover')
    +accion(I.spark,'Completar seleccionados','Consulta metadatos de los incompletos; conserva checkpoint.','comp','','Completar')
    +accion(I.trash,'Eliminar','Crea una copia recuperable.','del','destr','Eliminar')+'</div>';
  var s=sheet('Acciones sobre '+ds.length+' discos',body,'<button type="button" class="btn pri" id="lOk">Aplicar cambios</button>');
  var ocupado=false;
  async function aplicar(tipo,campos){
    if(ocupado)return;
    if(huellaEstadoLocal(DB)!==esperado){toast('La colección ha cambiado. Vuelve a seleccionar.',true);return;}
    if(!confirm('¿'+({editar:'Aplicar cambios',oir:'Registrar escucha',wish:'Mover a deseos',del:'Eliminar'})[tipo]+' en '+ds.length+' discos?'))return;
    ocupado=true;s.querySelectorAll('button').forEach(function(b){b.disabled=true;});
    try{
      var n=await aplicarLoteF15(ids,tipo,campos,esperado);
      s.querySelector('[data-close]').disabled=false;s.querySelector('[data-close]').click();modoSeleccion(false);
      toast(n?n+' discos actualizados · checkpoint guardado':'No había cambios que aplicar');
    }catch(e){toast(e.message||'Operación no aplicada',true);}
    finally{ocupado=false;if(s.isConnected)s.querySelectorAll('button').forEach(function(b){b.disabled=false;});}
  }
  s.querySelector('#lOk').onclick = function(){aplicar('editar',{ubicacion:s.querySelector('#lUb').value.trim(),etiqueta:s.querySelector('#lEt').value.trim(),estado:s.querySelector('#lEs').value,genero:s.querySelector('#lGe').value});};
  s.querySelector('[data-a=comp]').onclick = async function(){
    if(ocupado||readOnly||!escrituraSegura(true)||configuracionEnCurso||pullPromiseActual||pushPromiseActual||bulk||huellaEstadoLocal(DB)!==esperado)return;
    if(!confirm('¿Consultar metadatos de '+ds.length+' discos seleccionados?'))return;
    ocupado=true;configuracionEnCurso=true;
    try{await crearPuntoRecuperacion('Antes de completar selección');
      if(readOnly||huellaEstadoLocal(DB)!==esperado||!escrituraSegura(true))throw Error('La colección cambió');
      s.querySelector('[data-close]').click();modoSeleccion(false);configuracionEnCurso=false;await bulkRun(ds.filter(incompleto));
    }catch(e){toast(e.message||'Operación no aplicada',true);}
    finally{configuracionEnCurso=false;ocupado=false;}
  };
  ['oir','wish','del'].forEach(function(a){var b=s.querySelector('[data-a='+a+']');if(b)b.onclick = function(){aplicar(a);};});
}

/* ============================================================
   20. DESHACER
   ============================================================ */
var pilaDeshacer = null, temporizadorDeshacer = null;
function guardarDeshacer(discos, etiqueta){
  pilaDeshacer = {
    copia: JSON.parse(JSON.stringify(discos)),
    ids: discos.map(function(d){ return d.id; }),
    etiqueta: etiqueta
  };
  clearTimeout(temporizadorDeshacer);
  temporizadorDeshacer = setTimeout(function(){ pilaDeshacer = null; ocultarDeshacer(); }, 12000);
  setTimeout(mostrarDeshacer, 60);
}
function mostrarDeshacer(){
  if(!pilaDeshacer) return;
  var t = document.querySelector('.toast');
  if(!t) return;
  if(t.querySelector('.undo')) return;
  var b = document.createElement('button');
  b.className = 'undo';
  b.textContent = 'Deshacer';
  b.onclick = deshacer;
  t.appendChild(b);
}
function ocultarDeshacer(){
  var b = document.querySelector('.toast .undo');
  if(b) b.remove();
}
async function deshacer(){
  var op=pilaDeshacer;
  if(!op || !op.despues || !op.guardado || readOnly || !escrituraSegura(true) || configuracionEnCurso || pullPromiseActual || pushPromiseActual) {toast('No se puede deshacer ahora',true);return;}
  if(huellaEstadoLocal(DB)!==op.despues){toast('La colección ha cambiado desde la operación; no se ha deshecho nada',true);return;}
  var conexion=destinoConfig(CFG)+'|'+CFG.token;
  configuracionEnCurso=true;clearTimeout(saveTimer);saveTimer=null;
  try{
    await op.guardado;
    if(pilaDeshacer!==op || huellaEstadoLocal(DB)!==op.despues || readOnly || destinoConfig(CFG)+'|'+CFG.token!==conexion) throw new Error('La colección o conexión cambió');
    var siguiente=JSON.parse(JSON.stringify(DB)), ids=new Set(op.ids), fecha=nowISO();
    siguiente.discos=siguiente.discos.filter(function(d){return !ids.has(d.id);});
    op.copia.forEach(function(d){
      var ficha=normDisc(JSON.parse(JSON.stringify(d)));ficha.mod=fecha;ficha.modsBase=fecha;ficha.modsCampos={};
      siguiente.discos.push(ficha);
    });
    siguiente.borrados=(siguiente.borrados || []).filter(function(b){return !ids.has(b.id);});
    siguiente.actualizado=fecha;validarCopia(siguiente);
    await crearPuntoRecuperacion('Antes de deshacer');
    if(huellaEstadoLocal(DB)!==op.despues || readOnly || destinoConfig(CFG)+'|'+CFG.token!==conexion) throw new Error('La colección o conexión cambió');
    // La comparación y escritura se realizan en la misma transacción IDB.
    await guardarLocalProtegido(op.despues,siguiente);
    if(huellaEstadoLocal(DB)!==op.despues){
      readOnly=true;remotoValidado='';document.body.classList.add('ro');marcar('err','Cambios simultáneos: exporta si hay cambios sin guardar y recarga');
      throw new Error('Hay cambios posteriores. Recarga antes de continuar.');
    }
    DB=siguiente;revisionDatos++;indexarFirmas();aceptarColeccion(DB,origenColeccion);
    pilaDeshacer=null;clearTimeout(temporizadorDeshacer);
    configuracionEnCurso=false;if(configurado()){marcar('pend');programarPush();}
    renderAll();toast('Deshecho · '+op.copia.length+' discos restaurados');
  }catch(e){toast(e.message || 'No se pudo deshacer',true);}
  finally{
    configuracionEnCurso=false;
    if(configurado() && !readOnly && syncState==='pend') programarPush();
  }
}

/* estado de conservación, escala de Discogs */
var ESTADOS = ['Mint (M)', 'Near Mint (NM or M-)', 'Very Good Plus (VG+)', 'Very Good (VG)',
  'Good Plus (G+)', 'Good (G)', 'Fair (F)', 'Poor (P)'];

/* ============================================================
   21. VALOR ESTIMADO DE LA COLECCIÓN
   ============================================================ */
/* ============================================================
   EVOLUCIÓN DEL VALOR
   No hay forma fiable de capturar el valor en segundo plano: iOS no
   soporta Periodic Background Sync en una PWA instalada, así que esto
   es necesariamente manual u "oportunista" -se guarda una foto nueva
   cuando abres esta pantalla, si ha pasado más de un mes desde la
   última-, nunca automático de verdad. */
/* Historial previo sin moneda ni cobertura comparable: se conserva, no se mezcla. */
var K_VALOR_HIST = 'discoteca.valorHistorico.f15';
function historicoValor(){
  try{var h=JSON.parse(localStorage.getItem(K_VALOR_HIST)||'[]');return Array.isArray(h)?h.filter(function(x){return x&&typeof x.fecha==='string'&&Array.isArray(x.grupos);}):[];}catch(e){return [];}
}
function valorColeccion(){
  var ds=coleccion(),res=preciosF15(ds),h=historicoValor();
  var body='<div class="warnb info">'+I.info+'<span>Discogs · precios anunciados o sugeridos por estado, no tasación. Solo Releases con moneda y fecha verificadas, consultados en los últimos 30 días. No se convierten divisas.</span></div>'
    +'<div class="note">'+res.sin+' sin precio acreditado · '+res.caducados+' caducados · '+ds.length+' discos</div>'
    +res.grupos.map(function(g){return '<div class="tl-hd"><h4>'+esc(g.moneda)+' · '+g.valor.toFixed(2)+'</h4><span class="n">'+g.filas.length+' de '+ds.length+'</span></div><div class="tl">'+g.filas.slice().sort(function(a,b){return b.valor-a.valor;}).slice(0,15).map(function(x){
      return '<button type="button" class="trk" data-disco="'+esc(x.d.id)+'"><span class="nm">'+esc(x.d.titulo)+' · '+esc(x.d.artista)+'<small>Discogs · '+esc(x.fecha.slice(0,10))+' · '+(x.tipo==='suerte'?'precio sugerido':'precio anunciado')+'</small></span><span class="dur">'+x.valor.toFixed(2)+' '+esc(x.moneda)+'</span></button>';
    }).join('')+'</div>';}).join('')
    +(h.length?'<div class="tl-hd"><h4>Fotos de valor guardadas</h4></div><div class="tl">'+h.slice(-6).reverse().map(function(x){return '<div class="trk"><span class="nm">'+esc(x.fecha)+'</span><span class="dur">'+x.grupos.map(function(g){return Number(g.valor).toFixed(2)+' '+esc(g.moneda)+' ('+Number(g.n)+')';}).join(' · ')+'</span></div>';}).join('')+'</div>':'')
    +'<div class="note">Precios de compra anotados: '+ds.reduce(function(n,d){return n+(Number(d.precioCompra)||0);},0).toFixed(2)+' EUR. No comparable con una tasación parcial.</div>';
  var s=sheet('Valor de la colección',body,'<button type="button" class="btn" id="valFoto" '+(res.grupos.length?'':'disabled')+'>Guardar foto local</button><button type="button" class="btn pri" id="valTodos" '+(readOnly?'disabled':'')+'>Consultar precios</button>',true);
  s.querySelectorAll('[data-disco]').forEach(function(b){b.onclick = function(){openDetail(b.dataset.disco);};});
  s.querySelector('#valFoto').onclick = function(){
    var foto={fecha:hoyISO(),grupos:res.grupos.map(function(g){return {moneda:g.moneda,valor:g.valor,n:g.filas.length};})};
    h=h.filter(function(x){return x.fecha!==foto.fecha;}).concat([foto]).slice(-60);
    try{localStorage.setItem(K_VALOR_HIST,JSON.stringify(h));toast('Foto de valor guardada en este dispositivo');s.remove();valorColeccion();}catch(e){toast('No se pudo guardar la foto',true);}
  };
  s.querySelector('#valTodos').onclick = function(){
    if(readOnly || !hayDiscogs()){toast('Conecta Discogs y GitHub antes de consultar',true);return;}
    var pendientes=ds.filter(function(d){return Edition.release(d)&&!Edition.contradiccionRelease(d)&&(!precioF15(d)||precioCaducado(d));});
    if(!pendientes.length){toast('No hay Releases pendientes de consultar');return;}
    s.remove();consultarPrecios(pendientes);
  };
}
async function consultarPrecios(lista){
  cancelBulk = false;
  bulk = {done:0, total:lista.length, ok:0, actual:''};
  setView('col');
  paintBanner();
  var conNiveles = 0;
  for(var i = 0; i < lista.length; i++){
    if(cancelBulk) break;
    bulk.actual = lista[i].artista + ' — ' + lista[i].titulo;
    paintBanner();
    try{
      var p = await cargarPrecios(lista[i]);
      bulk.ok++;
      if(p.tipo === 'suerte') conNiveles++;
    }catch(e){}
    bulk.done++;
    paintBanner();
  }
  var consultados=bulk.ok;
  bulk = null;
  renderAll();
  toast('Precios actualizados en ' + consultados + ' de ' + lista.length + ' discos'
    + (conNiveles ? ' · ' + conNiveles + ' con los tres niveles' : ''));
}

/* ============================================================
   22. INVENTARIO POR UBICACIÓN
   ============================================================ */
function inventarioUbicaciones(){
  var ds = coleccion();
  var por = {};
  ds.forEach(function(d){ (por[d.ubicacion || 'Sin ubicar'] = por[d.ubicacion || 'Sin ubicar'] || []).push(d); });
  var claves = Object.keys(por).sort(function(a, b){
    if(a === 'Sin ubicar') return 1;
    if(b === 'Sin ubicar') return -1;
    return a.localeCompare(b, 'es');
  });
  var html = '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Inventario · Discoteca</title><style>'
    + 'body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif;margin:0;padding:34px;color:#111}'
    + 'h1{font-size:27px;margin:0 0 3px;letter-spacing:-.02em}.meta{color:#666;font-size:13px;margin-bottom:24px}'
    + 'h2{font-size:16px;margin:24px 0 8px;padding-bottom:5px;border-bottom:2px solid #111;break-after:avoid}'
    + 'table{width:100%;border-collapse:collapse;font-size:12.5px}'
    + 'th{text-align:left;font-size:10.5px;text-transform:uppercase;letter-spacing:.05em;color:#888;padding:5px 6px;border-bottom:1px solid #ddd}'
    + 'td{padding:5px 6px;border-bottom:1px solid #f0f0f0}tr{break-inside:avoid}'
    + '.f{width:52px;color:#666}.y{width:44px;color:#666}.n{width:34px;color:#999;text-align:right}'
    + '@media print{@page{margin:14mm}body{padding:0}}</style></head><body>'
    + '<h1>Inventario de la discoteca</h1><div class="meta">' + ds.length + ' discos · '
    + claves.length + ' ubicaciones · ' + new Date().toLocaleDateString('es-ES', {day:'numeric', month:'long', year:'numeric'}) + '</div>';
  claves.forEach(function(k){
    var lista = por[k].slice().sort(function(a, b){
      return (a.artista || '').localeCompare(b.artista || '', 'es') || String(a['año']).localeCompare(String(b['año']));
    });
    html += '<h2>' + esc(k) + ' <span style="color:#999;font-weight:400">· ' + lista.length + '</span></h2>'
      + '<table><tr><th class="n">#</th><th>Artista</th><th>Título</th><th class="f">Soporte</th><th class="y">Año</th><th>Sello</th></tr>'
      + lista.map(function(d, i){
          return '<tr><td class="n">' + (i + 1) + '</td><td>' + esc(d.artista) + '</td><td>' + esc(d.titulo)
            + '</td><td class="f">' + d.formato + '</td><td class="y">' + (d['año'] || '') + '</td><td>' + esc(d.sello || '') + '</td></tr>';
        }).join('') + '</table>';
  });
  html += '</body></html>';
  var w = window.open('', '_blank');
  if(!w){ download('inventario-discoteca.html', html, 'text/html;charset=utf-8'); toast('Inventario descargado'); return; }
  w.document.write(html);
  w.document.close();
  setTimeout(function(){ try{ w.print(); }catch(e){} }, 800);
}

/* ============================================================
   23. PANTALLA DE ARTISTA
   ============================================================ */
/* ---------- huecos ---------- */
function verHuecos(artista){
  var s = sheet('Discografía de ' + artista,
    '<div class="note busy" id="hnote">Consultando discografía…</div><div id="hlist"></div>');
  huecosArtista(artista).then(function(rgs){
    if(!s.isConnected)return;
    if(!rgs.length){
      s.querySelector('#hnote').className = 'note err';
      s.querySelector('#hnote').textContent = 'Sin resultados en el catálogo consultado; la discografía sigue siendo incierta.';
      return;
    }
    var studio = rgs.filter(function(r){return r.tipo === 'studio' && !r.ignorado;});
    var tengo = studio.filter(function(r){return r.tengo;}).length;
    var posibles=studio.filter(function(r){return !r.tengo&&r.posible;}).length;
    s.querySelector('#hnote').textContent = (rgs.some(function(r){return r.offline;}) ? 'Copia sin conexión · ' : '') + (rgs[0].fuente||'Catálogo')+' · '+tengo+' coincidencias identificadas de '+studio.length+' álbumes de estudio listados · '+posibles+' posibles por título · '+(rgs.every(function(r){return r.cobertura==='catalogada';})?'catálogo consultado, no exhaustivo':'cobertura parcial o no acreditada');
    s.querySelector('#hnote').className = 'note';
    s.querySelector('#hlist').innerHTML = '<div class="tl">' + rgs.map(function(r,i){
      return '<div class="trk"><span class="num">'+esc(r.año||'—')+'</span><span class="nm">'+esc(r.titulo)+' <small>'+({studio:'Estudio',live:'Directo',compilation:'Recopilatorio',unknown:'Tipo sin confirmar'})[r.tipo]+'</small></span>'
        +(r.tengo?'<span class="tag grn">Obra identificada</span>':r.posible?'<span class="tag">Posible por título · revisar</span>':r.deseo?'<span class="tag pur">'+(r.deseoConfirmado?'En deseos':'Posible deseo por título')+'</span>':readOnly?'':'<button type="button" class="btn xs" data-add="'+i+'">Deseos de obra</button>')
        +'<button type="button" class="btn xs" data-ignore="'+i+'">'+(r.ignorado?'Restaurar':'Ignorar')+'</button></div>';
    }).join('')+'</div>';
    s.querySelectorAll('[data-ignore]').forEach(function(b){b.onclick = function(){ignorarObra(artista,rgs[+b.dataset.ignore]);s.remove();verHuecos(artista);};});
    s.querySelectorAll('[data-add]').forEach(function(b){
      b.onclick = function(){
        var r = rgs[+b.dataset.add];
        if(!desearObra(artista,r)){toast('No se pudo añadir: revisa la colección y los deseos',true);return;}
        b.outerHTML = '<span class="tag pur">En deseos</span>';
        toast('«' + r.titulo + '» añadido a deseos');
      };
    });
  }).catch(function(){
    s.querySelector('#hnote').className = 'note err';
    s.querySelector('#hnote').textContent = 'No se pudo consultar la discografía. La colección local sigue disponible.';
  });
}

function verArtista(nombre){
  if(!nombre)return;
  var mios=DB.discos.filter(function(d){return plain(d.artista)===plain(nombre);});
  var enCol=mios.filter(function(d){return d.lista!=='deseos';}),enDes=mios.filter(function(d){return d.lista==='deseos';});
  var escuchas=enCol.reduce(function(n,d){return n+totalEscuchas(d);},0);
  var valorados=enCol.filter(function(d){return d.valoracion;});
  var media=valorados.length?valorados.reduce(function(n,d){return n+d.valoracion;},0)/valorados.length:0;
  var anios=enCol.map(function(d){return +d['año'];}).filter(function(y){return y>1900;});
  var rango=anios.length?Math.min.apply(null,anios)+'–'+Math.max.apply(null,anios):'';
  var body='<div class="arthd"><div class="artav">'+(enCol[0]&&enCol[0].portada?'<img src="'+esc(enCol[0].portada)+'" alt="" data-img-error="remove">':I.user)+'</div>'
    +'<div class="artinfo"><div class="artn">'+esc(nombre)+'</div><div class="artd">'+[enCol.length+' en colección',enDes.length+' en deseos',rango,escuchas+' escuchas'].filter(Boolean).join(' · ')+'</div>'
    +(media?'<div style="margin-top:7px">'+estrellasHtml(Math.round(media))+'<span class="artd"> '+media.toFixed(1)+' de media</span></div>':'')+'</div></div>'
    +'<div class="rowb f15-artist-actions"><button type="button" class="btn sm" id="aWiki">'+I.libro+'Quién es</button><button type="button" class="btn sm" id="aCol">'+I.layers+'Ver en la colección</button>'
    +(enCol.length?'<button type="button" class="btn sm" id="aAzar">'+I.aleatorio+'Sorpréndeme</button>':'')
    +'<button type="button" class="btn sm" id="aCatalogo">Discografía por obras</button></div>'
    +'<div class="rowb f15-artist-actions"><button type="button" class="btn sm" data-rec="old">Hace tiempo</button><button type="button" class="btn sm" data-rec="unheard">Sin escuchas</button><button type="button" class="btn sm" data-rec="favorites">Favoritos olvidados</button></div>'
    +'<div class="f15-artist-filter"><label>Soporte <select id="aFormato"><option value="">Todos</option><option>Vinilo</option><option>CD</option></select></label>'
    +'<label>Lista <select id="aLista"><option value="all">Todas</option><option value="coleccion">Colección</option><option value="deseos">Deseos</option></select></label>'
    +'<label>Orden <select id="aOrden"><option value="year">Año</option><option value="title">Título</option><option value="plays">Más escuchados</option></select></label></div>'
    +'<div class="tl-hd"><h4 id="aHeading">Tu colección</h4></div><div id="aCuenta" class="artd" role="status"></div><div id="aDisco" class="f15-artist-grid"></div><div class="rowb f15-artist-pages"><button type="button" class="btn sm" id="aPrev">Anterior</button><button type="button" class="btn sm" id="aNext">Siguiente</button></div>';
  var s=sheet(nombre,body,null,true),pagina=0,limite=40;
  if(aparienciaF15().visual==='premium')artistaPremiumF15(s,enCol.concat(enDes));
  function pintar(){
    var formato=s.querySelector('#aFormato').value,lista=s.querySelector('#aLista').value,orden=s.querySelector('#aOrden').value;
    s.querySelector('#aHeading').textContent=lista==='deseos'?'Tus deseos':'Tu colección';
    var ds=mios.filter(function(d){return (!formato||d.formato===formato)&&(lista==='all'||(d.lista==='deseos'?'deseos':'coleccion')===lista);});
    ds.sort(function(a,b){return (orden==='plays'?totalEscuchas(b)-totalEscuchas(a):orden==='year'?String(a['año']||'9999').localeCompare(String(b['año']||'9999')):0)||String(a.titulo).localeCompare(String(b.titulo),'es')||String(a.id).localeCompare(String(b.id));});
    pagina=Math.max(0,Math.min(pagina,Math.ceil(ds.length/limite)-1));
    var caja=s.querySelector('#aDisco');caja.innerHTML=ds.slice(pagina*limite,(pagina+1)*limite).map(function(d){
      return '<button type="button" class="f15-artist-album" data-album="'+esc(d.id)+'"><span class="f15-artist-art">'+(d.portada?'<img src="'+esc(d.portada)+'" alt="" width="96" height="96" loading="lazy" data-img-error="remove">':I.disc)+'</span><span class="f15-artist-title"><b>'+esc(d.titulo||'Sin título')+'</b><small>'+esc([d['año'],d.formato,d.lista==='deseos'?'Deseos':'Colección'].filter(Boolean).join(' · '))+'</small></span></button>';
    }).join('')||'<p class="tl-empty">No hay discos con estos filtros.</p>';
    s.querySelector('#aCuenta').textContent=ds.length?(pagina*limite+1)+'–'+Math.min((pagina+1)*limite,ds.length)+' de '+ds.length+' discos · datos locales': 'Sin resultados · datos locales';
    var pos=s.querySelector('#aPagina');if(pos)pos.textContent=ds.length?'Página '+(pagina+1)+' de '+Math.ceil(ds.length/limite):'Sin resultados';
    s.querySelector('#aPrev').disabled=pagina===0;s.querySelector('#aNext').disabled=(pagina+1)*limite>=ds.length;
    caja.querySelectorAll('[data-album]').forEach(function(b){b.onclick = function(){openDetail(b.dataset.album);};});
  }
  ['#aFormato','#aLista','#aOrden'].forEach(function(q){s.querySelector(q).onchange=function(){pagina=0;pintar();};});
  s.querySelector('#aPrev').onclick = function(e){pagina--;pintar();focoPaginacionF15(e,-1,s.querySelector('.private-pager'));};s.querySelector('#aNext').onclick = function(e){pagina++;pintar();focoPaginacionF15(e,1,s.querySelector('.private-pager'));};
  s.querySelector('#aWiki').onclick = function(){verWikipedia({artista:nombre,titulo:''},false);};
  s.querySelector('#aCol').onclick = function(){
    fType='all';fGen=fTag=fDec=fPais=fSello='';fArt=nombre;grupo='none';
    document.getElementById('q').value='';document.getElementById('searchw').classList.remove('lleno');
    document.getElementById('selGroup').value='none';
    document.querySelectorAll('#segType button').forEach(function(b){b.classList.toggle('on',b.dataset.f==='all');});
    s.querySelector('[data-close]').click();setView('col');paintCol();
  };
  if(s.querySelector('#aAzar'))s.querySelector('#aAzar').onclick = function(){var d=recomendarLocal(enCol,'random');if(d){registrarRecomendacion(d.id);openDetail(d.id);}};
  s.querySelector('#aCatalogo').onclick = function(){verHuecos(nombre);};
  s.querySelectorAll('[data-rec]').forEach(function(b){b.onclick = function(){var d=recomendarLocal(enCol,b.dataset.rec);if(!d){toast('No hay discos para esta opción');return;}registrarRecomendacion(d.id);openDetail(d.id);};});
  pintar();
}

/* ---------- créditos pulsables ---------- */
function discosDe(rol, quien){return coincidenciasCreditosF15(coleccion(),rol,quien).map(function(x){return x.d;});}
function verCredito(rol, quien){
  var filas=coincidenciasCreditosF15(coleccion(),rol,quien),pagina=0;
  var s=sheet(quien,'<div class="note">'+esc(rol)+' · '+filas.length+' coincidencias de nombre y función. No prueban identidad personal. Se muestra la fuente de cada crédito.</div><div id="f15CredDetalle" class="f15-local-list"></div><div class="rowb"><button type="button" class="btn" id="f15CredAnterior">Anterior</button><span id="f15CredCuenta"></span><button type="button" class="btn" id="f15CredSiguiente">Siguiente</button></div>',null,true);
  function pinta(){
    var vis=filas.slice(pagina*40,(pagina+1)*40);
    s.querySelector('#f15CredDetalle').innerHTML=vis.map(function(x,i){var fuentes=Array.from(new Set(x.creditos.map(function(c){return c.fuente+' · '+c.estado+(c.referencia?' '+c.referencia:'');})));return '<button type="button" class="trk" data-credit-row="'+i+'"><span class="nm">'+esc(x.d.titulo)+'<small>'+esc(x.d.artista)+'</small><small>'+esc(fuentes.join(' / '))+'</small></span></button>';}).join('')||'<div class="tl-empty">Sin coincidencias locales válidas.</div>';
    s.querySelector('#f15CredCuenta').textContent=filas.length?(pagina*40+1)+'–'+Math.min((pagina+1)*40,filas.length):'0';s.querySelector('#f15CredAnterior').disabled=!pagina;s.querySelector('#f15CredSiguiente').disabled=(pagina+1)*40>=filas.length;
    s.querySelectorAll('[data-credit-row]').forEach(function(b){b.onclick = function(){openDetail(vis[+b.dataset.creditRow].d.id);};});
  }
  s.querySelector('#f15CredAnterior').onclick = function(){pagina--;pinta();};s.querySelector('#f15CredSiguiente').onclick = function(){pagina++;pinta();};pinta();
}

/* ============================================================
   23. QUIZ, EFEMÉRIDES Y HORAS DE AGUJA
   ============================================================ */
function preguntasQuiz(){
  var ds = coleccion();
  if(ds.length < 8) return [];
  var cuenta = function(fn){
    var m = {};
    ds.forEach(function(d){ var k = fn(d); if(k) m[k] = (m[k] || 0) + 1; });
    return Object.keys(m).map(function(k){ return {k:k, v:m[k]}; }).sort(function(a, b){ return b.v - a.v; });
  };
  var sueltas = function(lista, correcta, n){
    var out = [correcta];
    var pool = lista.filter(function(x){ return x !== correcta; });
    while(out.length < (n || 4) && pool.length){
      out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    }
    return rngShuffle(out, Date.now() % 9973);
  };
  var qs = [];
  var art = cuenta(function(d){ return d.artista; });
  if(art.length > 4 && art[0].v > 1) qs.push({
    p:'¿De qué artista tienes más discos?',
    ok:art[0].k, ops:sueltas(art.slice(0, 9).map(function(x){ return x.k; }), art[0].k),
    pie:art[0].v + ' discos, ' + (art[0].v - (art[1] ? art[1].v : 0)) + ' más que el siguiente'
  });
  var sel = cuenta(function(d){ return d.sello; });
  if(sel.length > 4 && sel[0].v > 1) qs.push({
    p:'¿Qué sello se repite más en tu estantería?',
    ok:sel[0].k, ops:sueltas(sel.slice(0, 9).map(function(x){ return x.k; }), sel[0].k),
    pie:sel[0].v + ' referencias'
  });
  var anios = cuenta(function(d){ return d['año']; });
  if(anios.length > 4) qs.push({
    p:'¿Qué año está más representado en tu colección?',
    ok:anios[0].k, ops:sueltas(anios.slice(0, 10).map(function(x){ return x.k; }), anios[0].k),
    pie:anios[0].v + ' discos de ese año'
  });
  var viejo = ds.filter(function(d){ return parseInt(d['año']) > 1900; })
    .sort(function(a, b){ return parseInt(a['año']) - parseInt(b['año']); })[0];
  if(viejo) qs.push({
    p:'¿Cuál es el disco más antiguo que tienes?',
    ok:viejo.titulo, ops:sueltas(ds.slice(0, 30).map(function(x){ return x.titulo; }), viejo.titulo),
    pie:'De ' + viejo['año'] + ', de ' + viejo.artista
  });
  var nv = ds.filter(function(d){ return d.formato === 'Vinilo'; }).length;
  qs.push({
    p:'¿Cuántos vinilos tienes?',
    ok:String(nv),
    ops:rngShuffle([String(nv), String(nv + 7 + Math.floor(Math.random() * 9)),
      String(Math.max(1, nv - 6 - Math.floor(Math.random() * 9))), String(nv + 18)], Date.now() % 7919),
    pie:'De ' + ds.length + ' discos, ' + Math.round(nv / ds.length * 100) + '% en vinilo'
  });
  var largo = ds.filter(function(d){ return d.tracklist.length; })
    .sort(function(a, b){ return b.tracklist.length - a.tracklist.length; })[0];
  if(largo && largo.tracklist.length > 12) qs.push({
    p:'¿Qué disco tuyo tiene más canciones?',
    ok:largo.titulo, ops:sueltas(ds.filter(function(x){ return x.tracklist.length > 8; })
      .slice(0, 20).map(function(x){ return x.titulo; }), largo.titulo),
    pie:largo.tracklist.length + ' temas'
  });
  var pais = cuenta(function(d){ return d.pais; }).filter(function(x){ return PAISES[x.k]; });
  if(pais.length > 3) qs.push({
    p:'¿De dónde viene la mayoría de tus prensados?',
    ok:nombrePais(pais[0].k), ops:sueltas(pais.slice(0, 8).map(function(x){ return nombrePais(x.k); }), nombrePais(pais[0].k)),
    pie:pais[0].v + ' discos prensados allí'
  });
  var gen = cuenta(function(d){ return d.genero; });
  if(gen.length > 4) qs.push({
    p:'¿Cuál es tu género con más discos?',
    ok:gen[0].k, ops:sueltas(gen.slice(0, 8).map(function(x){ return x.k; }), gen[0].k),
    pie:gen[0].v + ' discos'
  });
  var esc = ds.filter(function(d){ return totalEscuchas(d) > 0; })
    .sort(function(a, b){ return totalEscuchas(b) - totalEscuchas(a); })[0];
  if(esc && totalEscuchas(esc) > 1) qs.push({
    p:'¿Qué disco has puesto más veces?',
    ok:esc.titulo, ops:sueltas(ds.slice(0, 25).map(function(x){ return x.titulo; }), esc.titulo),
    pie:totalEscuchas(esc) + ' escuchas registradas'
  });
  return qs;
}
function pintaQuiz(caja){
  if(!caja) return;
  var qs = preguntasQuiz();
  if(!qs.length){ caja.innerHTML = ''; return; }
  var i = Math.floor(Math.random() * qs.length);
  var pinta = function(){
    var q = qs[i];
    caja.innerHTML = '<div class="quiz"><div class="qp">' + I.pregunta + '<span>' + esc(q.p) + '</span>'
      + '<button type="button" class="otro" id="otraQ" data-tip="Otra pregunta">' + I.refresh + '</button></div>'
      + '<div class="qops">' + q.ops.map(function(o){
          return '<button type="button" class="qop" data-o="' + esc(o) + '">' + esc(o) + '</button>';
        }).join('') + '</div><div class="qpie" id="qpie"></div></div>';
    caja.querySelector('#otraQ').onclick = function(){
      i = (i + 1 + Math.floor(Math.random() * (qs.length - 1))) % qs.length;
      pinta();
    };
    caja.querySelectorAll('.qop').forEach(function(b){
      b.onclick = function(){
        var acierto = b.dataset.o === String(q.ok);
        caja.querySelectorAll('.qop').forEach(function(x){
          x.disabled = true;
          if(x.dataset.o === String(q.ok)) x.classList.add('ok');
          else if(x === b) x.classList.add('mal');
        });
        caja.querySelector('#qpie').innerHTML = (acierto ? '<b>Bien.</b> ' : '<b>Casi.</b> Era ' + esc(q.ok) + '. ')
          + esc(q.pie || '');
      };
    });
    montarAyudas(caja);
  };
  pinta();
}

/* ---------- efemérides ---------- */
function efemerides(){
  var hoy = new Date();
  var mm = ('0' + (hoy.getMonth() + 1)).slice(-2), dd = ('0' + hoy.getDate()).slice(-2);
  var anio = hoy.getFullYear();
  var out = [];
  coleccion().forEach(function(d){
    var f = d.extra && d.extra.primera ? d.extra.primera : (d.extra && d.extra.fecha ? d.extra.fecha : '');
    if(f && f.length === 10 && f.slice(5) === mm + '-' + dd){
      var años = anio - parseInt(f.slice(0, 4));
      if(años > 0) out.push({d:d, tipo:'dia', años:años, txt:'se publicó hoy hace <b>' + años + ' años</b>'});
    }
  });
  if(!out.length){
    coleccion().forEach(function(d){
      var y = parseInt(d['año']);
      if(!y) return;
      var años = anio - y;
      if([25, 30, 40, 50, 20, 35, 45].indexOf(años) >= 0) out.push({d:d, tipo:'redondo', años:años,
        txt:'cumple <b>' + años + ' años</b> este ' + anio});
    });
  }
  return out;
}
function pintaEfemeride(caja){
  if(!caja) return;
  var lista = efemerides();
  if(!lista.length){ caja.innerHTML = ''; return; }
  var e = lista[Math.floor(Math.random() * lista.length)];
  var d = e.d;
  caja.innerHTML = '<div class="efem" data-disco="' + d.id + '">'
    + '<div class="efp">' + (d.portada ? '<img src="' + esc(d.portada) + '" alt="" data-img-error="remove">' : I.disc) + '</div>'
    + '<div class="eft"><div class="k">' + (e.tipo === 'dia' ? 'Un tal día como hoy' : 'Aniversario') + '</div>'
    + '<div class="v"><b>' + esc(d.titulo) + '</b>, de ' + esc(d.artista) + ', ' + e.txt + '.</div>'
    + (lista.length > 1 ? '<div class="s">Y ' + (lista.length - 1) + ' más en tu colección</div>' : '') + '</div>'
    + '<div class="efb">' + I.cal + '</div></div>';
  caja.querySelector('.efem').onclick = function(){ openDetail(d.id); };
}

/* ---------- horas de aguja ---------- */
var K_AGUJA = 'discoteca.aguja';
function datosAguja(){
  try{ return JSON.parse(localStorage.getItem(K_AGUJA) || '{}'); }catch(e){ return {}; }
}
function guardarAguja(o){
  try{ localStorage.setItem(K_AGUJA, JSON.stringify(o)); }catch(e){}
}
function horasAguja(){
  var cfg = datosAguja();
  var desde = cfg.desde || '';
  var seg = 0, estimados = 0, n = 0;
  coleccion().filter(function(d){ return d.formato === 'Vinilo'; }).forEach(function(d){
    var dur = 0, tiene = false;
    d.tracklist.forEach(function(t){
      var m = String(t.duracion || '').match(/^(\d+):(\d{2})$/);
      if(m){ dur += (+m[1]) * 60 + (+m[2]); tiene = true; }
    });
    (d.escuchasFechas || []).forEach(function(f){
      if(desde && f < desde) return;
      n++;
      if(tiene) seg += dur;
      else{ seg += 40 * 60; estimados++; }
    });
  });
  return {horas: seg / 3600, escuchas: n, estimados: estimados, desde: desde,
    limite: cfg.limite || 1000, historial: cfg.historial || []};
}
function tarjetaAguja(){
  var a = horasAguja();
  var pct = Math.min(1, a.horas / a.limite);
  var color = pct > 0.9 ? 'var(--red)' : (pct > 0.7 ? 'var(--orange)' : 'var(--green)');
  return '<div class="card"><h3>Horas de aguja</h3>'
    + '<div class="sub">Solo cuentan los vinilos que marcas como escuchados</div>'
    + '<div class="aguja">'
      + '<div class="agn" style="color:' + color + '">' + a.horas.toFixed(1) + '<small>h</small></div>'
      + '<div class="agb"><div style="width:' + (pct * 100).toFixed(1) + '%;background:' + color + '"></div></div>'
      + '<div class="ags">de las ' + a.limite + ' h recomendadas · ' + a.escuchas
      + (a.escuchas === 1 ? ' escucha' : ' escuchas') + (a.estimados ? ' · ' + a.estimados + ' estimadas' : '') + '</div>'
    + '</div>'
    + (pct > 0.9 ? '<div class="warnb" style="margin:14px 0 0">' + I.warn
        + '<span>Te acercas al límite recomendado. Toca pensar en una aguja nueva.</span></div>' : '')
    + '<div class="rowb" style="margin-top:14px"><button type="button" class="btn sm" data-a="agujaNueva">' + I.refresh + 'He cambiado la aguja</button>'
    + '<button type="button" class="btn sm" data-a="agujaCfg">Ajustar</button></div>'
    + (a.historial.length ? '<div class="creds" style="margin-top:14px">'
        + a.historial.slice().reverse().slice(0, 4).map(function(x){
            return '<div class="cred"><span class="k">' + fdate(x.fecha).split(',')[0] + '</span>'
              + '<span class="v">' + x.horas.toFixed(1) + ' h de uso</span></div>';
          }).join('') + '</div>' : '')
    + '</div>';
}
function agujaNueva(){
  var a = horasAguja();
  if(!confirm('¿Marcar que has puesto una aguja nueva?\n\nEl contador vuelve a cero y se guardan las '
      + a.horas.toFixed(1) + ' horas de la anterior.')) return;
  var cfg = datosAguja();
  cfg.historial = (cfg.historial || []).concat([{fecha: nowISO(), horas: a.horas}]).slice(-12);
  cfg.desde = hoyISO();
  guardarAguja(cfg);
  toast('Aguja nueva · contador a cero');
  paintStats();
}
function agujaAjustes(){
  var cfg = datosAguja();
  var s = sheet('Horas de aguja',
    '<div class="warnb info">' + I.info + '<span>Se suman las duraciones de los vinilos que marcas como escuchados. '
    + 'Los que no tienen duraciones cuentan 40 minutos.</span></div>'
    + '<div class="group">'
    + '<div class="grow"><label>Aviso a las</label><input id="agL" type="number" min="100" step="50" value="'
      + (cfg.limite || 1000) + '"><span style="color:var(--txt2);font-size:14px">h</span></div>'
    + '<div class="grow"><label>Contar desde</label><input id="agD" type="date" value="' + esc(cfg.desde || '') + '"></div>'
    + '</div>',
    '<span></span><button type="button" class="btn pri" id="agOk">Guardar</button>');
  s.querySelector('#agOk').onclick = function(){
    cfg.limite = Math.max(100, parseInt(s.querySelector('#agL').value) || 1000);
    cfg.desde = s.querySelector('#agD').value || '';
    guardarAguja(cfg);
    s.remove();
    paintStats();
    toast('Guardado');
  };
}

/* ---------- tus canciones favoritas ---------- */
function tarjetaFavoritas(){
  var favs = [];
  coleccion().forEach(function(d){
    (d.tracklist || []).forEach(function(t){ if(t.fav) favs.push({t:t, d:d}); });
  });
  if(!favs.length) return '';
  var porDisco = {};
  favs.forEach(function(x){ porDisco[x.d.id] = (porDisco[x.d.id] || 0) + 1; });
  var top = Object.keys(porDisco).sort(function(a, b){ return porDisco[b] - porDisco[a]; })[0];
  var td = DB.discos.filter(function(x){ return x.id === top; })[0];
  return '<div class="card"><h3>Tus canciones</h3>'
    + '<div class="sub">' + favs.length + ' marcadas con corazón'
    + (td ? ' · el disco con más es ' + esc(td.titulo) : '') + '</div>'
    + '<div class="tl">' + favs.slice(0, 14).map(function(x){
        return '<div class="trk" data-disco="' + x.d.id + '" style="cursor:pointer">'
          + '<span class="nm">' + esc(x.t.titulo) + '<span style="color:var(--txt3)"> · ' + esc(x.d.artista) + '</span></span>'
          + '<a class="lyr" target="_blank" rel="noopener" href="' + esc(urlLetra(x.d.artista, x.t.titulo)) + '">'
          + I.letra + '</a></div>';
      }).join('') + '</div>'
    + (favs.length > 14 ? '<div class="sub" style="margin:10px 0 0">y ' + (favs.length - 14) + ' más</div>' : '')
    + '</div>';
}

/* ---------- quién está detrás ---------- */
function tarjetaQuien(){
  var m = {};
  coleccion().forEach(function(d){
    nombresDeCreditos(d).forEach(function(x){
      var k = x.rol + '|' + x.n;
      m[k] = (m[k] || 0) + 1;
    });
  });
  var lista = Object.keys(m).map(function(k){
    var p = k.split('|');
    return {rol:p[0], n:p[1], v:m[k]};
  }).filter(function(x){ return x.v > 1 && !/copyright/i.test(x.rol); })
    .sort(function(a, b){ return b.v - a.v; }).slice(0, 10);
  if(!lista.length) return '';
  return '<div class="card"><h3>Quién está detrás</h3>'
    + '<div class="sub">Nombres que se repiten en los créditos de tus discos</div>'
    + '<div class="tl">' + lista.map(function(x){
        return '<div class="trk credfila" data-rol="' + esc(x.rol) + '" data-quien="' + esc(x.n) + '" style="cursor:pointer">'
          + '<span class="nm">' + esc(x.n) + '<span style="color:var(--txt3)"> · ' + esc(x.rol) + '</span></span>'
          + '<span class="dur">' + x.v + '</span></div>';
      }).join('') + '</div></div>';
}
function nombresDeCreditos(d){
  var out = [];
  if(d.extra && d.extra.creditos) Object.keys(d.extra.creditos).forEach(function(k){
    String(d.extra.creditos[k]).split(/,\s*/).forEach(function(x){ if(x) out.push({rol:k, n:x.trim()}); });
  });
  if(d.tecnica) ['companias', 'creditos'].forEach(function(g){
    if(!d.tecnica[g]) return;
    Object.keys(d.tecnica[g]).forEach(function(k){
      String(d.tecnica[g][k]).split(/,\s*/).forEach(function(x){ if(x) out.push({rol:k, n:x.trim()}); });
    });
  });
  return out;
}

/* ---------- tu colección en el tiempo ---------- */
function tarjetaTiempo(){
  var ds = coleccion();
  var pub = {}, com = {};
  ds.forEach(function(d){
    var y = parseInt(d['año']);
    if(y > 1900) pub[y] = (pub[y] || 0) + 1;
    var c = d.fechaCompra ? parseInt(d.fechaCompra.slice(0, 4)) : 0;
    if(c > 1900) com[c] = (com[c] || 0) + 1;
  });
  var años = Object.keys(pub).map(Number);
  if(años.length < 4) return '';
  var min = Math.min.apply(null, años), max = Math.max.apply(null, años);
  var serie = [];
  for(var y = min; y <= max; y++) serie.push({k:String(y), a:pub[y] || 0, b:com[y] || 0});
  var hayCompras = Object.keys(com).length > 2;
  var W = 640, H = 190, pad = 28;
  var maxV = Math.max.apply(null, serie.map(function(x){ return Math.max(x.a, x.b); })) || 1;
  var px = function(i){ return pad + i * (W - pad * 2) / Math.max(1, serie.length - 1); };
  var py = function(v){ return H - (v / maxV) * (H - 30); };
  var linea = function(campo){
    return serie.map(function(x, i){ return (i ? 'L' : 'M') + px(i).toFixed(1) + ' ' + py(x[campo]).toFixed(1); }).join(' ');
  };
  var svg = '<svg class="chart" viewBox="0 0 ' + W + ' ' + (H + 26) + '">'
    + '<line class="axis" x1="' + pad + '" y1="' + H + '" x2="' + (W - pad) + '" y2="' + H + '"/>'
    + '<path d="' + linea('a') + ' L' + px(serie.length - 1).toFixed(1) + ' ' + H + ' L' + pad + ' ' + H + ' Z" fill="var(--blue)" opacity=".12"/>'
    + '<path d="' + linea('a') + '" fill="none" stroke="var(--blue)" stroke-width="2.4" stroke-linejoin="round"/>'
    + (hayCompras ? '<path d="' + linea('b') + '" fill="none" stroke="var(--green)" stroke-width="2.2" stroke-dasharray="5 4"/>' : '');
  [0, Math.floor(serie.length / 2), serie.length - 1].forEach(function(i){
    if(serie[i]) svg += '<text x="' + px(i).toFixed(1) + '" y="' + (H + 16) + '" text-anchor="middle">' + serie[i].k + '</text>';
  });
  svg += '</svg>';
  return '<div class="card full"><h3>Tu colección en el tiempo</h3>'
    + '<div class="sub">Cuándo se publicaron tus discos' + (hayCompras ? ' y cuándo los compraste' : '') + '</div>'
    + '<div class="chartwrap">' + svg + '</div>'
    + '<div class="legend"><div class="lg"><i style="background:var(--blue)"></i>Publicación</div>'
    + (hayCompras ? '<div class="lg"><i style="background:var(--green)"></i>Compra</div>' : '') + '</div></div>';
}

/* ---------- los que llevas más tiempo sin poner ---------- */
function tarjetaOlvidados(){
  var ds = coleccion();
  var conFecha = ds.map(function(d){
    var u = d.ultimaEscucha || '';
    return {d:d, u:u, dias: u ? Math.floor((Date.now() - new Date(u + 'T12:00:00').getTime()) / 86400000) : null};
  });
  var nunca = conFecha.filter(function(x){ return x.dias === null; });
  var viejos = conFecha.filter(function(x){ return x.dias !== null; })
    .sort(function(a, b){ return b.dias - a.dias; }).slice(0, 6);
  var lista = viejos.concat(rngShuffle(nunca, Date.now() % 6151).slice(0, Math.max(0, 8 - viejos.length)));
  if(!lista.length) return '';
  return '<div class="card"><h3>Llevan tiempo sin sonar</h3>'
    + '<div class="sub">' + (nunca.length ? nunca.length + ' discos sin estrenar. ' : '') + 'Quizá toque rescatar alguno</div>'
    + '<div class="olv">' + lista.map(function(x){
        return '<div class="olvt" data-disco="' + x.d.id + '">'
          + '<div class="olva">' + coverHtml(x.d) + '</div>'
          + '<div class="olvn">' + esc(x.d.titulo) + '</div>'
          + '<div class="olvd">' + (x.dias === null ? 'nunca' : (x.dias > 365
              ? Math.floor(x.dias / 365) + (Math.floor(x.dias / 365) === 1 ? ' año' : ' años')
              : x.dias + ' días')) + '</div></div>';
      }).join('') + '</div></div>';
}

/* Trae las portadas de los álbumes que no tienes, poco a poco y sin guardarlas */
function portadasQueFaltan(s){
  var pend = [].slice.call(s.querySelectorAll('.tile.falta[data-rg]')).filter(function(el){
    return el.dataset.rg && !el.dataset.hecho;
  });
  var i = 0;
  var siguiente = function(){
    if(i >= pend.length || !document.body.contains(s)) return;
    var el = pend[i++];
    el.dataset.hecho = '1';
    var url = 'https://coverartarchive.org/release-group/' + el.dataset.rg + '/front-250';
    var img = new Image();
    img.onload = function(){
      if(!document.body.contains(el)) return;
      var art = el.querySelector('.art');
      if(art) art.innerHTML = '<img src="' + url + '" alt="" loading="lazy">'
        + (art.querySelector('.addw') ? art.querySelector('.addw').outerHTML : '');
      var b = el.querySelector('.addw');
      if(b && el._addw) el._addw(b);
      setTimeout(siguiente, 60);
    };
    img.onerror = function(){ setTimeout(siguiente, 40); };
    img.src = url;
  };
  for(var k = 0; k < 3; k++) setTimeout(siguiente, k * 120);
}

/* ============================================================
   24. IMAGEN DEL SOPORTE: FOTO REAL O REPRESENTACIÓN
   ============================================================ */
/* Dibuja un vinilo o un CD usando la propia portada como etiqueta central */
function soporteGenerado(d){
  var vin = d.formato === 'Vinilo';
  var id = 'sg' + d.id;
  var img = d.portada ? '<image href="' + esc(d.portada) + '" x="0" y="0" width="400" height="400"'
    + ' preserveAspectRatio="xMidYMid slice" clip-path="url(#' + id + ')"/>' : '';
  if(vin){
    return '<svg viewBox="0 0 400 400" class="sopgen">'
      + '<defs><clipPath id="' + id + '"><circle cx="200" cy="200" r="74"/></clipPath>'
      + '<radialGradient id="' + id + 'g" cx="38%" cy="30%" r="75%">'
      + '<stop offset="0%" stop-color="#3a3a42"/><stop offset="45%" stop-color="#17171c"/>'
      + '<stop offset="100%" stop-color="#0a0a0d"/></radialGradient></defs>'
      + '<circle cx="200" cy="200" r="196" fill="url(#' + id + 'g)"/>'
      + (function(){
          var s = '';
          for(var r = 190; r > 82; r -= 5.5){
            s += '<circle cx="200" cy="200" r="' + r + '" fill="none" stroke="#ffffff" stroke-opacity="'
              + (r % 11 < 5.5 ? '.05' : '.09') + '" stroke-width="1"/>';
          }
          return s;
        })()
      + '<path d="M40 96A186 186 0 0 1 200 14" stroke="#fff" stroke-opacity=".35" stroke-width="10" fill="none" stroke-linecap="round"/>'
      + '<circle cx="200" cy="200" r="74" fill="#e8e4dc"/>' + img
      + '<circle cx="200" cy="200" r="74" fill="none" stroke="rgba(0,0,0,.3)" stroke-width="1.5"/>'
      + '<circle cx="200" cy="200" r="9" fill="#0a0a0d"/></svg>';
  }
  return '<svg viewBox="0 0 400 400" class="sopgen">'
    + '<defs><clipPath id="' + id + '"><circle cx="200" cy="200" r="150"/></clipPath>'
    + '<linearGradient id="' + id + 'c" x1="10%" y1="0%" x2="90%" y2="100%">'
    + '<stop offset="0%" stop-color="#ffffff"/><stop offset="22%" stop-color="#dde5ee"/>'
    + '<stop offset="42%" stop-color="#bccadb"/><stop offset="58%" stop-color="#eef3f8"/>'
    + '<stop offset="78%" stop-color="#b4c3d4"/><stop offset="100%" stop-color="#dfe7f0"/></linearGradient></defs>'
    + '<circle cx="200" cy="200" r="196" fill="url(#' + id + 'c)"/>'
    + '<circle cx="200" cy="200" r="150" fill="#f2f5f9"/>'
    + (d.portada ? '<g opacity=".92">' + img + '</g>' : '')
    + '<circle cx="200" cy="200" r="150" fill="none" stroke="rgba(0,0,0,.12)" stroke-width="1.5"/>'
    + '<path d="M62 118A166 166 0 0 1 200 34" stroke="#fff" stroke-opacity=".8" stroke-width="12" fill="none" stroke-linecap="round"/>'
    + '<circle cx="200" cy="200" r="52" fill="#eef3f8"/>'
    + '<circle cx="200" cy="200" r="52" fill="none" stroke="rgba(0,0,0,.14)" stroke-width="1.5"/>'
    + '<circle cx="200" cy="200" r="22" fill="var(--elev)"/>'
    + '<circle cx="200" cy="200" r="22" fill="none" stroke="rgba(0,0,0,.14)" stroke-width="1.5"/></svg>';
}
/* Elegir a mano la foto del soporte entre las imágenes de Discogs */
/* ============================================================
   26. REPARAR LA BASE DE DATOS
   ============================================================ */
function analizarReparacion(){
  var ds = DB.discos;
  var out = {artistas:[], sellos:[], anios:[], enlaces:[]};
  /* variantes del mismo artista */
  var por = {};
  ds.forEach(function(d){
    if(!d.artista) return;
    var k = plain(d.artista);
    (por[k] = por[k] || []).push(d);
  });
  var nombres = {};
  ds.forEach(function(d){ if(d.artista) nombres[d.artista] = plain(d.artista); });
  var claves = Object.keys(por);
  claves.forEach(function(k){
    var variantes = {};
    por[k].forEach(function(d){ variantes[d.artista] = (variantes[d.artista] || 0) + 1; });
    var lista = Object.keys(variantes);
    if(lista.length > 1){
      var mejor = lista.sort(function(a, b){
        return (variantes[b] - variantes[a]) || (b.length - a.length);
      })[0];
      out.artistas.push({variantes:lista, mejor:mejor, n:por[k].length});
    }
  });
  /* variantes del mismo sello: A&M Records / A&M Records, Inc. / A&M Records / UMe */
  var raiz = function(s){
    return plain(String(s || '').split(/\s*\/\s*/)[0]
      .replace(/\b(records?|recordings?|inc|ltd|limited|s\.?a|s\.?l|gmbh|music|group|the|company|entertainment)\b/gi, ''));
  };
  var porRaiz = {};
  ds.forEach(function(d){
    if(!d.sello) return;
    var k = raiz(d.sello);
    if(k.length < 3) return;
    (porRaiz[k] = porRaiz[k] || {})[d.sello] = (porRaiz[k][d.sello] || 0) + 1;
  });
  out.sellosVar = [];
  Object.keys(porRaiz).forEach(function(k){
    var vs = Object.keys(porRaiz[k]);
    if(vs.length < 2) return;
    /* el nombre más usado, y a igualdad el más corto */
    var mejor = vs.sort(function(a, b){
      return (porRaiz[k][b] - porRaiz[k][a]) || (a.length - b.length);
    })[0];
    out.sellosVar.push({variantes:vs, mejor:mejor, n:vs.reduce(function(a, v){ return a + porRaiz[k][v]; }, 0)});
  });

  /* sellos con restos de Discogs */
  var sellosMal = {};
  ds.forEach(function(d){
    if(!d.sello) return;
    var limpio = limpiaSello(d.sello);
    if(limpio && limpio !== d.sello) sellosMal[d.sello] = limpio;
  });
  Object.keys(sellosMal).forEach(function(k){
    out.sellos.push({de:k, a:sellosMal[k], n:ds.filter(function(d){ return d.sello === k; }).length});
  });
  /* años imposibles */
  var anioAct = new Date().getFullYear();
  ds.forEach(function(d){
    var y = parseInt(d['año']);
    if(d['año'] && (isNaN(y) || y < 1900 || y > anioAct + 1)) out.anios.push({d:d, valor:d['año']});
  });
  /* ediciones del mismo álbum sin enlazar */
  var vistos = {};
  ds.forEach(function(d){
    if(d.enlazado || d.lista === 'deseos') return;
    var k = plain(d.artista) + '|' + plain(d.titulo);
    if(vistos[k]){
      if(vistos[k].formato !== d.formato) out.enlaces.push({a:vistos[k], b:d});
    }else vistos[k] = d;
  });
  /* enlaces de Discogs con el dominio duplicado, de una versión anterior con ese fallo */
  out.urlsRotas = ds.filter(function(d){ return String(d.discogs || '').indexOf('discogs.comhttps://') >= 0; });
  /* fotos del disco en http:// en vez de https:// */
  out.fotosHttp = ds.filter(function(d){ return String(d.fotoDisco || '').indexOf('http://') === 0; });
  /* dos ediciones enlazadas (formato distinto a propósito) que comparten el mismo
     identificador de MusicBrainz o el mismo código de barras: eso identifica una
     prensación física concreta, así que un CD y un vinilo no deberían compartirlo */
  out.idsCompartidos = [];
  var vistosLink = {};
  ds.forEach(function(d){
    if(!d.enlazado || vistosLink[d.id]) return;
    var otro = ds.filter(function(x){ return x.id === d.enlazado; })[0];
    if(!otro || otro.formato === d.formato) return;
    vistosLink[d.id] = vistosLink[otro.id] = 1;
    if(d.mbid && d.mbid === otro.mbid) out.idsCompartidos.push({a:d, b:otro, campo:'mbid'});
    if(d.codigoBarras && d.codigoBarras === otro.codigoBarras) out.idsCompartidos.push({a:d, b:otro, campo:'codigoBarras'});
  });
  return out;
}
/* ============================================================
   RADAR DE LA COLECCIÓN
   Un único sitio que agrega señales que ya se calculan por separado
   en otras pantallas, para no tener que visitar cuatro sitios distintos.
   No hace ninguna consulta nueva a ningún servidor: todo sale de datos
   que ya están cargados o de funciones que ya existían.
   ============================================================ */
function faltanCalculadosTexto(d){
  return calcularFaltan(d).join(', ');
}
function faltanDesactualizados(){
  return coleccion().filter(function(d){
    if(!fechaRevision(d)) return false;
    return String(d.faltan || '') !== faltanCalculadosTexto(d);
  });
}
function detalleDiagnosticoRadar(d){
  var diag = diagnosticarEdicion(d, null, null);
  var info = INFO_NIVEL_EDICION[diag.nivel];
  if(diag.problemas.length) return info[0] + ' · ' + diag.problemas[0];
  if(d.confianza === 'baja') return 'Coincidencia inicial marcada como dudosa';
  var faltan = [];
  if(!d.mbid) faltan.push('sin MusicBrainz');
  if(!d.discogs) faltan.push('sin Discogs');
  if(!d.codigoBarras) faltan.push('sin código');
  return info[0] + (faltan.length ? ' · ' + faltan.join(' · ') : '');
}
function resumenCalidadEdiciones(ds){
  var r = {solida:0, probable:0, parcial:0, revisar:0, contradictoria:0};
  ds.forEach(function(d){
    var n = diagnosticarEdicion(d, null, null).nivel;
    if(r[n] !== undefined) r[n]++;
  });
  return r;
}
function repararFaltanCache(lista, volver){
  if(!lista.length){ if(volver) volver(); return; }
  var body = '<div class="warnb info">' + I.info + '<span>Esto no cambia título, edición, portada ni ningún dato bibliográfico. '
    + 'Solo vuelve a calcular el texto interno <b>faltan</b> de fichas que ya habían sido revisadas.</span></div>'
    + '<div class="tl">' + lista.slice(0,40).map(function(d){
      var ahora = faltanCalculadosTexto(d);
      return '<div class="trk"><span class="nm">' + esc(d.titulo)
        + '<span style="color:var(--txt3)"> · ' + esc(d.artista) + '</span>'
        + '<span class="pfalta">Guardado: ' + esc(d.faltan || 'nada') + '</span>'
        + '<span class="pfalta">Actual: ' + esc(ahora || 'nada') + '</span></span></div>';
    }).join('') + '</div>'
    + (lista.length > 40 ? '<p style="font-size:12.5px;color:var(--txt3)">Y ' + (lista.length - 40) + ' más.</p>' : '');
  var pie = '<button type="button" class="btn" data-cancel>Cerrar</button>'
    + (readOnly ? '' : '<button type="button" class="btn pri" id="fixFaltan">Recalcular ' + lista.length + '</button>');
  var sh = sheet('Estado de revisión desactualizado', body, pie, true);
  sh.querySelector('[data-cancel]').onclick = function(){ sh.remove(); };
  var b = sh.querySelector('#fixFaltan');
  if(b) b.onclick = function(){
    lista.forEach(function(d){ d.faltan = faltanCalculadosTexto(d); });
    persist(true);
    sh.remove();
    toast('Estado de revisión actualizado');
    if(volver) volver();
  };
}
/* ============================================================
   RADAR DE LA COLECCIÓN
   Un único sitio que agrega señales que ya se calculan por separado
   en otras pantallas. No consulta servidores: usa solo la colección
   cargada y la misma lógica de diagnóstico que el Detective.
   ============================================================ */
function radarColeccion(){
  var ds = coleccion();
  var incompletas = ds.filter(function(d){ return faltaEsencial(d).length; });
  var reparar = analizarReparacion();
  var totalReparar = reparar.artistas.length + reparar.sellos.length + (reparar.sellosVar || []).length
    + reparar.anios.length + reparar.enlaces.length + (reparar.urlsRotas || []).length
    + (reparar.fotosHttp || []).length + (reparar.idsCompartidos || []).length;
  var sinFoto = ds.filter(function(d){ return !d.portada; });
  var dup = Object.keys(dupSet()).length;
  var deseos2 = deseos();
  var olvidados = ds.filter(function(d){
    return d.ultimaEscucha && (Date.now() - new Date(d.ultimaEscucha + 'T12:00:00').getTime()) > 180 * 86400000;
  });
  var diagnosticos = ds.map(function(d){ return {d:d, x:diagnosticarEdicion(d, null, null)}; });
  var contradictorias = diagnosticos.filter(function(x){ return x.x.nivel === 'contradictoria'; }).map(function(x){ return x.d; });
  var porConfirmar = diagnosticos.filter(function(x){
    return x.d.confianza === 'baja' || x.x.nivel === 'revisar' || x.x.nivel === 'parcial';
  }).map(function(x){ return x.d; }).filter(function(d){ return contradictorias.indexOf(d) < 0; });
  var calidad = resumenCalidadEdiciones(ds);
  var fotosViejas = ds.filter(fotoDiscoDesactualizada);
  var stale = faltanDesactualizados();
  var fallos = fallosGuardados();

  var fila = function(icono, titulo, n, detalle, accion){
    if(!n) return '';
    return '<button type="button" class="radaritem" data-accion="' + accion + '">'
      + '<div class="ri">' + icono + '</div>'
      + '<div class="rt"><div class="rn">' + titulo + '</div><div class="rd">' + detalle + '</div></div>'
      + '<div class="rv">' + n + '</div></button>';
  };
  var resumen = '<div class="creds" style="margin:0 0 14px">'
    + '<div class="cred"><span class="k">Identificación sólida</span><span class="v">' + calidad.solida + '</span></div>'
    + '<div class="cred"><span class="k">Probable</span><span class="v">' + calidad.probable + '</span></div>'
    + '<div class="cred"><span class="k">Parcial / sin confirmar</span><span class="v">' + (calidad.parcial + calidad.revisar) + '</span></div>'
    + '<div class="cred"><span class="k">Contradictoria</span><span class="v" style="color:' + (calidad.contradictoria ? 'var(--red)' : 'var(--green)') + '">' + calidad.contradictoria + '</span></div>'
    + '</div>';
  var nadaCritico = !incompletas.length && !totalReparar && !sinFoto.length && !dup
    && !contradictorias.length && !porConfirmar.length && !fotosViejas.length && !stale.length && !fallos.length;
  var body = resumen
    + (nadaCritico
      ? '<div class="warnb info">' + I.check + '<span>Tu colección está sana: sin fichas incompletas, contradicciones, '
        + 'duplicados, estados de revisión desactualizados ni fallos recientes.</span></div>'
      : '<p style="font-size:13.5px;color:var(--txt2);margin:0 0 4px">Lo que puede merecer tu atención, ordenado por tipo de problema.</p>')
    + '<div class="radarlist">'
    + fila(I.warn, 'Fichas incompletas', incompletas.length, 'Les falta algún dato esencial', 'revision')
    + fila(I.layers, 'Datos contradictorios', contradictorias.length, 'Código, catálogo, país o soporte no coinciden entre las fuentes disponibles', 'contradictorias')
    + fila(I.search, 'Identificación parcial o sin confirmar', porConfirmar.length, 'Falta evidencia suficiente o la coincidencia inicial fue dudosa', 'porconfirmar')
    + fila(I.spark, 'Cosas para reparar', totalReparar, 'Nombres, sellos, años o enlaces por limpiar', 'reparar')
    + fila(I.clock, 'Estado de revisión desactualizado', stale.length, 'El campo interno «faltan» ya no refleja los datos actuales', 'faltanstale')
    + fila(I.img, 'Sin portada', sinFoto.length, 'Discos sin ninguna imagen', 'sinfoto')
    + fila(I.copy, 'Posibles duplicados', dup, 'Fichas que podrían ser el mismo disco', 'dups')
    + fila(I.img, 'Foto del disco desactualizada', fotosViejas.length, 'Pertenece a otra edición de MusicBrainz distinta de la enlazada ahora', 'fotosviejas')
    + fila(I.reloj2, 'Llevan tiempo sin sonar', olvidados.length, 'Más de 6 meses sin marcar una escucha', 'olvidados')
    + fila(I.lampara, 'En tu lista de deseos', deseos2.length, 'Discos que buscas', 'deseos')
    + fila(I.bug || I.warn, 'Fallos recientes de la app', fallos.length, 'Registrados en Ajustes', 'fallos')
    + '</div>';
  var sh = sheet('Radar de la colección', body, null, true);
  sh.querySelectorAll('[data-accion]').forEach(function(b){
    b.onclick = function(){
      var a = b.dataset.accion;
      sh.remove();
      if(a === 'revision') pantallaRevision();
      else if(a === 'reparar') pantallaReparar();
      else if(a === 'dups'){
        fType = 'dup';
        document.querySelectorAll('#segType button').forEach(function(x){ x.className = x.dataset.f === 'dup' ? 'on' : ''; });
        setView('col'); paintCol();
      }else if(a === 'deseos') setView('wish');
      else if(a === 'fallos') setView('db');
      else if(a === 'sinfoto'){
        listaPendientesGenerica('Discos sin portada', sinFoto, function(){ return 'Sin imagen de portada'; });
      }else if(a === 'olvidados'){
        listaPendientesGenerica('Llevan tiempo sin sonar', olvidados, function(d){
          return d.ultimaEscucha ? 'Última escucha: ' + fdate(d.ultimaEscucha).split(',')[0] : 'Sin fecha de escucha';
        });
      }else if(a === 'contradictorias'){
        listaPendientesGenerica('Datos contradictorios', contradictorias, detalleDiagnosticoRadar);
      }else if(a === 'porconfirmar'){
        listaPendientesGenerica('Identificación parcial o sin confirmar', porConfirmar, detalleDiagnosticoRadar);
      }else if(a === 'fotosviejas'){
        listaPendientesGenerica('Foto del disco desactualizada', fotosViejas, function(d){
          return 'Foto: ' + (d.fotoDiscoMbid || 'edición anterior') + ' · ficha: ' + (d.mbid || 'sin MusicBrainz');
        });
      }else if(a === 'faltanstale'){
        repararFaltanCache(stale, radarColeccion);
      }
    };
  });
}
/* Lista simple y pulsable reutilizada por el Radar. detalleFn permite que
   cada señal explique SU problema concreto en vez de mostrar una fecha de
   escucha irrelevante para todos los casos. */
function listaPendientesGenerica(titulo, lista, detalleFn){
  var sh = sheet(titulo, '<div class="tl">' + lista.map(function(d){
    var detalle = detalleFn ? detalleFn(d) : '';
    return '<div class="trk" data-disco="' + d.id + '" style="cursor:pointer"><span class="nm">' + esc(d.titulo)
      + '<span style="color:var(--txt3)"> · ' + esc(d.artista) + '</span>'
      + (detalle ? '<span class="pfalta">' + esc(detalle) + '</span>' : '') + '</span></div>';
  }).join('') + '</div>');
  sh.querySelectorAll('[data-disco]').forEach(function(el){
    el.onclick = function(){ sh.remove(); openDetail(el.dataset.disco); };
  });
}

/* ============================================================
   QUÉ ESCUCHO AHORA (fusiona "no escuchados" y "sesión por tiempo")
   Construye una selección de discos que se ajusta al tiempo que
   digas, usando la duración real de sus pistas, con los filtros que
   elijas. Todo con datos que ya hay, sin ninguna consulta externa.
   ============================================================ */
function duracionSesion(d){
  var pistas = d.tracklist || [], seg = 0, completa = pistas.length > 0;
  pistas.forEach(function(t){
    var m = String(t.duracion || '').match(/^(\d+):([0-5]\d)$/);
    var dur = m ? (+m[1]) * 60 + (+m[2]) : 0;
    if(dur > 0 && Number.isSafeInteger(dur)) seg += dur;
    else completa = false;
  });
  return {segundos:seg, completa:completa && Number.isSafeInteger(seg)};
}
function duracionSegundos(d){ return duracionSesion(d).segundos; }
function candidatosSesion(filtro){
  var ds = coleccion();
  if(filtro === 'noescuchados') ds = ds.filter(function(d){ return totalEscuchas(d) === 0; });
  else if(filtro === 'favoritos') ds = ds.filter(function(d){ return d.valoracion >= 4; });
  else if(filtro === 'vinilo') ds = ds.filter(function(d){ return d.formato === 'Vinilo'; });
  else if(filtro === 'cd') ds = ds.filter(function(d){ return d.formato === 'CD'; });
  return ds;
}
/* Mochila por segundos: cada disco se usa una vez. El límite conserva el margen
   anterior, pero se compara el total de todas las combinaciones alcanzables.
   A igual distancia se prefiere no exceder el objetivo; a igual total, variedad. */
function construirSesion(minutos, filtro){
  var objetivo = minutos * 60;
  if(![20,30,45,60,90].includes(minutos)) return {discos:[], segundos:0, objetivo:objetivo};
  var candidatos = rngShuffle(candidatosSesion(filtro), Date.now() % 99991);
  var limite = Math.floor(objetivo + Math.max(300, objetivo * 0.12));
  var estados = new Array(limite + 1);
  estados[0] = {discos:[], artistas:[]};
  candidatos.forEach(function(d){
    var info = duracionSesion(d), dur = info.segundos, artista = plain(d.artista || '');
    if(!info.completa || dur > limite) return;
    for(var t = limite - dur; t >= 0; t--){
      var previo = estados[t];
      if(!previo) continue;
      var artistas = previo.artistas;
      if(artista && artistas.indexOf(artista) < 0) artistas = artistas.concat([artista]);
      var existente = estados[t + dur];
      if(!existente || artistas.length > existente.artistas.length){
        estados[t + dur] = {discos:previo.discos.concat([d]), artistas:artistas};
      }
    }
  });
  var mejor = 0;
  for(var t = 1; t <= limite; t++){
    if(estados[t] && (!mejor || Math.abs(t - objetivo) < Math.abs(mejor - objetivo))) mejor = t;
  }
  return {discos:mejor ? estados[mejor].discos : [], segundos:mejor, objetivo:objetivo};
}
function tiempoSesion(segundos){
  var min = Math.floor(segundos / 60), resto = segundos % 60;
  return min + ' min' + (resto ? ' ' + resto + ' s' : '');
}
function resumenTiempoSesion(discos, minutos){
  var total = 0, faltan = 0;
  discos.forEach(function(d){ var info = duracionSesion(d); total += info.segundos; if(!info.completa) faltan++; });
  var texto = 'Duración prevista: ' + (faltan ? 'al menos ' : '') + tiempoSesion(total);
  if(minutos) texto += ' de ' + minutos + ' min';
  if(minutos && total > minutos * 60) texto += ' · Excede el objetivo en ' + tiempoSesion(total - minutos * 60);
  if(faltan) texto += ' · Faltan duraciones en ' + faltan + (faltan === 1 ? ' disco' : ' discos') + '; el total es incompleto';
  return texto;
}
function recomendadoColeccion(seed){
  var ds = coleccion();
  if(!ds.length) return null;
  var preferidos = ds.filter(function(d){ return totalEscuchas(d) === 0; });
  if(!preferidos.length) preferidos = ds.slice();
  return rngShuffle(preferidos, seed)[0] || preferidos[0] || ds[0];
}
/* La sesión guarda solo referencias en esta pestaña, nunca copias de discos o claves. */
var K_SESION_ESCUCHA = 'discoteca.sesionEscucha.v1';
var sesionEscuchaMemoria = null;
var sesionEscuchaDurable = true;
function destinoSesionEscucha(){
  return JSON.stringify([CFG.owner || '', CFG.repo || '', CFG.branch || 'main', CFG.path || 'datos.json']);
}
function normalizarSesionEscucha(valor, discos, destino){
  var base = {version:1, destino:destino, modo:'uno', minutos:45, filtro:'todos', uno:'', unoGenerado:false, ids:[], generada:false};
  if(!valor || valor.version !== 1 || valor.destino !== destino) return base;
  var disponibles = new Set(discos.map(function(d){ return d.id; }));
  base.modo = valor.modo === 'tiempo' ? 'tiempo' : 'uno';
  if([20,30,45,60,90].indexOf(valor.minutos) >= 0) base.minutos = valor.minutos;
  if(['todos','noescuchados','favoritos','vinilo','cd'].indexOf(valor.filtro) >= 0) base.filtro = valor.filtro;
  base.uno = typeof valor.uno === 'string' && disponibles.has(valor.uno) ? valor.uno : '';
  var vistos = new Set();
  if(Array.isArray(valor.ids)) valor.ids.slice(0,200).forEach(function(id){
    if(typeof id === 'string' && disponibles.has(id) && !vistos.has(id)){ base.ids.push(id); vistos.add(id); }
  });
  base.generada = valor.generada === true;
  base.unoGenerado = valor.unoGenerado === true;
  return base;
}
function cargarSesionEscucha(){
  var valor = sesionEscuchaMemoria;
  if(!valor){
    try{ valor = JSON.parse(sessionStorage.getItem(K_SESION_ESCUCHA) || 'null'); }
    catch(e){ sesionEscuchaDurable = false; }
  }
  sesionEscuchaMemoria = normalizarSesionEscucha(valor, coleccion(), destinoSesionEscucha());
  return sesionEscuchaMemoria;
}
function guardarSesionEscucha(estado){
  sesionEscuchaMemoria = normalizarSesionEscucha(estado, coleccion(), destinoSesionEscucha());
  try{ sessionStorage.setItem(K_SESION_ESCUCHA, JSON.stringify(sesionEscuchaMemoria)); sesionEscuchaDurable = true; }
  catch(e){ sesionEscuchaDurable = false; }
  return sesionEscuchaMemoria;
}
function terminarSesionEscucha(){
  /* Escribir el estado vacío también invalida el anterior si removeItem no está disponible. */
  guardarSesionEscucha(null);
  try{ sessionStorage.removeItem(K_SESION_ESCUCHA); sesionEscuchaDurable = true; }
  catch(e){}
}
function discosSesionEscucha(estado, discos){
  var ids = estado.modo === 'uno' ? [estado.uno] : estado.ids;
  return ids.map(function(id){ return discos.filter(function(d){ return d.id === id; })[0]; }).filter(Boolean);
}
function progresoSesionEscucha(discos){
  var pendientes = discos.filter(function(d){ return !escuchadoHoy(d); });
  return {total:discos.length, escuchados:discos.length - pendientes.length,
    segundosPendientes:pendientes.reduce(function(n,d){ return n + duracionSegundos(d); },0)};
}
function sesionEscucha(){
  var estado = cargarSesionEscucha();
  if(!estado.unoGenerado && estado.modo === 'uno'){
    var primero = recomendadoColeccion(parseInt(hoyISO().replace(/-/g,''),10));
    estado.uno = primero ? primero.id : '';
    estado.unoGenerado = true;
  }
  var body = '<div class="listen-choice" role="group" aria-label="Tipo de sesión">'
    + '<button type="button" data-modo-escucha="uno">' + I.disc + 'Recomiéndame uno</button>'
    + '<button type="button" data-modo-escucha="tiempo">' + I.reloj2 + 'Tengo un tiempo</button></div>'
    + '<div id="sesTiempo"><p class="session-label">¿Cuánto tiempo tienes?</p>'
    + '<div class="session-options" id="sesMin" role="group" aria-label="Tiempo disponible">'
    + [20,30,45,60,90].map(function(m){ return '<button type="button" class="btn sm" data-min="' + m + '">' + m + ' min</button>'; }).join('')
    + '</div><p class="session-label">¿Algún filtro?</p><div class="session-options" id="sesFiltro" role="group" aria-label="Filtro de sesión">'
    + [['todos','Cualquiera'],['noescuchados','No escuchados'],['favoritos','Favoritos'],['vinilo','Vinilo'],['cd','CD']].map(function(f){
      return '<button type="button" class="btn sm" data-f="' + f[0] + '">' + f[1] + '</button>';
    }).join('') + '</div></div>'
    + '<p class="session-hint" id="sesConservacion"></p><p class="session-progress" id="sesProgreso" role="status" aria-live="polite"></p>'
    + '<p class="session-hint" id="sesDuracion" role="status" aria-live="polite"></p><div id="sesRes"></div><div class="session-options session-footer">'
    + '<button type="button" class="btn sm" id="sesOtra">' + I.refresh + 'Otra selección</button>'
    + '<button type="button" class="btn sm" id="sesHifi">Pantalla Hi-Fi</button><button type="button" class="btn sm" id="sesTerminar">Terminar sesión</button></div>';
  var sh = sheet('Qué escucho ahora', body, null, true);
  var construir = function(){
    if(estado.modo === 'tiempo'){
      estado.ids = construirSesion(estado.minutos, estado.filtro === 'todos' ? '' : estado.filtro).discos.map(function(d){ return d.id; });
      estado.generada = true;
    }else{
      var alternativas = coleccion().filter(function(d){ return d.id !== estado.uno; });
      var sinEscuchar = alternativas.filter(function(d){ return totalEscuchas(d) === 0; });
      var otro = rngShuffle(sinEscuchar.length ? sinEscuchar : alternativas, Date.now() % 99991)[0];
      if(otro) estado.uno = otro.id;
      estado.unoGenerado = true;
    }
  };
  var pintar = function(animar){
    estado = guardarSesionEscucha(estado);
    var discos = discosSesionEscucha(estado, coleccion());
    var progreso = progresoSesionEscucha(discos);
    sh.querySelector('#sesTiempo').hidden = estado.modo !== 'tiempo';
    sh.querySelectorAll('[data-modo-escucha]').forEach(function(b){
      var on = b.dataset.modoEscucha === estado.modo;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
    });
    sh.querySelectorAll('[data-min]').forEach(function(b){
      var on = +b.dataset.min === estado.minutos;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
    });
    sh.querySelectorAll('#sesFiltro [data-f]').forEach(function(b){
      var on = b.dataset.f === estado.filtro;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
    });
    sh.querySelector('#sesConservacion').textContent = sesionEscuchaDurable
      ? 'Tu selección se conserva al volver de una ficha o recargar esta pestaña. No reproduce audio.'
      : 'Tu selección se mantiene mientras la app siga abierta; el navegador no permite guardarla al recargar.';
    sh.querySelector('#sesProgreso').textContent = discos.length
      ? progreso.escuchados + ' de ' + progreso.total + ' escuchados hoy'
        + (progreso.escuchados === progreso.total ? ' · Sesión completada' : progreso.segundosPendientes
          ? ' · ' + (discos.some(function(d){ return !escuchadoHoy(d) && !duracionSesion(d).completa; }) ? 'Al menos ' : '') + tiempoSesion(progreso.segundosPendientes) + ' pendientes según las pistas' : '') : '';
    var aviso = discos.length ? resumenTiempoSesion(discos, estado.modo === 'tiempo' ? estado.minutos : 0) : '';
    if(estado.modo === 'tiempo'){
      var incompletos = candidatosSesion(estado.filtro).filter(function(d){ return !duracionSesion(d).completa; }).length;
      if(incompletos) aviso += (aviso ? ' · ' : '') + incompletos + ' discos del filtro sin duración completa; no se incluyen en nuevas selecciones por tiempo.';
    }
    sh.querySelector('#sesDuracion').textContent = aviso;
    var caja = sh.querySelector('#sesRes');
    caja.innerHTML = discos.length ? '<div class="explore-list">' + discos.map(function(d){
      return itemExplorarHtml({d:d, motivo:escuchadoHoy(d) ? 'Escuchado hoy · puedes volver a abrirlo' :
        d.formato + (duracionSegundos(d) ? ' · ' + (duracionSesion(d).completa ? '' : 'al menos ') + tiempoSesion(duracionSegundos(d)) : ' · duración sin datos')});
    }).join('') + '</div>' : '<div class="tl-empty">' + (!coleccion().length ? 'Tu colección está vacía.'
      : 'No hay discos en esta selección. Cambia el tiempo o el filtro, o pide otra selección.') + '</div>';
    var otra = sh.querySelector('#sesOtra');
    otra.textContent = estado.modo === 'uno' ? 'Otro disco' : 'Otra selección';
    otra.disabled = estado.modo === 'uno' ? !coleccion().some(function(d){ return d.id !== estado.uno; }) : !coleccion().length;
    caja.querySelectorAll('[data-explore-disco]').forEach(function(b){
      b.onclick = function(){
        guardarSesionEscucha(estado);
        sh.querySelector('[data-close]').click();
        openDetail(b.dataset.exploreDisco, null, sesionEscucha);
      };
    });
    caja.querySelectorAll('[data-explore-listen]').forEach(function(b){
      b.onclick = function(){
        if(readOnly) return;
        var id = b.dataset.exploreListen;
        marcarEscucha(id); paintCol(); pintar(false);
        var nuevo = Array.from(caja.querySelectorAll('[data-explore-listen]')).filter(function(x){ return x.dataset.exploreListen === id; })[0];
        if(nuevo){ nuevo.focus(); microFeedback(nuevo); }
      };
    });
    if(animar) microFeedback(caja, 'reveal');
  };
  sh.querySelectorAll('[data-modo-escucha]').forEach(function(b){
    b.onclick = function(){
      estado.modo = b.dataset.modoEscucha;
      if(estado.modo === 'tiempo' && !estado.generada) construir();
      if(estado.modo === 'uno' && !estado.unoGenerado) construir();
      pintar(true);
    };
  });
  sh.querySelectorAll('[data-min]').forEach(function(b){
    b.onclick = function(){ estado.minutos = +b.dataset.min; construir(); pintar(true); };
  });
  sh.querySelectorAll('#sesFiltro [data-f]').forEach(function(b){
    b.onclick = function(){ estado.filtro = b.dataset.f; construir(); pintar(true); };
  });
  sh.querySelector('#sesOtra').onclick = function(){ construir(); pintar(true); };
  sh.querySelector('#sesHifi').onclick = function(){var ds=discosSesionEscucha(estado,coleccion()),d=ds.find(function(x){return !escuchadoHoy(x);})||ds[0];if(d)pantallaHifiF15(d.id);else toast('No hay discos en esta sesión');};
  sh.querySelector('#sesTerminar').onclick = function(){
    terminarSesionEscucha(); sh.querySelector('[data-close]').click();
    toast(sesionEscuchaDurable ? 'Sesión terminada · tus escuchas se conservan' : 'Sesión terminada aquí; el navegador no pudo borrar la selección guardada');
  };
  pintar(false);
}

/* ============================================================
   ADN MUSICAL DE LA COLECCIÓN
   Síntesis de datos que ya se calculan en otras tarjetas de Estadísticas,
   reunidos en un único perfil. Nada de frases genéricas: solo porcentajes
   y cifras sacadas directamente de tu colección.
   ============================================================ */
function adnMusical(){
  var ds = coleccion();
  if(ds.length < 8){ toast('Hace falta algo más de colección para sacar un perfil', true); return; }
  var contar = function(campo){
    var m = {};
    ds.forEach(function(d){ var v = d[campo]; if(v) m[v] = (m[v] || 0) + 1; });
    return Object.keys(m).sort(function(a, b){ return m[b] - m[a]; }).map(function(k){ return {k:k, n:m[k]}; });
  };
  var decadas = {};
  ds.forEach(function(d){
    var y = parseInt(d['año']);
    if(y){ var dec = Math.floor(y / 10) * 10; decadas[dec] = (decadas[dec] || 0) + 1; }
  });
  var decOrden = Object.keys(decadas).sort(function(a, b){ return decadas[b] - decadas[a]; });
  var generos = contar('genero'), paises = contar('pais'), sellos = contar('sello');
  var porArtista = {};
  ds.forEach(function(d){ if(d.artista) porArtista[d.artista] = (porArtista[d.artista] || 0) + 1; });
  var artistasOrd = Object.keys(porArtista).sort(function(a, b){ return porArtista[b] - porArtista[a]; });
  var top10 = artistasOrd.slice(0, 10).reduce(function(a, k){ return a + porArtista[k]; }, 0);
  var vin = ds.filter(function(d){ return d.formato === 'Vinilo'; }).length;
  var anios = ds.map(function(d){ return parseInt(d['año']); }).filter(Boolean);
  var anioMedio = anios.length ? Math.round(anios.reduce(function(a, b){ return a + b; }, 0) / anios.length) : null;

  var linea = function(k, v, sub){
    return '<div class="adnfila"><div class="ak">' + esc(k) + '</div><div class="av">' + v + '</div>'
      + (sub ? '<div class="as">' + esc(sub) + '</div>' : '') + '</div>';
  };
  var body = '<div class="adngrid">'
    + (decOrden.length ? linea('Década dominante', decOrden[0] + 's',
        Math.round(decadas[decOrden[0]] / ds.length * 100) + '% de tu colección') : '')
    + (generos.length ? linea('Género principal', generos[0].k,
        Math.round(generos[0].n / ds.length * 100) + '% de tu colección') : '')
    + (paises.length ? linea('País más presente', nombrePais(paises[0].k) || paises[0].k,
        Math.round(paises[0].n / ds.length * 100) + '%') : '')
    + (sellos.length ? linea('Sello con más discos tuyos', sellos[0].k, sellos[0].n + ' discos') : '')
    + linea('Vinilo frente a CD', Math.round(vin / ds.length * 100) + '% / ' + Math.round((ds.length - vin) / ds.length * 100) + '%', '')
    + (anioMedio ? linea('Año medio de tu colección', anioMedio, '') : '')
    + linea('Artistas distintos', artistasOrd.length, 'para ' + ds.length + ' discos')
    + linea('Concentración', Math.round(top10 / ds.length * 100) + '%',
        'de tu colección son tus 10 artistas con más discos')
    + '</div>';
  sheet('El ADN de tu colección', body, null, true);
}

/* ============================================================
   TENDENCIA DE ESCUCHA
   El calendario ya existe; esto añade la evolución mes a mes, algo
   que el calendario no muestra: si escuchas más o menos que antes, y
   si el formato que más pones ha ido cambiando.
   ============================================================ */
function tendenciaEscucha(){
  var ds = coleccion();
  var porMes = {}, meses = [];
  var hoy = new Date();
  for(var i = 11; i >= 0; i--){
    var f = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1);
    var k = f.getFullYear() + '-' + String(f.getMonth() + 1).padStart(2, '0');
    meses.push(k);
    porMes[k] = {total: 0, vinilo: 0};
  }
  ds.forEach(function(d){
    (d.escuchasFechas || []).forEach(function(fecha){
      var k = String(fecha).slice(0, 7);
      if(porMes[k]){ porMes[k].total++; if(d.formato === 'Vinilo') porMes[k].vinilo++; }
    });
  });
  var totalEsc = meses.reduce(function(a, k){ return a + porMes[k].total; }, 0);
  if(!totalEsc){
    sheet('Tendencia de escucha', '<div class="tl-empty">Todavía no hay escuchas registradas en los últimos '
      + '12 meses. Marca alguna desde una ficha o deslizando una portada, y vuelve aquí más adelante.</div>');
    return;
  }
  var ultimos3 = meses.slice(-3).reduce(function(a, k){ return a + porMes[k].total; }, 0);
  var anteriores3 = meses.slice(-6, -3).reduce(function(a, k){ return a + porMes[k].total; }, 0);
  var cambio = anteriores3 ? Math.round((ultimos3 - anteriores3) / anteriores3 * 100) : null;
  var datosGrafico = meses.map(function(k){
    return {k: k.slice(5) + '/' + k.slice(2, 4), v: porMes[k].total};
  });
  var body = '<div class="warnb info">' + I.info + '<span>' + (cambio == null ? 'Con más meses de historial se podrá comparar la tendencia.'
      : cambio > 0 ? 'Has escuchado un ' + cambio + '% más en los últimos tres meses que en los tres anteriores.'
      : cambio < 0 ? 'Has escuchado un ' + Math.abs(cambio) + '% menos en los últimos tres meses que en los tres anteriores.'
      : 'Escuchas al mismo ritmo que hace tres meses.') + '</span></div>'
    + '<div class="chartwrap">' + columns(datosGrafico, 'var(--green)') + '</div>';

  /* artistas más escuchados en estos 12 meses */
  var desdeMs = new Date(hoy.getFullYear(), hoy.getMonth() - 11, 1).getTime();
  var porArtista = {};
  ds.forEach(function(d){
    (d.escuchasFechas || []).forEach(function(fecha){
      var t = new Date(String(fecha)).getTime();
      if(!isNaN(t) && t >= desdeMs) porArtista[d.artista] = (porArtista[d.artista] || 0) + 1;
    });
  });
  var topArtistas = Object.keys(porArtista).map(function(a){ return {a:a, n:porArtista[a]}; })
    .sort(function(x, y){ return y.n - x.n; }).slice(0, 5);
  if(topArtistas.length){
    body += '<div class="tl-hd" style="margin-top:18px"><h4>Artistas más escuchados<span class="n"> · últimos 12 meses</span></h4></div>'
      + '<div class="tl">' + topArtistas.map(function(x, i){
          return '<div class="trk"><span class="num">' + (i + 1) + '</span>'
            + '<span class="nm">' + esc(x.a) + '</span>'
            + '<span class="dur">' + x.n + (x.n === 1 ? ' escucha' : ' escuchas') + '</span></div>';
        }).join('') + '</div>';
  }

  /* discos con más tiempo sin escuchar (de los que ya se han escuchado alguna vez) */
  var yaEscuchados = ds.filter(function(d){ return d.ultimaEscucha; })
    .sort(function(a, b){ return String(a.ultimaEscucha).localeCompare(String(b.ultimaEscucha)); }).slice(0, 5);
  if(yaEscuchados.length){
    body += '<div class="tl-hd" style="margin-top:18px"><h4>Más tiempo sin escuchar</h4></div>'
      + '<div class="tl">' + yaEscuchados.map(function(d){
          return '<div class="trk"><span class="nm">' + esc(d.titulo) + ' · ' + esc(d.artista) + '</span>'
            + '<span class="dur">' + fechaBonita(d.ultimaEscucha) + '</span></div>';
        }).join('') + '</div>';
  }

  sheet('Tendencia de escucha', body, null, true);
}

function pantallaReparar(){
  var r = analizarReparacion();
  var total = r.artistas.length + r.sellos.length + (r.sellosVar || []).length + r.anios.length + r.enlaces.length
    + (r.urlsRotas || []).length + (r.fotosHttp || []).length + (r.idsCompartidos || []).length;
  if(!total){
    sheet('Reparar la base de datos',
      '<div class="warnb info">' + I.check + '<span>No he encontrado nada que reparar. '
      + 'Los nombres de artista son consistentes, los sellos están limpios y los años son razonables.</span></div>');
    return;
  }
  var bloque = function(titulo, items, render){
    if(!items.length) return '';
    return '<div class="tl-hd" style="margin-top:18px"><h4>' + titulo + '<span class="n"> · '
      + items.length + '</span></h4></div><div class="tl">' + items.map(render).join('') + '</div>';
  };
  var body = '<p style="font-size:14.5px;color:var(--txt2);line-height:1.5;margin:0 0 8px">'
    + 'He encontrado <b style="color:var(--txt)">' + total + ' cosas</b> que se pueden arreglar. '
    + 'Marca las que quieras aplicar.</p>'
    + ((r.idsCompartidos || []).length ? '<div class="warnb info">' + I.info + '<span>Cuando dos ediciones enlazadas '
        + '(mismo álbum, distinto formato) comparten identificador o código de barras, se vacía en una de las dos '
        + 'para que la próxima revisión le busque uno propio. No se toca nada más de la ficha.</span></div>' : '')
    + bloque('Mismo artista escrito de varias formas', r.artistas, function(x, i){
        return '<label class="trk"><input type="checkbox" class="rep" data-t="art" data-i="' + i + '" checked>'
          + '<span class="nm">' + esc(x.variantes.join('  ·  ')) + '</span>'
          + '<span class="dur">→ ' + esc(x.mejor) + '</span></label>';
      })
    + bloque('Variantes del mismo sello', r.sellosVar || [], function(x, i){
        return '<label class="trk"><input type="checkbox" class="rep" data-t="selv" data-i="' + i + '" checked>'
          + '<span class="nm">' + esc(x.variantes.join('  ·  ')) + '</span>'
          + '<span class="dur">→ ' + esc(x.mejor) + '</span></label>';
      })
    + bloque('Sellos con restos de Discogs', r.sellos, function(x, i){
        return '<label class="trk"><input type="checkbox" class="rep" data-t="sel" data-i="' + i + '" checked>'
          + '<span class="nm">' + esc(x.de) + '</span><span class="dur">→ ' + esc(x.a) + '</span></label>';
      })
    + bloque('Años imposibles', r.anios, function(x, i){
        return '<label class="trk"><input type="checkbox" class="rep" data-t="ani" data-i="' + i + '" checked>'
          + '<span class="nm">' + esc(x.d.titulo) + '</span><span class="dur">' + esc(x.valor) + ' → vacío</span></label>';
      })
    + bloque('Ediciones del mismo álbum sin enlazar', r.enlaces, function(x, i){
        return '<label class="trk"><input type="checkbox" class="rep" data-t="enl" data-i="' + i + '" checked>'
          + '<span class="nm">' + esc(x.a.titulo) + '</span>'
          + '<span class="dur">' + x.a.formato + ' + ' + x.b.formato + '</span></label>';
      })
    + bloque('Enlaces de Discogs con el dominio duplicado', r.urlsRotas || [], function(x, i){
        return '<label class="trk"><input type="checkbox" class="rep" data-t="url" data-i="' + i + '" checked>'
          + '<span class="nm">' + esc(x.titulo) + '<span style="color:var(--txt3)"> · ' + esc(x.artista) + '</span></span>'
          + '<span class="dur">se corrige sola</span></label>';
      })
    + bloque('Fotos del disco en http:// en vez de https://', r.fotosHttp || [], function(x, i){
        return '<label class="trk"><input type="checkbox" class="rep" data-t="foto" data-i="' + i + '" checked>'
          + '<span class="nm">' + esc(x.titulo) + '<span style="color:var(--txt3)"> · ' + esc(x.artista) + '</span></span>'
          + '<span class="dur">se corrige sola</span></label>';
      })
    + bloque('Ediciones distintas con el mismo identificador', r.idsCompartidos || [], function(x, i){
        return '<label class="trk"><input type="checkbox" class="rep" data-t="idc" data-i="' + i + '" checked>'
          + '<span class="nm">' + esc(x.a.titulo) + '<span style="color:var(--txt3)"> · ' + esc(x.a.artista)
          + ' · ' + x.a.formato + ' + ' + x.b.formato + '</span></span>'
          + '<span class="dur">vacía ' + (x.campo === 'mbid' ? 'el identificador' : 'el código de barras') + '</span></label>';
      });
  var s = sheet('Reparar la base de datos', body,
    '<button type="button" class="btn" data-px>Cerrar</button><button type="button" class="btn pri" id="repOk">Aplicar lo marcado</button>', true);
  s.querySelector('[data-px]').onclick = function(){ s.remove(); };
  s.querySelector('#repOk').onclick = function(){
    var n = 0;
    guardarDeshacer(DB.discos.slice(), 'reparar la base de datos');
    s.querySelectorAll('.rep:checked').forEach(function(c){
      var i = +c.dataset.i;
      if(c.dataset.t === 'art'){
        var x = r.artistas[i];
        DB.discos.forEach(function(d){
          if(x.variantes.indexOf(d.artista) >= 0 && d.artista !== x.mejor){ d.artista = x.mejor; n++; }
        });
      }else if(c.dataset.t === 'sel'){
        var y = r.sellos[i];
        DB.discos.forEach(function(d){ if(d.sello === y.de){ d.sello = y.a; n++; } });
      }else if(c.dataset.t === 'selv'){
        var z = r.sellosVar[i];
        DB.discos.forEach(function(d){
          if(z.variantes.indexOf(d.sello) >= 0 && d.sello !== z.mejor){ d.sello = z.mejor; n++; }
        });
      }else if(c.dataset.t === 'ani'){
        r.anios[i].d['año'] = ''; n++;
      }else if(c.dataset.t === 'enl'){
        enlazarEdiciones(r.enlaces[i].a, r.enlaces[i].b); n++;
      }else if(c.dataset.t === 'url'){
        var du = r.urlsRotas[i];
        du.discogs = du.discogs.replace('https://www.discogs.comhttps://www.discogs.com', 'https://www.discogs.com');
        n++;
      }else if(c.dataset.t === 'foto'){
        var df = r.fotosHttp[i];
        df.fotoDisco = aHttps(df.fotoDisco);
        n++;
      }else if(c.dataset.t === 'idc'){
        var xi = r.idsCompartidos[i];
        /* se conserva el de la primera ficha y se vacía el de la segunda, para que
           la próxima «Revisar y actualizar todo» le busque uno propio, sin tocar
           ninguna otra cosa de la ficha */
        xi.b[xi.campo] = '';
        xi.b.revisado = '';
        n++;
      }
    });
    persist();
    s.remove();
    toast(n + ' arreglos aplicados');
  };
}


/* ============================================================
   27. TRAER LA COLECCIÓN DESDE DISCOGS
   ============================================================ */
var K_DG = 'discoteca.discogs';
function estadoDG(){
  try{ return JSON.parse(localStorage.getItem(K_DG) || '{}'); }catch(e){ return {}; }
}
function guardarDG(o){
  try{ localStorage.setItem(K_DG, JSON.stringify(o)); }catch(e){}
}
function dgUsuario(){
  var e = estadoDG();
  return dgGet('oauth/identity').then(function(j){
    if(!j.username) throw new Error('sin usuario');
    e.user = j.username;
    guardarDG(e);
    return j.username;
  });
}
function dgColeccion(user, pagina){
  return dgGet('users/' + encodeURIComponent(user) + '/collection/folders/0/releases?per_page=100&page='
    + (pagina || 1) + '&sort=added&sort_order=desc');
}
/* Añade un disco ya enlazado con Discogs a tu colección de allí,
   sin bloquear el guardado: si falla, no pasa nada grave, solo no sube. */
function subirADiscogsColeccion(d){
  var m = String(d.discogs || '').match(/release\/(\d+)/);
  if(!m) return Promise.reject(new Error('sin edición de Discogs enlazada'));
  return dgUsuario().then(function(user){
    return fetch('https://api.discogs.com/users/' + encodeURIComponent(user)
        + '/collection/folders/1/releases/' + m[1] + '?token=' + encodeURIComponent(CFG.discogs),
      {method: 'POST'}).then(function(r){
        if(!r.ok) throw new Error('http' + r.status);
        return true;
      });
  });
}
/* Cuenta Discogs: caché efímera aislada por token, sin secretos persistidos.
   La consulta de Releases explícitos no necesita leer la cuenta completa. */
var cuentaDiscogsF15=null;
function leerCuentaDiscogsF15(forzar){
  if(typeof CFG==='undefined'||!CFG.discogs)return Promise.reject(Error('Conecta Discogs'));
  var token=CFG.discogs,anterior=cuentaDiscogsF15;
  if(anterior&&anterior.token===token&&(anterior.pendiente||!forzar&&Date.now()-anterior.time<300000))return anterior.promise;
  var entrada={token:token,time:0,pendiente:true};cuentaDiscogsF15=entrada;
  entrada.promise=Promise.resolve().then(async function(){
    function vigente(){if(CFG.discogs!==token||cuentaDiscogsF15!==entrada)throw Error('Cuenta Discogs cambiada');}
    vigente();var identidad=await dgGet('oauth/identity');vigente();
    if(!identidad||!identidad.username)throw Error('No se pudo identificar la cuenta Discogs');
    var todos=[],paginas=1;
    for(var n=1;n<=paginas;n++){
      vigente();var j=await dgGet('users/'+encodeURIComponent(identidad.username)+'/collection/folders/0/releases?per_page=100&page='+n+'&sort=added&sort_order=desc');vigente();
      if(!j||!Array.isArray(j.releases)||!j.pagination||!Number.isInteger(j.pagination.pages)||j.pagination.pages<0||j.pagination.pages>12)throw Error('Colección Discogs incompleta');
      paginas=Math.max(1,j.pagination.pages);todos=todos.concat(j.releases);
    }
    entrada.time=Date.now();entrada.pendiente=false;return {user:identidad.username,todos:todos};
  }).catch(function(e){if(cuentaDiscogsF15===entrada)cuentaDiscogsF15=null;throw e;});
  return entrada.promise;
}
function releasePreferidoCuentaF15(d,todos){
  var porId=new Map(),mismaObra=false;
  todos.forEach(function(r){
    var b=r.basic_information||{},id=String(r.id||'');
    if(!/^[1-9]\d*$/.test(id)||b.id&&String(b.id)!==id)return;
    var a=(b.artists||[]).map(function(x){return limpiaNombre(x.name);}).join(', ');
    if(!a||!b.title||Edition.text(a)!==Edition.text(d.artista)||Edition.text(b.title)!==Edition.text(d.titulo))return;
    mismaObra=true;
    var formatos=(b.formats||[]).map(function(f){return f.name;});
    if(d.formato==='CD'&&!formatos.includes('CD')||d.formato==='Vinilo'&&!formatos.includes('Vinyl')||formatos.includes('CD')&&formatos.includes('Vinyl'))return;
    var c=Edition.fromDiscogs(Object.assign({},b,{id:r.id}));
    porId.set(id,c);
  });
  var candidatos=Array.from(porId.values());
  if(candidatos.length===1)return Edition.release(candidatos[0]);
  if(candidatos.length>1){var res=Edition.resolve(d,candidatos);if(res.status==='clear')return Edition.release(res.candidate);}
  if(mismaObra)throw errorEdicion('Varias ediciones o soporte distinto en tu cuenta Discogs; selecciona el Release',['release']);
  return '';
}
async function traerDeDiscogs(silencioso){
  if(!hayDiscogs()){
    if(!silencioso) toast('Configura antes tu token de Discogs', true);
    return null;
  }
  var cuenta;
  try{cuenta=await leerCuentaDiscogsF15(true);}catch(e){if(!silencioso)toast('No se pudo leer toda tu colección de Discogs',true);return null;}
  var user=cuenta.user,todos=cuenta.todos;
  var plan=analizarColeccionDiscogsF15(todos,DB.discos);
  var e=estadoDG();e.ultimo=nowISO();e.total=todos.length;guardarDG(e);
  return Object.assign({user:user,todos:todos},plan);
}
/* La colección del usuario se compara por Release y número de ejemplares,
   no por artista/título. Las coincidencias de obra son solo avisos de revisión. */
function analizarColeccionDiscogsF15(todos,local){
  var disponibles=new Map(),instancias=new Set(),nuevos=[],dudosos=[],cumplidos=[],omitidos=0,invalidos=0,deseosUsados=new Set();
  local.filter(function(d){return d.lista!=='deseos'&&!Edition.contradiccionRelease(d);}).forEach(function(d){
    var id=Edition.release(d);if(id)disponibles.set(id,(disponibles.get(id)||0)+Math.max(1,Number(d.ejemplares)||1));
  });
  todos.forEach(function(r){
    var b=r.basic_information||{},id=String(r.id||''),inst=String(r.instance_id||'');
    var fmt=(b.formats||[]).map(function(f){return f.name;});
    if(!/^[1-9]\d*$/.test(id) || b.id&&String(b.id)!==id || !b.title || fmt.includes('CD')===fmt.includes('Vinyl')){invalidos++;return;}
    if(inst){var clave=id+'|'+inst;if(instancias.has(clave)){invalidos++;return;}instancias.add(clave);}
    if((disponibles.get(id)||0)>0){disponibles.set(id,disponibles.get(id)-1);omitidos++;return;}
    var art=(b.artists||[]).map(function(a){return limpiaNombre(a.name);}).join(', ');
    var mismos=local.filter(function(d){return Edition.release(d)===id || plain(d.artista)===plain(art)&&plain(d.titulo)===plain(b.title);});
    var deseosExactos=mismos.filter(function(d){return d.lista==='deseos' && d.wishScope==='release' && Edition.release(d)===id && !Edition.contradiccionRelease(d) && !deseosUsados.has(d.id) && d.formato===(fmt.includes('CD')?'CD':'Vinilo') && fmt.includes('CD')!==fmt.includes('Vinyl');});
    if(deseosExactos.length===1){deseosUsados.add(deseosExactos[0].id);cumplidos.push({r:r,d:deseosExactos[0]});}
    else if(mismos.length)dudosos.push({r:r,local:mismos});
    else nuevos.push(r);
  });
  return {nuevos:nuevos,dudosos:dudosos,cumplidos:cumplidos,omitidos:omitidos,invalidos:invalidos};
}
function dgADisco(r){
  var b = r.basic_information || {};
  var f = (b.formats || []).find(function(x){return x.name==='CD'||x.name==='Vinyl';}) || {};
  var esCD = f.name==='CD';
  var art = (b.artists || []).map(function(a){ return limpiaNombre(a.name); }).join(', ');
  var notas = {};
  (r.notes || []).forEach(function(n){ notas[n.field_id] = n.value; });
  return normDisc({
    id: uid(),
    artista: art, titulo: b.title || '',
    anioEdicion: String(b.year || '') === '0' ? '' : String(b.year || ''),
    formato: esCD ? 'CD' : 'Vinilo',
    formatoDetalle: [f.name, (f.descriptions || []).join(', ')].filter(Boolean).join(', '),
    sello: limpiaSello(((b.labels || [])[0] || {}).name || ''),
    numeroCatalogo: ((b.labels || [])[0] || {}).catno || '',
    portada: b.cover_image || b.thumb || '',
    discogs: 'https://www.discogs.com/release/' + r.id, discogsReleaseId:String(r.id),discogsMasterId:String(b.master_id||''),metadataSource:'discogs',editionStatus:'review',
    genero: clasificar(((b.genres || []).concat(b.styles || [])).join(' '), false, art),
    fechaAlta: r.date_added || nowISO()
  });
}
async function aplicarImportacionDiscogsF15(nuevos,cumplidos,esperado){
  if(readOnly||!escrituraSegura(true)||configuracionEnCurso||pullPromiseActual||pushPromiseActual||huellaEstadoLocal(DB)!==esperado)throw Error('La colección cambió; vuelve a consultar Discogs');
  if(!nuevos.length&&!cumplidos.length)return false;
  var conexion=destinoConfig(CFG)+'|'+CFG.token,fecha=nowISO(),siguiente=JSON.parse(JSON.stringify(DB));
  cumplidos.forEach(function(c){
    var d=siguiente.discos.find(function(x){return x.id===c.d.id;});
    if(!d||d.lista!=='deseos'||d.wishScope!=='release'||Edition.release(d)!==String(c.r.id)||Edition.contradiccionRelease(d))throw Error('Deseo cambiado');
    d.lista='coleccion';d.wishScope='';d.mod=fecha;d.modsBase=fecha;
  });
  nuevos.forEach(function(r){var d=dgADisco(r);d.mod=fecha;d.modsBase=fecha;d.modsCampos={};siguiente.discos.push(d);});
  siguiente.actualizado=fecha;validarCopia(siguiente);
  configuracionEnCurso=true;clearTimeout(saveTimer);saveTimer=null;
  try{
    await crearPuntoRecuperacion('Antes de importar colección Discogs');
    if(huellaEstadoLocal(DB)!==esperado||destinoConfig(CFG)+'|'+CFG.token!==conexion||readOnly)throw Error('La colección cambió; importación cancelada');
    await guardarLocalProtegido(esperado,siguiente);
    if(huellaEstadoLocal(DB)!==esperado){readOnly=true;remotoValidado='';document.body.classList.add('ro');marcar('err','Cambios simultáneos; exporta y recarga');throw Error('Cambios simultáneos');}
    DB=siguiente;revisionDatos++;indexarFirmas();aceptarColeccion(DB,origenColeccion);
    configuracionEnCurso=false;if(configurado()){marcar('pend');programarPush();}renderAll();return true;
  }finally{configuracionEnCurso=false;if(configurado()&&!readOnly&&syncState==='pend')programarPush();}
}
function pantallaDiscogs(){
  var s=sheet('Tu colección de Discogs','<div class="warnb info">'+I.info+'<span>Discogs es la fuente preferente del Release físico. Las coincidencias por título nunca sustituyen otra edición. Las fichas existentes y sus datos personales se conservan.</span></div><div id="dgBody"><div class="note busy">Consultando tu cuenta…</div></div>','<button type="button" class="btn" data-dx>Cerrar</button>',true);
  s.querySelector('[data-dx]').onclick = function(){s.remove();};
  traerDeDiscogs().then(function(r){
    if(!s.isConnected)return;
    var caja=s.querySelector('#dgBody');
    if(!r){caja.innerHTML='<div class="note err">No se pudo consultar la colección completa. No se ha modificado nada.</div>';return;}
    var esperado=huellaEstadoLocal(DB);
    var filas=r.nuevos.map(function(x){return {r:x,tipo:'nuevo'};}).concat(r.cumplidos.map(function(x){return {r:x.r,tipo:'deseo',d:x.d};}),r.dudosos.map(function(x){return {r:x.r,tipo:'revisar',local:x.local};}));
    caja.innerHTML='<div class="note">'+r.omitidos+' ejemplares ya presentes por Release · '+r.nuevos.length+' nuevos · '+r.cumplidos.length+' deseos exactos · '+r.dudosos.length+' posibles ediciones/ejemplares adicionales · '+r.invalidos+' no importables</div>'
      +'<div class="note">No se interpreta la fecha de alta de Discogs como fecha de compra. Las nuevas fichas usan el Release exacto; Completar consulta esa edición.</div>'
      +'<div id="dgFilas"></div><button type="button" class="btn" id="dgMas" '+(filas.length>40?'':'hidden')+'>Mostrar más</button>';
    var seleccion=new Set(filas.map(function(x,i){return x.tipo==='nuevo'?i:-1;}).filter(function(i){return i>=0;})),limite=40;
    function pinta(){
      caja.querySelector('#dgFilas').innerHTML=filas.slice(0,limite).map(function(x,i){
        var b=x.r.basic_information||{},id=String(x.r.id);
        return '<div class="fila"><label><input type="checkbox" data-dgi="'+i+'" '+(seleccion.has(i)?'checked':'')+(readOnly?' disabled':'')+'> '+esc(b.title)+' · Release '+esc(id)+'<small> '+esc((b.formats||[]).map(function(f){return f.name;}).join(', '))+' · '+(x.tipo==='deseo'?'Mover deseo exacto':x.tipo==='revisar'?'Añadir como ejemplar independiente':'Añadir')+'</small></label>'
          +(x.local?x.local.slice(0,5).map(function(d,k){return '<button type="button" class="btn xs" data-dgl="'+i+':'+k+'">Revisar ficha '+esc(d.formato)+' · '+esc(Edition.release(d)||'sin Release')+'</button>';}).join(''):'')
          +'</div>';
      }).join('');
      caja.querySelector('#dgMas').hidden=filas.length<=limite;
      caja.querySelectorAll('[data-dgi]').forEach(function(b){b.onchange = function(){if(b.checked)seleccion.add(+b.dataset.dgi);else seleccion.delete(+b.dataset.dgi);};});
      caja.querySelectorAll('[data-dgl]').forEach(function(b){b.onclick = function(){
        var x=b.dataset.dgl.split(':'),fila=filas[+x[0]],d=fila.local[+x[1]];
        if(readOnly){openDetail(d.id);return;}
        if(!confirm('Revisar la ficha local para vincularla al Release '+fila.r.id+' de tu cuenta de Discogs. Solo se guardará si lo confirmas en el formulario.'))return;
        openForm(d);var hojas=document.querySelectorAll('.scrim'),input=hojas[hojas.length-1].querySelector('#fU2');if(input){input.value='https://www.discogs.com/release/'+fila.r.id;input.dispatchEvent(new Event('input',{bubbles:true}));}
      };});
    }
    caja.querySelector('#dgMas').onclick = function(){limite+=40;pinta();};pinta();
    if(!filas.length)return;
    s.querySelector('.sheet-ft').innerHTML='<button type="button" class="btn" data-dx>Cerrar</button><button type="button" class="btn pri" id="dgAdd" '+(readOnly?'disabled':'')+'>Aplicar selección</button>';
    s.querySelector('[data-dx]').onclick = function(){s.remove();};
    var go=s.querySelector('#dgAdd');go.onclick = async function(){
      if(!seleccion.size){toast('Selecciona antes los ejemplares');return;}
      var elegidas=Array.from(seleccion).map(function(i){return filas[i];});
      go.disabled=true;
      try{await aplicarImportacionDiscogsF15(elegidas.filter(function(x){return x.tipo!=='deseo';}).map(function(x){return x.r;}),elegidas.filter(function(x){return x.tipo==='deseo';}),esperado);s.remove();toast('Selección de Discogs aplicada · checkpoint guardado');}
      catch(e){toast(e.message,true);go.disabled=false;}
    };
  }).catch(function(){if(s.isConnected)s.querySelector('#dgBody').textContent='No se pudo consultar Discogs.';});
}

/* ============================================================
   28. MODO TIENDA
   ============================================================ */
/* W7: lectura local → caché → Discogs. Nunca escribe la colección. */
var cacheTienda = new Map();
async function resolverTienda(entrada){
  var query=String(entrada||'').trim(), rid=Edition.release({discogs:query});
  var code=Edition.code(query), local=rid?DB.discos.filter(function(d){return Edition.release(d)===rid;}):DB.discos.filter(function(d){return Edition.code(d.codigoBarras)===code;});
  var complete=cargaColeccion==='loaded' && navigator.onLine!==false;
  if(rid && local.length)return {candidate:local[0],result:Edition.shop(local[0],DB.discos,complete),source:'local'};
  var cached=cacheTienda.get(query);
  if(rid && !cached){try{var known=JSON.parse(localStorage.getItem('discoteca.tienda.release.'+rid)||'null');if(known && Edition.release(known)===rid)return {candidate:known,result:Edition.shop(known,DB.discos,cargaColeccion==='loaded' && navigator.onLine!==false),source:'cache'};}catch(e){}}
  if(!cached){try{cached=JSON.parse(localStorage.getItem('discoteca.tienda.'+query)||'null');}catch(e){}}
  if(cached && Array.isArray(cached.candidates))return Object.assign({},cached,{source:'cache'});
  if(!hayDiscogs() || navigator.onLine===false)return {result:{state:'uncertain',discs:local},source:'local'};
  try{
    if(rid){var raw=await dgGet('releases/'+rid);if(!raw || String(raw.id)!==rid)throw new Error('Release inesperado');var candidate=Edition.fromDiscogs(raw);return {candidate:candidate,result:Edition.shop(candidate,DB.discos,cargaColeccion==='loaded' && navigator.onLine!==false),source:'discogs'};}
    var j=await dgGet('database/search?type=release&per_page=50&barcode='+encodeURIComponent(query));
    if(!j || !Array.isArray(j.results))throw new Error('Respuesta inesperada');
    var out={candidates:j.results.map(Edition.fromDiscogs),result:{state:'uncertain',discs:local},source:'discogs'};
    /* El barcode no certifica identidad, incluso con una sola coincidencia. */
    cacheTienda.set(query,out);
    out.candidates.forEach(function(candidate){try{localStorage.setItem('discoteca.tienda.release.'+Edition.release(candidate),JSON.stringify(candidate));}catch(e){}});
    try{localStorage.setItem('discoteca.tienda.'+query,JSON.stringify(out));}catch(e){}
    return out;
  }catch(e){return {result:{state:'uncertain',discs:local},error:'No se pudo comprobar la edición',source:'local'};}
}
function modoTienda(){
  if(document.querySelector('.tienda'))return;
  var t=document.createElement('div'),request=0,closed=false,stopScan=null;
  t.className='tienda';t.setAttribute('role','dialog');t.setAttribute('aria-modal','true');t.setAttribute('aria-label','Modo tienda');
  t.innerHTML='<div class="tnav"><button type="button" class="tclose" aria-label="Cerrar">'+I.x+'</button><div class="ttit">Modo tienda</div></div>'
    +'<div class="tbody"><button type="button" class="tscan" id="tScan">'+I.scan+'<span>Escanear un disco</span></button>'
    +'<div class="tman"><input id="tCod" type="text" aria-label="Código de barras o URL de Release Discogs" placeholder="Código o URL Discogs"><button type="button" class="btn pri" id="tOk">Buscar</button></div>'
    +'<p>Comprobar no modifica tu colección. Un código puede pertenecer a varias ediciones.</p><div id="tRes" role="status" aria-live="polite"></div></div>';
  document.body.appendChild(t);
  var previo=document.activeElement;
  function close(){closed=true;request++;if(stopScan)stopScan();document.removeEventListener('keydown',key);t.remove();if(previo && previo.focus)previo.focus();}
  function key(e){if(e.key==='Escape'){e.preventDefault();close();}if(e.key==='Tab'){var nodes=Array.from(t.querySelectorAll('button,input')).filter(function(n){return !n.disabled;});var i=nodes.indexOf(document.activeElement);if(e.shiftKey&&i<=0){e.preventDefault();nodes[nodes.length-1].focus();}else if(!e.shiftKey&&i===nodes.length-1){e.preventDefault();nodes[0].focus();}}}
  document.addEventListener('keydown',key);t.querySelector('.tclose').onclick = close;
  var labels={exact_release:'Tienes este Release',same_work:'Tienes esta obra; edición sin confirmar',different_edition:'Tienes otra edición de esta obra',wishlist:'Está en tus deseos',different:'Sin coincidencia en la colección cargada',uncertain:'Edición incierta: no se puede confirmar si lo tienes'};
  async function search(value){
    var turn=++request,caja=t.querySelector('#tRes');t.dataset.state='searching';caja.textContent='Comprobando…';
    var response=await resolverTienda(value);
    if(closed || turn!==request)return;
    t.dataset.state=response.result.state;
    caja.innerHTML='<div class="tcard"><h3>'+labels[response.result.state]+'</h3><p>'+esc(response.error||'')+'</p>'
      +response.result.discs.map(function(d){
        var rel=Edition.contradiccionRelease(d)?'':Edition.release(d),p=precioF15(d);
        return '<article class="f27-shop-match"><strong>'+esc(d.artista+' — '+d.titulo)+'</strong><small>'+esc([d.lista==='deseos'?'Lista de deseos':'Mi ejemplar',d.formato,d.anioEdicion,d.pais,d.numeroCatalogo,rel?'Release '+rel:'Edición no confirmada'].filter(Boolean).join(' · '))+'</small>'
          +(d.lista!=='deseos'?'<small>'+esc([d.estado?'Disco: '+d.estado:'',d.estadoFunda?'Funda: '+d.estadoFunda:'',d.ubicacion?'Ubicación: '+d.ubicacion:''].filter(Boolean).join(' · '))+'</small>':'')
          +(p?'<small>'+esc('Referencia Discogs: '+p.valor.toFixed(2)+' '+p.moneda+' · '+String(p.fecha).slice(0,10)+(p.caducado?' · antigua':'')+(p.tipo==='simple'?' · precio mínimo':' · referencia de mercado'))+'</small>':'')+'</article>';
      }).join('')+'</div>';
    (response.candidates||[]).forEach(function(candidate){
      var b=document.createElement('button');b.type='button';b.className='btn';b.textContent=[candidate.artista,candidate.titulo,candidate.pais,candidate.formato,candidate.numeroCatalogo,'Release '+Edition.release(candidate)].filter(Boolean).join(' · ');
      b.onclick = function(){search('https://www.discogs.com/release/'+Edition.release(candidate));};caja.appendChild(b);
    });
  }
  t.querySelector('#tOk').onclick = function(){var value=t.querySelector('#tCod').value.trim();if(value)search(value);};
  t.querySelector('#tCod').onkeydown = function(e){if(e.key==='Enter')t.querySelector('#tOk').click();};
  t.querySelector('#tScan').onclick = function(){request++;if(stopScan)stopScan();t.dataset.state='scanning';stopScan=escanear(function(code){if(!closed){t.querySelector('#tCod').value=code;search(code);}});};
  t.dataset.state='idle';t.querySelector('#tCod').focus();
}
