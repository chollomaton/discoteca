import {chromium} from 'playwright';
import {createServer} from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const root=process.cwd();
const server=createServer((req,res)=>{
  try{
    let file=path.resolve(root,'.'+new URL(req.url,'http://local').pathname);
    if(!file.startsWith(root+path.sep)&&file!==root)throw Error('path');
    if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');
    if(file.endsWith('datos.json'))throw Error('real collection prohibited');
    res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');
    res.end(fs.readFileSync(file));
  }catch{res.statusCode=404;res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({headless:true});
try{
  const context=await browser.newContext({serviceWorkers:'block'});
  let puts=0,mode='ok',calls=[];
  const raw={id:10,title:'Fixture album',artists:[{id:7,name:'Fixture'}],master_id:55,year:2021,country:'Europe',formats:[{name:'Vinyl'}],labels:[{name:'Discogs Sello',catno:'CAT-10'}],tracklist:[{position:'A1',title:'Correcta',duration:'03:00'}]};
  await context.route('https://**/*',async r=>{
    if(r.request().method()==='PUT')puts++;
    const u=new URL(r.request().url());
    if(u.hostname==='musicbrainz.org'&&u.pathname==='/ws/2/release-group/00000000-0000-4000-8000-000000000001'){
      return r.fulfill({json:{id:'00000000-0000-4000-8000-000000000001','first-release-date':'1999'},headers:{'Access-Control-Allow-Origin':'*'}});
    }
    if(u.hostname==='api.discogs.com'&&u.pathname==='/releases/10'){
      calls.push(u.pathname);
      if(mode==='offline')return r.abort();
      return r.fulfill({json:mode==='wrong'?{...raw,id:11}:mode==='empty'?{...raw,labels:[],images:[],tracklist:[]}:raw,headers:{'Access-Control-Allow-Origin':'*'}});
    }
    return r.abort();
  });
  const page=await context.newPage();
  await page.goto('http://127.0.0.1:'+server.address().port+'/');
  await page.waitForFunction(()=>typeof cargaColeccion!=='undefined'&&cargaColeccion==='auth_required');
  await page.evaluate(async()=>{
    CFG={owner:'fixture',repo:'collection',branch:'main',path:'datos.json',token:'fixture-github',discogs:'fixture-discogs'};
    remotoValidado=destinoConfig(CFG)+'|'+CFG.token;
    DB={version:4,discos:[normDisc({id:'fixture',artista:'Fixture',titulo:'Fixture album',formato:'Vinilo',año:'1999',genero:'Rock',portada:'data:image/png;base64,',appleUrl:'https://music.apple.com/fixture',discogs:'https://www.discogs.com/release/10',discogsReleaseId:'10',pais:'JP',numeroCatalogo:'STALE',sello:'Manual sello',editado:{sello:1},notas:'Conservar',estado:'VG+',escuchas:8,tracklist:[{titulo:'Correcta',fav:1}]})],borrados:[]};
    aceptarColeccion(DB,'remote');readOnly=false;indexarFirmas();await guardarLocal();
    programarPush=()=>{};
  });
  assert.equal(await page.evaluate(async()=>{const r=await enrich('fixture',true);await colaGuardadoLocal;return r;}),true);
  const d=await page.evaluate(()=>DB.discos[0]);
  assert.equal(d.pais,'XE');assert.equal(d.numeroCatalogo,'CAT-10');assert.equal(d.sello,'Manual sello');
  assert.equal(d.año,'1999');assert.equal(d.anioEdicion,'2021');assert.equal(d.editionStatus,'verified');
  assert.equal(d.tracklist[0].pos,'A1');assert.equal(d.tracklist[0].fav,1);
  assert.equal(d.notas,'Conservar');assert.equal(d.estado,'VG+');assert.equal(d.escuchas,8);
  assert.deepEqual(d.fuentesCampos.pais,{fuente:'discogs',release:'10'});
  assert(d.conflictosEdicion.includes('sello'));
  assert.equal(await page.evaluate(async()=>{
    const before=JSON.stringify(await idbGet(K_DATOS));
    const r=await enrich('fixture',true);await colaGuardadoLocal;
    return !r&&before===JSON.stringify(await idbGet(K_DATOS));
  }),true);
  await page.evaluate(()=>{const box=document.createElement('section');box.id='fixture-provenance';document.body.appendChild(box);pintaConsistencia(box,DB.discos[0]);});
  await page.locator('#fixture-provenance summary').click();
  assert.match(await page.locator('#fixture-provenance').innerText(),/Discogs · Release 10/);
  assert.match(await page.locator('#fixture-provenance').innerText(),/Manual/);
  mode='offline';
  await page.evaluate(async()=>{await enrich('fixture',true);await colaGuardadoLocal;});
  assert.equal(await page.evaluate(()=>DB.discos[0].editionStatus),'verified');
  mode='wrong';
  await page.evaluate(async()=>{await enrich('fixture',true);await colaGuardadoLocal;});
  assert.equal(await page.evaluate(()=>DB.discos[0].editionStatus),'review');
  assert.equal(await page.evaluate(()=>DB.discos[0].discogsReleaseId),'10');
  mode='empty';
  await page.evaluate(async()=>{
    const fixture=normDisc({id:'empty',artista:'Fixture',titulo:'Fixture album',formato:'Vinilo',año:'1999',genero:'Rock',appleUrl:'fixture',discogsReleaseId:'10',revisado:'2020-01-01'});
    DB.discos.push(fixture);persist(true);await colaGuardadoLocal;
    fetchInfo=async()=>({confianza:'baja'});await enrich('empty',true);await colaGuardadoLocal;
  });
  assert.deepEqual(await page.evaluate(()=>Edition.ausencias(DB.discos.find(d=>d.id==='empty'))),['portada','tracklist','sello']);
  assert.deepEqual(await page.evaluate(()=>faltaEsencial(DB.discos.find(d=>d.id==='empty'))),[]);
  assert.equal(await page.evaluate(()=>Edition.status(DB.discos.find(d=>d.id==='empty')).incomplete),false);
  await page.evaluate(()=>{pintaConsistencia(document.getElementById('fixture-provenance'),DB.discos.find(d=>d.id==='empty'));});
  assert.match(await page.locator('#fixture-provenance').innerText(),/Discogs no publica para este Release/);
  await page.locator('#fixture-provenance').evaluate(el=>el.remove());
  await page.evaluate(()=>pantallaRevision());
  assert.match(await page.locator('.scrim').last().innerText(),/Release verificado/);
  for(const width of [1440,390]){await page.setViewportSize({width,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);}
  mode='ok';
  await page.evaluate(()=>{document.querySelectorAll('.scrim').forEach(x=>x.remove());document.body.classList.remove('ro');openForm(DB.discos[0]);});
  await page.locator('#fC').fill('CAT-MANUAL');
  const beforeForm=await page.evaluate(()=>JSON.stringify(DB.discos[0]));
  await page.locator('#aiBtn').click();
  await page.waitForFunction(()=>document.querySelector('#ainote')?.textContent.includes('Datos consultados'));
  assert.equal(await page.locator('#fC').inputValue(),'CAT-MANUAL');
  assert.equal(await page.locator('#fL').inputValue(),'Manual sello');
  assert.equal(await page.evaluate(()=>JSON.stringify(DB.discos[0])),beforeForm,'cancelable draft cannot change collection');
  await page.locator('#save').click();
  await page.evaluate(()=>colaGuardadoLocal);
  const formSaved=await page.evaluate(()=>DB.discos[0]);
  assert.equal(formSaved.discogsReleaseId,'10');
  assert.equal(formSaved.numeroCatalogo,'CAT-MANUAL');
  assert.equal(formSaved.editado.numeroCatalogo,true);
  assert.equal(formSaved.editionStatus,'review');
  assert(!formSaved.editado.pais,'provider-filled country remains automatic');
  assert.equal(formSaved.notas,'Conservar');
  const secondary=await page.evaluate(async()=>{
    const d=DB.discos[0],before=JSON.stringify([d.portada,d.tracklist,d.año,d.pais,d.numeroCatalogo]);
    itTracks=async()=>[{titulo:'Alternative'}];
    await aplicarCandidato(d,{origen:'apple',id:'fixture',portada:'https://is1-ssl.mzstatic.com/wrong.png',año:'2005'});
    const same=before===JSON.stringify([d.portada,d.tracklist,d.año,d.pais,d.numeroCatalogo]);
    let release;itTracks=()=>new Promise(r=>{release=r;});
    const p=aplicarCandidato(d,{origen:'apple',id:'fixture',portada:'https://is1-ssl.mzstatic.com/late.png'});
    const original=d.titulo;d.titulo='Changed during request';release([{titulo:'Late'}]);
    const rejected=await p.then(()=>false,()=>true);d.titulo=original;
    const draft=normDisc({titulo:'Fixture album',artista:'Fixture',formato:'Vinilo'});
    const dbBefore=JSON.stringify(DB);
    await porUrl(draft,'https://musicbrainz.org/release-group/00000000-0000-4000-8000-000000000001');
    return {same,rejected,groupOnly:!draft.mbid&&!!draft.rgid,unchanged:JSON.stringify(DB)===dbBefore};
  });
  assert.deepEqual(secondary,{same:true,rejected:true,groupOnly:true,unchanged:true});
  await page.evaluate(()=>{
    const a=normDisc({id:'merge-a',titulo:'Same album',artista:'Fixture',formato:'Vinilo',discogsReleaseId:'21',editionStatus:'verified',notas:'copy A'});
    const b=normDisc({...a,id:'merge-b',discogsReleaseId:'22',notas:'copy B'});
    DB.discos.push(a,b);
    window.__mergeBefore=JSON.stringify(DB);
    fusionarDuplicados(a);
    revisarDudosos([{actual:a,nuevo:b,score:1,motivo:'Edición distinta'}],0);
  });
  assert.equal(await page.locator('#okf').count(),0);
  assert.equal(await page.locator('[data-r="sustituir"]').count(),0);
  assert.equal(await page.locator('[data-r="ambos"]').count(),1);
  assert.equal(await page.evaluate(()=>JSON.stringify(DB)===window.__mergeBefore),true);
  assert.equal(puts,0);assert(calls.length>=6);
  console.log('F15 W3 native: exact Release, manual and personal preservation, provenance, no-op repeat, offline and contradictory response OK');
}finally{await browser.close();await new Promise(r=>server.close(r));}
