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
const cover='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0yQAAAAASUVORK5CYII=';
const doc={version:4,discos:[
 {id:'a',titulo:'Fixture album A',artista:'Fixture Band',formato:'Vinilo',lista:'coleccion',año:'1999',anioEdicion:'2001',pais:'ES',portada:cover,discogsReleaseId:'10',editionStatus:'verified',fechaCompra:'2024-01-02',valoracion:5,notas:'SECRET_NOTE',tecnica:{releaseId:'10',creditos:{'Producción':'Ann, Anna'}},tracklist:[{titulo:'Synthetic track one',duracion:'3:00'},{titulo:'Synthetic track two',duracion:'4:00'}]},
 {id:'b',titulo:'Fixture album B',artista:'Other Band',formato:'CD',lista:'coleccion',año:'2001',pais:'XE',portada:cover,discogsReleaseId:'11',tecnica:{releaseId:'11',creditos:{'Ingeniería':'Ann'}},tracklist:[]},
 {id:'c',titulo:'Fixture album C',artista:'Other Band',formato:'CD',lista:'coleccion',año:'1999',portada:'',tecnica:{creditos:{'Producción':'Anna'}}},
 {id:'w',titulo:'Wish Fixture',artista:'Fixture Band',formato:'Vinilo',lista:'deseos',año:'1999',pais:'ES',portada:cover}
].map(d=>({...d,fechaAlta:'2024-01-01T00:00:00Z',mod:'2024-01-01T00:00:00Z'})),borrados:[]};

