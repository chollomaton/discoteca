/* ============================================================
   29. MÁQUINA DEL TIEMPO
   ============================================================ */
function maquinaDelTiempo(){
  if(!configurado()){
    sheet('Máquina del tiempo',
      '<div class="warnb">' + I.warn + '<span>Necesita la sincronización con GitHub: el historial de tu '
      + 'repositorio es lo que permite viajar atrás.</span></div>');
    return;
  }
  var s = sheet('Máquina del tiempo',
    '<div class="warnb info">' + I.clock + '<span>Cada vez que se sincroniza, GitHub guarda una copia. '
    + 'Aquí puedes ver cómo era tu colección en cualquier momento del pasado.</span></div>'
    + '<div class="note busy" id="mtNota">Leyendo el historial…</div><div id="mtBody"></div>', null, true);
  /* GitHub solo da 100 commits por página: si hay más de 100 sincronizaciones
     históricas de datos.json, se piden páginas siguientes -con un tope
     defensivo- para no dejar fuera el historial más antiguo. */
  var urlBase = GH + encodeURIComponent(CFG.owner) + '/' + encodeURIComponent(CFG.repo)
    + '/commits?path=' + encodeURIComponent(CFG.path) + '&sha=' + encodeURIComponent(CFG.branch) + '&per_page=100';
  var TOPE_PAGINAS_COMMITS = 5; /* hasta 500 commits de historial */
  var pedirCommits = function(pagina, acumulado){
    return fetch(urlBase + '&page=' + pagina, {headers: ghHeaders()}).then(function(r){ return r.json(); }).then(function(lote){
      if(!Array.isArray(lote)) throw new Error('sin historial');
      acumulado = acumulado.concat(lote);
      if(lote.length === 100 && pagina < TOPE_PAGINAS_COMMITS) return pedirCommits(pagina + 1, acumulado);
      return acumulado;
    });
  };
  pedirCommits(1, []).then(function(commits){
    if(!Array.isArray(commits) || !commits.length) throw new Error('sin historial');
    s.querySelector('#mtNota').style.display = 'none';
    var puntos = commits.map(function(c){
      return {sha:c.sha, fecha:(c.commit && c.commit.committer && c.commit.committer.date) || '', msg:(c.commit && c.commit.message) || ''};
    }).filter(function(x){ return x.fecha; });
    var mtSliderTimer = null;
    var pintar = function(i){
      var p = puntos[i];
      s.querySelector('#mtBody').innerHTML =
        '<div class="mtnav"><div class="mtf">' + fdate(p.fecha) + '</div>'
        + '<input type="range" id="mtR" min="0" max="' + (puntos.length - 1) + '" value="' + i + '">'
        + '<div class="mts">' + (i === 0 ? 'ahora' : 'hace ' + Math.round((Date.now() - new Date(p.fecha).getTime()) / 86400000) + ' días') + '</div></div>'
        + '<div class="note busy" id="mtCarga">Cargando esa versión…</div><div id="mtCont"></div>';
      var sl = s.querySelector('#mtR');
      /* Mover el slider dispara dos peticiones a GitHub por cada versión: sin
         esperar a que el usuario suelte, arrastrarlo rápido lanzaría una a la
         vez por cada tick. Se espera a que se quede quieto un instante. */
      clearTimeout(mtSliderTimer);
      sl.oninput = function(){
        clearTimeout(mtSliderTimer);
        var i = +sl.value;
        mtSliderTimer = setTimeout(function(){ pintar(i); }, 350);
      };
      fetch(GH + encodeURIComponent(CFG.owner) + '/' + encodeURIComponent(CFG.repo)
        + '/contents/' + CFG.path.split('/').map(encodeURIComponent).join('/') + '?ref=' + p.sha,
        {headers: ghHeaders()})
        .then(function(r){ return r.json(); })
        .then(function(j){
          var doc = JSON.parse(b64dec(j.content));
          var viejos = doc.discos || [];
          var ahora = {};
          DB.discos.forEach(function(d){ ahora[d.id] = 1; });
          var idsViejos = {};
          viejos.forEach(function(d){ idsViejos[d.id] = 1; });
          var nuevos = DB.discos.filter(function(d){ return !idsViejos[d.id]; });
          var nv = viejos.filter(function(d){ return d.formato === 'Vinilo'; }).length;
          s.querySelector('#mtCarga').style.display = 'none';
          s.querySelector('#mtCont').innerHTML =
            '<div class="resumen" style="display:flex;margin-bottom:16px">'
            + '<div><div class="v">' + viejos.length + '</div><div class="k">discos</div></div>'
            + '<div class="rcol"><span class="v rvin">' + nv + '</div><div class="k">vinilos</div></div>'
            + '<div><div class="v rcd">' + (viejos.length - nv) + '</div><div class="k">CDs</div></div>'
            + '<div><div class="v">' + (nuevos.length ? '+' + nuevos.length : '—') + '</div><div class="k">desde entonces</div></div>'
            + '</div>'
            + (nuevos.length
              ? '<div class="tl-hd"><h4>Lo que ha entrado después</h4></div>'
                + '<div class="grid paisgrid">' + nuevos.slice(0, 18).map(function(d){ return tileHtml(d, null); }).join('') + '</div>'
              : '<div class="tl-empty">Tu colección no ha cambiado desde entonces</div>');
          enlazarTiles(s, null);
        })
        .catch(function(){
          var c = s.querySelector('#mtCarga');
          if(c){ c.className = 'note err'; c.textContent = 'No se pudo cargar esa versión.'; }
        });
    };
    pintar(Math.min(puntos.length - 1, 5));
  }).catch(function(){
    var n = s.querySelector('#mtNota');
    n.className = 'note err';
    n.textContent = 'No se pudo leer el historial del repositorio.';
  });
}

/* ============================================================
   30. LISTAS INTELIGENTES
   ============================================================ */
var K_LISTAS = 'discoteca.listas';
function listasGuardadas(){
  try{ return JSON.parse(localStorage.getItem(K_LISTAS) || '[]'); }catch(e){ return []; }
}
function guardarListas(l){
  try{ localStorage.setItem(K_LISTAS, JSON.stringify(l)); }catch(e){}
}
function filtrosActuales(){
  return {
    q: (document.getElementById('q') || {}).value || '',
    tipo: fType, genero: fGen, artista: fArt, etiqueta: fTag,
    decada: fDec, pais: fPais, sello: fSello, orden: sortBy, grupo: grupo, modo: modo
  };
}
function aplicarFiltros(f){
  var q = document.getElementById('q');
  if(q){ q.value = f.q || ''; document.getElementById('searchw').classList.toggle('lleno', !!f.q); }
  fType = f.tipo || 'all'; fGen = f.genero || ''; fArt = f.artista || ''; fTag = f.etiqueta || '';
  fDec = f.decada || ''; fPais = f.pais || ''; fSello = f.sello || '';
  sortBy = f.orden || 'artist'; grupo = f.grupo || 'none'; modo = f.modo || 'grid';
  document.querySelectorAll('#segType button').forEach(function(b){ b.className = b.dataset.f === fType ? 'on' : ''; });
  document.querySelectorAll('#segMode button').forEach(function(b){ b.className = b.dataset.m === modo ? 'on' : ''; });
  var sg = document.getElementById('selGroup'); if(sg) sg.value = grupo;
  var so = document.getElementById('sortBy'); if(so) so.value = sortBy;
  setView('col');
  paintCol();
}
function hayFiltros(){
  var f = filtrosActuales();
  return !!(f.q || (f.tipo && f.tipo !== 'all') || f.genero || f.artista || f.etiqueta || f.decada || f.pais || f.sello);
}
function guardarListaActual(){
  var f = filtrosActuales();
  var sug = [f.genero, f.tipo !== 'all' ? f.tipo : '', f.decada, f.artista, f.q].filter(Boolean).join(' ');
  var nombre = prompt('Nombre para esta lista:', sug || 'Mi lista');
  if(!nombre) return;
  var l = listasGuardadas();
  l.push({nombre:nombre, f:f, id:uid()});
  guardarListas(l);
  paintCol();
  toast('Lista «' + nombre + '» guardada');
}
function pintarListas(){
  var caja = document.getElementById('listasBar');
  if(!caja) return;
  var l = listasGuardadas();
  if(!l.length && !hayFiltros()){ caja.innerHTML = ''; return; }
  caja.innerHTML = l.map(function(x){
    return '<button type="button" class="lista-chip" data-lid="' + x.id + '">' + esc(x.nombre)
      + '<span class="quitar" data-del="' + x.id + '">' + I.x + '</span></button>';
  }).join('')
    + (hayFiltros() ? '<button type="button" class="lista-chip nueva" id="guardarLista">' + I.plus + 'Guardar esta vista</button>' : '');
  caja.querySelectorAll('[data-lid]').forEach(function(b){
    b.onclick = function(e){
      if(e.target.closest('[data-del]')) return;
      var x = listasGuardadas().filter(function(y){ return y.id === b.dataset.lid; })[0];
      if(x) aplicarFiltros(x.f);
    };
  });
  caja.querySelectorAll('[data-del]').forEach(function(b){
    b.onclick = function(e){
      e.stopPropagation();
      guardarListas(listasGuardadas().filter(function(y){ return y.id !== b.dataset.del; }));
      paintCol();
    };
  });
  var g = caja.querySelector('#guardarLista');
  if(g) g.onclick = guardarListaActual;
}

/* ============================================================
   31. HOY ME APETECE
   ============================================================ */
function sugerenciasDelDia(candidatos, seed){
  var ds = (candidatos || coleccion()).slice();
  if(!ds.length) return [];
  var hoy = hoyISO();
  var semilla = 0;
  for(var i = 0; i < hoy.length; i++) semilla = (semilla * 31 + hoy.charCodeAt(i)) % 99991;
  if(seed !== undefined) semilla = seed;
  var historial = [];
  try{ var h = JSON.parse(localStorage.getItem('discoteca.recomendaciones.v1') || '[]'); if(Array.isArray(h)) historial = h.filter(function(x){ return x && typeof x.dia === 'string' && typeof x.id === 'string' && x.dia < hoy; }).slice(-56); }catch(e){}
  var recientes = new Set(historial.map(function(x){ return x.id; }));
  var out = [], usados = {};
  function elegir(lista, sal){
    return rngShuffle(lista.filter(function(d){ return !usados[d.id]; }), semilla + sal).sort(function(a,b){
      function coste(d){ return (recientes.has(d.id) ? 1 : 0) + out.reduce(function(n,x){ return n + (x.d.artista === d.artista ? 4 : 0) + (d.genero && x.d.genero === d.genero ? 2 : 0); }, 0); }
      return coste(a) - coste(b);
    })[0];
  }
  var mete = function(d, motivo){
    if(!d || usados[d.id] || out.length >= 4) return;
    usados[d.id] = 1;
    out.push({d:d, motivo:motivo});
  };
  var meses = function(iso){
    return Math.max(1, Math.round((Date.now() - new Date(iso + 'T12:00:00').getTime()) / 2592000000));
  };
  var nunca = ds.filter(function(d){ return totalEscuchas(d) === 0; });
  if(nunca.length){
    var n0 = elegir(nunca, 0);
    if(n0) mete(n0, n0['año']
      ? 'de ' + n0['año'] + ', nunca lo has puesto'
      : 'nunca lo has puesto');
  }
  var joyas = ds.filter(function(d){
    return d.valoracion >= 4 && d.ultimaEscucha
      && (Date.now() - new Date(d.ultimaEscucha + 'T12:00:00').getTime()) > 120 * 86400000;
  });
  if(joyas.length){
    var j = elegir(joyas, 7);
    if(j) mete(j, j.valoracion + ' estrellas, no lo pones desde hace ' + meses(j.ultimaEscucha)
      + (meses(j.ultimaEscucha) === 1 ? ' mes' : ' meses'));
  }
  var ultimo = ds.filter(function(d){ return d.ultimaEscucha; })
    .sort(function(a, b){ return String(b.ultimaEscucha).localeCompare(String(a.ultimaEscucha)); })[0];
  if(ultimo){
    var parecidos = ds.filter(function(d){
      return d.id !== ultimo.id && totalEscuchas(d) === 0
        && (d.sello && d.sello === ultimo.sello || d.genero === ultimo.genero);
    });
    if(parecidos.length){
      var pp = elegir(parecidos, 13);
      if(pp) mete(pp, pp.sello && pp.sello === ultimo.sello
        ? 'de ' + pp.sello + ', como ' + ultimo.titulo
        : (pp.genero || 'parecido') + ', como lo último que pusiste');
    }
  }
  var viejos = ds.filter(function(d){ return parseInt(d['año']) && parseInt(d['año']) < 1990; });
  if(viejos.length){
    var v0 = elegir(viejos, 29);
    if(v0) mete(v0, 'de ' + v0['año'] + ', ' + (new Date().getFullYear() - parseInt(v0['año'])) + ' años ya'
      + (v0.ultimaEscucha ? ' · último ' + fdate(v0.ultimaEscucha).split(',')[0] : ''));
  }
  /* Si la tirada aleatoria coincide con un disco ya elegido, mete() no hace
     nada y el bucle no avanzaría nunca con la misma semilla: se limita el
     número de intentos para que termine siempre, pase lo que pase. */
  var intentos = 0;
  while(out.length < 4 && ds.length && intentos < 60){
    mete(elegir(ds, out.length * 17 + intentos), 'al azar, por probar');
    intentos++;
  }
  if(!candidatos && seed === undefined){
    try{ localStorage.setItem('discoteca.recomendaciones.v1', JSON.stringify(historial.concat(out.map(function(x){ return {id:x.d.id, dia:hoy}; })).slice(-56))); }catch(e){}
  }
  return out;
}

function diasDesdeEscucha(d){
  if(!d || !d.ultimaEscucha) return Infinity;
  var t = new Date(d.ultimaEscucha + 'T12:00:00').getTime();
  return isFinite(t) ? Math.max(0, Math.floor((Date.now() - t) / 86400000)) : Infinity;
}
function itemExplorarHtml(x){
  var d = x.d;
  return '<div class="explore-row"><button type="button" class="explore-album" data-explore-disco="' + esc(d.id) + '">'
    + '<span class="ea-art">' + coverHtml(d) + '</span>'
    + '<span class="ea-copy"><span class="ea-title">' + esc(d.titulo || 'Sin título') + '</span>'
    + '<span class="ea-artist">' + esc(d.artista || 'Artista desconocido') + '</span>'
    + '<span class="ea-reason">' + esc(x.motivo || '') + '</span></span>'
    + '<span class="ea-arrow">›</span></button>'
    + (readOnly ? '' : '<button type="button" class="explore-listen' + (escuchadoHoy(d) ? ' on' : '')
      + '" data-explore-listen="' + esc(d.id) + '" aria-pressed="' + escuchadoHoy(d)
      + '" aria-label="' + esc((escuchadoHoy(d) ? 'Quitar escucha de hoy: ' : 'Marcar escuchado hoy: ') + d.titulo)
      + '">' + (escuchadoHoy(d) ? I.check : I.playF) + '</button>') + '</div>';
}
function seleccionExplorar(modo, semilla, formato){
  var ds = coleccion().filter(function(d){ return !formato || d.formato === formato; });
  var out = [];
  var seed = semilla || (parseInt(hoyISO().replace(/-/g,''), 10) || 1);

  if(modo === 'hoy'){
    var primeras = sugerenciasDelDia(ds, seed);
    var ids = new Set(primeras.map(function(x){ return x.d.id; }));
    return primeras.concat(rngShuffle(ds, seed).filter(function(d){ return !ids.has(d.id); })
      .map(function(d){ return {d:d, motivo:'De tu colección · por descubrir'}; }));
  }

  if(modo === 'joyas'){
    out = ds.filter(function(d){ return +d.valoracion >= 4; })
      .sort(function(a,b){
        var da = diasDesdeEscucha(a), db = diasDesdeEscucha(b);
        if(da !== db) return db - da;
        return totalEscuchas(a) - totalEscuchas(b);
      }).map(function(d){
        var dias = diasDesdeEscucha(d);
        var motivo = !isFinite(dias)
          ? (+d.valoracion) + ' estrellas · aún no lo has marcado como escuchado'
          : (+d.valoracion) + ' estrellas · hace ' + dias + (dias === 1 ? ' día' : ' días');
        return {d:d, motivo:motivo};
      });
  }else if(modo === 'nunca'){
    out = ds.filter(function(d){ return totalEscuchas(d) === 0; })
      .sort(function(a,b){ return String(a.fechaAlta || '').localeCompare(String(b.fechaAlta || '')); })
      .map(function(d){
        return {d:d, motivo:d['año'] ? 'De ' + d['año'] + ' · todavía sin escucha' : 'Todavía sin escucha'};
      });
  }else if(modo === 'parecidos'){
    var ultimo = coleccion().filter(function(d){ return d.ultimaEscucha; })
      .sort(function(a,b){ return String(b.ultimaEscucha).localeCompare(String(a.ultimaEscucha)); })[0];
    if(!ultimo) return [];
    out = ds.filter(function(d){ return d.id !== ultimo.id; }).map(function(d){
      var puntos = 0, razones = [];
      if(ultimo.genero && d.genero === ultimo.genero){ puntos += 3; razones.push(d.genero); }
      if(ultimo.sello && d.sello === ultimo.sello){ puntos += 2; razones.push('mismo sello'); }
      if(ultimo.formato && d.formato === ultimo.formato) puntos += .25;
      puntos -= Math.min(2, totalEscuchas(d) * .08);
      return {d:d, puntos:puntos, razones:razones};
    }).filter(function(x){ return x.puntos > 0; })
      .sort(function(a,b){ return b.puntos - a.puntos || totalEscuchas(a.d) - totalEscuchas(b.d); })
      .map(function(x){
        return {d:x.d, motivo:(x.razones.length ? x.razones.join(' · ') : 'afinidad')
          + ' · relacionado con ' + ultimo.titulo};
      });
  }else if(modo === 'decadas'){
    var grupos = {};
    ds.forEach(function(d){
      var y = parseInt(d['año']);
      if(!y) return;
      var dec = Math.floor(y / 10) * 10;
      (grupos[dec] = grupos[dec] || []).push(d);
    });
    var decadas = Object.keys(grupos).sort(function(a,b){ return +b - +a; });
    decadas.forEach(function(dec, idx){ grupos[dec] = rngShuffle(grupos[dec], seed + idx * 37); });
    /* Una vuelta por décadas antes de repetir década: todas las fichas son accesibles. */
    for(var vuelta = 0; vuelta < ds.length; vuelta++){
      decadas.forEach(function(dec){
        var d = grupos[dec][vuelta];
        if(d) out.push({d:d, motivo:'Una parada en los ' + dec + ' · ' + d['año']});
      });
    }
  }
  return out;
}
/* Recorre candidatos sin repetir hasta agotar la tanda. No escribe en la colección. */
function tandaExplorar(candidatos, vistos, limite){
  var unicos = [], ids = new Set();
  candidatos.forEach(function(x){
    if(x.d && !ids.has(x.d.id)){ ids.add(x.d.id); unicos.push(x); }
  });
  var pendientes = unicos.filter(function(x){ return vistos.indexOf(x.d.id) < 0; });
  var reinicio = !pendientes.length && unicos.length > 0;
  if(reinicio) pendientes = unicos;
  var items = pendientes.slice(0, limite || 6);
  return {items:items, total:unicos.length, reinicio:reinicio,
    vistos:(reinicio ? [] : vistos).concat(items.map(function(x){ return x.d.id; })),
    restantes:Math.max(0, pendientes.length - items.length)};
}
function explorarColeccion(){
  var modos = [
    ['hoy','Para hoy'], ['joyas','Joyas olvidadas'], ['nunca','Sin escuchar'],
    ['parecidos','Parecido a lo último'], ['decadas','Viaje por décadas']
  ];
  var body = '<p class="explore-intro">Redescubre tus discos, a tu ritmo. Las propuestas se calculan en tu dispositivo.</p>'
    + '<div class="explore-modes" role="group" aria-label="Forma de explorar">' + modos.map(function(m){
      return '<button type="button" aria-pressed="' + (m[0] === 'hoy') + '" class="' + (m[0] === 'hoy' ? 'on' : '')
        + '" data-explore-mode="' + m[0] + '">' + m[1] + '</button>';
    }).join('') + '</div><div class="explore-formats" role="group" aria-label="Formato">'
    + [['','Todos'],['Vinilo','Vinilo'],['CD','CD']].map(function(f){
      return '<button type="button" class="btn sm' + (!f[0] ? ' on' : '') + '" data-explore-format="' + f[0]
        + '" aria-pressed="' + !f[0] + '">' + f[1] + '</button>';
    }).join('') + '</div><p id="exploreStatus" class="explore-status" role="status" aria-live="polite"></p>'
    + '<div id="exploreResults"></div><button type="button" class="btn sm" id="exploreOtra">' + I.refresh + 'Ver más</button>';
  var sh = sheet('Explorar la colección', body, null, true);
  var actual = 'hoy', formato = '', vistos = [], seed = parseInt(hoyISO().replace(/-/g,''),10) || 1;
  var mensajes = {
    hoy:'No hay discos de este formato en tu colección.',
    joyas:'Aquí aparecen los discos con cuatro o cinco estrellas que llevan más tiempo sin sonar.',
    nunca:'No quedan discos sin escuchar con este formato.',
    parecidos:'Necesitas una escucha previa y discos afines por género, sello o formato.',
    decadas:'Añade el año a las fichas para recorrer tu colección por décadas.'
  };
  var pintar = function(animar){
    var r = tandaExplorar(seleccionExplorar(actual, seed, formato), vistos, 6);
    vistos = r.vistos;
    var caja = sh.querySelector('#exploreResults');
    sh.querySelector('#exploreStatus').textContent = r.total
      ? (r.reinicio ? 'Volvemos al principio · ' : '') + r.items.length + ' de ' + r.total + ' propuestas · '
        + (r.restantes ? r.restantes + ' por descubrir' : 'Has visto todas las propuestas') : '';
    caja.innerHTML = r.items.length ? '<div class="explore-list">' + r.items.map(itemExplorarHtml).join('') + '</div>'
      : '<div class="tl-empty">' + mensajes[actual] + (formato ? ' Prueba también con Todos.' : '') + '</div>';
    var siguiente = sh.querySelector('#exploreOtra');
    siguiente.hidden = r.total <= 6;
    siguiente.textContent = r.restantes ? 'Ver más' : 'Volver al principio';
    caja.querySelectorAll('[data-explore-disco]').forEach(function(el){
      el.onclick = function(){ sh.querySelector('[data-close]').click(); openDetail(el.dataset.exploreDisco); };
    });
    caja.querySelectorAll('[data-explore-listen]').forEach(function(el){
      el.onclick = function(){
        if(readOnly) return;
        var d = coleccion().filter(function(d){ return d.id === el.dataset.exploreListen; })[0];
        if(!d) return;
        var puesto = marcarEscucha(d.id);
        el.classList.toggle('on', puesto);
        el.setAttribute('aria-pressed', String(puesto));
        el.setAttribute('aria-label', (puesto ? 'Quitar escucha de hoy: ' : 'Marcar escuchado hoy: ') + d.titulo);
        el.innerHTML = puesto ? I.check : I.playF;
        microFeedback(el);
        /* Se mantiene la fila para poder deshacer; la siguiente tanda recalcula candidatos. */
        paintCol();
      };
    });
    if(animar) microFeedback(caja, 'reveal');
  };
  sh.querySelectorAll('[data-explore-mode]').forEach(function(b){
    b.onclick = function(){
      actual = b.dataset.exploreMode; vistos = [];
      sh.querySelectorAll('[data-explore-mode]').forEach(function(x){
        x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b));
      });
      pintar(true);
    };
  });
  sh.querySelectorAll('[data-explore-format]').forEach(function(b){
    b.onclick = function(){
      formato = b.dataset.exploreFormat; vistos = [];
      sh.querySelectorAll('[data-explore-format]').forEach(function(x){
        x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b));
      });
      pintar(true);
    };
  });
  sh.querySelector('#exploreOtra').onclick = function(){ pintar(true); };
  pintar(false);
}

