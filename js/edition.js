/* F14: pure identity engine. No IO, UI, mutation or implicit selection. */
var Edition = (function(){
  function text(v){ return String(v == null ? '' : v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim(); }
  function code(v){ return text(v).replace(/[^a-z0-9]/g,''); }
  function id(v){ return /^[1-9]\d*$/.test(String(v || '')) ? String(v) : ''; }
  function releaseUrl(v){var m=String(v||'').trim().match(/^(?:https?:\/\/)?(?:www\.)?discogs\.com\/(?:[a-z]{2}\/)?release\/([1-9]\d*)(?:[-/?#]|$)/i);return m?id(m[1]):'';}
  function release(d){ return id(d.discogsReleaseId) || releaseUrl(d.discogs || d.uri); }
  function contradiccionRelease(d){var a=id(d.discogsReleaseId), b=releaseUrl(d.discogs || d.uri);return !!(a&&b&&a!==b);}
  function master(d){ return id(d.discogsMasterId || d.master_id); }
  function country(v){ var t=text(v); return ({japan:'jp',japon:'jp',europe:'eu',europa:'eu',xe:'eu',worldwide:'xw',usa:'us','united states':'us',spain:'es',espana:'es','united kingdom':'uk',gb:'uk',germany:'de',alemania:'de',france:'fr',francia:'fr',italy:'it',italia:'it',netherlands:'nl','paises bajos':'nl',canada:'ca',australia:'au',brazil:'br',brasil:'br',sweden:'se',suecia:'se',portugal:'pt',mexico:'mx'})[t] || t; }
  function format(v){ var t=text(v); return /\bcd\b/.test(t) ? 'cd' : /vinyl|vinilo|\blp\b/.test(t) ? 'vinyl' : t; }
  function normalize(d){ return {release:release(d),master:master(d),artist:text(d.artista),artistId:String(d.discogsArtistId || ''),title:text(d.titulo),catalog:code(d.numeroCatalogo),barcode:code(d.codigoBarras),country:country(d.pais),format:format(d.formato),year:String(d.anioEdicion || '')}; }
  function compare(a,b){
    var x=normalize(a),y=normalize(b),conflicts=[],evidence=[],score=0;
    ['artistId','catalog','country','format','year'].forEach(function(k){ if(x[k] && y[k] && x[k]!==y[k]) conflicts.push(k); });
    if(x.release && y.release && x.release===y.release){ evidence.push('release');score=100; }
    if(x.master && y.master && x.master===y.master){ evidence.push('master');score+=20; }
    if(x.artist && y.artist && x.artist===y.artist){ evidence.push('artist');score+=10; }
    if(x.title && y.title && x.title===y.title){ evidence.push('title');score+=10; }
    ['catalog','barcode','country','format','year'].forEach(function(k){if(x[k] && x[k]===y[k]){evidence.push(k);score+=k==='catalog'?30:k==='barcode'?15:5;}});
    var sameWork=evidence.indexOf('master')>=0 || (!x.master || !y.master) && evidence.indexOf('artist')>=0 && evidence.indexOf('title')>=0 && conflicts.indexOf('artistId')<0;
    var relation=evidence.indexOf('release')>=0 ? 'exact_release' : sameWork ? (x.release && y.release && x.release!==y.release ? 'different_edition' : 'same_work') : 'uncertain';
    return {relation:relation,score:score,conflicts:conflicts,evidence:evidence,sameWork:!!sameWork,exact:evidence.indexOf('release')>=0};
  }
  function resolve(query,candidates){
    var seen=new Set(),ranked=[];
    (candidates || []).forEach(function(candidate){ var r=release(candidate);if(r && seen.has(r))return;if(r)seen.add(r);ranked.push({candidate:candidate,comparison:compare(query,candidate)}); });
    ranked.sort(function(a,b){return b.comparison.score-a.comparison.score;});
    if(!ranked.length)return {status:'none',candidates:[]};
    var viable=ranked.filter(function(r){return !r.comparison.conflicts.length && (!release(query) || release(query)===release(r.candidate));});
    if(!viable.length)return {status:'conflict',candidates:ranked};
    var best=viable[0],c=best.comparison;
    var physical=c.exact || c.evidence.indexOf('catalog')>=0 && c.evidence.indexOf('country')>=0 && c.evidence.indexOf('format')>=0 && c.sameWork;
    if(physical && (viable.length===1 || c.score-viable[1].comparison.score>=20))return {status:'clear',candidate:best.candidate,candidates:ranked};
    return {status:'ambiguous',candidates:ranked};
  }
  function indexes(discs){
    var out={release:new Map(),master:new Map(),barcode:new Map(),work:new Map()};
    (discs || []).forEach(function(d){var n=normalize(d);if(contradiccionRelease(d))n.release='';Object.keys(out).forEach(function(k){var v=k==='work'?n.artist+'\u0000'+n.title:n[k];if(!v || v==='\u0000')return;var list=out[k].get(v)||[];list.push(d);out[k].set(v,list);});});return out;
  }
  function fromDiscogs(r){
    var split=String(r.title||'').split(' - '),fmt=(r.formats||[])[0]||{},lab=(r.labels||[])[0]||{},barcode=Array.isArray(r.barcode)?r.barcode[0]:r.barcode;
    return {discogsArtistId:r.artists && r.artists[0] ? id(r.artists[0].id) : '',discogsReleaseId:id(r.id),discogsMasterId:id(r.master_id),discogs:r.uri||'https://www.discogs.com/release/'+r.id,
      artista:r.artists ? r.artists.map(function(a){return a.name.replace(/ \(\d+\)$/,'');}).join(', ') : split.length>1?split.shift():'',
      titulo:r.artists?r.title:split.join(' - '),numeroCatalogo:r.catno||lab.catno||'',pais:r.country||'',
      formato:fmt.name || (Array.isArray(r.format)?r.format.join(' '):r.format||''),codigoBarras:barcode||((r.identifiers||[]).filter(function(i){return i.type==='Barcode';})[0]||{}).value||'',anioEdicion:r.year||''};
  }
  var camposEsenciales=['portada','tracklist','año','sello','genero'];
  function limpiarAusencias(a){
    if(!a || !id(a.release) || !Array.isArray(a.campos))return {};
    var campos=['portada','tracklist','sello'].filter(function(k){return a.campos.indexOf(k)>=0;});
    return campos.length?{release:id(a.release),campos:campos}:{};
  }
  function falta(d,k){return k==='tracklist'?!Array.isArray(d.tracklist)||!d.tracklist.length:!d[k];}
  function ausencias(d){
    var a=limpiarAusencias(d.ausenciasDiscogs);
    if(!a.release || a.release!==release(d) || contradiccionRelease(d) || d.editionStatus!=='verified')return [];
    return a.campos.filter(function(k){return falta(d,k);});
  }
  function esenciales(d){
    var aus=ausencias(d);
    return camposEsenciales.filter(function(k){return falta(d,k) && aus.indexOf(k)<0;});
  }
  function status(d){
    return {incomplete:esenciales(d).length>0,unavailable:ausencias(d),
      identity:contradiccionRelease(d) || d.editionStatus === 'review' || d.confianza === 'baja' ? 'review' : release(d) ? (d.editionStatus === 'verified' ? 'verified' : 'review') : 'unidentified'};
  }
  function distintas(a,b){
    var x=release(a),y=release(b);return !!(x&&y&&x!==y);
  }
  // Solo duplicados accidentales del mismo ejemplar, nunca ediciones distintas,
  // deseos, ni fichas con datos personales o manuales diferentes.
  function fusionables(a,b){
    if(a.id===b.id || a.lista==='deseos' || b.lista==='deseos' || a.editionStatus!=='verified' || b.editionStatus!=='verified' || contradiccionRelease(a) || contradiccionRelease(b))return false;
    var c=compare(a,b);if(!c.exact || c.conflicts.length)return false;
    var campos=['notas','estado','estadoFunda','fechaCompra','precioCompra','valorMercado','valoracion','ubicacion','ejemplares','prestadoA','prestadoDesde','escuchas','escuchasFechas','ultimaEscucha','fotoDisco','enlazado','etiquetas','tracklist','editado'];
    if(campos.some(function(k){return JSON.stringify(a[k])!==JSON.stringify(b[k]);}))return false;
    return Object.keys(a.editado||{}).every(function(k){return !a.editado[k] || JSON.stringify(a[k])===JSON.stringify(b[k]);});
  }
  function duplicates(discs){
    // The duplicate badges need only work, master and exact release maps.
    // Avoid normalizing unrelated country/catalog/format/barcode fields on each repaint.
    var ix={work:new Map(),master:new Map(),release:new Map()},out={};
    function add(map,k,d){if(!k||k==='\u0000')return;var group=map.get(k);if(group)group.push(d);else map.set(k,[d]);}
    (discs||[]).forEach(function(d){
      add(ix.work,text(d.artista)+'\u0000'+text(d.titulo),d);add(ix.master,master(d),d);
      if(!contradiccionRelease(d))add(ix.release,release(d),d);
    });
    ix.work.forEach(function(group){if(group.length>1)group.forEach(function(d){out[d.id]='Misma obra';});});
    ix.master.forEach(function(group){if(group.length>1)group.forEach(function(d){out[d.id]='Otra edición';});});
    ix.release.forEach(function(group){if(group.length>1)group.forEach(function(d){out[d.id]='Mismo Release · varios ejemplares';});});
    (discs||[]).forEach(function(d){if(d.ejemplares>1)out[d.id]='Varios ejemplares';});return out;
  }
  function shop(candidate,discs,complete){
    var matches=(discs||[]).map(function(d){return {disc:d,c:compare(candidate,d)};});
    var owned=matches.filter(function(x){return x.disc.lista!=='deseos';});
    var exact=owned.filter(function(x){return x.c.exact && !x.c.conflicts.length;});
    if(exact.length)return {state:'exact_release',discs:exact.map(function(x){return x.disc;})};
    var work=owned.filter(function(x){return x.c.sameWork;});
    if(work.length)return {state:work.some(function(x){return x.c.relation==='different_edition';})?'different_edition':'same_work',discs:work.map(function(x){return x.disc;})};
    var wish=matches.filter(function(x){return x.disc.lista==='deseos' && (x.disc.wishScope==='release'?x.c.exact:x.c.sameWork);});
    if(wish.length)return {state:'wishlist',discs:wish.map(function(x){return x.disc;})};
    return {state:complete && release(candidate)?'different':'uncertain',discs:[]};
  }
  return {shop:shop,status:status,distintas:distintas,fusionables:fusionables,ausencias:ausencias,esenciales:esenciales,limpiarAusencias:limpiarAusencias,duplicates:duplicates,text:text,code:code,release:release,releaseUrl:releaseUrl,contradiccionRelease:contradiccionRelease,master:master,normalize:normalize,compare:compare,resolve:resolve,indexes:indexes,fromDiscogs:fromDiscogs};
})();