try{
 const context=await browser.newContext({viewport:{width:1440,height:1000},serviceWorkers:'block',reducedMotion:'reduce'});
 await context.addInitScript(doc=>{if(!localStorage.getItem('discoteca.local.v4'))localStorage.setItem('discoteca.local.v4',JSON.stringify(doc));},doc);
 let net=0;await context.route('https://**/*',r=>{net++;return r.abort();});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const url='http://127.0.0.1:'+server.address().port+'/';
 await page.goto(url);await page.waitForFunction(()=>typeof cargaColeccion!=='undefined'&&cargaColeccion==='auth_required'&&DB.discos.length===4);
 const before=await page.evaluate(()=>JSON.stringify(DB));
 // Real keyboard: controls have names and contextual actions, no accidental commands while typing.
 await page.locator('#q').focus();await page.keyboard.type('tr123');await page.keyboard.press('Control+s');assert.equal(await page.locator('.tienda,.scrim').count(),0);
 await page.locator('#qClear').click();await page.locator('#board [data-id="a"] [data-f15-open]').focus();
 await page.keyboard.press('Shift+F10');await page.getByRole('dialog',{name:'Acciones · Fixture album A'}).waitFor();
 assert.equal(await page.getByRole('button',{name:'Editar ficha'}).count(),0);
 await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>document.activeElement.dataset.f15Open),'1');
 await page.keyboard.press('Enter');await page.locator('.album-sheet').waitFor();await page.keyboard.press('Escape');
 assert.equal(await page.locator('svg.ic:not([aria-hidden])').count(),0);
 await page.evaluate(()=>setView('db'));await page.locator('#f15Concentracion').click();await page.evaluate(()=>setView('col'));
 assert.equal(await page.locator('#musicHome').isVisible(),false);assert(await page.locator('#bannerSlot').isVisible());
 await page.reload();await page.waitForFunction(()=>cargaColeccion==='auth_required'&&DB.discos.length===4);
 assert.equal(await page.locator('html').getAttribute('data-concentracion'),'si');
 await page.evaluate(()=>setView('db'));await page.locator('#f15Concentracion').click();await page.locator('#f15ResetVista').click();assert.equal(await page.locator('html').getAttribute('data-concentracion'),'no');
 assert.equal(await page.evaluate(()=>JSON.stringify(DB)),before);
 // Native IndexedDB, not a fake transaction; only synthetic authentication.
 await page.evaluate(async()=>{CFG={owner:'fixture',repo:'collection',branch:'main',path:'datos.json',token:'fixture-github'};remotoValidado=destinoConfig(CFG)+'|'+CFG.token;aceptarColeccion(DB,'remote');readOnly=false;document.body.classList.remove('ro');indexarFirmas();await guardarLocal();programarPush=()=>{};renderAll();});
 await page.locator('#btnSel').click();await page.locator('#board [data-id="a"] [data-f15-open]').focus();await page.keyboard.press('Space');
 await page.locator('#board [data-id="b"] [data-f15-open]').click();assert.match(await page.locator('#selbar .sn').innerText(),/2 discos/);
 await page.locator('#selAcc').click();await page.locator('#lUb').fill('Synthetic shelf');
 page.once('dialog',d=>d.dismiss());await page.locator('#lOk').click();assert.equal(await page.evaluate(()=>JSON.stringify(DB)),before);
 page.once('dialog',d=>d.accept());await page.locator('#lOk').click();
 await page.waitForFunction(()=>DB.discos.find(d=>d.id==='a').ubicacion==='Synthetic shelf'&&!configuracionEnCurso);
 assert.equal(await page.evaluate(()=>DB.discos.find(d=>d.id==='b').ubicacion),'Synthetic shelf');assert.equal(await page.evaluate(()=>DB.discos.find(d=>d.id==='c').ubicacion),'');
 assert.equal(await page.evaluate(async()=>{const p=await leerPuntoRecuperacion();return p.discos.find(d=>d.id==='a').ubicacion;}),'');
 await page.evaluate(()=>deshacer());await page.waitForFunction(()=>DB.discos.find(d=>d.id==='a').ubicacion===''&&!configuracionEnCurso);
 assert.equal(await page.evaluate(()=>DB.discos.find(d=>d.id==='a').notas),'SECRET_NOTE');
 // A simulated competing change after preview MUST cancel the whole batch.
 await page.evaluate(()=>{modoSeleccion(true);alternarSeleccion('a');accionesLote();});
 await page.locator('#lUb').fill('DO NOT WRITE');await page.evaluate(()=>{DB.discos.find(d=>d.id==='b').notas='Changed after preview';});
 await page.locator('#lOk').click();assert.equal(await page.evaluate(()=>DB.discos.find(d=>d.id==='a').ubicacion),'');assert.match(await page.locator('.toast').innerText(),/cambiado/);await page.keyboard.press('Escape');await page.keyboard.press('Escape');
 await page.setViewportSize({width:390,height:844});await page.evaluate(()=>{modoSeleccion(true);alternarSeleccion('a');});assert(await page.locator('#selbar').isVisible());assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await fs.promises.mkdir('visual-results',{recursive:true});await page.screenshot({path:'visual-results/f15-selection-mobile.png',animations:'disabled'});await page.keyboard.press('Escape');
 assert.equal(await page.locator('#selbar').isVisible(),false);assert.equal(net,0);assert.deepEqual(errors,[]);
 await context.close();
 // No cache, no token: never show a legitimate empty collection or fake count.
 const empty=await browser.newContext({reducedMotion:'reduce',serviceWorkers:'block'});await empty.route('https://**/*',r=>r.abort());const p=await empty.newPage();await p.goto(url);await p.waitForFunction(()=>cargaColeccion==='auth_required');
 assert.match(await p.locator('#board').innerText(),/Conecta GitHub para cargar tu colección/);assert.doesNotMatch(await p.locator('#board').innerText(),/vacía/);assert.equal(await p.locator('#kpis').isVisible(),false);
 await p.evaluate(()=>{cargaColeccion='loading';paintCol();});assert.equal(await p.locator('#board').getAttribute('aria-busy'),'true');assert.equal(await p.locator('.f15-skeleton').count(),1);
 await p.evaluate(()=>{cargaColeccion='auth_required';paintCol();});assert.equal(await p.locator('#board').getAttribute('aria-busy'),'false');assert.equal(await p.locator('.f15-skeleton').count(),0);await empty.close();
 console.log('F15 W7 Chromium: keyboard/context, local focus persistence, no accidental shortcut, batch confirm/cancel/checkpoint/undo/stale, mobile selection and honest empty/loading states PASS');
}finally{await browser.close();await new Promise(r=>server.close(r));}