/* Recomendaciones voluntarias. Solo se recuerda la sugerencia solicitada. */
function recomendarLocal(discos, modo, azar){
  var list = discos.filter(function(d){return d.lista !== 'deseos';}).slice();
  if(modo === 'unheard')list=list.filter(function(d){return !totalEscuchas(d);});
  if(modo === 'old')list=list.filter(function(d){return totalEscuchas(d)>0 && diasDesdeEscucha(d)>=90;});
  if(modo === 'favorites')list=list.filter(function(d){return d.valoracion>=4 && diasDesdeEscucha(d)>=90;});
  if(!list.length)return null;
  if(modo === 'old' || modo === 'favorites')list.sort(function(a,b){return diasDesdeEscucha(b)-diasDesdeEscucha(a);});
  return list[modo==='random' ? Math.floor((azar == null ? Math.random() : azar)*list.length)%list.length : 0];
}
function registrarRecomendacion(id){
  try{var h=JSON.parse(localStorage.getItem('discoteca.sugerencias.elegidas')||'[]');
    localStorage.setItem('discoteca.sugerencias.elegidas',JSON.stringify(h.concat([{id:id,dia:hoyISO()}]).slice(-20)));
  }catch(e){}
}

function pintarSugerencias(){
  var caja = document.getElementById('sugerencias');
  if(!caja) return;
  if(localStorage.getItem('discoteca.sugerencias.optIn') !== 'true' || readOnly || document.getElementById('q').value || hayFiltros()){ caja.innerHTML = ''; return; }
  var sug = sugerenciasDelDia();
  if(sug.length < 3){ caja.innerHTML = ''; return; }
  caja.innerHTML = '<div class="sughd"><h4>' + I.bombilla + 'Hoy me apetece…</h4>'
    + '<button type="button" class="btn xs" id="sugOtro" data-tip="Otras tres">' + I.refresh + '</button></div>'
    + '<div class="sugs">' + sug.map(function(x){
        var hoy = escuchadoHoy(x.d);
        return '<div class="sug" data-id="' + x.d.id + '">'
          + '<div class="suga">' + coverHtml(x.d) + '</div>'
          + '<div class="sugi"><div class="sugt">' + esc(x.d.titulo) + '</div>'
          + '<div class="suga2">' + esc(x.d.artista) + '</div>'
          + '<div class="sugm">' + esc(x.motivo) + '</div></div>'
          + '<button type="button" class="sugplay' + (hoy ? ' on' : '') + '" data-oir="' + x.d.id
          + '" data-tip="' + (hoy ? 'Ya lo has puesto hoy' : 'Lo estoy escuchando') + '">'
          + (hoy ? I.check : I.playF) + '</button></div>';
      }).join('') + '</div>';
  caja.querySelectorAll('.sug').forEach(function(el){
    el.onclick = function(e){
      if(e.target.closest('[data-oir]')) return;
      openDetail(el.dataset.id, el.querySelector('.suga'));
    };
  });
  caja.querySelectorAll('[data-oir]').forEach(function(b){
    b.onclick = function(e){
      e.stopPropagation();
      var puesto = marcarEscucha(b.dataset.oir);
      b.className = 'sugplay' + (puesto ? ' on' : '');
      b.innerHTML = puesto ? I.check : I.playF;
      b.dataset.tip = puesto ? 'Ya lo has puesto hoy' : 'Lo estoy escuchando';
      refrescarContadores();
    };
  });
  caja.querySelector('#sugOtro').onclick = function(){
    var s2 = rngShuffle(coleccion().filter(function(d){ return d.portada; }), Date.now() % 9973).slice(0, 4);
    caja.querySelector('.sugs').innerHTML = s2.map(function(d){
      return '<div class="sug" data-id="' + d.id + '"><div class="suga">' + coverHtml(d) + '</div>'
        + '<div class="sugi"><div class="sugt">' + esc(d.titulo) + '</div>'
        + '<div class="suga2">' + esc(d.artista) + '</div>'
        + '<div class="sugm">otra opción</div></div></div>';
    }).join('');
    caja.querySelectorAll('.sug').forEach(function(el){
      el.onclick = function(){ openDetail(el.dataset.id, el.querySelector('.suga')); };
    });
  };
  montarAyudas(caja);
}

/* ============================================================
   32. TU FIRMA SONORA
   ============================================================ */
function firmaSonora(){
  var ds = coleccion();
  if(ds.length < 10) return '';
  var top = function(fn){
    var m = {};
    ds.forEach(function(d){ var k = fn(d); if(k) m[k] = (m[k] || 0) + 1; });
    var l = Object.keys(m).sort(function(a, b){ return m[b] - m[a]; });
    return l.length ? {k:l[0], v:m[l[0]], pct:Math.round(m[l[0]] / ds.length * 100)} : null;
  };
  var gen = top(function(d){ return d.genero; });
  var dec = top(function(d){ var y = parseInt(d['año']); return y ? Math.floor(y / 10) * 10 + 's' : ''; });
  var nv = ds.filter(function(d){ return d.formato === 'Vinilo'; }).length;
  var sop = nv > ds.length / 2 ? 'vinilo' : 'CD';
  var pais = top(function(d){ return d.pais; });
  if(!gen || !dec) return '';
  var añoDec = parseInt(dec.k);
  var nombreDec = añoDec >= 2000 ? dec.k.replace('s', '') : ('los ' + String(añoDec).slice(2) + (añoDec === 2000 ? '' : ''));
  if(añoDec < 2000) nombreDec = 'los ' + String(añoDec).slice(2);
  else nombreDec = 'los ' + añoDec;
  return '<div class="firma"><div class="fk">Tu firma sonora</div>'
    + '<div class="fv">' + esc(gen.k) + ' de <b>' + nombreDec + '</b>, en ' + sop + '</div>'
    + '<div class="fs">' + gen.pct + '% de tu colección es ' + esc(gen.k).toLowerCase()
    + ' · ' + dec.pct + '% son discos de ' + nombreDec
    + (pais && PAISES[pais.k] ? ' · la mayoría prensados en ' + nombrePais(pais.k) : '') + '</div>'
    + '<button type="button" class="btn xs" id="verAdn" style="margin-top:10px">Ver el perfil completo</button></div>';
}

/* ============================================================
   33. TARJETAS NUEVAS DE ESTADÍSTICAS
   ============================================================ */
/* La paleta de colores de tus portadas, ordenada por tono */
function tarjetaPaleta(){
  var con = coleccion().filter(function(d){ return d.color; });
  if(con.length < 12) return '';
  var tono = function(rgb){
    var p = String(rgb).split(',').map(Number);
    var r = p[0] / 255, g = p[1] / 255, b = p[2] / 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), dl = mx - mn, hh = 0;
    if(dl){
      if(mx === r) hh = ((g - b) / dl) % 6;
      else if(mx === g) hh = (b - r) / dl + 2;
      else hh = (r - g) / dl + 4;
    }
    hh = hh * 60;
    if(hh < 0) hh += 360;
    return {h: dl < 0.08 ? 400 + mx * 50 : hh, s: dl, l: (mx + mn) / 2};
  };
  var orden = con.slice().sort(function(a, b){
    var ta = tono(a.color), tb = tono(b.color);
    return (ta.h - tb.h) || (tb.l - ta.l);
  });
  return '<div class="card full"><h3>La paleta de tu colección</h3>'
    + '<div class="sub">Los ' + orden.length + ' colores dominantes de tus portadas, ordenados por tono</div>'
    + '<div class="paletagrid">' + orden.map(function(d){
        return '<i data-disco="' + d.id + '" style="background:rgb(' + colorSeguro(d.color) + ')" title="'
          + esc(d.titulo + ' · ' + d.artista) + '"></i>';
      }).join('') + '</div></div>';
}
/* Cuánto duraban los discos según la época */
function tarjetaDuraciones(){
  var por = {};
  coleccion().forEach(function(d){
    var y = parseInt(d['año']);
    if(!y || !d.tracklist.length) return;
    var seg = 0, n = 0;
    d.tracklist.forEach(function(t){
      var m = String(t.duracion || '').match(/^(\d+):(\d{2})$/);
      if(m){ seg += (+m[1]) * 60 + (+m[2]); n++; }
    });
    if(n < 4) return;
    var dec = Math.floor(y / 10) * 10;
    (por[dec] = por[dec] || []).push(seg / 60);
  });
  var claves = Object.keys(por).filter(function(k){ return por[k].length >= 3; }).sort();
  if(claves.length < 3) return '';
  var datos = claves.map(function(k){
    var l = por[k];
    return {k: String(k).slice(2) + 's', v: Math.round(l.reduce(function(a, b){ return a + b; }, 0) / l.length)};
  });
  var maxV = Math.max.apply(null, datos.map(function(x){ return x.v; }));
  var minV = Math.min.apply(null, datos.map(function(x){ return x.v; }));
  var quien = datos.filter(function(x){ return x.v === maxV; })[0];
  return '<div class="card full"><h3>Cuánto duraban los discos</h3>'
    + '<div class="sub">Duración media por década · el máximo son los ' + quien.k
    + ' con ' + maxV + ' minutos, ' + (maxV - minV) + ' más que la década más corta</div>'
    + '<div class="chartwrap">' + columns(datos, 'var(--teal)') + '</div></div>';
}
/* Cuántos artistas son de paso y cuántos coleccionas */
function tarjetaArtistas(){
  var m = {};
  coleccion().forEach(function(d){ if(d.artista) m[plain(d.artista)] = (m[plain(d.artista)] || 0) + 1; });
  var vals = Object.keys(m).map(function(k){ return m[k]; });
  if(vals.length < 10) return '';
  var uno = vals.filter(function(v){ return v === 1; }).length;
  var dos = vals.filter(function(v){ return v === 2; }).length;
  var tres = vals.filter(function(v){ return v >= 3 && v <= 4; }).length;
  var muchos = vals.filter(function(v){ return v >= 5; }).length;
  return '<div class="card"><h3>Cómo coleccionas</h3>'
    + '<div class="sub">' + Math.round(uno / vals.length * 100) + '% de tus artistas aparecen una sola vez</div>'
    + hbars([
        {k:'Un disco', v:uno}, {k:'Dos discos', v:dos},
        {k:'Tres o cuatro', v:tres}, {k:'Cinco o más', v:muchos}
      ].filter(function(x){ return x.v; }), function(i){
        return ['var(--txt3)', 'var(--teal)', 'var(--blue)', 'var(--purple)'][i];
      }) + '</div>';
}
/* Lo de casa y lo de fuera */
function tarjetaNacional(){
  var ds = coleccion().filter(function(d){ return d.genero; });
  if(ds.length < 12) return '';
  var nac = ds.filter(function(d){ return /nacional/i.test(d.genero); }).length;
  var inter = ds.filter(function(d){ return /internacional/i.test(d.genero); }).length;
  if(!nac || !inter) return '';
  var porDec = {};
  ds.forEach(function(d){
    var y = parseInt(d['año']);
    if(!y) return;
    var dec = Math.floor(y / 10) * 10;
    porDec[dec] = porDec[dec] || {n:0, i:0};
    if(/nacional/i.test(d.genero)) porDec[dec].n++;
    else if(/internacional/i.test(d.genero)) porDec[dec].i++;
  });
  var claves = Object.keys(porDec).sort().filter(function(k){ return porDec[k].n + porDec[k].i >= 4; });
  var barras = claves.map(function(k){
    var t = porDec[k].n + porDec[k].i;
    return '<div class="nacfila"><span class="nk">' + String(k).slice(2) + 's</span>'
      + '<span class="nb"><i style="width:' + (porDec[k].n / t * 100).toFixed(0) + '%"></i></span>'
      + '<span class="nv">' + Math.round(porDec[k].n / t * 100) + '%</span></div>';
  }).join('');
  return '<div class="card"><h3>De casa y de fuera</h3>'
    + '<div class="sub">' + Math.round(nac / (nac + inter) * 100) + '% de tu colección es música nacional</div>'
    + (barras ? '<div class="nacgrid">' + barras + '</div>' : '')
    + '</div>';
}

/* Huecos por sello y década, mirando solo tu propia colección: entre el año
   más antiguo y el más nuevo que tienes de cada sello, qué décadas están
   vacías. No compara con lo que tengan otros coleccionistas, solo con tu
   propia línea de tiempo. */
function huecosPorSello(){
  var ds = coleccion().filter(function(d){ return d.sello && parseInt(d['año']); });
  var por = {};
  ds.forEach(function(d){ (por[d.sello] = por[d.sello] || []).push(parseInt(d['año'])); });
  var out = [];
  Object.keys(por).forEach(function(sello){
    var años = por[sello];
    if(años.length < 3) return;
    var min = Math.min.apply(null, años), max = Math.max.apply(null, años);
    var decMin = Math.floor(min / 10) * 10, decMax = Math.floor(max / 10) * 10;
    if(decMax === decMin) return;
    var tienes = {};
    años.forEach(function(a){ tienes[Math.floor(a / 10) * 10] = true; });
    var huecos = [];
    for(var dd = decMin; dd <= decMax; dd += 10) if(!tienes[dd]) huecos.push(dd);
    if(huecos.length) out.push({sello:sello, n:años.length, desde:decMin, hasta:decMax, huecos:huecos});
  });
  return out.sort(function(a, b){ return b.huecos.length - a.huecos.length; });
}
function tarjetaHuecosSello(){
  var lista = huecosPorSello();
  if(!lista.length) return '';
  return '<div class="card"><h3>Huecos por sello</h3>'
    + '<div class="sub">Décadas sin discos entre lo más antiguo y lo más nuevo que tienes de cada sello</div>'
    + '<div class="tl">' + lista.slice(0, 8).map(function(x){
        return '<div class="trk"><span class="nm">' + esc(x.sello)
          + '<span style="color:var(--txt3)"> · ' + x.n + ' discos</span></span>'
          + '<span class="dur">' + x.huecos.map(function(h){ return String(h).slice(2) + 's'; }).join(', ') + '</span></div>';
      }).join('') + '</div></div>';
}



/* F15: colecciones calculadas a demanda, sin duplicar registros ni guardar cambios. */
function coleccionesInteligentes(){
  var ds=coleccion();
  var reglas=[['noesc','Pendientes de escucha',ds.filter(function(d){return !totalEscuchas(d);}).length],['fav','Favoritos',ds.filter(function(d){return d.valoracion>=4;}).length],['Vinilo','Vinilos',ds.filter(function(d){return d.formato==='Vinilo';}).length],['CD','CD',ds.filter(function(d){return d.formato==='CD';}).length],['verified','Edición verificada',ds.filter(function(d){return Edition.status(d).identity==='verified';}).length]];
  var s=sheet('Colecciones inteligentes','<div class="note">Vistas locales que se actualizan con tu colección. Puedes guardar cada vista desde la biblioteca.</div><div class="radarlist">'+reglas.map(function(r){return '<button type="button" class="radaritem" data-regla="'+r[0]+'"><span class="rt">'+esc(r[1])+'</span><span class="rv">'+r[2]+'</span></button>';}).join('')+'</div>');
  s.querySelectorAll('[data-regla]').forEach(function(b){b.onclick = function(){s.remove();aplicarFiltros({tipo:b.dataset.regla});};});
}
function fechaAdquisicionF15(d){
  var f=String(d.fechaCompra||'');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(f))return '';
  var v=new Date(f+'T00:00:00Z');
  return Number.isFinite(+v)&&v.toISOString().slice(0,10)===f&&f<=hoyISO()?f:'';
}
function cronologiaAdquisiciones(){
  var ds=coleccion(),filas=ds.map(function(d){return {d:d,fecha:fechaAdquisicionF15(d)};}).filter(function(x){return x.fecha;}).sort(function(a,b){return b.fecha.localeCompare(a.fecha)||a.d.titulo.localeCompare(b.d.titulo);});
  var limite=40;
  var s=sheet('Cronología de adquisiciones','<div class="note">'+filas.length+' con fecha de compra conocida · '+(ds.length-filas.length)+' sin fecha (no se confunde alta con compra)</div><div id="f15Crono"></div><button type="button" id="f15CronoMas" class="btn">Ver más</button>',null,true);
  function pinta(){
    s.querySelector('#f15Crono').innerHTML=filas.slice(0,limite).map(function(x,i){return '<button type="button" class="trk" data-crono="'+i+'"><span class="num">'+esc(x.fecha)+'</span><span class="nm">'+esc(x.d.titulo)+'<small>'+esc(x.d.artista)+' · '+esc(x.d.formato)+'</small></span></button>';}).join('')||'<div class="tl-empty">No hay fechas de compra registradas.</div>';
    s.querySelector('#f15CronoMas').hidden=filas.length<=limite;
    s.querySelectorAll('[data-crono]').forEach(function(b){b.onclick = function(){openDetail(filas[+b.dataset.crono].d.id);};});
  }
  s.querySelector('#f15CronoMas').onclick = function(){limite+=40;pinta();};pinta();
}
function gruposComparablesF15(ds){
  var grupos=new Map(),salida=[];
  ds.forEach(function(d){
    var clave=plain(d.artista)+'|'+plain(d.titulo);if(!plain(d.artista)||!plain(d.titulo))return;
    if(!grupos.has(clave))grupos.set(clave,[]);grupos.get(clave).push(d);
  });
  grupos.forEach(function(g){if(g.length>1)salida.push(g);});
  return salida.sort(function(a,b){return a[0].artista.localeCompare(b[0].artista)||a[0].titulo.localeCompare(b[0].titulo);});
}
function compararEdicionesF15(){
  var grupos=gruposComparablesF15(DB.discos);
  var s=sheet('Comparar ediciones','<div class="note">Comparación local de posibles obras coincidentes. Ninguna ficha se fusiona ni se modifica.</div><input id="f15CmpQ" type="search" aria-label="Buscar obra" placeholder="Artista o disco"><div id="f15CmpLista"></div>',null,true);
  function pinta(){
    var q=plain(s.querySelector('#f15CmpQ').value);
    var visibles=grupos.map(function(g,i){return {g:g,i:i};}).filter(function(x){return !q||plain(x.g[0].artista+' '+x.g[0].titulo).includes(q);});
    s.querySelector('#f15CmpLista').innerHTML=visibles.slice(0,60).map(function(x){return '<button type="button" class="trk" data-grupo="'+x.i+'"><span class="nm">'+esc(x.g[0].titulo)+'<small>'+esc(x.g[0].artista)+'</small></span><span class="dur">'+x.g.length+' fichas</span></button>';}).join('')||'<div class="tl-empty">No hay coincidencias locales.</div>';
    if(visibles.length>60)s.querySelector('#f15CmpLista').insertAdjacentHTML('beforeend','<div class="note">Mostrando 60; acota la búsqueda.</div>');
    s.querySelectorAll('[data-grupo]').forEach(function(b){b.onclick = function(){compararGrupoF15(grupos[+b.dataset.grupo]);};});
  }
  s.querySelector('#f15CmpQ').oninput = pinta;pinta();
}
function compararGrupoF15(g){
  var opts=g.slice(0,100).map(function(d,i){return '<option value="'+i+'">'+esc((d.lista==='deseos'?'Deseo · ':'')+d.formato+' · '+(Edition.release(d)||'sin Release')+' · '+(d.numeroCatalogo||'sin catálogo')+' · #'+(i+1))+'</option>';}).join('');
  var s=sheet('Ediciones · '+g[0].titulo,'<div class="group"><label for="f15CmpA">Ficha A</label><select id="f15CmpA">'+opts+'</select><label for="f15CmpB">Ficha B</label><select id="f15CmpB">'+opts+'</select></div><div id="f15CmpDetalle"></div>',null,true);
  var a=s.querySelector('#f15CmpA'),b=s.querySelector('#f15CmpB');b.value='1';
  function pinta(){
    var x=g[+a.value],y=g[+b.value],c=Edition.compare(x,y);
    var resumen=x===y?'Selecciona dos fichas':c.exact&&!c.conflicts.length?'Mismo Release · ejemplares independientes':Edition.distintas(x,y)?'Releases distintos': 'Identidad de edición incierta';
    var campos=[['Release',Edition.release(x),Edition.release(y)],['Soporte',x.formato,y.formato],['Descripción del formato',x.formatoDetalle,y.formatoDetalle],['Sello',x.sello,y.sello],['Master',x.discogsMasterId,y.discogsMasterId],['Catálogo',x.numeroCatalogo,y.numeroCatalogo],['País',x.pais,y.pais],['Año edición',x.anioEdicion,y.anioEdicion],['Código',x.codigoBarras,y.codigoBarras],['Pistas documentadas',(x.tracklist||[]).length,(y.tracklist||[]).length],['Estado',x.estado,y.estado],['Funda',x.estadoFunda,y.estadoFunda]];
    s.querySelector('#f15CmpDetalle').innerHTML='<div class="note">'+esc(resumen)+'</div>'+tablaComparacionF16(campos);
  }
  a.onchange = pinta;b.onchange = pinta;pinta();
}

