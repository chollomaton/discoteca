/* ============================================================
   13. ARCHIVO Y SINCRONIZACIÓN
   ============================================================ */
var K_APARIENCIA_F15='discoteca.apariencia.f15';
function aparienciaF15(){
  var a={};try{a=JSON.parse(localStorage.getItem(K_APARIENCIA_F15)||'{}')||{};}catch(e){}
  return {visual:a.visual==='clasica'?'clasica':'premium',densidad:['compacta','equilibrada','grande'].includes(a.densidad)?a.densidad:'equilibrada',estudio:a.estudio===true,concentracion:a.concentracion===true};
}
function aplicarAparienciaF15(cambio){
  var a=aparienciaF15();if(cambio){
    a=Object.assign(a,cambio);
    if(!['compacta','equilibrada','grande'].includes(a.densidad))a.densidad='equilibrada';
    a.estudio=a.estudio===true;a.concentracion=a.concentracion===true;
    try{localStorage.setItem(K_APARIENCIA_F15,JSON.stringify(a));}catch(e){}
  }
  document.documentElement.dataset.visual=a.visual;
  document.documentElement.dataset.densidad=a.densidad;
  document.documentElement.dataset.estudio=a.estudio?'si':'no';
  document.documentElement.dataset.concentracion=a.concentracion?'si':'no';
  if(typeof aplicarPaletaF16==='function')aplicarPaletaF16();
  if(typeof reorganizarNavF17==='function')reorganizarNavF17();
  if(cambio&&Object.prototype.hasOwnProperty.call(cambio,'visual')&&view==='db'){busquedaAjustesF17='';paintDb();}
  return a;
}
function controlesAparienciaF15(){
  var a=aparienciaF15();
  return '<div class="card f15-apariencia"><div class="fila"><div><div class="ft">Diseño de Discoteca</div><div class="fs">Elige la presentación de tu biblioteca.</div></div><button type="button" class="btn sm" id="f15Visual">'+(a.visual==='premium'?'Volver a clásica':'Usar Signature Edition')+'</button></div><div class="fila"><div><div class="ft">Tamaño de las portadas</div><div class="fs">Preferencia de este dispositivo</div></div><div class="seg" id="f15Densidad" aria-label="Tamaño de portadas">'
    +[['compacta','Compacta'],['equilibrada','Equilibrada'],['grande','Cinemática']].map(function(x){return '<button type="button" data-density="'+x[0]+'" aria-pressed="'+(x[0]===a.densidad)+'" class="'+(x[0]===a.densidad?'on':'')+'">'+x[1]+'</button>';}).join('')
    +'</div></div>'+controlesRetomarF18(a.visual)+'<div class="fila"><div><div class="ft">Ficha estudio</div><div class="fs">Portada protagonista y ambiente de color. Sin cambiar tus datos.</div></div><button type="button" class="btn sm" id="f15Estudio" aria-pressed="'+a.estudio+'">'+(a.estudio?'Activada':'Activar')+'</button></div><div class="fila"><div><div class="ft">Modo concentración</div><div class="fs">Oculta resúmenes y sugerencias, no los avisos de sincronización.</div></div><button type="button" class="btn sm" id="f15Concentracion" aria-pressed="'+a.concentracion+'">'+(a.concentracion?'Activado':'Activar')+'</button></div><div class="fila"><div><div class="ft">Audiophile Edition</div><div class="fs">Historial, Discogs, compra y paletas</div></div><button type="button" class="btn sm" id="f16Centro">Abrir herramientas</button></div><div class="fila"><button type="button" class="btn sm" id="f15ResetVista">Restablecer filtros y vista</button></div></div>';
}
function alternarConcentracionF15(){
  var a=aplicarAparienciaF15({concentracion:!aparienciaF15().concentracion}),b=document.getElementById('f15Concentracion');
  if(b){b.setAttribute('aria-pressed',String(a.concentracion));b.textContent=a.concentracion?'Activado':'Activar';}
  return a;
}
function enlazarAparienciaF15(box){
  var centro=box.querySelector('#f16Centro');if(centro)centro.onclick = centroF16;
  var visual=box.querySelector('#f15Visual');if(visual)visual.onclick = function(){var a=aplicarAparienciaF15({visual:aparienciaF15().visual==='premium'?'clasica':'premium'});visual.textContent=a.visual==='premium'?'Volver a clásica':'Usar Signature Edition';};
  var foco=box.querySelector('#f15Concentracion');if(foco)foco.onclick = alternarConcentracionF15;
  var reset=box.querySelector('#f15ResetVista');if(reset)reset.onclick = function(){borrarVistaF18();aplicarFiltros({});};
  var retomar=box.querySelector('#f18Retomar');if(retomar)retomar.onclick = function(){var on=!retomarF18();try{localStorage.setItem(K_RETOMAR_F18,on?'si':'no');}catch(e){return;}if(!on)borrarVistaF18();retomar.setAttribute('aria-pressed',String(on));retomar.textContent=on?'Activado':'Desactivado';};
  box.querySelectorAll('[data-density]').forEach(function(b){b.onclick = function(){
    aplicarAparienciaF15({densidad:b.dataset.density});
    box.querySelectorAll('[data-density]').forEach(function(x){var on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-pressed',String(on));});
  };});
  var est=box.querySelector('#f15Estudio');if(est)est.onclick = function(){var a=aplicarAparienciaF15({estudio:est.getAttribute('aria-pressed')!=='true'});est.setAttribute('aria-pressed',String(a.estudio));est.textContent=a.estudio?'Activada':'Activar';};
}
function paintDb(){
  var box = document.getElementById('dbBody');
  if(!box) return;
  var focoBusqueda=document.activeElement&&document.activeElement.id==='f17SettingsSearch',seleccionBusqueda=focoBusqueda?[document.activeElement.selectionStart,document.activeElement.selectionEnd]:null;
  var estados = {
    local:['Sin conectar', 'var(--orange)'], ok:['Al día', 'var(--green)'],
    pend:['Cambios sin subir', 'var(--orange)'], busy:['Sincronizando', 'var(--blue)'],
    err:['Error', 'var(--red)'], off:['Sin conexión', 'var(--txt3)']
  };
  var est = estados[syncState] || estados.local;
  var conocida=DB.discos.length>0||cargaColeccion==='empty_confirmed';
  var pesoDatos = conocida?new Blob([JSON.stringify(DB.discos)]).size:null;
  var instalada = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches;
  var ultCopia = '';
  try{ ultCopia = localStorage.getItem('discoteca.ultimaCopia') || ''; }catch(e){}
  var diasCopia = ultCopia ? Math.floor((Date.now() - new Date(ultCopia).getTime()) / 86400000) : null;
  var tema = temaActual();

  var seccion = function(icono, titulo, sub){
    return '<div class="secc"><div class="si">' + icono + '</div><div><h3>' + titulo + '</h3>'
      + (sub ? '<div class="ss">' + sub + '</div>' : '') + '</div></div>';
  };

  box.innerHTML =
    /* ---- estado ---- */
    '<div class="estado ' + syncState + '">'
      + '<div class="ehd"><div class="epunto"></div><div class="etxt">'
      + '<div class="et">' + est[0] + '</div>'
      + '<div class="es">' + (configurado()
          ? esc(CFG.owner + '/' + CFG.repo) + ' › ' + esc(CFG.path)
          : (conocida?'Última copia disponible · modo consulta':'Conecta GitHub para cargar tu colección')) + '</div>'
      + '</div>' + (configurado()
          ? '<button type="button" class="btn sm" data-a="sync">' + I.refresh + 'Sincronizar</button>'
          : '<button type="button" class="btn pri sm" data-a="cfg">Conectar</button>') + '</div>'
      + '<div class="efilas">'
        + '<div><span>Discos</span><b>' + (!DB.discos.length&&cargaColeccion!=='empty_confirmed'?'Sin confirmar':DB.discos.length) + '</b></div>'
        + '<div><span>Última sincronía</span><b>' + (lastSync ? fdate(lastSync) : '—') + '</b></div>'
        + '<div><span>Último cambio</span><b>' + fdate(DB.actualizado) + '</b></div>'
        + '<div><span>Tamaño</span><b>' +(conocida?bytes(pesoDatos):'Sin confirmar')+ '</b></div>'
      + '</div>'
      + (syncMsg ? '<div class="emsg">' + esc(syncMsg) + '</div>' : '')
      + (configurado() ? '<div class="epie">'
          + '<a href="https://github.com/' + esc(CFG.owner) + '/' + esc(CFG.repo)
          + '/commits/' + esc(CFG.branch) + '/' + esc(CFG.path) + '" target="_blank" rel="noopener">'
          + I.clock + 'Historial de cambios</a>'
          + '<button type="button" class="lnk ext" data-a="cfg">' + I.key + 'Token y repositorio</button>'
          + '<button type="button" class="lnk ext" data-a="maquina">' + I.refresh + 'Máquina del tiempo</button></div>' : '')
    + '</div>'

    + seccion(I.key, 'Privacidad y mantenimiento')
    + '<div class="card"><div class="fila"><div><div class="ft">' + (CFG.repoPrivado ? 'Repositorio de datos privado' : 'Privacidad de los datos sin verificar') + '</div>'
    + '<div class="fs">Comprueba la visibilidad con Probar en Token y repositorio. Un repositorio público permite leer la colección. Las copias locales también contienen datos personales.</div></div></div>'
    + '<div class="fila"><div><div class="ft">' + 'Claves guardadas en este dispositivo' + '</div>'
    + '<div class="fs">Desconectar borra las claves guardadas aquí. Revoca el token en GitHub si pierdes el dispositivo.</div></div></div></div>'
    + '<div class="dbact">' + accion(I.save, 'Proteger almacenamiento local', 'Solicita al navegador que conserve los datos sin conexión. No sustituye una copia descargada.', 'almacen', '', 'Proteger') + '</div>'
    + '<div class="dbact">' + accion(I.aguja, 'Rendimiento local', 'Medidas de esta sesión, sin enviar información a nadie.', 'rendimientoLocal', '', 'Consultar') + '</div>'

    /* ---- apariencia ---- */
    + seccion(I.eye, 'Apariencia')
    + '<div class="card"><div class="fila"><div><div class="ft">Tema</div>'
      + '<div class="fs">Automático sigue lo que tengas puesto en el sistema</div></div>'
      + '<div class="seg" id="segTema">'
        + ['claro:Claro', 'oscuro:Oscuro', 'auto:Automático'].map(function(o){
            var q = o.split(':');
            return '<button type="button" data-t="' + q[0] + '"' + (tema === q[0] ? ' class="on"' : '') + '>' + q[1] + '</button>';
          }).join('')
      + '</div></div></div>' + controlesAparienciaF15()

    /* ---- copias ---- */
    + seccion(I.save, 'Copias de seguridad', diasCopia === null
        ? 'Aún no has descargado ninguna copia en este dispositivo'
        : (diasCopia === 0 ? 'Última copia: hoy'
          : 'Última copia el ' + fdate(ultCopia).split(',')[0] + ' · hace ' + diasCopia + (diasCopia === 1 ? ' día' : ' días')))
    + (diasCopia !== null && diasCopia > 30
        ? '<div class="warnb">' + I.warn + '<span>Hace más de un mes que no descargas una copia. '
          + 'Tus datos están en GitHub con su historial, pero una copia local no está de más.</span></div>' : '')
    + '<div class="dbact">'
      + accion(I.search, 'Diagnóstico de colección', 'Revisa duplicados y datos incompletos sin modificar fichas.', 'calidad', '', 'Revisar')
      + (leerBorradorConflicto() ? accion(I.warn, 'Borrador de conflicto local', 'Exporta los cambios de esta pestaña. No se fusionan automáticamente.', 'borradorConflicto', '', 'Descargar') : '')
      + accion(I.down, 'Descargar copia', 'Un JSON con toda la colección. En el iPhone se abre la hoja de compartir.', 'bak', '', 'Descargar')
      + accion(I.key, 'Copia cifrada de credenciales', 'Opcional, independiente de los discos. Protegida mediante contraseña.', 'copiaCred', '', 'Abrir')
      + accion(I.save, 'Historial de recuperación', 'Hasta seis puntos locales verificados. Descarga una versión anterior sin modificar la colección.', 'historialRec', '', 'Consultar')
      + accion(I.down, 'Copia anterior a la última operación', 'Descarga el estado previo a una restauración, cambio de conexión o vaciado.', 'recuperacion', '', 'Descargar anterior')
      + accion(I.save, 'Deshacer la última restauración', 'Recupera el checkpoint previo. También guarda el estado actual.', 'deshacerCopia', '', 'Recuperar')
      + '<p id="checkpointFecha"></p>'
      + accion(I.up, 'Restaurar copia', 'Valida y fusiona un JSON. Los borrados también se restauran; guarda una copia previa automáticamente.', 'impbak', '', 'Seleccionar JSON')
    + '</div>'

    /* ---- importar y exportar ---- */
    + seccion(I.layers, 'Importar y exportar')
    + '<div class="dbact">'
      + accion(I.down, 'Importar CSV de Discogs', 'Añade solo lo que falte: los repetidos se descartan y los dudosos te los pregunto.', 'csv', '', 'Seleccionar CSV')
      + accion(I.file, 'Exportar CSV', 'Con las columnas de Discogs más tus campos propios.', 'expcsv', '', 'Exportar')
    + '</div>'

    /* ---- salud de la colección ---- */
    + seccion(I.save, 'Centro de recuperación', 'Copias separadas, sin credenciales en las preferencias ni en el estudio')
    + '<div class="dbact">'+accion(I.save,'Copias de seguridad','Colección, estudio privado y preferencias. No modifica la sincronización.','f27backups','','Abrir')+'</div>'
    + seccion(I.aguja, 'Salud de la colección', 'Diagnóstico y mantenimiento')
    + '<div class="dbact">'+accion(I.layers,'Revisión de ediciones','Distingue faltantes, contradicciones, campos no publicados y Release confirmado.','f27review','','Ver')+'</div>'
    + '<div class="dbact">'
      + accion(I.aguja, 'Radar de la colección', 'Fichas incompletas, contradicciones, duplicados y otras señales que conviene revisar.', 'radar', 'pri', 'Ver')
      + accion(I.refresh, 'Revisar y actualizar todo', (conocida?'Recorre '+DB.discos.length+' discos y rellena lo que falte, sin sustituir campos manuales.':'Carga la colección antes de revisar sus fichas.'), 'revisar', 'pri', 'Revisar')
      + accion(I.warn, 'Reparar la base de datos', 'Busca variantes del mismo artista, sellos sucios y años imposibles.', 'reparar', '', 'Analizar')
      + accion(I.copy, 'Buscar repetidos', 'Revisa si hay fichas duplicadas del mismo disco y te deja fusionarlas.', 'dups', '', 'Revisar')
    + '</div>'

    /* ---- completar/importar desde servicios ---- */
    + seccion(I.spark, 'Poner los datos al día', 'Completar e importar información')
    + '<div class="dbact">'
      + (hayDiscogs() ? accion(I.down, 'Traer de Discogs', 'Añade los discos que tengas allí y aquí no.', 'dgcol', '', 'Consultar') : '')
      + accion(I.spark, 'Completar fichas', 'Busca carátula, tracklist, sello y género de lo que esté incompleto.', 'bulk', '', 'Completar')
    + '</div>'

    /* ---- lo que hacen las apps de streaming, adaptado a una colección física ---- */
    + seccion(I.aguja, 'Más allá del catálogo')
    + '<div class="dbact">'
      + accion(I.layers, 'Colecciones inteligentes', 'Vistas locales y pendientes de escucha.', 'smartF15', '', 'Ver')
      + accion(I.calDisco, 'Cronología de adquisiciones', 'Fechas reales de compra, sin confundirlas con el alta.', 'cronoF15', '', 'Ver')
      + accion(I.copy, 'Comparar ediciones', 'Compara tus fichas sin fusionar ejemplares.', 'compareF15', '', 'Ver')
      + accion(I.globe, 'Mapa de mi colección', 'Países de edición, artistas y escuchas sin geolocalización.', 'mapaF15', '', 'Ver')
      + accion(I.personas, 'Créditos relacionados', 'Nombres, funciones y procedencia registrada.', 'creditosF15', '', 'Ver')
      + accion(I.disc, 'Revista musical', 'Tus adquisiciones, pendientes y favoritos.', 'revistaF15', '', 'Ver')
      + accion(I.img, 'Postal de colección', 'Exportación visual local sin secretos.', 'postalF15', '', 'Ver')
      + accion(I.playF, 'Escucha Hi-Fi', 'Portada y pistas para acompañar tu escucha física.', 'hifiF15', '', 'Ver')
      + accion(I.playF, 'Tu año en un vistazo', 'Un resumen de tu año en formato de historias, para compartir. No necesita ninguna clave.', 'anorepaso', '', 'Ver')
      + (hayTicketmaster() ? accion(I.globe, 'Conciertos cerca de ti', 'Mira si tus artistas con más discos tocan cerca en los próximos meses.', 'conciertos', '', 'Buscar') : '')
      + accion(I.calDisco, 'Discos nuevos de tus artistas', 'Busca si algún artista tuyo ha sacado algo después de lo último que tienes suyo.', 'novedades', '', 'Buscar')
      + (hayAudd() ? accion(I.aguja, '¿Qué está sonando?', 'Graba unos segundos con el micrófono para reconocer una canción y ver si ya la tienes.', 'sonando', '', 'Escuchar') : '')
    + '</div>'

    /* ---- instalación ---- */
    + (instalada ? '' : seccion(I.cloud, 'Instalar en el iPhone')
      + '<div class="card"><div style="font-size:13.5px;line-height:1.6;color:var(--txt2)">'
      + 'Abre esta misma dirección en el iPhone, pulsa compartir y elige '
      + '<b style="color:var(--txt)">Añadir a pantalla de inicio</b>. La primera vez, entra en Sincronización '
      + 'y pega el mismo token que usas aquí.</div></div>')

    /* ---- zona delicada ---- */
    + '<details class="plega peligro" style="margin-top:24px"><summary>Zona delicada'
      + '<svg class="ic ch" viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"/></svg></summary>'
      + '<div class="cuerpo" style="padding:16px">'
      + '<div class="fila"><div><div class="ft">Desconectar este dispositivo</div>'
        + '<div class="fs">La colección se queda solo aquí y pasa a modo consulta.</div></div>'
        + '<button type="button" class="btn sm" data-a="cfg">Ajustes</button></div>'
      + '<div class="fila"><div><div class="ft" style="color:var(--red)">Vaciar la colección</div>'
        + '<div class="fs">Elimina los ' + DB.discos.length + ' discos. Si estás sincronizado, se propaga al resto de dispositivos.</div></div>'
        + '<button type="button" class="btn destr sm" id="wipe">' + I.trash + 'Vaciar</button></div>'
      + '</div></details>'
    + (function(){
        var faltan = DB.discos.filter(function(d){ return d.faltan; });
        if(!faltan.length) return '';
        var motivos = {};
        faltan.forEach(function(d){
          String(d.faltan).split(', ').forEach(function(m){ motivos[m] = (motivos[m] || 0) + 1; });
        });
        return '<details class="plega" style="margin-top:20px"><summary>Lo que no se pudo completar'
          + '<svg class="ic ch" viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"/></svg></summary>'
          + '<div class="cuerpo">'
          + Object.keys(motivos).sort(function(a, b){ return motivos[b] - motivos[a]; }).map(function(k){
              return '<div class="cred"><span class="k">Sin ' + esc(k) + '</span><span class="v">'
                + motivos[k] + ' discos</span></div>';
            }).join('')
          + '<div class="cred"><span class="k" style="color:var(--txt3)">Se reintentan solos pasados 45 días</span>'
          + '<span class="v"></span></div></div></details>';
      })()
    + (function(){
        var f = fallosGuardados();
        if(!f.length) return '';
        return '<details class="plega" style="margin-top:16px"><summary>Últimos fallos'
          + '<span style="font-weight:500;color:var(--txt3);margin-left:8px">' + f.length + '</span>'
          + '<svg class="ic ch" viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"/></svg></summary>'
          + '<div class="cuerpo">'
          + '<div class="note">' + I.info + ' Si algo va mal, copia esto y pásamelo: sirve para arreglarlo.</div>'
          + f.slice().reverse().slice(0, 12).map(function(x){
              return '<div class="cred"><span class="k">' + fdate(x.f).split(',')[0] + ' · ' + esc(x.t)
                + (x.n > 1 ? ' ×' + x.n : '') + '</span>'
                + '<span class="v" style="font-size:12px;font-family:ui-monospace,monospace">' + esc(x.m) + '</span></div>';
            }).join('')
          + '<div class="rowb" style="padding:12px 15px"><button type="button" class="btn sm" id="copiarFallos">'
          + I.copy + 'Copiar</button><button type="button" class="btn sm" id="limpiarFallos">Limpiar</button></div>'
          + '</div></details>';
      })()
    + '<div class="pie-version">Discoteca · versión ' + VERSION + (instalada ? ' · instalada' : '') + '<p id="estadoPwa">' + (navigator.onLine ? 'Con conexión' : 'Sin conexión') + '</p></div>';
  if(navigator.serviceWorker) navigator.serviceWorker.getRegistration().then(function(reg){
    var p = document.getElementById('estadoPwa');
    if(p) p.textContent = (navigator.onLine ? 'Con conexión' : 'Sin conexión') + (reg && reg.waiting ? ' · Actualización pendiente' : ' · Sin actualización pendiente');
  }).catch(function(){});

  var on = function(a, fn){
    box.querySelectorAll('[data-a=' + a + ']').forEach(function(el){ el.onclick = fn; });
  };
  on('cfg', pantallaSync);
  on('sync', function(){ sincronizarAhora(); toast('Sincronizando…'); });
  on('almacen', function(){
    if(!navigator.storage || !navigator.storage.persist){ toast('Este navegador no permite solicitarlo; descarga una copia periódicamente'); return; }
    navigator.storage.persist().then(function(ok){ toast(ok ? 'Almacenamiento persistente activado' : 'El navegador no lo ha concedido; conserva una copia descargada'); }).catch(function(){ toast('No se pudo solicitar almacenamiento persistente', true); });
  });
  on('bak', exportBackup);
  on('rendimientoLocal', abrirRendimientoLocal);
  on('borradorConflicto', exportarBorradorConflicto);
  on('recuperacion', exportarRecuperacion);
  on('historialRec', abrirHistorialRecuperacion);
  on('copiaCred', pantallaCopiaCredenciales);
  on('calidad', abrirDiagnostico);
  on('deshacerCopia', restaurarCheckpoint);
  leerPuntoRecuperacion().then(function(copia){
    var p = document.getElementById('checkpointFecha');
    if(p) p.textContent = copia ? 'Checkpoint: ' + fdate(copia.creado) : 'Todavía no hay checkpoint';
  }).catch(function(){});
  on('impbak', function(){ document.getElementById('fileBak').click(); });
  on('csv', function(){ document.getElementById('fileCsv').click(); });
  on('expcsv', exportarCsv);
  on('print', catalogoImprimible);
  on('inv', inventarioUbicaciones);
  on('valor', valorColeccion);
  on('bulk', function(){ setView('col'); bulkRun(); });
  on('revisar', pantallaRevision);
  on('reparar', pantallaReparar);
  on('dgcol', pantallaDiscogs);
  on('radar', radarColeccion);
  on('f27review',revisionColeccionF27);
  on('f27backups',centroRecuperacionF27);
  on('sesion', sesionEscucha);
  on('maquina', maquinaDelTiempo);
  on('anorepaso', tuAnoEnUnVistazo);
  on('smartF15', coleccionesInteligentes);
  on('cronoF15', cronologiaAdquisiciones);
  on('compareF15', compararEdicionesF15);
  on('mapaF15', mapaMusicalF15);
  on('creditosF15', explorarCreditosF15);
  on('revistaF15', revistaMusicalF15);
  on('postalF15', postalColeccionF15);
  on('hifiF15', seleccionarHifiF15);
  on('conciertos', conciertosCerca);
  on('novedades', radarNovedadesF22);
  on('sonando', queEstaSonando);
  on('dups', function(){
    var dups = dupSet();
    var n = Object.keys(dups).length;
    if(!n){ toast('No hay fichas repetidas'); return; }
    fType = 'dup';
    document.querySelectorAll('#segType button').forEach(function(x){ x.className = x.dataset.f === 'dup' ? 'on' : ''; });
    setView('col'); paintCol();
    toast(n + ' fichas relacionadas · comprueba Release y ejemplares');
  });
  enlazarAparienciaF15(box);
  box.querySelectorAll('#segTema button').forEach(function(b){
    b.onclick = function(){
      aplicarTema(b.dataset.t);
      box.querySelectorAll('#segTema button').forEach(function(x){ x.className = x.dataset.t === b.dataset.t ? 'on' : ''; });
    };
  });
  var w = box.querySelector('#wipe');
  if(w) w.onclick = function(){
    if(readOnly || configuracionEnCurso || pullPromiseActual || pushPromiseActual){ toast('Conecta y espera a que termine la sincronización', true); return; }
    if(confirm('¿Eliminar los ' + DB.discos.length + ' discos?')){
      w.disabled=true;vaciarColeccionProtegido(true).finally(function(){w.disabled=false;});
    }
  };
  var cf = box.querySelector('#copiarFallos');
  if(cf) cf.onclick = function(){
    var txt = fallosGuardados().map(function(x){
      return x.f + ' [' + x.t + '] ' + x.m + (x.d ? ' @' + x.d : '') + (x.n > 1 ? ' ×' + x.n : '');
    }).join('\n');
    if(navigator.clipboard) navigator.clipboard.writeText(txt).then(function(){ toast('Copiado'); });
    else toast('No se pudo copiar', true);
  };
  var lf = box.querySelector('#limpiarFallos');
  if(lf) lf.onclick = function(){
    try{ localStorage.removeItem('discoteca.fallos'); }catch(e){}
    paintDb();
    toast('Registro limpiado');
  };
  montarAyudas(box);
  prepararBusquedaAjustesF17(box,seleccionBusqueda);
}


function abrirRendimientoLocal(){
  var etiquetas={inicio:'Inicio local',biblioteca:'Biblioteca',busqueda:'Búsqueda',orden:'Ordenación',guardado:'Guardado local'};
  var filas=resumenMedidasLocales().map(function(m){
    return '<div class="fila"><div><div class="ft">'+etiquetas[m.nombre]+'</div><div class="fs">'+m.n+' muestras</div></div><b>'+(m.mediana===null?'—':m.mediana.toFixed(1)+' ms')+'</b></div>';
  }).join('');
  return sheet('Rendimiento local','<p>Mediana de hasta 30 operaciones por tipo, solo de esta sesión. No incluye datos de discos ni credenciales.</p>'+filas,null,true);
}

/* Búsqueda universal: ranking determinista y acotado, exclusivamente datos locales. */
function accionesPaletaDisponibles(acciones){
  if(!readOnly)return acciones.slice();
  return acciones.filter(function(a){return !['Añadir disco','Añadir a deseos','Escanear código de barras','Completar fichas','Revisar y actualizar todo','Seleccionar varios discos'].includes(a.t);});
}
function resultadosPaleta(q,acciones){
  var term=plain(q);if(!term)return [];
  var ranked=[],artistas=new Map(),vistos=new Set(),out=[];
  var ref=Edition.releaseUrl(q),numero=/^\d+$/.test(q)?q:'';
  DB.discos.forEach(function(d){
    var t=plain(d.titulo),a=plain(d.artista),pista=null,s=0,por='';
    if(ref&&Edition.release(d)===ref || numero&&String(Edition.release(d))===numero){s=120;por='Release';}
    else if(numero&&plain(d.codigoBarras)===numero){s=115;por='Código de barras';}
    else if(t===term){s=100;por=d.formato;}
    else if(a===term){s=95;por=d.formato;}
    else if(t.startsWith(term)||a.startsWith(term)){s=85;por=d.formato;}
    else if(t.indexOf(term)>=0||a.indexOf(term)>=0||plain(d.artista+' '+d.titulo).indexOf(term)>=0){s=75;por=d.formato;}
    else if(plain(d.numeroCatalogo).indexOf(term)>=0){s=70;por='Catálogo';}
    else if((pista=(d.tracklist||[]).find(function(x){return plain(x.titulo).indexOf(term)>=0;}))){s=60;por='Canción';}
    else if(plain(d.sello).indexOf(term)>=0||plain(d.notas).indexOf(term)>=0){s=50;por='Ficha';}
    if(s)ranked.push({d:d,score:s,por:por,pista:pista});
    if(d.artista&&a.indexOf(term)>=0&&!artistas.has(a))artistas.set(a,d.artista);
  });
  ranked.sort(function(a,b){return b.score-a.score || String(a.d.titulo).localeCompare(String(b.d.titulo),'es') || String(a.d.id).localeCompare(String(b.d.id));});
  function mete(d,por,pista){if(vistos.has(d.id))return;vistos.add(d.id);out.push({id:d.id,d:d,t:d.titulo,s:d.artista+' · '+(d['año']||'')+(pista?' · ♪ '+pista.titulo:'')+(d.lista==='deseos'?' · deseos':''),img:d.portada,k:por});}
  ranked.slice(0,10).forEach(function(x){mete(x.d,x.por,x.pista);});
  Array.from(artistas.values()).slice(0,3).forEach(function(a){out.push({t:a,s:'Colección y deseos · sin conexión',k:'Artista',run:function(){verArtista(a);}});});
  buscarInteligente(q).forEach(function(x){if(out.length<14)mete(x.d,x.por);});
  if(!readOnly && ranked.length && ranked[0].score>=85 && ranked[0].d.lista!=='deseos' && (ranked.length===1 || ranked[0].score>ranked[1].score)){
    var mejor=ranked[0].d;
    out.push({t:(escuchadoHoy(mejor)?'Quitar escucha: ':'Marcar escucha: ')+mejor.titulo,s:'Registro de hoy',k:'Escucha',run:function(){marcarEscucha(mejor.id);renderAll();}});
  }
  accionesPaletaDisponibles(acciones).filter(function(a){return plain(a.t+' '+a.s).indexOf(term)>=0;}).slice(0,6).forEach(function(a){out.push(a);});
  return out;
}

/* F17: one navigation surface, same original buttons and handlers; local preference only. */
var K_NAV_F17='discoteca.nav.f17', navEscritorioF17=null, busquedaAjustesF17='';
function compactaNavF17(){
  try{return localStorage.getItem(K_NAV_F17)==='compacta';}catch(e){return false;}
}
function aplicarNavF17(compacta,guardar){
  if(guardar)try{localStorage.setItem(K_NAV_F17,compacta?'compacta':'amplia');}catch(e){}
  document.documentElement.dataset.f17Nav=compacta?'compacta':'amplia';
  var b=document.getElementById('f17NavToggle');if(!b)return;
  var label=compacta?'Expandir menú lateral':'Plegar menú lateral';
  b.setAttribute('aria-expanded',String(!compacta));b.setAttribute('aria-label',label);b.dataset.tip=label;b.title=label;
}
function reorganizarNavF17(){
  if(!window.matchMedia||!document.getElementById||!document.getElementById('navActions'))return;
  var escritorio=document.documentElement.dataset.visual==='premium'&&window.matchMedia('(min-width:1100px)').matches;
  if(escritorio===navEscritorioF17)return;
  navEscritorioF17=escritorio;
  var foco=document.activeElement,el=function(id){return document.getElementById(id);};
  if(escritorio){
    [['f17Primary',['btnPal','btnAdd']],['f17Utility',['btnScan','btnSel','btnDice']],['f17Footer',['syncBadge']]].forEach(function(grupo){grupo[1].forEach(function(id){el(grupo[0]).appendChild(el(id));});});
    aplicarNavF17(compactaNavF17(),false);pintarNavF17();
  }else ['syncBadge','btnSel','btnPal','btnDice','btnScan','btnAddMob','btnAdd'].forEach(function(id){el('navActions').appendChild(el(id));});
  if(foco&&foco!==document.body&&foco.isConnected&&foco.offsetParent!==null&&document.activeElement!==foco)foco.focus({preventScroll:true});
}
function resumenNavF17(ds){
  var c={all:0,wish:0,Vinilo:0,CD:0,fav:0,noesc:0};
  ds.forEach(function(d){
    if(d.lista==='deseos'){c.wish++;return;}
    c.all++;if(d.formato==='Vinilo'||d.formato==='CD')c[d.formato]++;
    if((d.valoracion||0)>=4)c.fav++;
    if(totalEscuchas(d)===0)c.noesc++;
  });
  return c;
}
function pintarFiltroF17(){
  document.querySelectorAll('[data-f17-filter]').forEach(function(b){
    var activo=view==='col'&&fType===b.dataset.f17Filter;
    b.setAttribute('aria-pressed',String(activo));b.classList.toggle('on',activo);
  });
}
function pintarNavF17(){
  if(!navEscritorioF17)return;
  var disponible=DB.discos.length>0||cargaColeccion==='empty_confirmed',c=disponible?resumenNavF17(DB.discos):null;
  document.querySelectorAll('[data-f17-count]').forEach(function(el){
    var t=c?String(c[el.dataset.f17Count]):'';
    if(el.textContent!==t)el.textContent=t;
  });
  document.querySelectorAll('[data-f17-filter]').forEach(function(b){b.disabled=!disponible;});
  pintarFiltroF17();
}
function montarNavF17(){
  var toggle=document.getElementById('f17NavToggle');if(!toggle)return;
  toggle.onclick = function(){aplicarNavF17(document.documentElement.dataset.f17Nav!=='compacta',true);};
  document.querySelectorAll('[data-f17-filter]').forEach(function(b){b.onclick = function(){
    var tipo=view==='col'&&fType===b.dataset.f17Filter?'all':b.dataset.f17Filter;
    aplicarFiltros({tipo:tipo,orden:sortBy,grupo:grupo,modo:modo});
  };});
  document.getElementById('f17Hifi').onclick = seleccionarHifiF15;
  document.getElementById('f17Audiophile').onclick = centroF16;
  var k=document.getElementById('f17SearchKey');if(k)k.textContent=/Mac|iPhone|iPad|iPod/.test(navigator.platform||navigator.userAgent)?'⌘ K':'Ctrl K';
  if(window.matchMedia){var mq=window.matchMedia('(min-width:1100px)');if(mq.addEventListener)mq.addEventListener('change',reorganizarNavF17);else if(mq.addListener)mq.addListener(reorganizarNavF17);}
  reorganizarNavF17();
}
// Filter only settings content, not status, warnings, or the collapsed sensitive zone.
function prepararBusquedaAjustesF17(box,seleccion){
  if(aparienciaF15().visual!=='premium')return;
  var grupos=[],grupo=null;
  Array.from(box.children).forEach(function(el){
    if(el.classList.contains('secc')){grupo={cabecera:el,bloques:[]};grupos.push(grupo);}
    else if(grupo&&(el.classList.contains('card')||el.classList.contains('dbact')))grupo.bloques.push(el);
    else if(el.tagName==='DETAILS')grupo=null;
  });
  var cab=document.createElement('div');cab.className='f17-settings-head';
  cab.innerHTML='<div><h2>Ajustes</h2><p>Busca una herramienta o una preferencia de Discoteca.</p></div><div class="f17-settings-search">'+I.search+'<input type="search" id="f17SettingsSearch" placeholder="Buscar ajustes…" aria-label="Buscar ajustes" autocomplete="off"><button type="button" id="f17SettingsClear" class="btn sm" aria-label="Borrar búsqueda de ajustes">Borrar</button></div><div id="f17SettingsResults" role="status" aria-live="polite"></div>';
  box.prepend(cab);
  var q=cab.querySelector('#f17SettingsSearch'),clear=cab.querySelector('#f17SettingsClear'),status=cab.querySelector('#f17SettingsResults');
  q.value=busquedaAjustesF17;
  function pinta(){
    busquedaAjustesF17=q.value;var terms=q.value.trim().split(/\s+/).map(plain).filter(Boolean),n=0;
    grupos.forEach(function(g){
      var cabecera=plain(g.cabecera.textContent),cuenta=0;
      g.bloques.forEach(function(block){
        var rows=Array.from(block.children).filter(function(x){return x.classList.contains('fila')||x.classList.contains('act');});
        if(!rows.length)rows=[block];
        var visibles=0;
        rows.forEach(function(row){var text=cabecera+' '+plain(row.textContent),visible=!terms.length||terms.every(function(t){return text.includes(t);});row.hidden=!visible;if(visible)visibles++;});
        block.hidden=visibles===0;cuenta+=visibles;
      });
      g.cabecera.hidden=!!terms.length&&!cuenta;n+=cuenta;
    });
    clear.hidden=!terms.length;status.textContent=terms.length?(n?n+' opciones encontradas':'No hay ajustes que coincidan. Prueba otro término.'):'';
  }
  q.oninput = pinta;clear.onclick = function(){q.value='';pinta();q.focus();};
  q.onkeydown = function(e){if(e.key==='Escape'&&q.value){e.stopPropagation();q.value='';pinta();}};
  pinta();if(seleccion){q.focus({preventScroll:true});try{q.setSelectionRange(seleccion[0],seleccion[1]);}catch(e){}}
}

/* F18: only non-sensitive, local view state. Saved filters use the existing v1 preference;
   transient text searches, settings dialogs, credentials and collection data are never stored here. */
var K_VISTA_F18='discoteca.vista.f18',K_RETOMAR_F18='discoteca.retomar.f18';
function retomarF18(){try{return localStorage.getItem(K_RETOMAR_F18)!=='no';}catch(e){return false;}}
function borrarVistaF18(){try{localStorage.removeItem(K_VISTA_F18);}catch(e){}}
function controlesRetomarF18(visual){return visual==='premium'?'<div class="fila"><div><div class="ft">Retomar la última vista</div><div class="fs">Recuerda página, posición y sección en este dispositivo. Las búsquedas escritas no se guardan.</div></div><button type="button" class="btn sm" id="f18Retomar" aria-pressed="'+retomarF18()+'">'+(retomarF18()?'Activado':'Desactivado')+'</button></div>':'';}
function firmaVistaF18(){var f=filtrosActuales();delete f.q;return JSON.stringify(f);}
function validarVistaF18(x){
  if(!x||!['col','wish','stats'].includes(x.v)||!Number.isInteger(x.pagina)||x.pagina<0||x.pagina>1000||!Number.isFinite(x.y)||x.y<0||x.y>2000000||typeof x.firma!=='string'||x.firma.length>5000)return null;
  return {v:x.v,pagina:x.pagina,y:x.y,firma:x.firma};
}
function vistaDisponibleF18(){return DB.discos.length>0&&aparienciaF15().visual==='premium'&&retomarF18();}
function guardarVistaF18(){
  if(!vistaDisponibleF18())return;
  var v=['col','wish','stats'].includes(view)?view:'col',sinBusqueda=!(document.getElementById('q')||{}).value;
  var e={v:v,pagina:v==='col'&&sinBusqueda&&view==='col'?paginaBiblioteca:0,y:v===view&&(v!=='col'||sinBusqueda)?Math.max(0,Math.round(window.scrollY||0)):0,firma:firmaVistaF18()};
  try{localStorage.setItem(K_VISTA_F18,JSON.stringify(e));}catch(e){}
}
function prepararVistaF18(){
  if(!vistaDisponibleF18())return null;
  var x;try{x=validarVistaF18(JSON.parse(localStorage.getItem(K_VISTA_F18)||'null'));}catch(e){return null;}
  if(!x)return null;
  view=x.v;
  if(x.v==='col'&&x.firma===firmaVistaF18()){paginaBiblioteca=x.pagina;firmaPaginaBiblioteca=JSON.stringify(filtrosActuales());}
  else if(x.v==='col')x.y=0;
  return x;
}
function instalarVistaF18(x){
  if(instalarVistaF18.lista)return;instalarVistaF18.lista=true;
  try{if(aparienciaF15().visual==='premium'&&retomarF18())history.scrollRestoration='manual';}catch(e){}
  window.addEventListener('pagehide',guardarVistaF18);
  document.addEventListener('visibilitychange',function(){if(document.hidden)guardarVistaF18();});
  if(!x)return;
  // Wait for the initial render; render the remainder of this bounded page before restoring scroll.
  requestAnimationFrame(function(){requestAnimationFrame(function(){
    if(!vistaDisponibleF18()||view!==x.v)return;
    if(x.v==='col'&&x.y>0&&_paginacion.cargarHasta&&_paginacion.lista.length)_paginacion.cargarHasta(_paginacion.lista.length-1);
    window.scrollTo({top:Math.min(x.y,Math.max(0,document.documentElement.scrollHeight-innerHeight)),behavior:'auto'});
  });});
}

function pintarVistaNoDisponibleF18(box){
  if(aparienciaF15().visual!=='premium'||DB.discos.length||cargaColeccion==='empty_confirmed')return false;
  var msg=cargaColeccion==='loading'?'Cargando colección…':!configurado()?'Conecta GitHub para cargar tu colección':'No se ha podido cargar tu colección';
  box.innerHTML='<div class="blank"><h3>'+msg+'</h3><p>Tu colección no se ha reemplazado.</p>'+(!configurado()?'<button type="button" class="btn pri" data-f18-connect>Conectar GitHub</button>':'')+'</div>';
  var b=box.querySelector('[data-f18-connect]');if(b)b.onclick = pantallaSync;
  return true;
}

/* Only explicitly allowlisted preferences leave the browser. No CFG, tokens,
   raw localStorage, remote paths, or collection records are ever exported here. */
function preferenciasF27(){
  return {version:1,destination:destinoConfig(CFG),appearance:aparienciaF15(),palette:paletaF16(),theme:temaActual(),
    showcase:escaparateF27,lists:listasGuardadas().map(function(x){
      var f=x.f||{},out={};['q','tipo','genero','artista','etiqueta','decada','pais','sello','orden','grupo','modo'].forEach(function(k){if(typeof f[k]==='string')out[k]=f[k].slice(0,500);});
      return {id:String(x.id).slice(0,100),nombre:String(x.nombre).slice(0,200),f:out};
    })};
}
function centroRecuperacionF27(){
  var known=DB.discos.length>0||cargaColeccion==='empty_confirmed';
  var s=sheet('Centro de recuperación','<p class="note">Guarda las copias fuera del navegador. Se exportan por separado para no mezclar datos, preferencias ni credenciales. No se envía nada a GitHub.</p><div class="f27-backup-cards"><article><h3>Colección</h3><p>Discos, deseos y datos personales de cada ficha.</p><button type="button" class="btn pri" id="f27BackupCollection" '+(known?'':'disabled')+'>Exportar colección</button><button type="button" class="btn" id="f27BackupRecovery">Ver puntos de recuperación</button></article><article><h3>Estudio privado</h3><p>Comparaciones Hi-Fi, pasaportes, recuerdos y fotografías.</p><button type="button" class="btn" id="f27BackupStudio">Copias del estudio</button></article><article><h3>Preferencias</h3><p>Tema, densidad y listas guardadas. No incluye tokens ni rutas de sincronización, salvo el identificador de destino.</p><button type="button" class="btn" id="f27BackupPrefs">Exportar preferencias</button><label class="f24-field">Restaurar preferencias<input type="file" id="f27RestorePrefs" accept="application/json,.json"></label><p id="f27BackupStatus" role="status"></p></article></div>',null,true);
  s.querySelector('#f27BackupCollection').onclick = exportBackup;
  s.querySelector('#f27BackupRecovery').onclick = abrirHistorialRecuperacion;
  s.querySelector('#f27BackupStudio').onclick = backupStudioF24;
  s.querySelector('#f27BackupPrefs').onclick = function(){download('discoteca-preferencias-f27.json',JSON.stringify(preferenciasF27(),null,2),'application/json');};
  s.querySelector('#f27RestorePrefs').onchange=async function(){
    var file=this.files[0],status=s.querySelector('#f27BackupStatus');this.value='';if(!file)return;
    try{
      if(file.size>250000)throw Error('Archivo demasiado grande.');
      var p=validarPreferenciasF27(JSON.parse(await file.text()),destinoConfig(CFG));if(!s.isConnected)return;
      if(!confirm('Sustituir las preferencias y listas guardadas de este navegador? No se modifican discos ni credenciales.'))return;
      // Download checkpoint before local writes; rollback all allowlisted keys on quota/error.
      var before=preferenciasF27();download('discoteca-preferencias-previas-f27.json',JSON.stringify(before,null,2),'application/json');
      var writes=[[K_APARIENCIA_F15,JSON.stringify(p.appearance)],[K_PALETA_F16,p.palette],[K_TEMA,p.theme],[K_LISTAS,JSON.stringify(p.lists)],['discoteca.escaparate.f27',p.showcase?'1':'0']];
      var prev=writes.map(function(x){return [x[0],localStorage.getItem(x[0])];});
      try{writes.forEach(function(x){localStorage.setItem(x[0],x[1]);});}
      catch(e){prev.forEach(function(x){try{if(x[1]===null)localStorage.removeItem(x[0]);else localStorage.setItem(x[0],x[1]);}catch(ignored){}});throw Error('No se pudo guardar. Conserva la copia previa descargada.');}
      escaparateF27=p.showcase;aplicarTema(p.theme);aplicarAparienciaF15();paintCol();status.textContent='Preferencias restauradas.';
    }catch(e){if(s.isConnected)status.textContent=e.message;}
  };
}
function validarPreferenciasF27(p,destination){
  var bad=function(){throw Error('Copia de preferencias no válida o de otro destino.');};
  if(!p||p.version!==1||p.destination!==destination||!p.appearance||typeof p.showcase!=='boolean'||!Array.isArray(p.lists)||p.lists.length>150)bad();
  var a=p.appearance;
  if(!['clasica','premium'].includes(a.visual)||!['compacta','equilibrada','grande'].includes(a.densidad)||typeof a.estudio!=='boolean'||typeof a.concentracion!=='boolean'||!['original','nogal','oceano','grafito','arte'].includes(p.palette)||!['auto','claro','oscuro'].includes(p.theme))bad();
  var keys=['q','tipo','genero','artista','etiqueta','decada','pais','sello','orden','grupo','modo'],ids=new Set();
  var lists=p.lists.map(function(x){
    if(!x||typeof x.id!=='string'||!/^[a-zA-Z0-9_-]{1,100}$/.test(x.id)||ids.has(x.id)||typeof x.nombre!=='string'||!x.nombre.trim()||x.nombre.length>200||!x.f||typeof x.f!=='object')bad();ids.add(x.id);
    var f={};keys.forEach(function(k){if(x.f[k]!==undefined){if(typeof x.f[k]!=='string'||x.f[k].length>500)bad();f[k]=x.f[k];}});
    if(f.tipo&&!['all','Vinilo','CD','fav','noesc','dup','inc','rev','unidentified','verified','esc'].includes(f.tipo)||f.orden&&!['artist','added','title','year-desc','year-asc','rating','plays','last','random'].includes(f.orden)||f.grupo&&!['none','artista','genero','decada','sello','pais','formato','ubicacion'].includes(f.grupo)||f.modo&&!['grid','list','shelf'].includes(f.modo))bad();
    return {id:x.id,nombre:x.nombre,f:f};
  });
  return {appearance:{visual:a.visual,densidad:a.densidad,estudio:a.estudio,concentracion:a.concentracion},palette:p.palette,theme:p.theme,showcase:p.showcase,lists:lists};
}