/* Solo cifras con edición, fuente, moneda y fecha verificables. No convertir monedas. */
function precioF15(d){
  var t=d.tecnica||{},p=t.precio||{},id=Edition.release(d);
  var v=p.tipo==='suerte'?(p.media ?? p.bajo ?? p.alto):p.bajo;
  if(!id || d.lista==='deseos' && d.wishScope!=='release' || Edition.contradiccionRelease(d) || !['suerte','simple'].includes(p.tipo) || p.release!==id || p.fuente!=='Discogs' || !/^[A-Z]{3}$/.test(p.moneda||'') ||
    !Number.isFinite(v) || v<0 || !Number.isFinite(Date.parse(t.precioFecha)) || Date.parse(t.precioFecha)>Date.now())return null;
  return {d:d,valor:v,moneda:p.moneda,fecha:t.precioFecha,caducado:precioCaducado(d),tipo:p.tipo};
}
function preciosF15(ds){
  var grupos=new Map(),sin=0,caducados=0;
  ds.forEach(function(d){
    var p=precioF15(d);if(!p){sin++;return;}if(p.caducado){caducados++;return;}
    if(!grupos.has(p.moneda))grupos.set(p.moneda,{moneda:p.moneda,valor:0,filas:[]});
    var g=grupos.get(p.moneda);g.valor+=p.valor;g.filas.push(p);
  });
  return {grupos:Array.from(grupos.values()).sort(function(a,b){return a.moneda.localeCompare(b.moneda);}),sin:sin,caducados:caducados};
}

/* F15 W5 B: radar voluntario, limitado y sin geolocalización implícita. */
function artistasRadarF15(ds){
  var m=new Map();
  ds.forEach(function(d){
    if(!d.artista)return;
    var k=plain(d.artista);if(!k)return;
    var a=m.get(k)||{nombre:d.artista,n:0,ultimo:0};a.n++;
    var y=Number(d['año']);if(Number.isInteger(y)&&y>=1900&&y<=new Date().getFullYear())a.ultimo=Math.max(a.ultimo,y);m.set(k,a);
  });
  return Array.from(m.values()).sort(function(a,b){return b.n-a.n||a.nombre.localeCompare(b.nombre);});
}
function tmBuscarArtista(nombre,pais,signal){
  var u='https://app.ticketmaster.com/discovery/v2/events.json?apikey='+encodeURIComponent(CFG.ticketmaster)
    +'&keyword='+encodeURIComponent(nombre)+'&classificationName=music&size=10&sort=date,asc';
  if(/^[A-Z]{2}$/.test(pais||''))u+='&countryCode='+pais;
  return fetch(u,{signal:signal}).then(function(r){if(!r.ok)throw Error('Ticketmaster no disponible');return r.json();}).then(function(j){
    if(!j||!j.page||!Number.isInteger(j.page.totalElements))throw Error('Respuesta Ticketmaster incompleta');
    var eventos=(j._embedded&&j._embedded.events)||[];
    if(!Array.isArray(eventos)||(j.page.totalElements>0&&!eventos.length))throw Error('Respuesta Ticketmaster incompleta');
    return {parcial:j.page.totalElements>eventos.length,filas:eventos.filter(function(ev){
      return ((ev._embedded&&ev._embedded.attractions)||[]).some(function(a){return plain(a.name)===plain(nombre);});
    }).map(function(ev){
      var v=((ev._embedded&&ev._embedded.venues)||[])[0]||{};
      return {id:ev.id||'',artista:nombre,nombre:ev.name,fecha:ev.dates&&ev.dates.start&&ev.dates.start.localDate,ciudad:v.city&&v.city.name,sala:v.name,url:ev.url};
    })};
  });
}
function conciertosCerca(){
  if(!hayTicketmaster()){toast('Configura Ticketmaster en Ajustes',true);return;}
  var artistas=artistasRadarF15(coleccion()).slice(0,25),ctrl=null,turno=0;
  var s=sheet('Radar de conciertos','<div class="note">Consulta voluntaria de hasta 25 artistas de tu colección. No solicita ubicación ni guarda datos.</div>'
    +'<label for="f15RadarPais">País</label><select id="f15RadarPais"><option value="ES">España</option><option value="PT">Portugal</option><option value="FR">Francia</option><option value="">Cualquier país</option></select>'
    +'<div id="f15RadarRes" role="status"></div>','<button type="button" class="btn" id="f15RadarStop">Parar</button><button type="button" class="btn pri" id="f15RadarGo">Consultar Ticketmaster</button>',true,function(){turno++;if(ctrl)ctrl.abort();});
  var go=s.querySelector('#f15RadarGo'),caja=s.querySelector('#f15RadarRes');
  s.querySelector('#f15RadarStop').onclick = function(){turno++;if(ctrl)ctrl.abort();go.disabled=false;caja.textContent='Consulta detenida; no se ha modificado la colección.';};
  go.onclick = async function(){
    if(!artistas.length){caja.textContent='No hay artistas en la colección local.';return;}
    var t=++turno,pais=s.querySelector('#f15RadarPais').value;go.disabled=true;
    var filas=[],errores=0,parcial=0;
    for(var i=0;i<artistas.length;i++){
      if(t!==turno||!s.isConnected)return;
      caja.textContent='Consultando '+(i+1)+' de '+artistas.length+' artistas…';
      ctrl=new AbortController();var actual=ctrl,timer=setTimeout(function(){actual.abort();},10000);
      try{var r=await tmBuscarArtista(artistas[i].nombre,pais,actual.signal);filas=filas.concat(r.filas);if(r.parcial)parcial++;}catch(e){errores++;}finally{clearTimeout(timer);}
      if(t!==turno||!s.isConnected)return;
    }
    go.disabled=false;
    var vistos=new Set();filas=filas.filter(function(x){var k=x.id||[x.nombre,x.fecha,x.sala].join('|');if(vistos.has(k))return false;vistos.add(k);return true;});
    filas.sort(function(a,b){return String(a.fecha||'9999').localeCompare(String(b.fecha||'9999'));});
    caja.innerHTML='<div class="note">Ticketmaster · '+(artistas.length-errores)+' consultas respondidas · '+errores+' sin respuesta · '+parcial+' con resultados limitados. No cubre todos los conciertos.</div>'
      +(filas.length?filas.map(function(x){var url=urlSegura(x.url);return '<div class="trk"><span class="nm">'+esc(x.artista)+'<small>'+esc([x.nombre,x.sala,x.ciudad].filter(Boolean).join(' · '))+'</small></span><span class="dur">'+esc(x.fecha||'Fecha por confirmar')+'</span>'+(url?'<a class="btn xs" href="'+esc(url)+'" target="_blank" rel="noopener">Ver</a>':'')+'</div>';}).join(''):'<div class="tl-empty">No se han encontrado coincidencias en las respuestas recibidas.</div>');
  };
}
function buscarNovedades(){
  var artistas=artistasRadarF15(coleccion()).filter(function(a){return a.ultimo;}),turno=0;
  var s=sheet('Radar de novedades','<div class="note">Busca álbumes catalogados posteriores al año de tu último álbum registrado. Discogs preferente; no es una lista exhaustiva ni identifica una edición física.</div>'
    +'<label for="f15NovedadArtista">Artista</label><select id="f15NovedadArtista">'+artistas.map(function(a,i){return '<option value="'+i+'">'+esc(a.nombre)+'</option>';}).join('')+'</select><div id="f15NovedadRes" role="status"></div>',
    '<button type="button" class="btn pri" id="f15NovedadGo">Consultar</button>',true,function(){turno++;});
  var go=s.querySelector('#f15NovedadGo'),caja=s.querySelector('#f15NovedadRes');go.disabled=!artistas.length;
  go.onclick = async function(){
    var t=++turno,a=artistas[+s.querySelector('#f15NovedadArtista').value];if(!a)return;go.disabled=true;caja.textContent='Consultando catálogo…';
    try{
      var rows=await huecosArtista(a.nombre);if(t!==turno||!s.isConnected)return;
      var nuevos=rows.filter(function(r){return Number(r.año)>a.ultimo&&!r.tengo&&!r.posible&&!r.ignorado;}).sort(function(x,y){return Number(y.año)-Number(x.año);});
      caja.innerHTML='<div class="note">'+esc(rows[0]&&rows[0].fuente||(hayDiscogs()?'Discogs':'MusicBrainz'))+' · '+(rows.some(function(r){return r.offline;})?'copia sin conexión · ':'')+'Cobertura del catálogo: '+(rows.length&&rows.every(function(r){return r.cobertura==='catalogada';})?'consultada':'no acreditada completa')+' · después de '+a.ultimo+'</div>'
        +(nuevos.length?nuevos.slice(0,50).map(function(r){return '<div class="trk"><span class="nm">'+esc(r.titulo)+'<small>'+esc(r.tipo==='unknown'?'Tipo sin confirmar':r.tipo==='studio'?'Estudio':r.tipo==='live'?'Directo':'Recopilatorio')+'</small></span><span class="dur">'+esc(r.año)+'</span></div>';}).join(''):'<div class="tl-empty">Sin nuevas coincidencias confirmables en el catálogo consultado.</div>');
    }catch(e){if(t===turno&&s.isConnected)caja.textContent='No se pudo consultar el catálogo; novedades inciertas.';}
    finally{if(t===turno&&s.isConnected)go.disabled=false;}
  };
}

/* F15 W6: experiencias exclusivamente derivadas de la colección local. */
function paisMapaF15(valor){
  var c=Edition.normalize({pais:valor}).country.toUpperCase();
  if(c==='UK')c='GB';if(c==='EU')c='XE';
  return /^[A-Z]{2}$/.test(c)&&(Object.prototype.hasOwnProperty.call(PAISES,c)||Object.prototype.hasOwnProperty.call(MUNDO,c))?c:'?';
}
function datosMapaF15(ds,tipo,formato,decada){
  var grupos=new Map(),total=0,desconocidos=0;
  ds.forEach(function(d){
    if(d.lista==='deseos'||formato&&d.formato!==formato)return;
    var y=Number(d['año']);if(decada&&(!Number.isInteger(y)||y<decada||y>=decada+10))return;
    var p=paisMapaF15(tipo==='artista'?(d.paisArtista||natCache[plain(d.artista)]||''):d.pais);
    var n=tipo==='escuchas'?totalEscuchas(d):1;if(!n)return;
    if(!grupos.has(p))grupos.set(p,{k:p,v:0,discos:[]});
    var g=grupos.get(p);g.v+=n;g.discos.push(d);total+=n;if(p==='?')desconocidos+=n;
  });
  return {total:total,desconocidos:desconocidos,grupos:Array.from(grupos.values()).sort(function(a,b){return b.v-a.v||a.k.localeCompare(b.k);})};
}
function nombrePaisF15(k){return k==='?'?'Sin país identificado':nombrePais(k);}
function listaLocalF15(titulo,ds,detalle){
  var pagina=0,limite=40;
  var s=sheet(titulo,'<div class="note">'+esc(detalle||'Datos de tu colección local')+'</div><div class="f15-local-list" id="f15LocalLista"></div><div class="rowb"><button type="button" class="btn" id="f15LocalPrev">Anterior</button><span id="f15LocalCuenta" role="status"></span><button type="button" class="btn" id="f15LocalNext">Siguiente</button></div>',null,true);
  function pinta(){
    var visibles=ds.slice(pagina*limite,(pagina+1)*limite);
    s.querySelector('#f15LocalLista').innerHTML=visibles.map(function(d,i){return '<button type="button" class="trk" data-local="'+i+'"><span class="nm">'+esc(d.titulo)+'<small>'+esc([d.artista,d.formato,d['año']].filter(Boolean).join(' · '))+'</small></span></button>';}).join('')||'<div class="tl-empty">Sin resultados locales.</div>';
    s.querySelector('#f15LocalCuenta').textContent=ds.length?(pagina*limite+1)+'–'+Math.min((pagina+1)*limite,ds.length)+' de '+ds.length:'0 discos';
    s.querySelector('#f15LocalPrev').disabled=!pagina;s.querySelector('#f15LocalNext').disabled=(pagina+1)*limite>=ds.length;
    s.querySelectorAll('[data-local]').forEach(function(b){b.onclick = function(){openDetail(visibles[+b.dataset.local].id);};});
  }
  s.querySelector('#f15LocalPrev').onclick = function(){pagina--;pinta();};s.querySelector('#f15LocalNext').onclick = function(){pagina++;pinta();};pinta();return s;
}
function mapaMusicalF15(){
  var ds=coleccion(),decadas=Array.from(new Set(ds.map(function(d){var y=Number(d['año']);return y>=1900&&y<2100?Math.floor(y/10)*10:0;}).filter(Boolean))).sort(function(a,b){return a-b;});
  var s=sheet('Mapa de mi colección','<div class="f24-map-entry"><div><strong>Universo musical</strong><small>Explora las conexiones entre tus artistas.</small></div><button type="button" class="btn" id="f24OpenUniverse">Explorar</button></div><div class="f15-filters"><label>Datos<select id="f15MapaTipo"><option value="prensado">País de edición</option><option value="artista">País de artista registrado</option><option value="escuchas">Escuchas por país de edición</option></select></label><label>Soporte<select id="f15MapaFmt"><option value="">Todos</option><option>CD</option><option>Vinilo</option></select></label><label>Década del álbum<select id="f15MapaDec"><option value="0">Todas</option>'+decadas.map(function(y){return '<option value="'+y+'">'+y+'s</option>';}).join('')+'</select></label></div><div class="note" id="f15MapaNota" role="status"></div><div id="f15MapaGraf" aria-hidden="true"></div><div id="f15MapaLista" class="f15-local-list"></div>',null,true);
  function pinta(){
    var tipo=s.querySelector('#f15MapaTipo').value,r=datosMapaF15(ds,tipo,s.querySelector('#f15MapaFmt').value,+s.querySelector('#f15MapaDec').value);
    var unidad=tipo==='escuchas'?'escuchas registradas':'discos';
    s.querySelector('#f15MapaNota').textContent=r.total+' '+unidad+' · '+r.desconocidos+' sin país identificado. '+(tipo==='artista'?'País registrado o inferido previamente, no nacionalidad acreditada. ':'El país de edición no indica el origen del artista ni el lugar de escucha. ')+'Sin geolocalización ni consultas externas.';
    var pintables=r.grupos.filter(function(g){return g.k!=='?'&&MUNDO[g.k];});
    s.querySelector('#f15MapaGraf').innerHTML=pintables.length?mapaMundo(pintables,{color:'#0071e3',claro:'#cfe3f7'}):'';
    s.querySelector('#f15MapaLista').innerHTML=r.grupos.map(function(g,i){return '<button type="button" class="trk" data-grupo-f15="'+i+'"><span class="nm">'+esc(nombrePaisF15(g.k))+'</span><span class="dur">'+g.v+' '+unidad+'</span></button>';}).join('')||'<div class="tl-empty">No hay datos con estos filtros.</div>';
    function abre(g){if(g)listaLocalF15(nombrePaisF15(g.k),g.discos,g.v+' '+unidad+' · filtro local');}
    s.querySelectorAll('[data-grupo-f15]').forEach(function(b){b.onclick = function(){abre(r.grupos[+b.dataset.grupoF15]);};});
    s.querySelectorAll('#f15MapaGraf [data-pais]').forEach(function(b){b.onclick = function(){abre(r.grupos.find(function(g){return g.k===b.dataset.pais;}));};});
  }
  s.querySelector('#f24OpenUniverse').onclick = function(){s.querySelector('[data-close]').click();universoMusicalF24();};
  s.querySelectorAll('select').forEach(function(b){b.onchange = pinta;});pinta();
}
function creditosF15(d){
  var out=[],release=Edition.release(d);
  function incluir(obj,fuente,referencia,estado){
    if(!obj||typeof obj!=='object')return;
    Object.keys(obj).forEach(function(rol){
      if(typeof obj[rol]!=='string')return;
      obj[rol].split(/,\s+/).forEach(function(n){n=n.trim();if(n)out.push({rol:rol,n:n,fuente:fuente,referencia:referencia||'',estado:estado});});
    });
  }
  var t=d.tecnica||{},e=d.extra||{};
  if(!Edition.contradiccionRelease(d)&&(!t.releaseId||!release||String(t.releaseId)===release)){
    var exacto=!!(release&&String(t.releaseId)===release);
    incluir(t.creditos,'Discogs',exacto?release:'',exacto?'Release identificado':'Referencia anterior no acreditada');
    incluir(t.companias,'Discogs',exacto?release:'',exacto?'Release identificado':'Referencia anterior no acreditada');
  }
  if(!e.releaseId||d.mbid&&String(e.releaseId).toLowerCase()===String(d.mbid).toLowerCase()){
    var mb=!!(e.releaseId&&d.mbid);
    incluir(e.creditos,'MusicBrainz',mb?e.releaseId:'',mb?'Release MusicBrainz enlazado':'Referencia anterior no acreditada');
  }
  return out;
}
function coincidenciasCreditosF15(ds,rol,nombre){
  var r=Edition.text(rol),n=Edition.text(nombre);if(!r||!n)return [];
  return ds.filter(function(d){return d.lista!=='deseos';}).map(function(d){
    return {d:d,creditos:creditosF15(d).filter(function(c){return Edition.text(c.rol)===r&&Edition.text(c.n)===n;})};
  }).filter(function(x){return x.creditos.length;});
}
function explorarCreditosF15(){
  var grupos=new Map();
  coleccion().forEach(function(d){creditosF15(d).forEach(function(c){
    var k=Edition.text(c.rol)+'|'+Edition.text(c.n),g=grupos.get(k)||{rol:c.rol,n:c.n,ids:new Set()};g.ids.add(d.id);grupos.set(k,g);
  });});
  var todos=Array.from(grupos.values()).sort(function(a,b){return b.ids.size-a.ids.size||a.n.localeCompare(b.n);});
  var s=sheet('Créditos de mi colección','<div class="note">Coincidencias exactas de nombre y función en créditos registrados. No se presupone que dos personas homónimas sean la misma.</div><input id="f15CredQ" type="search" aria-label="Buscar crédito" placeholder="Productor, ingeniero, sello…"><div id="f15CredLista" class="f15-local-list"></div><button type="button" class="btn" id="f15CredMas">Ver más</button>',null,true);
  var max=40;
  function pinta(){
    var q=plain(s.querySelector('#f15CredQ').value),vis=todos.filter(function(g){return !q||plain(g.n+' '+g.rol).includes(q);});
    s.querySelector('#f15CredLista').innerHTML=vis.slice(0,max).map(function(g,i){return '<button type="button" class="trk" data-cred-f15="'+i+'"><span class="nm">'+esc(g.n)+'<small>'+esc(g.rol)+'</small></span><span class="dur">'+g.ids.size+'</span></button>';}).join('')||'<div class="tl-empty">Sin créditos registrados que coincidan.</div>';
    s.querySelector('#f15CredMas').hidden=vis.length<=max;s.querySelectorAll('[data-cred-f15]').forEach(function(b){b.onclick = function(){var g=vis[+b.dataset.credF15];verCredito(g.rol,g.n);};});
  }
  s.querySelector('#f15CredQ').oninput = function(){max=40;pinta();};s.querySelector('#f15CredMas').onclick = function(){max+=40;pinta();};pinta();
}
function arteSeguroF15(d,remota){
  var u=String(d.portada||'');return /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/i.test(u)?u:remota?urlArtePublico(u):'';
}
function portadaLocalF15(d,remota){
  var segura=arteSeguroF15(d,remota);
  return segura?'<img src="'+esc(segura)+'" alt="" width="360" height="360" decoding="async" referrerpolicy="no-referrer" data-img-error="hide">':('<div class="f15-art-placeholder">'+I.disc+'</div>');
}
function resumenMusicalF15(ds,incluirArtistas){
  var vin=0,cd=0,otros=0,art=new Map();
  ds.forEach(function(d){if(d.lista==='deseos')return;if(d.formato==='Vinilo')vin++;else if(d.formato==='CD')cd++;else otros++;
    if(incluirArtistas&&d.artista){var a=String(d.artista).trim().slice(0,100);if(a)art.set(a,(art.get(a)||0)+1);}
  });
  return {total:vin+cd+otros,vinilos:vin,cds:cd,otros:otros,artistas:Array.from(art.entries()).sort(function(a,b){return b[1]-a[1]||a[0].localeCompare(b[0]);}).slice(0,3).map(function(x){return {nombre:x[0],n:x[1]};})};
}
function revistaMusicalF15(){
  var ds=coleccion(),res=resumenMusicalF15(ds,false),nuevos=ds.filter(function(d){return fechaAdquisicionF15(d);}).sort(function(a,b){return fechaAdquisicionF15(b).localeCompare(fechaAdquisicionF15(a));}).slice(0,4);
  var sin=ds.filter(function(d){return !totalEscuchas(d);}).slice().sort(function(a,b){return String(a.titulo).localeCompare(String(b.titulo));}).slice(0,4);
  var favoritos=ds.filter(function(d){return d.valoracion>=4;}).sort(function(a,b){return b.valoracion-a.valoracion||totalEscuchas(b)-totalEscuchas(a);}).slice(0,4);
  var s=sheet('Revista de mi colección','<div class="f15-mag-hero"><span>Mi colección musical</span><strong>'+res.total+'</strong><span>Discos · '+res.vinilos+' vinilos · '+res.cds+' CD</span></div><label class="f15-inline-check"><input id="f15MagArte" type="checkbox"> Mostrar portadas públicas disponibles</label><div id="f15MagContenido"></div>',null,true);
  function pinta(){
    var remota=s.querySelector('#f15MagArte').checked;
    var secciones=[['Adquisiciones recientes',nuevos,function(d){return fechaAdquisicionF15(d);}],['Por descubrir',sin,function(){return 'Sin escucha registrada';}],['Favoritos',favoritos,function(d){return d.valoracion+'/5';}]];
    s.querySelector('#f15MagContenido').innerHTML=secciones.map(function(g){return '<section class="f15-mag-section"><h3>'+g[0]+'</h3><div class="f15-mag-grid">'+g[1].map(function(d){return '<button type="button" class="f15-mag-card" data-mag-id="'+esc(d.id)+'"><span class="f15-mag-art">'+portadaLocalF15(d,remota)+'</span><b>'+esc(d.titulo)+'</b><small>'+esc(d.artista)+'</small><small>'+esc(g[2](d))+'</small></button>';}).join('')+'</div>'+(g[1].length?'':'<div class="tl-empty">No hay datos registrados todavía.</div>')+'</section>';}).join('');
    s.querySelectorAll('[data-mag-id]').forEach(function(b){b.onclick = function(){openDetail(b.dataset.magId);};});
  }
  s.querySelector('#f15MagArte').onchange = pinta;pinta();
}
function dibujarPostalF15(canvas,data){
  var c=canvas.getContext('2d');canvas.width=1080;canvas.height=1350;
  c.fillStyle='#101926';c.fillRect(0,0,1080,1350);
  c.fillStyle='#203147';c.beginPath();c.arc(1030,135,310,0,Math.PI*2);c.fill();
  c.strokeStyle='#5e819d';c.lineWidth=2;for(var r=35;r<280;r+=25){c.beginPath();c.arc(1030,135,r,0,Math.PI*2);c.stroke();}
  c.fillStyle='#d9e8ef';c.font='600 40px system-ui';c.fillText('MI COLECCIÓN',88,115);
  c.fillStyle='#ffffff';c.font='700 190px system-ui';c.fillText(String(data.total),75,370);
  c.font='600 50px system-ui';c.fillText('discos',88,440);
  c.fillStyle='#a9c8d7';c.font='500 38px system-ui';c.fillText(data.vinilos+' vinilos · '+data.cds+' CD'+(data.otros?' · '+data.otros+' otros':''),88,520,904);
  var ancho=904,base=88;
  c.fillStyle='#394a5d';c.fillRect(base,564,ancho,38);
  if(data.total){c.fillStyle='#a4cbd7';c.fillRect(base,564,ancho*data.vinilos/data.total,38);c.fillStyle='#dea96b';c.fillRect(base+ancho*data.vinilos/data.total,564,ancho*data.cds/data.total,38);}
  if(data.artistas.length){
    c.fillStyle='#d9e8ef';c.font='600 34px system-ui';c.fillText('Artistas más presentes',88,720);
    data.artistas.forEach(function(a,i){
      c.fillStyle='#ffffff';c.font='600 40px system-ui';
      var n=a.nombre;while(n.length>1&&c.measureText(n).width>720)n=n.slice(0,-1);if(n!==a.nombre)n=n.slice(0,-1)+'…';
      c.fillText(n,88,805+i*100);c.fillStyle='#a9c8d7';c.textAlign='right';c.fillText(String(a.n),992,805+i*100);c.textAlign='left';
    });
  }
  c.fillStyle='#a9c8d7';c.font='500 30px system-ui';c.fillText('Discoteca · colección personal',88,1250);
}
function postalColeccionF15(){
  var s=sheet('Postal de mi colección','<div class="note">PNG generado localmente. Por defecto solo incluye cantidades por soporte; opcionalmente los tres artistas más presentes. Nunca incorpora notas, credenciales, URLs, precios o historial.</div><label class="f15-inline-check"><input type="checkbox" id="f15PostalArtistas"> Incluir artistas más presentes</label><canvas id="f15Postal" class="f15-postal" role="img" aria-label="Vista previa de postal con cantidades de discos"></canvas>','<button type="button" class="btn pri" id="f15PostalExport">Descargar PNG</button>',true);
  var canvas=s.querySelector('#f15Postal'),check=s.querySelector('#f15PostalArtistas');
  function pinta(){var data=resumenMusicalF15(coleccion(),check.checked);dibujarPostalF15(canvas,data);canvas.setAttribute('aria-label',data.total+' discos, '+data.vinilos+' vinilos, '+data.cds+' CD'+(data.artistas.length?' y '+data.artistas.length+(data.artistas.length===1?' artista':' artistas'):''));}
  check.onchange = pinta;pinta();
  var b=s.querySelector('#f15PostalExport');b.onclick = function(){b.disabled=true;canvas.toBlob(function(blob){b.disabled=false;if(blob)download('discoteca-mi-coleccion.png',blob,'image/png');else toast('No se pudo generar la imagen',true);},'image/png');};
}
function seleccionarHifiF15(){
  var ds=coleccion().slice().sort(function(a,b){return a.artista.localeCompare(b.artista)||a.titulo.localeCompare(b.titulo);}),pagina=0;
  var s=sheet('Escucha Hi-Fi','<div class="f22-hifi-entry"><div><strong>Escucha conectada</strong><small>Eversolo Play CD · conexión local opcional</small></div><button type="button" class="btn" id="f22HifiConnect">Eversolo</button></div><div class="note">Selecciona un disco físico. La pantalla acompaña tu escucha, no reproduce ni controla el equipo.</div><input id="f15HifiBuscar" type="search" aria-label="Buscar disco para escuchar" placeholder="Artista o disco"><div id="f15HifiLista" class="f15-local-list"></div><div class="rowb"><button class="btn" type="button" id="f15HifiPrev">Anterior</button><span id="f15HifiCuenta"></span><button class="btn" type="button" id="f15HifiNext">Siguiente</button></div>',null,true);
  function pinta(){
    var q=plain(s.querySelector('#f15HifiBuscar').value),filas=ds.filter(function(d){return !q||plain(d.artista+' '+d.titulo).includes(q);}),vis=filas.slice(pagina*40,(pagina+1)*40);
    s.querySelector('#f15HifiLista').innerHTML=vis.map(function(d,i){return '<button type="button" class="trk" data-hifi="'+i+'"><span class="nm">'+esc(d.titulo)+'<small>'+esc(d.artista+' · '+d.formato)+'</small></span></button>';}).join('')||'<div class="tl-empty">No hay discos con esta búsqueda.</div>';
    s.querySelector('#f15HifiCuenta').textContent=filas.length?(pagina*40+1)+'–'+Math.min((pagina+1)*40,filas.length)+' de '+filas.length:'0 discos';s.querySelector('#f15HifiPrev').disabled=!pagina;s.querySelector('#f15HifiNext').disabled=(pagina+1)*40>=filas.length;
    s.querySelectorAll('[data-hifi]').forEach(function(b){b.onclick = function(){pantallaHifiF15(vis[+b.dataset.hifi].id);};});
  }
  s.querySelector('#f22HifiConnect').onclick = eversoloF22;
  s.querySelector('#f15HifiBuscar').oninput = function(){pagina=0;pinta();};s.querySelector('#f15HifiPrev').onclick = function(){pagina--;pinta();};s.querySelector('#f15HifiNext').onclick = function(){pagina++;pinta();};pinta();
}
function pantallaHifiF15(id){
  var d=coleccion().find(function(x){return x.id===id;});if(!d)return;
  var pistas=d.tracklist||[],actual=0;
  var s=sheet('Escucha Hi-Fi · '+d.titulo,'<div class="f15-hifi"><div class="f15-hifi-cover">'+portadaLocalF15(d,true)+'</div><div class="f15-hifi-info"><h3>'+esc(d.titulo)+'</h3><p>'+esc(d.artista)+'</p><div class="tag">'+esc(d.formato+(d.anioEdicion?' · edición '+d.anioEdicion:''))+'</div><button type="button" id="f16HifiArte" class="btn sm">Carátula original</button><div class="f15-hifi-current" id="f15HifiActual" role="status"></div><div class="rowb"><button type="button" class="btn" id="f15HifiPistaAnterior">Pista anterior</button><button type="button" class="btn" id="f15HifiPistaSiguiente">Siguiente pista</button></div><div class="note">Pista seleccionada manualmente. No reproduce audio ni detecta lo que está sonando.</div></div></div><div id="f15HifiPistas" class="f15-local-list"></div>',
    '<button type="button" class="btn" id="f16Exposicion" aria-pressed="false">Exposición</button><button type="button" class="btn" id="f15HifiExpandir" aria-pressed="false">Ampliar pantalla</button><button type="button" class="btn pri" id="f15HifiEscuchado">Registrar escucha de hoy</button>',true);
  var sh=s.querySelector('.sheet'),b=s.querySelector('#f15HifiEscuchado');
  var tono=colorAmbienteLocal(d);if(tono)sh.style.setProperty('--f16-ambient',tono);
  s.querySelector('#f16HifiArte').onclick = function(){portadaF16(d);};
  s.querySelector('#f16Exposicion').onclick = function(){var on=sh.classList.toggle('f16-exhibition');s.classList.toggle('f16-exhibition-scrim',on);this.textContent=on?'Salir de exposición':'Exposición';this.setAttribute('aria-pressed',String(on));};
  function pinta(){
    var p=pistas[actual],inicio=Math.floor(actual/40)*40;
    s.querySelector('#f15HifiActual').textContent=p?[(actual+1)+' / '+pistas.length,p.pos,p.titulo,p.duracion].filter(Boolean).join(' · '):'Sin pistas registradas';
    s.querySelector('#f15HifiPistaAnterior').disabled=!actual;s.querySelector('#f15HifiPistaSiguiente').disabled=!p||actual+1>=pistas.length;
    s.querySelector('#f15HifiPistas').innerHTML=pistas.slice(inicio,inicio+40).map(function(p,i){return '<button class="trk" type="button" aria-pressed="'+(actual===inicio+i)+'" data-pista-f15="'+(inicio+i)+'"><span class="num">'+esc(p.pos||String(inicio+i+1))+'</span><span class="nm">'+esc(p.titulo)+'</span><span class="dur">'+esc(p.duracion||'—')+'</span></button>';}).join('');
    s.querySelectorAll('[data-pista-f15]').forEach(function(el){el.onclick = function(){actual=+el.dataset.pistaF15;pinta();};});
    b.disabled=readOnly||!escrituraSegura(false)||DB.discos.indexOf(d)<0||d.lista==='deseos'||escuchadoHoy(d);b.textContent=escuchadoHoy(d)?'Escuchado hoy':'Registrar escucha de hoy';
  }
  s.querySelector('#f15HifiPistaAnterior').onclick = function(){if(actual>0){actual--;pinta();}};s.querySelector('#f15HifiPistaSiguiente').onclick = function(){if(actual+1<pistas.length){actual++;pinta();}};
  s.querySelector('#f15HifiExpandir').onclick = function(){var on=sh.classList.toggle('f15-hifi-expandida');this.textContent=on?'Reducir pantalla':'Ampliar pantalla';this.setAttribute('aria-pressed',String(on));};
  b.onclick = function(){if(!b.disabled&&DB.discos.indexOf(d)>=0&&!readOnly&&escrituraSegura(false)&&!escuchadoHoy(d)){marcarEscucha(d.id);paintCol();pinta();}};pinta();
}

// W7: controles de carga y navegación. Sin modificar colección o credenciales.
function pintarCargaF15(base){
  var desconocida=!DB.discos.length&&cargaColeccion!=='empty_confirmed';
  document.getElementById('v-col').classList.toggle('f15-sin-coleccion',desconocida);
  if(readOnly&&selMulti){selMulti=false;seleccion=Object.create(null);document.body.classList.remove('modosel');document.getElementById('btnSel').setAttribute('aria-pressed','false');pintarBarraSel();}
  if(!desconocida){document.getElementById('board').removeAttribute('aria-busy');return false;}
  pararCargaIncremental();pintarAZ([]);paintBanner();
  ['musicHome','kpis','resumen','sugerencias'].forEach(function(id){var el=document.getElementById(id);if(el)el.replaceChildren();});
  var board=document.getElementById('board'),cargando=cargaColeccion==='loading';
  board.setAttribute('aria-busy',String(cargando));
  var mensaje=cargando?'Cargando colección…':!configurado()?'Conecta GitHub para cargar tu colección':'No se ha podido cargar tu colección';
  board.innerHTML='<div class="blank"><h3>'+mensaje+'</h3><p>'+(cargando?'Comprobando la última copia disponible.':'No se ha reemplazado tu colección.')+'</p>'+(cargando?'<div class="f15-skeleton" aria-hidden="true"><i></i><i></i><i></i></div>':!configurado()?'<button type="button" class="btn pri" id="f15Conectar">'+I.key+'Conectar GitHub</button>':'')+'</div>';
  var b=board.querySelector('#f15Conectar');if(b)b.onclick = pantallaSync;
  return true;
}
function animarVistaF15(el){
  if(el)microFeedback(el,'reveal');
}
function enlazarFichaF15(t,d){
  // La acción principal es independiente de los botones de escucha y completar.
  var k=t.querySelector('.meta,.c1')||t;
  if(!d)return;
  k.dataset.f15Open='1';k.tabIndex=0;k.setAttribute('role','button');k.setAttribute('aria-label',d.titulo+' · '+d.artista);
  k.setAttribute('aria-keyshortcuts',selMulti?'Enter Space':'Enter Space Shift+F10');if(selMulti)k.removeAttribute('aria-haspopup');else k.setAttribute('aria-haspopup','dialog');
  t.classList.toggle('sel',!!(selMulti&&seleccion[d.id]));
  enlazarMenuF18(t,d);
  if(selMulti)k.setAttribute('aria-pressed',String(!!seleccion[d.id]));else k.removeAttribute('aria-pressed');
  k.onkeydown = function(e){
    if(e.target!==k||e.isComposing||e.repeat)return;
    if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();t.click();}
    else if(e.key==='ContextMenu'||e.shiftKey&&e.key==='F10'){e.preventDefault();e.stopPropagation();menuRapido(d.id);}
  };
}

/* F21: una selección editorial por apertura, independiente de fecha de alta.
   Solo se persiste el ID de la siguiente portada; no se toca DB ni la sincronización. */
var K_PORTADAS_F21='discoteca.portadas.f21',portadasSesionF21=[],siguientePortadaF21=null;
function ordenPortadaF21(id){
  // Permutación estable de IDs: no privilegia las altas recientes ni un artista.
  var h=2166136261;for(var i=0;i<id.length;i++)h=Math.imul(h^id.charCodeAt(i),16777619);
  h=Math.imul(h^(h>>>16),0x85ebca6b);h=Math.imul(h^(h>>>13),0xc2b2ae35);return (h^(h>>>16))>>>0;
}
function elegirPortadasF21(ds){
  var porId=new Map(),elegidos=[],artes=new Set(),ids=new Set();
  ds.forEach(function(d){if(d&&d.lista!=='deseos'&&typeof d.id==='string'&&d.id)porId.set(d.id,d);});
  // En repintados conservamos las mismas portadas (filtros, tema, sincronización).
  portadasSesionF21.forEach(function(id){
    var d=porId.get(id),arte=d&&arteSeguroF15(d,true);
    if(arte&&!artes.has(arte)){artes.add(arte);ids.add(id);elegidos.push(d);}
  });
  if(elegidos.length===3)return elegidos;
  var pool=[],unicas=new Set();
  Array.from(porId.values()).sort(function(a,b){return ordenPortadaF21(a.id)-ordenPortadaF21(b.id)||(a.id<b.id?-1:a.id>b.id?1:0);}).forEach(function(d){
    var arte=arteSeguroF15(d,true);
    if(arte&&!unicas.has(arte)){unicas.add(arte);pool.push(d);}
  });
  if(!pool.length){portadasSesionF21=[];return [];}
  var objetivo=Math.min(3,pool.length);
  if(elegidos.length===objetivo){portadasSesionF21=elegidos.map(function(d){return d.id;});return elegidos;}
  var siguiente=siguientePortadaF21;
  if(siguiente===null){try{siguiente=localStorage.getItem(K_PORTADAS_F21);}catch(e){}}
  var inicio=pool.findIndex(function(d){return d.id===siguiente;});
  if(inicio<0)inicio=Math.floor(Math.random()*pool.length);
  var pos=inicio,anadidos=0;
  for(var i=0;i<pool.length&&elegidos.length<objetivo;i++){
    var indice=(inicio+i)%pool.length,d=pool[indice],arte=arteSeguroF15(d,true);
    if(ids.has(d.id)||artes.has(arte))continue;
    ids.add(d.id);artes.add(arte);elegidos.push(d);pos=(indice+1)%pool.length;anadidos++;
  }
  // Con 2–3 portadas, alternar qué álbum ocupa la posición principal.
  if(anadidos===pool.length&&pool.length>1)pos=(inicio+1)%pool.length;
  portadasSesionF21=elegidos.map(function(d){return d.id;});
  siguientePortadaF21=pool[pos].id;
  try{localStorage.setItem(K_PORTADAS_F21,siguientePortadaF21);}catch(e){}
  return elegidos;
}
/* F15 Private Edition: superficies visuales locales; no modifica registros. */
function cabeceraPremiumF15(box){
  if(aparienciaF15().concentracion)return;
  var ds=coleccion(),res=resumenMusicalF15(ds,false),elegidos=elegirPortadasF21(ds);
  var tecla=/Mac|iPhone|iPad|iPod/.test(navigator.platform||navigator.userAgent)?'⌘ K':'Ctrl K';
  var html='<section class="private-hero" data-covers="'+elegidos.length+'" aria-label="Mi biblioteca"><div class="private-intro"><button type="button" class="private-edition f16-entry" data-private="audiophile">Signature Edition</button><button type="button" class="f19-jump" data-private="discos">Ver discos <span aria-hidden="true">↓</span></button><h2>Mi biblioteca</h2><p class="private-metrics"><strong>'+res.total+'</strong> discos <span>·</span> '+res.vinilos+' vinilos <span>·</span> '+res.cds+' CD'+(res.otros?' <span>·</span> '+res.otros+' otros':'')+'</p><div class="f20-hero-actions"><div class="f18-hero-listen"></div><button type="button" class="private-search" data-private="buscar" aria-label="Buscar en Discoteca">'+I.search+'<span>Buscar</span><kbd>'+tecla+'</kbd></button></div></div><div class="private-covers">'+elegidos.map(function(d){var luz=colorSeguro(colorAmbienteLocal(d));return '<button type="button" class="private-cover" data-f23-medium="'+(d.formato==='Vinilo'?'vinilo':d.formato==='CD'?'cd':'otro')+'"'+(luz?' style="--f23-art-rgb:'+luz+'"':'')+' data-premium-album="'+esc(d.id)+'" aria-label="'+esc(d.titulo||'Abrir disco')+'"><span>'+portadaLocalF15(d,true)+'</span><small>'+esc(d.titulo||'Sin título')+'</small><div class="f18-cover-artist">'+esc(d.artista||'Artista desconocido')+'</div></button>';}).join('')+'</div></section><div class="private-shortcuts"><button type="button" data-private="revista">'+I.libro+'<span>Mi revista</span></button><button type="button" data-private="hifi">'+I.playF+'<span>Modo Hi-Fi</span></button><button type="button" data-private="mapa">'+I.layers+'<span>Universo musical</span></button><button type="button" data-private="colecciones">'+I.spark+'<span>Colecciones</span></button></div>';
  box.insertAdjacentHTML('afterbegin',html);
  // One primary listening action, seven secondary destinations in a shared rail.
  var escucha=box.querySelector('[data-collection-action="sesion"]'),destino=box.querySelector('.f18-hero-listen');
  if(escucha&&destino)destino.appendChild(escucha);
  var rail=document.createElement('div');rail.className='f18-home-tools';rail.setAttribute('role','group');rail.setAttribute('aria-label','Explorar y organizar');
  var shortcuts=box.querySelector('.private-shortcuts'),acciones=box.querySelector('.collection-actions');
  if(shortcuts&&acciones){shortcuts.before(rail);rail.appendChild(shortcuts);rail.appendChild(acciones);var music=box.querySelector('.music-home');if(music)music.remove();}
  var ambient=colorAmbienteLocal(elegidos[0]||{});if(ambient)box.querySelector(".private-hero").style.setProperty("--f16-ambient",ambient);
  var actions={discos:irDiscosF19,audiophile:centroF16,buscar:abrirPaleta,revista:revistaMusicalF15,hifi:seleccionarHifiF15,mapa:universoMusicalF24,colecciones:coleccionesInteligentes};
  box.querySelectorAll('[data-private]').forEach(function(b){b.onclick = actions[b.dataset.private];});
  box.querySelectorAll('[data-premium-album]').forEach(function(b){b.onclick = function(){openDetail(b.dataset.premiumAlbum);};});
}
function fichaPremiumF15(s,d){
  var specs=s.querySelector('.specs');if(!specs)return;
  var items=Array.from(specs.children),personal=document.createElement('div');personal.className='specs private-personal';
  items.slice(6).forEach(function(el){personal.appendChild(el);});
  function heading(t){var h=document.createElement('h4');h.className='private-section-title';h.textContent=t;return h;}
  var tools=document.createElement('div');tools.className='f16-detail-actions';tools.innerHTML='<button type="button" class="btn sm" data-f16-detail="art">Carátula original</button><button type="button" class="btn sm" data-f16-detail="history">Historial de ficha</button>';tools.children[0].onclick = function(){portadaF16(d);};tools.children[1].onclick = function(){historialCampoF16(d.id);};specs.before(tools);
  specs.before(heading('Edición física'));specs.after(heading('Mi ejemplar'),personal);
  var track=s.querySelector('.tl-hd h4');if(track&&track.firstChild)track.firstChild.textContent='Canciones';
}
function artistaPremiumF15(s,ds){
  s.classList.add('private-artist');
  var nav=s.querySelector('.f15-artist-pages');if(nav){nav.setAttribute('role','group');nav.setAttribute('aria-label','Páginas del artista');var pos=document.createElement('span');pos.id='aPagina';pos.setAttribute('aria-live','polite');nav.appendChild(pos);refinarPaginacionF15(nav);}
  var h=s.querySelector('.arthd');if(!h)return;
  var covers=[],seen=new Set();for(var d of ds){if(covers.length===4)break;var k=arteSeguroF15(d,true);if(!k||seen.has(k))continue;seen.add(k);covers.push(d);}
  h.insertAdjacentHTML('afterbegin','<div class="private-artist-art" data-covers="'+covers.length+'" aria-hidden="true">'+covers.map(function(d){return '<span>'+portadaLocalF15(d,true)+'</span>';}).join('')+'</div>');
  artistaFotoF16(s,ds);
}

function refinarPaginacionF15(nav){
  if(aparienciaF15().visual!=='premium'||!nav)return;
  nav.classList.add('private-pager');
  var b=nav.querySelectorAll('button');
  b.forEach(function(el,i){
    el.setAttribute('aria-label',el.textContent);
    var flecha=document.createElement('i');flecha.className='private-pager-arrow';flecha.setAttribute('aria-hidden','true');flecha.textContent=i===0?'‹':'›';
    if(i===0)el.prepend(flecha);else el.appendChild(flecha);
  });
  var counter=Array.from(nav.children).find(function(el){return el.tagName==='SPAN';});
  if(counter){counter.classList.add('private-pager-counter');counter.setAttribute('aria-live','polite');}
}

function focoPaginacionF15(evento,paso,nav){
  if(aparienciaF15().visual!=='premium'||evento.detail!==0)return;
  setTimeout(function(){
    var n=nav||Array.from(document.querySelectorAll('.album-sheet .private-pager')).pop();
    if(!n||!n.isConnected)return;
    var bs=n.querySelectorAll('button'),b=bs[paso<0?0:1];
    if(b&&b.disabled)b=bs[paso<0?1:0];
    if(b&&!b.disabled)b.focus();
  },0);
}

/* F16 Audiophile Edition — mejoras locales, consultas voluntarias, autoridad Discogs. */
var F16_CAMPOS={titulo:'Título',artista:'Artista',formato:'Soporte',formatoDetalle:'Formato',sello:'Sello',numeroCatalogo:'Catálogo',pais:'País',anioEdicion:'Año edición',discogsReleaseId:'Release',genero:'Género',estado:'Estado del disco',estadoFunda:'Estado de la funda',ubicacion:'Ubicación',notas:'Notas',valoracion:'Valoración',precioCompra:'Precio de compra',fechaCompra:'Fecha de compra'};
var F16_PERSONALES=['estado','estadoFunda','ubicacion','notas','valoracion','precioCompra','fechaCompra'];
var K_HIST_F16='historial.campos.f16',K_PALETA_F16='discoteca.paleta.f16';
function filaF16(t,v){return '<div class="f16-kv"><span>'+esc(t)+'</span><strong>'+esc(String(v==null||v===''?'—':v))+'</strong></div>';}
function mensajeF16(s,t){var n=s.querySelector('[data-f16-status]');if(n)n.textContent=t;}
function imagenDiscogsF16(raw){
  var xs=(Array.isArray(raw&&raw.images)?raw.images:[]).filter(function(x){return x&&urlArtePublico(x.uri)&&new URL(x.uri).hostname==='i.discogs.com';});
  // Primary conserves edition identity; never invent a larger URL.
  xs.sort(function(a,b){return Number(b.type==='primary')-Number(a.type==='primary')||(Number(b.width)||0)*(Number(b.height)||0)-(Number(a.width)||0)*(Number(a.height)||0);});
  return xs.length?urlArtePublico(xs[0].uri):'';
}
function portadaF16(d){
  var s=sheet('Carátula · '+d.titulo,'<div class="f16-art-stage"></div><p data-f16-status role="status" class="note">Portada registrada. No se aumenta artificialmente la resolución.</p><div class="rowb"><button class="btn pri" id="f16ArteHD">Consultar original Discogs</button><button class="btn" id="f16ArteZoom">Ver a pantalla grande</button></div>',null,true);
  var actual=arteSeguroF15(d,true),stage=s.querySelector('.f16-art-stage'),bot=s.querySelector('#f16ArteHD'),zoom=s.querySelector('#f16ArteZoom'),rid=Edition.release(d),peticion=0;
  function mostrar(uri,fuente,token){
    var orden=++peticion;
    if(!uri){stage.textContent='Sin imagen disponible';zoom.disabled=true;return;}
    var img=document.createElement('img');img.alt='Carátula de '+d.titulo;img.referrerPolicy='no-referrer';
    img.onload = function(){if(s.isConnected&&orden===peticion&&(token===undefined||CFG.discogs===token)){stage.replaceChildren(img);mensajeF16(s,fuente+' · '+img.naturalWidth+' × '+img.naturalHeight+' px');actual=uri;zoom.disabled=false;}};
    img.onerror = function(){if(s.isConnected&&orden===peticion)mensajeF16(s,'La imagen no está disponible. Conserva la última portada.');};
    if(!stage.firstChild)zoom.disabled=true;img.src=uri;
  }
  mostrar(actual,'Imagen registrada');
  bot.disabled=!hayDiscogs()||!rid||Edition.contradiccionRelease(d);
  if(bot.disabled)bot.textContent='Requiere Release exacto y Discogs';
  bot.onclick = async function(){
    var token=CFG.discogs;bot.disabled=true;mensajeF16(s,'Consultando imagen de la edición exacta…');
    try{var r=await dgGet('releases/'+rid);if(!s.isConnected||CFG.discogs!==token)return;validarRespuestaDiscogs(d,r,rid);
      var uri=imagenDiscogsF16(r);if(!uri)throw Error('Sin imagen pública segura');mostrar(uri,'Discogs · Release '+rid,token);
    }catch(e){if(s.isConnected)mensajeF16(s,'No se pudo verificar una imagen original. Se mantiene la registrada.');}
    finally{if(s.isConnected)bot.disabled=CFG.discogs!==token;}
  };
  zoom.onclick = function(){if(!actual)return;var grande=sheet('Carátula ampliada','<div class="f16-big-art"></div>',null,true),img=document.createElement('img');img.alt='Carátula de '+d.titulo;img.referrerPolicy='no-referrer';img.src=actual;grande.querySelector('.f16-big-art').appendChild(img);};
}
function artistaIdF16(ds){
  var ids=Array.from(new Set(ds.map(function(d){return String(d.discogsArtistId||'');}).filter(function(x){return /^[1-9]\d*$/.test(x);})));
  return ids.length===1?ids[0]:'';
}
function artistaFotoF16(s,ds){
  var id=artistaIdF16(ds),acciones=s.querySelector('.f15-artist-actions'),art=s.querySelector('.private-artist-art');if(!acciones||!art)return;
  var b=document.createElement('button');b.type='button';b.className='btn sm';b.textContent='Fotografía Discogs';acciones.appendChild(b);
  var status=document.createElement('p');status.className='note f16-photo-status';status.setAttribute('role','status');status.hidden=true;acciones.after(status);
  b.onclick = async function(){
    status.hidden=false;
    if(!hayDiscogs()){status.textContent='Se necesita un identificador de artista inequívoco y Discogs. Se conserva el mosaico.';return;}
    var token=CFG.discogs;b.disabled=true;status.textContent='Buscando fotografía del artista…';
    try{
      if(!id){
        var ids=ds.map(function(d){return d.discogsArtistId;}).filter(Boolean);
        if(new Set(ids.map(String)).size>1)throw Error('Artista ambiguo');
        var d=ds.find(function(d){return Edition.release(d)&&!Edition.contradiccionRelease(d);});
        if(!d)throw Error('Sin Release');
        var raw=await dgGet('releases/'+Edition.release(d));validarRespuestaDiscogs(d,raw,Edition.release(d));
        if(!s.isConnected||CFG.discogs!==token)return;
        var artistas=(raw.artists||[]).filter(function(a){return plain(limpiaNombre(a.name))===plain(d.artista)&&/^[1-9]\d*$/.test(String(a.id));});
        if(artistas.length!==1)throw Error('Artista ambiguo');id=String(artistas[0].id);
      }
      var r=await dgGet('artists/'+id);if(!s.isConnected||CFG.discogs!==token)return;if(String(r.id)!==id)throw Error('Identidad diferente');var uri=imagenDiscogsF16(r);if(!uri)throw Error('Sin foto');
      var img=document.createElement('img');img.alt='Fotografía de '+String(r.name||ds[0]?.artista||'artista');img.referrerPolicy='no-referrer';
      img.onload = function(){if(!s.isConnected||CFG.discogs!==token)return;art.replaceChildren(img);art.classList.add('f16-artist-photo');status.textContent='Fotografía de Discogs · artista '+id;};
      img.onerror = function(){if(s.isConnected)status.textContent='Fotografía no disponible; mosaico conservado.';};
      img.src=uri;
    }catch(e){if(s.isConnected)status.textContent='No se ha podido verificar una fotografía; mosaico conservado.';}
    finally{if(s.isConnected)b.disabled=false;}
  };
}
function auditoriaCuentaF16(ds,todos){
  var ix=new Map(),obras=new Map();
  todos.forEach(function(r){var b=r&&r.basic_information||{},id=String(r&&r.id||'');if(!/^[1-9]\d*$/.test(id)||b.id&&String(b.id)!==id||!b.title||!Array.isArray(b.artists)||!b.artists.length)throw Error('Cuenta Discogs incompleta');
    var c=Edition.fromDiscogs(Object.assign({},b,{id:id})),k=Edition.text(c.artista)+'|'+Edition.text(c.titulo);
    ix.set(id,c);if(!obras.has(k))obras.set(k,[]);obras.get(k).push(c);
  });
  return ds.filter(function(d){return d.lista!=='deseos';}).map(function(d){
    var rid=Edition.release(d),c=ix.get(rid),grupo=obras.get(Edition.text(d.artista)+'|'+Edition.text(d.titulo))||[],estado,campos=[];
    if(Edition.contradiccionRelease(d))estado='Identificadores contradictorios';
    else if(c){var comp=Edition.compare(d,c);campos=comp.conflicts.slice();if(d.artista&&d.titulo&&c.artista&&c.titulo&&!comp.sameWork)campos.push('obra');estado=campos.length?'Discrepancia de edición':'Release en tu cuenta';}
    else if(grupo.length)estado=rid?'Otra edición en tu cuenta':'Identificar desde tu cuenta';
    else estado=rid?'Release no encontrado en cuenta':'Sin Release identificado';
    return {d:d,rid:rid,c:c,grupo:grupo,estado:estado,campos:campos};
  });
}
function auditarDiscogsF16(){
  var s=sheet('Auditoría de Discogs','<p class="note">Compara con tu cuenta Discogs. No añade, completa ni sustituye fichas.</p><button class="btn pri" id="f16AuditGo">Consultar mi cuenta</button><p role="status" data-f16-status class="note"></p><label>Mostrar <select id="f16AuditFiltro"><option value="review">Por revisar</option><option value="all">Todos</option></select></label><div id="f16AuditRows"></div><button class="btn" id="f16AuditMas" hidden>Mostrar más</button>',null,true),filas=[],limite=40;
  function pinta(){
    var vis=filas.filter(function(x){return s.querySelector('#f16AuditFiltro').value==='all'||x.estado!=='Release en tu cuenta';});
    s.querySelector('#f16AuditRows').innerHTML=vis.slice(0,limite).map(function(x,i){return '<button class="f16-result" data-f16-audit="'+i+'"><strong>'+esc(x.d.artista+' · '+x.d.titulo)+'</strong><span>'+esc(x.estado+(x.campos.length?' · '+x.campos.join(', '):''))+'</span></button>';}).join('')||'<p class="note">No hay resultados para este filtro.</p>';
    s.querySelector('#f16AuditMas').hidden=vis.length<=limite;
    s.querySelectorAll('[data-f16-audit]').forEach(function(b){b.onclick = function(){detalleAuditoriaF16(vis[+b.dataset.f16Audit]);};});
  }
  var go=s.querySelector('#f16AuditGo');go.onclick = async function(){
    if(!hayDiscogs()){mensajeF16(s,'Conecta Discogs en Ajustes.');return;}
    var token=CFG.discogs,huella=huellaEstadoLocal(DB);go.disabled=true;filas=[];s.querySelector('#f16AuditRows').replaceChildren();s.querySelector('#f16AuditMas').hidden=true;mensajeF16(s,'Comprobando cuenta…');
    try{var c=await leerCuentaDiscogsF15(true);if(!s.isConnected||token!==CFG.discogs||huella!==huellaEstadoLocal(DB)){mensajeF16(s,'La colección o conexión cambió. Repite la consulta.');return;}
      filas=auditoriaCuentaF16(DB.discos,c.todos);mensajeF16(s,filas.filter(function(x){return x.estado==='Release en tu cuenta';}).length+' de '+filas.length+' Releases coinciden; revisión manual del resto.');pinta();
    }catch(e){mensajeF16(s,'Consulta incompleta o no disponible. No se emiten conclusiones.');}
    finally{if(s.isConnected)go.disabled=false;}
  };
  s.querySelector('#f16AuditFiltro').onchange = function(){limite=40;pinta();};s.querySelector('#f16AuditMas').onclick = function(){limite+=40;pinta();};
}
function detalleAuditoriaF16(x){
  var d=x.d,s=sheet(d.titulo,'<p class="note">'+esc(x.estado)+'</p>'+filaF16('Release local',x.rid)+x.grupo.slice(0,15).map(function(c){return '<a class="f16-result" target="_blank" rel="noopener noreferrer" href="https://www.discogs.com/release/'+Edition.release(c)+'">Release '+Edition.release(c)+' · '+esc(c.formato+' · '+c.anioEdicion+' · '+c.numeroCatalogo)+'</a>';}).join('')+'<button class="btn" id="f16AuditExact">Comparar campos del Release exacto</button><p data-f16-status role="status" class="note"></p><div id="f16AuditFields"></div>',null,true);
  var b=s.querySelector('#f16AuditExact');b.disabled=!x.rid||Edition.contradiccionRelease(d)||!hayDiscogs();
  b.onclick = async function(){var token=CFG.discogs;b.disabled=true;
    try{var raw=await dgGet('releases/'+x.rid);if(!s.isConnected||token!==CFG.discogs)return;if(String(raw.id)!==x.rid)throw Error('Release distinto');var n=dgNormaliza(raw);
      var fields=[['Título',d.titulo,n.titulo],['Artista',d.artista,n.artista],['Sello',d.sello,n.sello],['Catálogo',d.numeroCatalogo,n.numeroCatalogo],['País',d.pais,n.pais],['Año edición',d.anioEdicion,n['año']],['Soporte',d.formatoDetalle,n.formatoDetalle],['Código',d.codigoBarras,n.codigoBarras]];
      s.querySelector('#f16AuditFields').innerHTML=tablaComparacionF16(fields,"Ficha local","Discogs");mensajeF16(s,'Fuente: Discogs · Release '+x.rid+'. Diferencias informativas, no se ha escrito nada.');
    }catch(e){mensajeF16(s,'No se pudo consultar la edición exacta.');}finally{if(s.isConnected)b.disabled=false;}
  };
}
function tablaComparacionF16(filas,a,b){
  return '<div class="f16-comparison"><div class="f16-compare-head"><span>Campo</span><strong>'+esc(a||'Ficha A')+'</strong><strong>'+esc(b||'Ficha B')+'</strong></div>'+filas.map(function(r){var diff=String(r[1]??'')!==String(r[2]??'');return '<div class="f16-compare-row'+(diff?' diff':'')+'"><span>'+esc(r[0])+'</span><span>'+esc(String(r[1]??'—'))+'</span><span>'+esc(String(r[2]??'—'))+'</span></div>';}).join('')+'</div>';
}
function compraF16(){
  var deseos=DB.discos.filter(function(d){return d.lista==='deseos';}).slice().sort(function(a,b){return String(a.artista).localeCompare(String(b.artista));}),s=sheet('Asistente de compra','<p class="note">Explora tus deseos y sus ediciones. El inventario local es la referencia; si está incompleto no se afirma que falte un disco.</p><input id="f16BuyQ" placeholder="Filtrar deseos" aria-label="Filtrar deseos"><div id="f16BuyRows"></div><button class="btn" id="f16BuyMas">Más deseos</button>',null,true),limit=40;
  function pinta(){var q=plain(s.querySelector('#f16BuyQ').value),ds=deseos.filter(function(d){return plain(d.artista+' '+d.titulo).includes(q);});s.querySelector('#f16BuyRows').innerHTML=ds.slice(0,limit).map(function(d,i){return '<button class="f16-result" data-f16-buy="'+i+'"><strong>'+esc(d.titulo)+'</strong><span>'+esc(d.artista+' · '+d.formato)+'</span></button>';}).join('')||'<p class="note">No hay deseos con este filtro.</p>';s.querySelector('#f16BuyMas').hidden=ds.length<=limit;s.querySelectorAll('[data-f16-buy]').forEach(function(b){b.onclick = function(){buscarCompraF16(ds[+b.dataset.f16Buy]);};});}
  s.querySelector('#f16BuyQ').oninput = function(){limit=40;pinta();};s.querySelector('#f16BuyMas').onclick = function(){limit+=40;pinta();};pinta();
}
function buscarCompraF16(d){
  var s=sheet('Ediciones para comprar · '+d.titulo,'<p class="note">Solo se muestran coincidencias de obra o Release; confirma el ejemplar físico antes de comprar.</p><button class="btn pri" id="f16Find">Buscar en Discogs</button><p role="status" data-f16-status class="note"></p><div id="f16BuyResults"></div>',null,true),b=s.querySelector('#f16Find');
  b.onclick = async function(){if(!hayDiscogs()){mensajeF16(s,'Conecta Discogs en Ajustes.');return;}var token=CFG.discogs;b.disabled=true;s.querySelector('#f16BuyResults').replaceChildren();mensajeF16(s,'Consultando Discogs…');
    try{var r=await dgGet('database/search?type=release&per_page=50&q='+encodeURIComponent(d.artista+' '+d.titulo));if(!s.isConnected||token!==CFG.discogs)return;
      if(!Array.isArray(r.results))throw Error('Respuesta incompleta');var seen=new Set(),rows=[];
      r.results.forEach(function(raw){var c=Edition.fromDiscogs(raw),id=Edition.release(c),cmp=Edition.compare(d,c);if(!id||seen.has(id)||(!cmp.sameWork&&!cmp.exact))return;seen.add(id);var hit=Edition.shop(c,DB.discos,cargaColeccion==='loaded'||cargaColeccion==='empty_confirmed');rows.push({c:c,state:hit.state,id:id});});
      var labels={exact_release:'Ya tienes este Release',different_edition:'Otra edición en tu colección',same_work:'Obra en tu colección',wishlist:'En deseos',different:'No consta este Release en tu inventario',uncertain:'Edición incierta'};
      s.querySelector('#f16BuyResults').innerHTML=rows.map(function(x){return '<a class="f16-result" target="_blank" rel="noopener noreferrer" href="https://www.discogs.com/release/'+x.id+'"><strong>'+esc(x.c.formato+' · '+(x.c.anioEdicion||'Sin año')+' · '+(x.c.numeroCatalogo||'Sin catálogo'))+'</strong><span>'+esc(labels[x.state]||'Edición incierta')+' · Release '+x.id+'</span></a>';}).join('')||'<p class="note">Sin coincidencias verificables en esta página.</p>';mensajeF16(s,rows.length+' candidatos de la primera página. No es un catálogo exhaustivo ni una oferta de venta.');
    }catch(e){mensajeF16(s,'Discogs no disponible. No se afirma que falte ningún disco.');}finally{if(s.isConnected)b.disabled=false;}
  };
}
function resumenAnualF16(ds,year){
  var meses=Array.from({length:12},function(){return {compras:0,escuchas:0};}),art=new Map(),compras=0,escuchas=0,vin=0,cd=0;
  ds.filter(function(d){return d.lista!=='deseos';}).forEach(function(d){
    var f=String(d.fechaCompra||'');if(new RegExp('^'+year+'-(0[1-9]|1[0-2])-\\d{2}').test(f)){compras++;meses[+f.slice(5,7)-1].compras++;if(d.formato==='Vinilo')vin++;if(d.formato==='CD')cd++;}
    (d.escuchasFechas||[]).forEach(function(fecha){var f=String(fecha);if(new RegExp('^'+year+'-(0[1-9]|1[0-2])-\\d{2}').test(f)){escuchas++;meses[+f.slice(5,7)-1].escuchas++;art.set(d.artista,(art.get(d.artista)||0)+1);}});
  });
  return {compras:compras,escuchas:escuchas,vin:vin,cd:cd,meses:meses,top:Array.from(art.entries()).sort(function(a,b){return b[1]-a[1]||String(a[0]).localeCompare(String(b[0]));}).slice(0,5)};
}
function anuarioF16(){
  var ahora=new Date().getFullYear(),years=new Set([ahora]);coleccion().forEach(function(d){[d.fechaCompra].concat(d.escuchasFechas||[]).forEach(function(f){var y=Number(String(f||'').slice(0,4));if(y>=1900&&y<=ahora)years.add(y);});});
  var s=sheet('Anuario musical','<label>Año <select id="f16Year">'+Array.from(years).sort(function(a,b){return b-a;}).map(function(y){return '<option>'+y+'</option>';}).join('')+'</select></label><div id="f16YearBody"></div><p class="note">Solo fechas de compra y escucha registradas en tu colección actual; no reconstruye discos eliminados ni escuchas sin fecha.</p>',null,true);
  function pinta(){var y=+s.querySelector('#f16Year').value,r=resumenAnualF16(DB.discos,y),max=Math.max(1,...r.meses.map(function(m){return Math.max(m.compras,m.escuchas);}));
    s.querySelector('#f16YearBody').innerHTML='<div class="f16-year-hero"><strong>'+y+'</strong><div>'+filaF16('Adquisiciones',r.compras)+filaF16('Escuchas',r.escuchas)+filaF16('Vinilos / CD adquiridos',r.vin+' / '+r.cd)+'</div></div><h3>Actividad mensual</h3><div class="f16-months">'+r.meses.map(function(m,i){return '<div class="f16-month"><span>'+['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'][i]+'</span><div><i style="width:'+100*m.compras/max+'%" title="'+m.compras+' compras"></i><b style="width:'+100*m.escuchas/max+'%" title="'+m.escuchas+' escuchas"></b></div><small>'+m.compras+' / '+m.escuchas+'</small></div>';}).join('')+'</div><p class="note">Compras / escuchas</p><h3>Artistas más escuchados</h3>'+r.top.map(function(a){return filaF16(a[0],a[1]);}).join('');}
  s.querySelector('#f16Year').onchange = pinta;pinta();
}
function paletaF16(){try{var p=localStorage.getItem(K_PALETA_F16);return ['original','nogal','oceano','grafito','arte'].includes(p)?p:'original';}catch(e){return 'original';}}
function aplicarPaletaF16(p){if(['original','nogal','oceano','grafito','arte'].includes(p))try{localStorage.setItem(K_PALETA_F16,p);}catch(e){}document.documentElement.dataset.f16Palette=paletaF16();}
function elegirPaletaF16(){
  var s=sheet('Paleta visual','<div class="f16-palettes">'+[['original','Original'],['nogal','Nogal'],['oceano','Océano'],['grafito','Grafito'],['arte','Ambiente de carátula']].map(function(x){return '<button class="f16-palette" data-palette="'+x[0]+'" aria-pressed="'+(x[0]===paletaF16())+'"><i></i>'+x[1]+'</button>';}).join('')+'</div><p class="note">Solo modifica el aspecto de este dispositivo. El ambiente de carátula usa colores ya registrados, sin descargar nuevas imágenes.</p>',null,true);
  s.querySelectorAll('[data-palette]').forEach(function(b){b.onclick = function(){aplicarPaletaF16(b.dataset.palette);s.querySelectorAll('[data-palette]').forEach(function(x){x.setAttribute('aria-pressed',String(x===b));});};});
}
function estadoClavesF16(mem,local,idb,idbOk,localOk){
  return CLAVES_CFG.map(function(k){var a=mem&&mem[k]||'',b=local&&local[k]||'',c=idb&&idb[k]||'';return {k:k,estado:!a?(b||c?'Copia guardada sin cargar':!idbOk||!localOk?'No comprobable':'No configurada'):a===b&&a===c?'Dos copias coincidentes':a===b&&(!idbOk||!c)?'Solo copia local confirmada':a===c&&(!localOk||!b)?'Solo IndexedDB confirmada':'Revisar copias'};});
}
function diagnosticoClavesF16(){
  var s=sheet('Diagnóstico de credenciales','<p class="note">Comprobación de las copias guardadas, sin mostrar valores, hacer peticiones ni modificar credenciales.</p><div id="f16CredRows" role="status">Comprobando…</div><button class="btn" id="f16CredAgain">Repetir comprobación</button>',null,true);
  async function pinta(){var local=null,idb=null,lo=true,io=true;try{local=JSON.parse(localStorage.getItem(LS_CFG)||'null');}catch(e){lo=false;}try{idb=await idbGet(K_CFG);}catch(e){io=false;}if(!s.isConnected)return;var labels={token:'GitHub',discogs:'Discogs',anthropic:'Anthropic',lastfm:'Last.fm',ticketmaster:'Ticketmaster',audd:'AudD'};s.querySelector('#f16CredRows').innerHTML=estadoClavesF16(CFG,local,idb,io,lo).map(function(x){return filaF16(labels[x.k],x.estado);}).join('')+filaF16('Destino',configurado()?'Configurado':'Sin conectar')+filaF16('Red',navigator.onLine?'Disponible':'Sin conexión')+filaF16('Sincronización',syncState==='ok'?'Al día':syncState==='pend'?'Pendiente':'No confirmada');}
  s.querySelector('#f16CredAgain').onclick = pinta;pinta();
}
function cambiosCamposF16(huella,doc,fecha){
  if(!huella)return [];var anterior;try{anterior=JSON.parse(huella);}catch(e){return [];}if(!Array.isArray(anterior.discos))return [];
  if(!Array.isArray(doc.discos))return [];
  var m=new Map(anterior.discos.map(function(d){return [d.id,d];})),out=[];
  doc.discos.forEach(function(d){var a=m.get(d.id);if(!a)return;Object.keys(F16_CAMPOS).forEach(function(k){var v=a[k],n=d[k];if(v===n||!['string','number'].includes(typeof v)||typeof v!==typeof n||String(v).length>6000||String(n).length>6000)return;
      if(ocultarSecretos(String(v))!==String(v)||ocultarSecretos(String(n))!==String(n))return;
      out.push({id:d.id,k:k,antes:v,despues:n,fecha:fecha});
  });});return out;
}
function limitarHistoriaF16(lista){var bytes=0;return lista.slice(0,300).filter(function(x){var n=JSON.stringify(x).length*2;if(bytes+n>250000)return false;bytes+=n;return true;});}
function claveHistoriaF16(){return K_HIST_F16+'|'+destinoConfig(CFG);}
function registrarHistoriaF16(huella,doc){
  var clave=claveHistoriaF16(),cambios=cambiosCamposF16(huella,doc,nowISO());if(!cambios.length)return Promise.resolve();
  return idbOpen().then(function(db){return new Promise(function(resolve,reject){var tx=db.transaction(IDB_STORE,'readwrite'),st=tx.objectStore(IDB_STORE),req=st.get(clave);
    req.onsuccess = function(){st.put(limitarHistoriaF16(cambios.concat(Array.isArray(req.result)?req.result:[])),clave);};tx.oncomplete = resolve;tx.onerror = reject;tx.onabort = reject;
  });}).catch(function(){/* La historia nunca impide el guardado principal. */});
}
async function restaurarCampoF16(x){
  if(!F16_PERSONALES.includes(x.k)||readOnly||!escrituraSegura(true)||configuracionEnCurso||pullPromiseActual||pushPromiseActual||bulk)throw Error('Espera a que la colección esté sincronizada.');
  var d=DB.discos.find(function(d){return d.id===x.id;});if(!d||d[x.k]!==x.despues||typeof d[x.k]!==typeof x.antes)throw Error('El campo ya cambió. No se ha restaurado.');
  var esperado=huellaEstadoLocal(DB),con=destinoConfig(CFG)+'|'+CFG.token,siguiente=JSON.parse(JSON.stringify(DB)),f=siguiente.discos.find(function(d){return d.id===x.id;}),fecha=nowISO();
  f[x.k]=x.antes;f.modsBase=f.modsBase||f.mod||f.fechaAlta||fecha;f.modsCampos=Object.assign({},f.modsCampos,{[x.k]:fecha});f.editado=Object.assign({},f.editado,{[x.k]:true});f.modsCampos.editado=fecha;f.mod=fecha;siguiente.actualizado=fecha;validarCopia(siguiente);
  configuracionEnCurso=true;clearTimeout(saveTimer);saveTimer=null;
  try{await crearPuntoRecuperacion('Antes de restaurar un campo F16');if(huellaEstadoLocal(DB)!==esperado||destinoConfig(CFG)+'|'+CFG.token!==con||readOnly)throw Error('La colección ha cambiado.');
    await guardarLocalProtegido(esperado,siguiente);
    if(huellaEstadoLocal(DB)!==esperado||destinoConfig(CFG)+'|'+CFG.token!==con||readOnly){readOnly=true;remotoValidado='';document.body.classList.add('ro');marcar('err','Cambios simultáneos; recarga');throw Error('Cambios simultáneos.');}
    DB=siguiente;revisionDatos++;indexarFirmas();aceptarColeccion(DB,origenColeccion);configuracionEnCurso=false;if(configurado()){marcar('pend');programarPush();}renderAll();
  }finally{configuracionEnCurso=false;if(configurado()&&!readOnly&&syncState==='pend')programarPush();}
}
function historialCampoF16(id){
  var s=sheet('Historial de cambios','<p class="note">Cambios observados desde F16 en este dispositivo. Hasta 300 campos, sin claves ni imágenes. Los datos personales se pueden restaurar si no han cambiado otra vez; las ediciones se revisan con Discogs.</p><input id="f16HistQ" placeholder="Buscar disco o campo" aria-label="Buscar historial"><div id="f16HistRows" role="status">Cargando…</div>',null,true),lista=[],destino=destinoConfig(CFG);
  function pinta(){var q=plain(s.querySelector('#f16HistQ').value),vis=lista.filter(function(x){var d=DB.discos.find(function(d){return d.id===x.id;});return (!id||x.id===id)&&F16_CAMPOS[x.k]&&(!q||plain((d?d.artista+' '+d.titulo:'')+' '+F16_CAMPOS[x.k]).includes(q));}).slice(0,100);
    s.querySelector('#f16HistRows').innerHTML=vis.map(function(x,i){var d=DB.discos.find(function(d){return d.id===x.id;}),can=d&&!readOnly&&F16_PERSONALES.includes(x.k)&&d[x.k]===x.despues;return '<div class="f16-history"><strong>'+esc(d?d.titulo:'Ficha ya no presente')+' · '+esc(F16_CAMPOS[x.k])+'</strong><small>'+esc(x.fecha)+'</small><div class="f16-history-diff"><span>'+esc(String(x.antes===''?'—':x.antes))+'</span><span>'+esc(String(x.despues===''?'—':x.despues))+'</span></div>'+(can?'<button class="btn sm" data-f16-restore="'+i+'">Restaurar valor anterior</button>':'')+'</div>';}).join('')||'<p class="note">Todavía no hay cambios registrados para este filtro.</p>';
    s.querySelectorAll('[data-f16-restore]').forEach(function(b){b.onclick = async function(){var x=vis[+b.dataset.f16Restore];if(!confirm('¿Restaurar únicamente '+F16_CAMPOS[x.k]+'? Se guardará un checkpoint.'))return;b.disabled=true;try{if(destino!==destinoConfig(CFG))throw Error('La conexión cambió.');await restaurarCampoF16(x);toast('Campo restaurado');s.querySelector('[data-close]').click();}catch(e){toast(e.message||'No se restauró el campo',true);b.disabled=false;}};});
  }
  s.querySelector('#f16HistQ').oninput = pinta;idbGet(claveHistoriaF16()).then(function(xs){if(s.isConnected){lista=Array.isArray(xs)?xs:[];pinta();}}).catch(function(){if(s.isConnected)s.querySelector('#f16HistRows').textContent='Historial local no disponible.';});
}
function centroF16(){
  var s=sheet('Audiophile Edition','<div class="f16-dashboard">'+[['audit','Auditoría Discogs','Comprueba tus Releases'],['buy','Asistente de compra','Explora las ediciones que buscas'],['priceRadar','Radar de compras','Objetivos y precios vigentes'],['newsRadar','Radar de novedades','Artistas y reediciones'],['eversolo','Eversolo Play CD','Escucha conectada experimental'],['history','Historial','Cambios por ficha'],['year','Anuario musical','Compras y escuchas por año'],['palette','Paleta visual','Ambientes de la biblioteca'],['credentials','Diagnóstico de claves','Comprueba ambas copias']].map(function(x){return '<button class="f16-result" data-f16-tool="'+x[0]+'"><strong>'+x[1]+'</strong><span>'+x[2]+'</span></button>';}).join('')+'</div>',null,true),f={audit:auditarDiscogsF16,buy:compraF16,priceRadar:radarCompraF22,newsRadar:radarNovedadesF22,eversolo:eversoloF22,history:historialCampoF16,year:anuarioF16,palette:elegirPaletaF16,credentials:diagnosticoClavesF16};
  s.querySelectorAll('[data-f16-tool]').forEach(function(b){b.onclick = function(){f[b.dataset.f16Tool]();};});
}

/* F18: explicit context control, same safe quick-action menu as long press/right-click. */
function enlazarMenuF18(t,d){
  if(aparienciaF15().visual!=='premium'||selMulti||!t.classList.contains('tile'))return;
  var art=t.querySelector('.art');if(!art||art.querySelector('.f18-tile-menu'))return;
  var b=document.createElement('button');b.type='button';b.className='f18-tile-menu';b.textContent='…';
  b.setAttribute('aria-label','Acciones de '+(d.titulo||'este disco'));b.setAttribute('aria-haspopup','dialog');
  b.onclick = function(e){e.stopPropagation();if(!selMulti)menuRapido(d.id);};
  art.appendChild(b);
}

function pintarResultadosF18(board,total){
  if(aparienciaF15().visual!=='premium'||!total&&!hayFiltros())return;
  var head=document.createElement('div');head.className='f18-results';
  var filtrado=hayFiltros(),inicio=total>160?paginaBiblioteca*120+1:1,fin=total>160?Math.min(total,inicio+119):total;
  var cantidad=total>160?inicio+'–'+fin+' de '+total:total+' '+(total===1?'disco':'discos');
  head.innerHTML='<div><h3>'+ (filtrado?'Resultados':'Colección') +'</h3><span>'+cantidad+'</span></div>';
  if(modo==='grid'){
    var label=document.createElement('label');label.className='f18-density';label.innerHTML='Portadas <select aria-label="Densidad de portadas" id="f18Density"><option value="compacta">Compacta</option><option value="equilibrada">Equilibrada</option><option value="grande">Cinemática</option></select>';
    var select=label.querySelector('select');select.value=aparienciaF15().densidad;select.onchange = function(){aplicarAparienciaF15({densidad:select.value});};head.appendChild(label);
  }
  if(filtrado){var limpiar=document.createElement('button');limpiar.type='button';limpiar.className='btn sm';limpiar.textContent='Quitar filtros';limpiar.onclick = function(){aplicarFiltros({orden:sortBy,grupo:grupo,modo:modo});};head.appendChild(limpiar);}
  var foco=document.createElement('button');foco.type='button';foco.className='btn sm f19-focus';foco.id='f19Focus';
  var enfocado=aparienciaF15().concentracion;
  foco.textContent=enfocado?'Mostrar portada':'Solo discos';foco.setAttribute('aria-pressed',String(enfocado));foco.setAttribute('aria-label','Modo concentración');
  foco.onclick = function(){alternarConcentracionF15();paintCol();var nuevo=document.getElementById('f19Focus');if(nuevo)nuevo.focus({preventScroll:true});window.scrollTo({top:0,behavior:'auto'});};
  head.appendChild(foco);board.prepend(head);
}
function irDiscosF19(){
  var el=document.querySelector('#board .f18-results');
  if(!el)return;el.tabIndex=-1;el.focus({preventScroll:true});
  el.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
}

/* F19: wish navigation is local, independent of collection filters, and never modifies a record. */
var vistaDeseosF19={q:'',alcance:'todo',orden:'recientes'};
function filtrarDeseosF19(ds,op){
  var tokens=String(op.q||'').trim().split(/\s+/).map(plain).filter(Boolean);
  return ds.filter(function(d){
    if(op.alcance==='release'&&d.wishScope!=='release'||op.alcance==='work'&&d.wishScope==='release')return false;
    var texto=[d.titulo,d.artista,d.sello,d.numeroCatalogo,d.codigoBarras,d.discogsReleaseId,d.formato,d['año']].map(plain).join(' ');
    return tokens.every(function(t){return texto.includes(t);});
  }).sort(function(a,b){
    if(op.orden==='artista')return String(a.artista||'').localeCompare(String(b.artista||''),'es')||String(a.titulo||'').localeCompare(String(b.titulo||''),'es');
    if(op.orden==='titulo')return String(a.titulo||'').localeCompare(String(b.titulo||''),'es');
    if(op.orden==='antiguos')return String(a.fechaAlta||'').localeCompare(String(b.fechaAlta||''));
    return String(b.fechaAlta||'').localeCompare(String(a.fechaAlta||''));
  });
}
function pintarDeseosF19(box,ds){
  if(aparienciaF15().visual!=='premium')return false;
  var precios=preciosF15(ds),manuales=ds.filter(function(d){return Number.isFinite(d.valorMercado)&&d.valorMercado>0;}),manual=manuales.reduce(function(a,d){return a+d.valorMercado;},0);
  var grupos=precios.grupos.map(function(g){return '<div><strong>'+esc(g.valor.toLocaleString('es-ES',{maximumFractionDigits:2})+' '+g.moneda)+'</strong><span>'+g.filas.length+' con precio vigente</span></div>';}).join('');
  var sin=precios.sin+precios.caducados;
  box.innerHTML='<header class="f19-page-head"><div><h2>Lista de deseos</h2><p>'+ds.length+' '+(ds.length===1?'disco que quieres conseguir':'discos que quieres conseguir')+'</p></div><div class="f22-header-actions">'+(ds.length?'<button type="button" class="btn" id="f22WishRadar">Radar de compras</button>':'')+(!readOnly?'<button type="button" class="btn pri" id="addWish">'+I.plus+'Añadir</button>':'')+'</div></header>'+
    (ds.length?'<section class="f19-wish-prices" aria-label="Precios de los deseos"><h3>Precios Discogs</h3><div class="f19-price-grid">'+(grupos||'<p>Sin precios vigentes de ediciones exactas.</p>')+'</div><p>'+sin+' sin precio Discogs vigente. No se combinan monedas.</p>'+(manuales.length?'<div class="f19-manual-price"><strong>'+manual.toLocaleString('es-ES',{maximumFractionDigits:2})+' €</strong><span>Valor anotado manualmente · '+manuales.length+' '+(manuales.length===1?'disco':'discos')+'. No se suma a Discogs.</span></div>':'')+'</section><div class="f19-wish-tools"><div class="searchw"><label class="sr-only" for="f19WishQ">Buscar deseos</label>'+I.search+'<input id="f19WishQ" type="search" placeholder="Buscar deseos…" autocomplete="off"></div><label>Edición <select id="f19WishScope"><option value="todo">Todas</option><option value="release">Release exacto</option><option value="work">Cualquier edición</option></select></label><label>Orden <select id="f19WishSort"><option value="recientes">Recién añadidos</option><option value="antiguos">Más antiguos</option><option value="artista">Artista A–Z</option><option value="titulo">Título A–Z</option></select></label></div><div class="f19-wish-results"><span id="f19WishCount" aria-live="polite"></span><button type="button" class="btn sm" id="f19WishReset">Quitar filtros</button></div><div id="f19WishGrid"></div>':'<div class="blank wishblank">'+I.lampara+'<h3>Aún no hay nada</h3><p>Los discos que añadas aquí se completan igual que los de tu colección.</p></div>');
  var add=box.querySelector('#addWish');if(add)add.onclick = function(){openForm(null,'deseos');};
  var radar=box.querySelector('#f22WishRadar');if(radar)radar.onclick = radarCompraF22;
  if(!ds.length)return true;
  var q=box.querySelector('#f19WishQ'),scope=box.querySelector('#f19WishScope'),sort=box.querySelector('#f19WishSort'),grid=box.querySelector('#f19WishGrid'),reset=box.querySelector('#f19WishReset');
  q.value=vistaDeseosF19.q;scope.value=vistaDeseosF19.alcance;sort.value=vistaDeseosF19.orden;
  function pinta(){
    vistaDeseosF19={q:q.value,alcance:scope.value,orden:sort.value};var lista=filtrarDeseosF19(ds,vistaDeseosF19);
    box.querySelector('#f19WishCount').textContent=lista.length+' de '+ds.length+' deseos';
    reset.hidden=!q.value&&scope.value==='todo';
    grid.innerHTML=lista.length?'<div class="grid">'+lista.map(function(d){
      var html=tileHtml(d,null);return readOnly?html:html.slice(0,-6)+'<button type="button" class="gotit" data-comprado="'+esc(d.id)+'">'+I.carrito+'Ya lo tengo</button></div>';
    }).join('')+'</div>':'<div class="blank"><h3>Sin resultados</h3><p>Prueba otra búsqueda o quita el filtro de edición.</p></div>';
    enlazarTiles(grid,null);
    grid.querySelectorAll('[data-comprado]').forEach(function(b){b.onclick = function(e){e.stopPropagation();marcarComprado(b.dataset.comprado);};});
  }
  q.oninput = pinta;scope.onchange = pinta;sort.onchange = pinta;reset.onclick = function(){q.value='';scope.value='todo';pinta();q.focus();};pinta();return true;
}

/* F22 — radares voluntarios. Preferencias personales aisladas del catálogo;
   las respuestas dinámicas de Discogs viven en memoria y caducan. */
var F22_MAX_EDICIONES=12,F22_MAX_ARTISTAS=8,F22_MAX_MASTERS=6,F22_TTL=6*3600000-60000;
function idDiscogsF22(v){return /^[1-9]\d{0,14}$/.test(String(v||''))?String(v):'';}
function claveF22(tipo){return 'discoteca.f22.'+tipo+'|'+destinoConfig(CFG);}
function importeF22(v){return typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=1000000;}
function leerPreferenciaF22(tipo,def){try{var v=JSON.parse(localStorage.getItem(claveF22(tipo))||'null');return v==null?def:v;}catch(e){return def;}}
function guardarPreferenciaF22(tipo,v){try{localStorage.setItem(claveF22(tipo),JSON.stringify(v));return true;}catch(e){return false;}}
function preferenciasCompraF22(){
  var raw=leerPreferenciaF22('compra',{}),r=Object.create(null);
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return r;
  Object.keys(raw).filter(idDiscogsF22).slice(0,500).forEach(function(id){
    var x=raw[id];if(!x||typeof x!=='object')return;
    r[id]={objetivo:importeF22(x.objetivo)?x.objetivo:null,notas:Array.isArray(x.notas)?x.notas.filter(function(n){
      return n&&importeF22(n.valor)&&typeof n.fecha==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(n.fecha)&&n.fecha<=hoyISO();
    }).slice(-24).map(function(n){return {valor:n.valor,fecha:n.fecha};}):[]};
  });return r;
}
function releaseDeseoF22(d){return d&&d.lista==='deseos'&&d.wishScope==='release'&&!Edition.contradiccionRelease(d)?idDiscogsF22(Edition.release(d)):'';}
function mercadoF22(raw,id,fecha){
  if(!idDiscogsF22(id)||!raw||typeof raw!=='object'||typeof raw.blocked_from_sale!=='boolean'||!Number.isFinite(fecha))throw Error('Respuesta Discogs no acreditada');
  if(raw.blocked_from_sale)return {id:id,fecha:fecha,estado:'bloqueado'};
  if(raw.num_for_sale===0||raw.num_for_sale===null&&raw.lowest_price===null)return {id:id,fecha:fecha,estado:'sin_ofertas'};
  if(!Number.isInteger(raw.num_for_sale)||raw.num_for_sale<1||!raw.lowest_price||raw.lowest_price.currency!=='EUR'||!importeF22(raw.lowest_price.value))throw Error('Precio o moneda no acreditados');
  return {id:id,fecha:fecha,estado:'precio',valor:raw.lowest_price.value,ofertas:raw.num_for_sale};
}
function vigenteF22(p,ahora){return !!p&&Number.isFinite(p.fecha)&&p.fecha<=ahora&&ahora-p.fecha<F22_TTL;}
function oportunidadF22(p,objetivo,ahora){return vigenteF22(p,ahora)&&p.estado==='precio'&&importeF22(objetivo)&&p.valor<=objetivo;}
function eurosF22(n){return n.toLocaleString('es-ES',{style:'currency',currency:'EUR'});}
function precioAnotadoF22(id){
  var d=DB.discos.find(function(x){return releaseDeseoF22(x)===id;});if(!d)return;
  var destino=destinoConfig(CFG),s=sheet('Objetivo · '+d.titulo,'<p class="note">Preferencias de este dispositivo para el Release '+esc(id)+'. Los importes de tu historial son anotaciones personales, no un archivo de cotizaciones Discogs.</p><div class="f22-controls"><label>Precio objetivo (€)<input id="f22Goal" type="number" min="0" max="1000000" step="0.01" placeholder="Sin objetivo"></label><button class="btn pri" id="f22SaveGoal">Guardar objetivo</button></div><div class="f22-controls"><label>Precio observado por ti (€)<input id="f22NotePrice" type="number" min="0" max="1000000" step="0.01"></label><button class="btn" id="f22AddNote">Anotar hoy</button></div><p role="status" id="f22NoteStatus" class="note"></p><div id="f22Notes"></div>',null,true);
  var campo=s.querySelector('#f22Goal'),observado=s.querySelector('#f22NotePrice'),estado=s.querySelector('#f22NoteStatus'),notas=s.querySelector('#f22Notes');
  function vigente(){return destino===destinoConfig(CFG)&&DB.discos.some(function(x){return releaseDeseoF22(x)===id;});}
  function pinta(){var x=preferenciasCompraF22()[id]||{objetivo:null,notas:[]};campo.value=x.objetivo==null?'':String(x.objetivo);notas.innerHTML=x.notas.length?'<h3>Mis anotaciones</h3>'+x.notas.map(function(n,i){return '<div class="f22-note-row"><span>'+esc(n.fecha)+'</span><strong>'+esc(eurosF22(n.valor))+'</strong><button class="btn sm" data-f22-del="'+i+'" aria-label="Eliminar anotación">Quitar</button></div>';}).reverse().join(''):'<p class="note">No hay anotaciones personales.</p>';
    notas.querySelectorAll('[data-f22-del]').forEach(function(b){b.onclick = function(){cambiar(function(y){y.notas.splice(+b.dataset.f22Del,1);});};});
  }
  function cambiar(fn){if(!vigente()){estado.textContent='La ficha o colección ha cambiado.';return;}var p=preferenciasCompraF22(),x=p[id]||{objetivo:null,notas:[]};if(!p[id]&&Object.keys(p).length>=500){estado.textContent='Límite de objetivos locales alcanzado.';return;}fn(x);p[id]=x;if(!guardarPreferenciaF22('compra',p)){estado.textContent='No se ha podido guardar en este dispositivo.';return;}estado.textContent='Guardado en este dispositivo.';pinta();if(typeof refrescarRadarCompraF22==='function')refrescarRadarCompraF22();}
  s.querySelector('#f22SaveGoal').onclick = function(){var v=campo.value===''?null:campo.valueAsNumber;if(v!==null&&!importeF22(v)){estado.textContent='Introduce un importe válido.';return;}cambiar(function(x){x.objetivo=v;});};
  s.querySelector('#f22AddNote').onclick = function(){var v=observado.valueAsNumber;if(!importeF22(v)){estado.textContent='Introduce el importe que has observado.';return;}cambiar(function(x){x.notas=x.notas.concat({valor:v,fecha:hoyISO()}).slice(-24);});observado.value='';};
  pinta();
}
var refrescarRadarCompraF22=null;
function radarCompraF22(){
  var contexto=destinoConfig(CFG),token=CFG.discogs,precios=new Map(),fallos=new Set(),turno=0,pagina=0,enCurso=false;
  var s=sheet('Radar de compras','<p class="note">Consulta el precio mínimo anunciado y número de ejemplares en Discogs. No incluye envío ni acredita estado del disco o disponibilidad final. Solo Releases exactos; sin compras automáticas.</p><div class="f22-controls"><input type="search" id="f22BuySearch" aria-label="Buscar deseo" placeholder="Buscar deseo…"><label>Ver <select id="f22BuyFilter"><option value="all">Todos</option><option value="goal">Con objetivo</option><option value="deal">Dentro del objetivo</option></select></label></div><p id="f22BuyStatus" class="note" role="status"></p><div id="f22BuyRows"></div><div class="rowb"><button class="btn" id="f22BuyPrev">Anterior</button><span id="f22BuyRange"></span><button class="btn" id="f22BuyNext">Siguiente</button></div>', '<button class="btn" id="f22BuyStop" disabled>Detener</button><button class="btn pri" id="f22BuyFetch">Consultar esta página</button>',true,function(){turno++;if(refrescarRadarCompraF22===pinta)refrescarRadarCompraF22=null;clearInterval(reloj);});
  var rows=s.querySelector('#f22BuyRows'),estado=s.querySelector('#f22BuyStatus'),go=s.querySelector('#f22BuyFetch'),stop=s.querySelector('#f22BuyStop');
  function contextoValido(){return contexto===destinoConfig(CFG)&&token===CFG.discogs;}
  function todas(){
    var p=preferenciasCompraF22(),q=plain(s.querySelector('#f22BuySearch').value),modo=s.querySelector('#f22BuyFilter').value;
    return DB.discos.filter(function(d){return d.lista==='deseos'&&(!q||plain(d.artista+' '+d.titulo).includes(q));}).filter(function(d){var id=releaseDeseoF22(d),x=p[id];return modo==='all'||modo==='goal'&&x&&x.objetivo!==null||modo==='deal'&&x&&!fallos.has(id)&&oportunidadF22(precios.get(id),x.objetivo,Date.now());}).sort(function(a,b){return a.artista.localeCompare(b.artista)||a.titulo.localeCompare(b.titulo);});
  }
  function pinta(){
    if(!s.isConnected)return;
    if(!contextoValido()){turno++;enCurso=false;precios.clear();rows.textContent='La conexión cambió. Cierra y vuelve a abrir el radar.';go.disabled=true;stop.disabled=true;return;}
    var all=todas(),p=preferenciasCompraF22();pagina=Math.min(pagina,Math.max(0,Math.ceil(all.length/F22_MAX_EDICIONES)-1));
    var vis=all.slice(pagina*F22_MAX_EDICIONES,(pagina+1)*F22_MAX_EDICIONES);
    rows.innerHTML=vis.length?vis.map(function(d){
      var id=releaseDeseoF22(d),x=p[id]||{objetivo:null,notas:[]},m=precios.get(id),fresh=vigenteF22(m,Date.now()),deal=oportunidadF22(m,x.objetivo,Date.now());
      var msg=!id?'Identifica la edición exacta antes de consultar':fallos.has(id)?'No se pudo actualizar · precio incierto':!fresh?'Sin consulta vigente':m.estado==='bloqueado'?'Venta bloqueada en Discogs':m.estado==='sin_ofertas'?'Sin ejemplares anunciados':m.ofertas+' ejemplares anunciados · '+new Date(m.fecha).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'});
      var last=x.notas.at(-1),delta=last&&fresh&&m.estado==='precio'&&!fallos.has(id)?m.valor-last.valor:null;
      return '<article class="f22-radar-card"><div class="f22-album-art">'+portadaLocalF15(d,true)+'</div><div class="f22-card-main"><strong>'+esc(d.titulo)+'</strong><small>'+esc(d.artista+' · '+d.formato+(id?' · Release '+id:''))+'</small><div class="f22-market">'+(fresh&&m.estado==='precio'&&!fallos.has(id)?'<b>'+esc(eurosF22(m.valor))+'</b>':'')+(deal&&!fallos.has(id)?'<span class="f22-good">Dentro del objetivo</span>':'')+'</div><small>'+esc(msg)+'</small>'+(x.objetivo!==null?'<small>Objetivo: '+esc(eurosF22(x.objetivo))+'</small>':'')+(delta!==null?'<small>'+esc((delta===0?'Igual a':delta<0?eurosF22(-delta)+' menos que':eurosF22(delta)+' más que')+' tu última anotación de '+eurosF22(last.valor))+'</small>':'')+'<div class="f22-card-actions">'+(id?'<button class="btn sm" data-f22-goal="'+id+'">Objetivo e historial</button><a class="btn sm" href="https://www.discogs.com/sell/release/'+id+'" target="_blank" rel="noopener noreferrer">Ver en Discogs</a>':'<button class="btn sm" data-f22-identify="'+esc(d.id)+'">Ver ficha</button>')+'</div></div></article>';
    }).join(''):'<p class="note">No hay deseos con este filtro.</p>';
    rows.querySelectorAll('[data-f22-goal]').forEach(function(b){b.onclick = function(){precioAnotadoF22(b.dataset.f22Goal);};});
    rows.querySelectorAll('[data-f22-identify]').forEach(function(b){b.onclick = function(){openDetail(b.dataset.f22Identify);};});
    s.querySelector('#f22BuyPrev').disabled=enCurso||!pagina;s.querySelector('#f22BuyNext').disabled=enCurso||(pagina+1)*F22_MAX_EDICIONES>=all.length;s.querySelector('#f22BuyRange').textContent=all.length?(pagina*F22_MAX_EDICIONES+1)+'–'+Math.min((pagina+1)*F22_MAX_EDICIONES,all.length)+' de '+all.length:'0 deseos';
    go.disabled=enCurso||!hayDiscogs()||!vis.some(releaseDeseoF22);stop.disabled=!enCurso;
  }
  go.onclick = async function(){
    if(enCurso||!contextoValido()||!hayDiscogs())return;
    var ids=Array.from(new Set(todas().slice(pagina*F22_MAX_EDICIONES,(pagina+1)*F22_MAX_EDICIONES).map(releaseDeseoF22).filter(Boolean))),t=++turno,ok=0,mal=0;
    enCurso=true;pinta();
    for(var i=0;i<ids.length;i++){
      if(t!==turno||!s.isConnected||!contextoValido())break;
      var id=ids[i];estado.textContent='Consultando '+(i+1)+' de '+ids.length+'…';
      try{var raw=await dgGet('marketplace/stats/'+id+'?curr_abbr=EUR');if(t!==turno||!s.isConnected||!contextoValido())break;var m=mercadoF22(raw,id,Date.now());precios.set(id,m);fallos.delete(id);ok++;}
      catch(e){if(t!==turno||!s.isConnected||!contextoValido())break;precios.delete(id);fallos.add(id);mal++;}
    }
    if(t===turno&&s.isConnected){enCurso=false;estado.textContent=contextoValido()?ok+' consultas válidas · '+mal+' no disponibles. Caducan en 6 horas.':'La conexión ha cambiado.';pinta();}
  };
  stop.onclick = function(){turno++;enCurso=false;estado.textContent='Consulta detenida.';pinta();};
  s.querySelector('#f22BuySearch').oninput = s.querySelector('#f22BuyFilter').onchange = function(){pagina=0;pinta();};
  s.querySelector('#f22BuyPrev').onclick = function(){pagina--;pinta();};s.querySelector('#f22BuyNext').onclick = function(){pagina++;pinta();};
  if(!hayDiscogs())estado.textContent='Conecta Discogs en Ajustes para consultar precios.';
  refrescarRadarCompraF22=pinta;var reloj=setInterval(function(){if(!s.isConnected){clearInterval(reloj);return;}if(!enCurso){var caducado=false;precios.forEach(function(v,k){if(!vigenteF22(v,Date.now())){precios.delete(k);caducado=true;}});if(caducado||!contextoValido())pinta();}},60000);pinta();
}

/* Novedades: primera página reciente, de artistas y Masters elegidos.
   Conserva identidad exacta y no presenta una consulta parcial como completa. */
function artistasF22(ds){
  var m=new Map();ds.forEach(function(d){if(!d.artista)return;var k=plain(d.artista),a=m.get(k)||{nombre:d.artista,k:k,n:0,fav:0,ids:new Set()};a.n++;if(d.valoracion>=4)a.fav++;var id=idDiscogsF22(d.discogsArtistId);if(id&&!Edition.contradiccionRelease(d))a.ids.add(id);m.set(k,a);});
  return Array.from(m.values()).sort(function(a,b){return b.fav-a.fav||b.n-a.n||a.nombre.localeCompare(b.nombre);});
}
function identidadArtistaF22(a){
  if(a.ids.size===1)return Promise.resolve(Array.from(a.ids)[0]);
  if(a.ids.size>1)return Promise.reject(Error('Identidad ambigua'));
  return dgGet('database/search?type=artist&per_page=50&q='+encodeURIComponent(a.nombre)).then(function(j){
    var r=(Array.isArray(j.results)?j.results:[]).filter(function(x){return idDiscogsF22(x.id)&&plain(limpiaNombre(x.title))===plain(a.nombre);});
    if(r.length!==1||!j.pagination||j.pagination.pages!==1)throw Error('Identidad de artista no confirmada');return String(r[0].id);
  });
}
function maestrosF22(ds){
  var m=new Map();ds.forEach(function(d){var id=idDiscogsF22(Edition.master(d));if(!id||Edition.contradiccionRelease(d))return;var x=m.get(id)||{id:id,titulo:d.titulo,artista:d.artista,fav:0};x.fav=Math.max(x.fav,d.valoracion||0);m.set(id,x);});
  return Array.from(m.values()).sort(function(a,b){return b.fav-a.fav||a.artista.localeCompare(b.artista)||a.titulo.localeCompare(b.titulo);});
}
function formatoFisicoF22(fmt){
  var v=/\b(?:vinyl|vinilo|lp)\b/i.test(fmt||''),c=/\bcd\b/i.test(fmt||'');return v!==c?(v?'Vinilo':'CD'):'';
}
function estadoNovedadF22(r,ds){
  var exact=r.release&&ds.filter(function(d){return Edition.release(d)===r.release&&!Edition.contradiccionRelease(d);});
  if(exact&&exact.some(function(d){return d.lista!=='deseos';}))return 'Ya tienes este Release';
  if(exact&&exact.some(function(d){return d.lista==='deseos';}))return 'Release en deseos';
  var obra=ds.filter(function(d){return r.master&&Edition.master(d)===r.master||plain(d.artista)===plain(r.artista)&&plain(d.titulo)===plain(r.titulo);});
  if(obra.some(function(d){return d.lista!=='deseos';}))return r.release?'Otra edición o coincidencia de obra en colección':'Obra ya presente o coincidencia por título';
  if(obra.some(function(d){return d.lista==='deseos';}))return 'Obra en deseos';
  return 'No consta coincidencia local';
}
function novedadesArtistaF22(raw,a,anio){
  if(!raw||!Array.isArray(raw.releases)||!raw.pagination||!Number.isInteger(raw.pagination.pages))throw Error('Catálogo incompleto');
  return raw.releases.filter(function(r){return idDiscogsF22(r.id)&&r.role==='Main'&&Number(r.year)>=anio&&Number(r.year)<=new Date().getFullYear()+1&&typeof r.title==='string'&&r.title.trim()&&(['master','release'].includes(r.type))&&(r.type==='master'||formatoFisicoF22(r.format));}).map(function(r){return {artista:a.nombre,titulo:r.title,anio:String(r.year),release:r.type==='release'?String(r.id):'',master:r.type==='master'?String(r.id):idDiscogsF22(r.master_id),formato:formatoFisicoF22(r.format),detalle:r.format||''};});
}
function reedicionesF22(raw,m,anio){
  if(!raw||!Array.isArray(raw.versions)||!raw.pagination||!Number.isInteger(raw.pagination.pages))throw Error('Versiones incompletas');
  return raw.versions.filter(function(r){var y=String(r.released||'').slice(0,4);return idDiscogsF22(r.id)&&/^\d{4}$/.test(y)&&Number(y)>=anio&&Number(y)<=new Date().getFullYear()+1&&formatoFisicoF22(r.major_formats||r.format);}).map(function(r){return {artista:m.artista,titulo:m.titulo,anio:String(r.released).slice(0,4),release:String(r.id),master:m.id,formato:formatoFisicoF22(r.major_formats||r.format),detalle:[r.format,r.label,r.catno,r.country].filter(Boolean).join(' · ')};});
}
function radarNovedadesF22(){
  var contexto=destinoConfig(CFG),token=CFG.discogs,arts=artistasF22(coleccion()),masters=maestrosF22(coleccion()),turno=0,enCurso=false,resultados=[],pa=leerPreferenciaF22('artistas',null),pm=leerPreferenciaF22('masters',[]),filtro='';
  var seleccion=new Set(Array.isArray(pa)?pa.filter(function(x){return typeof x==='string'&&arts.some(function(a){return a.k===x;});}).slice(0,F22_MAX_ARTISTAS):arts.slice(0,Math.min(5,F22_MAX_ARTISTAS)).map(function(a){return a.k;})),selM=new Set(Array.isArray(pm)?pm.filter(function(x){return masters.some(function(m){return m.id===x;});}).slice(0,F22_MAX_MASTERS):[]);
  var s=sheet('Radar de novedades y reediciones','<p class="note">Elige artistas y álbumes. Se consulta una página reciente del catálogo Discogs por selección: cobertura parcial, sin avisos automáticos ni fechas inventadas.</p><button class="btn sm" id="f22Individual">Consulta individual</button><div class="f22-controls"><label>Consultar <select id="f22NewsMode"><option value="artists">Artistas</option><option value="masters">Reediciones de mis discos</option></select></label><label>Desde <select id="f22NewsYears"><option value="1">Último año</option><option value="2">Últimos 2 años</option><option value="5">Últimos 5 años</option></select></label><label>Soporte <select id="f22NewsFormat"><option value="">Todos</option><option>CD</option><option>Vinilo</option></select></label></div><input id="f22NewsSearch" type="search" aria-label="Buscar artistas o discos" placeholder="Buscar…"><div id="f22NewsChoice" class="f22-choice"></div><p id="f22NewsStatus" class="note" role="status"></p><div id="f22NewsResults"></div>', '<button class="btn" id="f22NewsStop" disabled>Detener</button><button class="btn pri" id="f22NewsGo">Consultar seleccionados</button>',true,function(){turno++;clearInterval(reloj);});
  var mode=s.querySelector('#f22NewsMode'),esMaster=function(){return mode.value==='masters';},go=s.querySelector('#f22NewsGo'),stop=s.querySelector('#f22NewsStop'),status=s.querySelector('#f22NewsStatus'),choice=s.querySelector('#f22NewsChoice'),res=s.querySelector('#f22NewsResults'),formato=s.querySelector('#f22NewsFormat'),desde=s.querySelector('#f22NewsYears'),q=s.querySelector('#f22NewsSearch'),fecha=0;
  function valida(){return contexto===destinoConfig(CFG)&&token===CFG.discogs;}
  function lista(){return esMaster()?masters:arts;}
  function set(){return esMaster()?selM:seleccion;}
  function key(x){return esMaster()?x.id:x.k;}
  function pintaSeleccion(){
    var sel=set(),lim=esMaster()?F22_MAX_MASTERS:F22_MAX_ARTISTAS,visible=lista().filter(function(x){return !q.value||plain(esMaster()?x.artista+' '+x.titulo:x.nombre).includes(plain(q.value));});
    visible.sort(function(a,b){return Number(sel.has(key(b)))-Number(sel.has(key(a)));});
    choice.innerHTML='<small>'+sel.size+' de '+lim+' seleccionados'+(visible.length>60?' · acota con el buscador':'')+'</small>'+visible.slice(0,60).map(function(x,i){return '<label><input type="checkbox" data-choice="'+i+'" '+(sel.has(key(x))?'checked':'')+(enCurso?' disabled':'')+'><span>'+esc(esMaster()?x.artista+' · '+x.titulo:x.nombre)+'</span></label>';}).join('');
    choice.querySelectorAll('[data-choice]').forEach(function(b){b.onchange = function(){var x=key(visible[+b.dataset.choice]);if(b.checked&&sel.size>=lim){b.checked=false;status.textContent='Máximo '+lim+' por consulta.';return;}if(b.checked)sel.add(x);else sel.delete(x);if(!guardarPreferenciaF22(esMaster()?'masters':'artistas',Array.from(sel)))status.textContent='Selección válida para esta sesión; no se pudo guardar.';pintaSeleccion();};});
    go.disabled=enCurso||!valida()||!hayDiscogs()||!sel.size;stop.disabled=!enCurso;mode.disabled=enCurso;desde.disabled=enCurso;
  }
  function pintaResultados(){
    if(!valida()){resultados=[];res.textContent='La conexión cambió; vuelve a abrir el radar.';return;}
    if(fecha&&Date.now()-fecha>=F22_TTL){resultados=[];res.textContent='La consulta ha caducado.';return;}
    var fmt=formato.value,ds=DB.discos,vis=resultados.filter(function(r){return !fmt||r.formato===fmt||!r.formato&&!r.release;});
    res.innerHTML=vis.length?vis.map(function(r,i){var estado=estadoNovedadF22(r,ds),href='https://www.discogs.com/'+(r.release?'release/'+r.release:'master/'+r.master);
      return '<article class="f22-news-row"><div><strong>'+esc(r.titulo)+'</strong><small>'+esc(r.artista+' · '+r.anio+(r.formato?' · '+r.formato:' · soporte por confirmar'))+'</small><small>'+esc(r.detalle||'')+'</small><small>'+esc(estado)+'</small></div><div class="f22-card-actions"><a class="btn sm" href="'+href+'" target="_blank" rel="noopener noreferrer">Discogs</a>'+(!readOnly&&escrituraSegura(false)&&!/^Ya tienes este Release|Release en deseos/.test(estado)?'<button class="btn sm" data-f22-want="'+i+'">A deseos</button>':'')+'</div></article>';
    }).join(''):fecha?'<p class="note">No hay resultados en las respuestas recibidas para este filtro.</p>':'';
    res.querySelectorAll('[data-f22-want]').forEach(function(b){b.onclick = async function(){
      var r=vis[+b.dataset.f22Want];if(readOnly||!escrituraSegura(false)||!valida()||!vigenteF22({fecha:fecha},Date.now()))return;
      b.disabled=true;try{
        if(r.release){var raw=await dgGet('releases/'+r.release);if(!s.isConnected||!valida()||readOnly||!escrituraSegura(false))return;validarRespuestaDiscogs({artista:r.artista,titulo:r.titulo,formato:r.formato,discogsMasterId:r.master},raw,r.release);
          var c=Edition.fromDiscogs(raw),fmt=formatoFisicoF22(c.formato);if(!fmt||!c.artista||!c.titulo||r.master&&Edition.master(c)!==r.master||DB.discos.some(function(d){return Edition.release(d)===r.release&&!Edition.contradiccionRelease(d);}))throw Error('Release no acreditado o ya registrado');var n=dgNormaliza(raw);
          openForm(null,'deseos',Object.assign({},n,{formato:fmt,discogs:'https://www.discogs.com/release/'+r.release,discogsArtistId:c.discogsArtistId,anioEdicion:String(raw.year||''),wishScope:'release',portada:arteSeguroF15({portada:n.portada},true)}));
        }else openForm(null,'deseos',{artista:r.artista,titulo:r.titulo,'año':r.anio,discogsMasterId:r.master,wishScope:'work'});
      }catch(e){status.textContent='No se pudo verificar esa edición. No se modificó la colección.';}finally{if(b.isConnected)b.disabled=false;}
    };});
  }
  go.onclick = async function(){
    if(enCurso||!valida()||!hayDiscogs())return;var t=++turno,modo=esMaster(),elegidos=lista().filter(function(a){return set().has(key(a));}).slice(0,modo?F22_MAX_MASTERS:F22_MAX_ARTISTAS),anio=new Date().getFullYear()-Number(desde.value)+1,mal=0,ok=0,vis=new Map();
    resultados=[];fecha=0;enCurso=true;pintaSeleccion();pintaResultados();
    for(var i=0;i<elegidos.length;i++){
      if(t!==turno||!s.isConnected||!valida())break;var a=elegidos[i];status.textContent='Consultando '+(i+1)+' de '+elegidos.length+'…';
      try{var rows;if(modo){rows=reedicionesF22(await dgGet('masters/'+a.id+'/versions?sort=released&sort_order=desc&per_page=50'),a,anio);}else{var id=await identidadArtistaF22(a);if(t!==turno||!s.isConnected||!valida())break;rows=novedadesArtistaF22(await dgGet('artists/'+id+'/releases?sort=year&sort_order=desc&per_page=50'),a,anio);}
        if(t!==turno||!s.isConnected||!valida())break;rows.forEach(function(r){vis.set(r.release?'r:'+r.release:'m:'+r.master,r);});ok++;
      }catch(e){if(t!==turno||!s.isConnected||!valida())break;mal++;}
    }
    if(t===turno&&s.isConnected){enCurso=false;fecha=Date.now();resultados=Array.from(vis.values()).sort(function(a,b){return Number(b.anio)-Number(a.anio)||a.artista.localeCompare(b.artista)||a.titulo.localeCompare(b.titulo);});status.textContent=ok+' catálogos consultados · '+mal+' no disponibles · cobertura parcial.';pintaSeleccion();pintaResultados();}
  };
  s.querySelector('#f22Individual').onclick = buscarNovedades;
  stop.onclick = function(){turno++;enCurso=false;status.textContent='Consulta detenida.';pintaSeleccion();};mode.onchange = function(){q.value='';pintaSeleccion();};q.oninput = pintaSeleccion;formato.onchange = pintaResultados;
  if(!hayDiscogs())status.textContent='Conecta Discogs o usa la consulta individual.';
  var reloj=setInterval(function(){if(!s.isConnected){clearInterval(reloj);return;}if(!enCurso&&fecha&&Date.now()-fecha>=F22_TTL)pintaResultados();},60000);pintaSeleccion();
}

/* Eversolo F22 — enlace opcional de solo lectura, sesión explícita.
   No se envían credenciales de Discoteca al equipo; no se controla volumen,
   fuentes ni reproducción. No se crea una escucha automática. */
var F22_BRIDGE='http://127.0.0.1:8765/v1/status';
function validarEversoloF22(raw,ahora){
  if(!raw||raw.schema!==1||!Number.isFinite(raw.observed)||raw.observed>ahora+5000||ahora-raw.observed>60000||!['idle','playing','paused','unknown'].includes(raw.state))return null;
  function t(v){return typeof v==='string'?v.trim().slice(0,240):'';}
  function n(v,max){return typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=max?v:null;}
  var source=t(raw.source),analog=/phono|line[ -]?in|analog|rca|\baux\b/i.test(source),usable=!analog&&['playing','paused'].includes(raw.state),duration=usable?n(raw.duration,86400):null,position=usable?n(raw.position,86400):null;
  if(!duration||position===null||position>duration)position=null;
  return {model:t(raw.model),firmware:t(raw.firmware),source:source,state:raw.state,track:usable?t(raw.track):'',artist:usable?t(raw.artist):'',album:usable?t(raw.album):'',observed:raw.observed,duration:duration,position:position,volume:n(raw.volume,100),muted:typeof raw.muted==='boolean'?raw.muted:null};
}
function candidatosEversoloF22(s,ds){
  if(!s||!s.artist||!s.album||!['playing','paused'].includes(s.state))return [];
  // No se infiere un Release físico de metadatos de reproducción. Todas las
  // ediciones de la obra coincidente requieren selección explícita.
  return ds.filter(function(d){return d.lista!=='deseos'&&Edition.text(d.artista)===Edition.text(s.artist)&&Edition.text(d.titulo)===Edition.text(s.album);});
}
function tiempoObservadoF22(anterior,siguiente){
  if(!anterior||!siguiente||anterior.state!=='playing'||siguiente.state!=='playing'||!anterior.artist||!anterior.album||!anterior.track||anterior.artist!==siguiente.artist||anterior.album!==siguiente.album||anterior.track!==siguiente.track||anterior.source!==siguiente.source||anterior.position===null||siguiente.position===null)return 0;
  var dt=(siguiente.observed-anterior.observed)/1000,dp=siguiente.position-anterior.position;
  return dt>0&&dt<=15&&dp>0&&dp<=dt+2?Math.min(dt,dp):0;
}
function tiempoEversoloF22(n){if(n==null)return '—';var v=Math.floor(n);return Math.floor(v/60)+':'+String(v%60).padStart(2,'0');}
function eversoloF22(){
  var conectado=false,turno=0,timer=null,ctrl=null,actual=null,elegido='',contexto=destinoConfig(CFG),clave='',manual=false,observado=0;
  var s=sheet('Eversolo · Escucha conectada','<div class="f22-device-head"><span class="f22-device-mark">'+I.disc+'</span><div><h3>Eversolo Play CD</h3><span class="f22-device-status" id="f22DeviceStatus" role="status">Sin conexión · integración experimental</span></div></div><details class="f22-device-setup" open><summary>Conectar el equipo</summary><p class="note">Ejecuta el puente de solo lectura en tu Mac, dentro de la misma red que Eversolo. Funciona de forma local; la compatibilidad con tu firmware se debe verificar. No se guarda el código.</p><div class="f22-controls"><label>Código del puente<input id="f22Pair" type="password" maxlength="64" autocomplete="off" placeholder="Código de sesión"></label><button class="btn pri" id="f22Connect">Conectar</button><button class="btn" id="f22Disconnect" disabled>Desconectar</button></div><details><summary>Alternativa si el navegador bloquea la conexión local</summary><p class="note">Ejecuta el puente con la opción --snapshot y pega el JSON recién generado. Es una lectura puntual, no una conexión en directo.</p><textarea id="f22Snapshot" aria-label="Lectura JSON del equipo" rows="3" maxlength="10000"></textarea><button class="btn sm" id="f22Import">Leer captura</button></details><a class="btn sm" href="https://github.com/chollomaton/discoteca/blob/main/integrations/eversolo/README.md" target="_blank" rel="noopener noreferrer">Instrucciones del puente</a></details><section id="f22Playing" class="f22-playing" aria-label="Reproducción"></section><div class="f22-controls"><button class="btn" id="f22Expand" aria-pressed="false">Vista ampliada</button></div><div id="f22Match"></div><p class="note">Un CD puede compartir metadatos con otras ediciones; la entrada phono no identifica un vinilo. Selecciona tu ejemplar antes de registrar una escucha.</p>',null,true,parar);
  var estado=s.querySelector('#f22DeviceStatus'),pair=s.querySelector('#f22Pair'),connect=s.querySelector('#f22Connect'),disconnect=s.querySelector('#f22Disconnect'),playing=s.querySelector('#f22Playing'),match=s.querySelector('#f22Match');
  function parar(){turno++;conectado=false;clave='';clearTimeout(timer);if(ctrl)ctrl.abort();ctrl=null;actual=null;elegido='';manual=false;observado=0;if(s&&s.isConnected){pair.value='';connect.disabled=false;disconnect.disabled=true;estado.textContent='Desconectado';pinta();}}
  function pinta(){
    if(!s.isConnected)return;if(contexto!==destinoConfig(CFG)){if(conectado||actual)parar();estado.textContent='La colección cambió. Vuelve a abrir la conexión.';connect.disabled=true;playing.replaceChildren();match.replaceChildren();return;}
    if(actual&&Date.now()-actual.observed>60000){actual=null;elegido='';observado=0;}
    if(!actual){playing.innerHTML='<div class="f22-player-empty">'+I.disc+'<p>Sin lectura del equipo</p></div>';match.replaceChildren();return;}
    var a=actual,candidatos=candidatosEversoloF22(a,coleccion()),d=coleccion().find(function(x){return x.id===elegido;});
    if(!manual&&(!d||!candidatos.includes(d))){elegido='';d=null;}
    var arte=d?portadaLocalF15(d,true):candidatos.length===1?portadaLocalF15(candidatos[0],true):'<div class="f15-art-placeholder">'+I.disc+'</div>';
    var label={playing:'Reproduciendo',paused:'Pausa',idle:'En espera',unknown:'Estado no identificado'}[a.state];
    var artNode=playing.querySelector('.f22-player-art');
    if(!artNode){playing.innerHTML='<div class="f22-player-art"></div><div class="f22-player-main"></div>';artNode=playing.querySelector('.f22-player-art');}
    if(artNode.f22Arte!==arte){artNode.innerHTML=arte;artNode.f22Arte=arte;}
    playing.querySelector('.f22-player-main').innerHTML='<small>'+esc(label+(a.source?' · '+a.source:''))+'</small><h3>'+esc(a.track||a.album||'Metadatos no disponibles')+'</h3><p>'+esc([a.artist,a.album&&a.album!==a.track?a.album:''].filter(Boolean).join(' · '))+'</p>'+(a.duration&&a.position!==null?'<progress max="'+a.duration+'" value="'+a.position+'" aria-label="Progreso de pista"></progress><small>'+tiempoEversoloF22(a.position)+' / '+tiempoEversoloF22(a.duration)+'</small>':'')+'<div class="f22-device-meta">'+(a.volume!==null?'<span>Volumen: '+a.volume+' %'+(a.muted?' · Silencio':'')+'</span>':'')+(a.model?'<span>'+esc(a.model)+'</span>':'')+(a.firmware?'<span>Firmware '+esc(a.firmware)+'</span>':'')+(observado>0?'<span>Avance observado: '+tiempoEversoloF22(observado)+'</span>':'')+'</div>';
    var list=manual?coleccion():candidatos;
    var currentMatch=match.querySelector('#f22MatchSelect');
    var optionSig=list.map(function(x){return x.id;}).join('|');
    // Preserve focus/selection across poll updates when the candidate set is unchanged.
    if(!currentMatch||currentMatch.dataset.sig!==optionSig||currentMatch.dataset.manual!==String(manual)){
      match.innerHTML='<div class="f22-controls"><label>'+ (manual?'Escoger mi ejemplar manualmente':'Coincidencias de obra (edición por confirmar)')+'<select id="f22MatchSelect"><option value="">Selecciona un disco</option>'+list.slice(0,1500).map(function(x){return '<option value="'+esc(x.id)+'">'+esc(x.artista+' · '+x.titulo+' · '+x.formato+(Edition.release(x)?' · '+Edition.release(x):''))+'</option>';}).join('')+'</select></label><button class="btn sm" id="f22Manual">'+(manual?'Ver coincidencias':'Elegir manualmente')+'</button></div><div class="f22-controls"><button class="btn" id="f22OpenRecord">Abrir ficha</button><button class="btn pri" id="f22Log">Registrar escucha de hoy</button></div>';
      currentMatch=match.querySelector('#f22MatchSelect');currentMatch.dataset.sig=optionSig;currentMatch.dataset.manual=String(manual);
      currentMatch.onchange = function(){elegido=currentMatch.value;pinta();};
      match.querySelector('#f22Manual').onclick = function(){manual=!manual;elegido='';pinta();};
      match.querySelector('#f22OpenRecord').onclick = function(){var x=coleccion().find(function(z){return z.id===elegido;});if(x)openDetail(x.id);};
      match.querySelector('#f22Log').onclick = function(){var x=coleccion().find(function(z){return z.id===elegido;});if(!x||!actual||Date.now()-actual.observed>60000||contexto!==destinoConfig(CFG)||readOnly||!escrituraSegura(false)||escuchadoHoy(x))return;if(!confirm('¿Registrar la escucha de hoy de '+x.titulo+' ('+x.formato+')?'))return;marcarEscucha(x.id);paintCol();pinta();};
    }
    if(currentMatch.value!==elegido)currentMatch.value=elegido;
    match.querySelector('#f22OpenRecord').disabled=!d;
    var b=match.querySelector('#f22Log');b.disabled=!d||readOnly||!escrituraSegura(false)||escuchadoHoy(d)||Date.now()-a.observed>60000;b.textContent=d&&escuchadoHoy(d)?'Escuchado hoy':'Registrar escucha de hoy';
  }
  function lectura(raw,puntual){
    var a=validarEversoloF22(raw,Date.now());if(!a)throw Error('Lectura incompatible o caducada');
    if(actual&&(actual.album!==a.album||actual.artist!==a.artist||actual.source!==a.source)){elegido='';manual=false;observado=0;}else if(!puntual)observado+=tiempoObservadoF22(actual,a);
    actual=a;estado.textContent=(puntual?'Lectura puntual':'Conectado · lectura experimental')+' · '+new Date(a.observed).toLocaleTimeString('es-ES');pinta();
  }
  async function consultar(t){
    if(!conectado||t!==turno||!s.isConnected)return;
    if(document.hidden){timer=setTimeout(function(){consultar(t);},5000);return;}
    ctrl=new AbortController();var c=ctrl,l=setTimeout(function(){c.abort();},11000);
    try{var r=await fetch(F22_BRIDGE,{method:'GET',headers:{Authorization:'Bearer '+clave},cache:'no-store',credentials:'omit',redirect:'error',signal:c.signal});if(!r.ok)throw Error('Sin conexión');var raw=await r.json();if(t!==turno||!s.isConnected)return;lectura(raw,false);}
    catch(e){if(t!==turno||!s.isConnected)return;parar();estado.textContent='No se pudo conectar o validar la lectura. Comprueba el puente y los permisos de red local.';return;}
    finally{clearTimeout(l);}
    if(conectado&&t===turno&&s.isConnected)timer=setTimeout(function(){consultar(t);},5000);
  }
  connect.onclick = function(){if(conectado)return;var code=pair.value.trim();if(!/^[A-Za-z0-9_-]{20,64}$/.test(code)){estado.textContent='Introduce el código de sesión del puente.';return;}clave=code;pair.value='';conectado=true;connect.disabled=true;disconnect.disabled=false;estado.textContent='Conectando…';consultar(++turno);};
  s.querySelector('#f22Expand').onclick = function(){var on=s.querySelector('.sheet').classList.toggle('f22-device-expanded');this.setAttribute('aria-pressed',String(on));this.textContent=on?'Vista normal':'Vista ampliada';};
  disconnect.onclick = parar;s.querySelector('#f22Import').onclick = function(){var campo=s.querySelector('#f22Snapshot'),raw;try{raw=JSON.parse(campo.value);if(!validarEversoloF22(raw,Date.now()))throw Error('No válida');parar();lectura(raw,true);campo.value='';timer=setTimeout(function(){actual=null;elegido='';estado.textContent='Lectura puntual caducada.';pinta();},Math.max(1,60000-(Date.now()-actual.observed)));}catch(e){estado.textContent='Captura no válida o demasiado antigua.';}};
  pinta();
}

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
      var x=resultados.get(otro);if(!x){x={grupo:g,razones:[],creditos:0,sellos:0,discogs:0};resultados.set(otro,x);}
      x.razones.push(r);if(r.tipo==='credito'){x.creditos++;if(r.fuente==='Discogs')x.discogs++;}else x.sellos++;
    });
  });
  return Array.from(resultados.values()).sort(function(a,b){return b.discogs-a.discogs||b.creditos-a.creditos||b.sellos-a.sellos||a.grupo.nombre.localeCompare(b.grupo.nombre,'es')||a.grupo.clave.localeCompare(b.grupo.clave);});
}
function labelUniversoF24(g){return g.nombre+(g.artistId?' · Discogs '+g.artistId+(g.sinId?' · agrupación por nombre':''):' · nombre local');}
function resumenConexionF24(x){
  return [x.creditos?x.creditos+(x.creditos===1?' crédito coincidente':' créditos coincidentes'):'',x.sellos?x.sellos+(x.sellos===1?' sello común':' sellos comunes'):''].filter(Boolean).join(' · ');
}
function evidenciaUniversoF24(base,x){
  var pagina=0,razones=x.razones.slice().sort(function(a,b){return (a.fuente==='Discogs'?0:a.tipo==='credito'?1:2)-(b.fuente==='Discogs'?0:b.tipo==='credito'?1:2)||a.nombre.localeCompare(b.nombre,'es');});
  var s=sheet('Por qué están conectados','<div class="f24-evidence-title"><strong>'+esc(base.nombre)+'</strong><span>↔</span><strong>'+esc(x.grupo.nombre)+'</strong></div><p class="note">Coincidencias registradas, no colaboraciones ni identidades personales demostradas. Los créditos de Discogs se vinculan al Release exacto; los sellos proceden de la ficha local.</p><div id="f24EvidenceRows"></div><div class="f24-pager"><button type="button" class="btn" id="f24EvPrev">Anterior</button><span id="f24EvPage" role="status"></span><button type="button" class="btn" id="f24EvNext">Siguiente</button></div>',null,true);
  function paint(){
    var visibles=razones.slice(pagina*5,pagina*5+5),act=[];
    function columna(g,r){
      var filas=Array.from(r.porGrupo.get(g.clave).values()),i=act.push(function(){listaLocalF15('Discos · '+r.nombre,filas.map(function(f){return f.d;}),r.rol+' · '+r.fuente);})-1;
      return '<div class="f24-evidence-side"><h5>'+esc(g.nombre)+'</h5>'+filas.slice(0,3).map(function(f){var j=act.push(function(){openDetail(f.d.id);})-1;
        var link=r.fuente==='Discogs'&&/^[1-9]\d*$/.test(f.referencia)?'<a href="https://www.discogs.com/release/'+f.referencia+'" target="_blank" rel="noopener noreferrer">Release '+f.referencia+'</a>':r.fuente==='MusicBrainz'&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(f.referencia)?'<a href="https://musicbrainz.org/release/'+f.referencia+'" target="_blank" rel="noopener noreferrer">Release MusicBrainz</a>':'';
        return '<div class="f24-evidence-album"><button type="button" data-f24-evidence="'+j+'">'+esc(f.d.titulo||'Sin título')+'</button>'+link+'</div>';
      }).join('')+(filas.length>3?'<button class="btn sm" type="button" data-f24-evidence="'+i+'">Ver los '+filas.length+' discos</button>':'')+'</div>';
    }
    s.querySelector('#f24EvidenceRows').innerHTML=visibles.map(function(r){return '<article class="f24-evidence"><header><div><h4>'+esc(r.nombre)+'</h4><small>'+esc(r.rol+' · '+r.fuente)+'</small></div><span class="f24-relation-label '+(r.tipo==='credito'?'f24-credit':'f24-label')+'">'+(r.tipo==='credito'?'Coincidencia de nombre':'Sello local')+'</span></header><div class="f24-evidence-grid">'+columna(base,r)+columna(x.grupo,r)+'</div></article>';}).join('');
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
  var s=sheet('Universo musical','<section class="f24-universe-head"><div><h3>Tu universo musical</h3><p id="f24Coverage"></p></div><button class="btn sm" type="button" id="f24Geo">Mapa geográfico</button></section><div class="f24-universe-tools"><label>Buscar artista<input type="search" id="f24UniverseSearch" placeholder="Nombre del artista…"></label><label>Artista<select id="f24UniverseArtist"></select><small id="f24SearchCount" role="status"></small></label><label>Conexiones<select id="f24UniverseType"><option value="todo">Todas</option><option value="credito">Créditos</option><option value="sello">Sellos</option></select></label></div><div class="f24-universe-nav"><button type="button" id="f24UniverseBack" class="btn sm">‹ Volver</button><button type="button" id="f24UniverseAlbums" class="btn sm">Discos del artista</button><span id="f24UniverseCount" role="status"></span></div><div id="f24UniverseGraph" class="f24-universe-graph" aria-label="Red de artistas"></div><div class="f24-legend"><span><i class="f24-credit-dot"></i>Créditos coincidentes</span><span><i class="f24-label-dot"></i>Sello común</span></div><p class="f24-universe-note">Relaciones a partir de tus datos registrados, sin consultas en directo. Los nombres de créditos pueden tener homónimos; no demuestran una colaboración. No se infieren influencias.</p><div id="f24UniverseRows"></div><div class="f24-pager"><button type="button" class="btn" id="f24UniversePrev">Anterior</button><span id="f24UniversePage" role="status"></span><button type="button" class="btn" id="f24UniverseNext">Siguiente</button></div>',null,true);
  var $=function(q){return s.querySelector(q);};
  $('.sheet').classList.add('f24-universe-sheet');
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
      var lineas=vis.map(function(x,i){var p=puntos[i];return '<line x1="50" y1="50" x2="'+p[0]+'" y2="'+p[1]+'" class="'+(x.creditos?'f24-edge-credit':'f24-edge-label')+'"/>';}).join('');
      graf.innerHTML='<svg class="f24-network-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+lineas+'</svg><button class="f24-node f24-center" type="button" aria-label="'+esc('Ver discos de '+labelUniversoF24(base))+'">'+arte(base)+'<strong>'+esc(base.nombre)+'</strong><small>'+base.discos.length+' discos</small></button>'+vis.map(function(x,i){var p=puntos[i],g=x.grupo;return '<button type="button" class="f24-node f24-neighbor" style="--f24-x:'+p[0]+'%;--f24-y:'+p[1]+'%" data-f24-neighbor="'+i+'" aria-label="'+esc('Explorar '+labelUniversoF24(g)+' · '+resumenConexionF24(x))+'">'+arte(g)+'<strong>'+esc(g.nombre)+'</strong><small>'+x.razones.length+(x.razones.length===1?' vínculo':' vínculos')+'</small></button>';}).join('')+(!vis.length?'<div class="f24-universe-empty">No hay conexiones registradas con este filtro.</div>':'');
      graf.querySelector('.f24-center').onclick = function(){listaLocalF15(base.nombre,base.discos,labelUniversoF24(base));};
      graf.querySelectorAll('[data-f24-neighbor]').forEach(function(b){b.onclick = function(){navegar(vis[+b.dataset.f24Neighbor].grupo);};});
    }
    $('#f24UniverseRows').innerHTML=vis.map(function(x,i){
      var muestras=x.razones.slice(0,2).map(function(r){return r.nombre+' · '+r.rol;}).join(' / ');
      return '<article class="f24-related"><div><strong>'+esc(labelUniversoF24(x.grupo))+'</strong><small>'+esc(resumenConexionF24(x))+'</small><p>'+esc(muestras)+'</p></div><div class="f24-related-actions"><button type="button" class="btn sm" data-f24-why="'+i+'">Ver conexión</button><button type="button" class="btn sm" data-f24-go="'+i+'">Explorar</button></div></article>';
    }).join('')||'<p class="note">Prueba otro artista o tipo de conexión. Los créditos que no están vinculados a una edición no se usan.</p>';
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
