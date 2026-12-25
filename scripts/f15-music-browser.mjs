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
],borrados:[]};
try{
 const context=await browser.newContext({viewport:{width:1440,height:1000},serviceWorkers:'block',reducedMotion:'reduce',acceptDownloads:true});
 await context.addInitScript(doc=>{if(!localStorage.getItem('discoteca.local.v4'))localStorage.setItem('discoteca.local.v4',JSON.stringify(doc));},doc);
 let net=0,puts=0;await context.route('https://**/*',r=>{net++;if(r.request().method()==='PUT')puts++;return r.abort();});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+server.address().port+'/');
 await page.waitForFunction(()=>typeof cargaColeccion!=='undefined'&&cargaColeccion==='auth_required'&&DB.discos.length===4);
 const before=await page.evaluate(()=>JSON.stringify(DB));
 await page.evaluate(()=>mapaMusicalF15());
 assert.match(await page.locator('#f15MapaNota').innerText(),/3 discos · 1 sin país identificado/);
 assert.equal(await page.locator('#f15MapaLista button').count(),3);
 await page.locator('#f15MapaFmt').selectOption('CD');assert.match(await page.locator('#f15MapaNota').innerText(),/2 discos/);
 await page.locator('#f15MapaDec').selectOption('1990');assert.match(await page.locator('#f15MapaNota').innerText(),/1 discos · 1 sin país identificado/);
 await page.locator('#f15MapaLista button').click();await page.getByRole('dialog',{name:'Sin país identificado'}).waitFor();await page.keyboard.press('Escape');await page.keyboard.press('Escape');
 await page.evaluate(()=>explorarCreditosF15());await page.locator('#f15CredQ').fill('Ann');assert.equal(await page.locator('#f15CredLista button').count(),3);
 await page.locator('#f15CredLista button').filter({hasText:'Producción'}).filter({hasText:/^Ann\s*Producción/}).click();
 assert.equal(await page.locator('#f15CredDetalle button').count(),1);assert.match(await page.locator('#f15CredDetalle').innerText(),/Discogs · Release identificado 10/);
 await page.keyboard.press('Escape');await page.keyboard.press('Escape');
 await page.evaluate(()=>revistaMusicalF15());assert.equal(await page.locator('.f15-mag-card[data-mag-id="w"]').count(),0);
 assert.match(await page.locator('.f15-mag-hero').innerText(),/3.*1 vinilos · 2 CD/s);
 await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await fs.promises.mkdir('visual-results',{recursive:true});await page.screenshot({path:'visual-results/f15-magazine-mobile.png',animations:'disabled'});
 await page.keyboard.press('Escape');
 await page.evaluate(()=>postalColeccionF15());assert.doesNotMatch(await page.locator('#f15Postal').getAttribute('aria-label'),/artistas/);
 await page.locator('#f15PostalArtistas').check();assert.match(await page.locator('#f15Postal').getAttribute('aria-label'),/artistas/);
 const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#f15PostalExport').click()]);
 const bytes=fs.readFileSync(await download.path());assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(bytes.readUInt32BE(16),1080);assert.equal(bytes.readUInt32BE(20),1350);assert.equal(download.suggestedFilename(),'discoteca-mi-coleccion.png');
 await page.keyboard.press('Escape');
 await page.evaluate(()=>seleccionarHifiF15());await page.locator('#f15HifiBuscar').fill('album A');await page.locator('#f15HifiLista button').click();await page.locator('#f15HifiActual').waitFor();
 assert.match(await page.locator('#f15HifiActual').innerText(),/Synthetic track one/);
 await page.locator('#f15HifiPistaSiguiente').click();assert.match(await page.locator('#f15HifiActual').innerText(),/Synthetic track two/);
 assert(await page.locator('#f15HifiEscuchado').isDisabled());assert.equal(await page.locator('.scrim audio, .scrim video').count(),0);
 await page.locator('#f15HifiExpandir').click();assert(await page.locator('.f15-hifi-expandida').isVisible());assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await page.screenshot({path:'visual-results/f15-hifi-mobile.png',animations:'disabled'});
 await page.keyboard.press('Escape');await page.keyboard.press('Escape');
 assert.equal(await page.evaluate(()=>JSON.stringify(DB)),before,'readonly musical views must not mutate DB');
 await page.evaluate(async()=>{CFG={owner:'fixture',repo:'collection',branch:'main',path:'datos.json',token:'fixture-github'};remotoValidado=destinoConfig(CFG)+'|'+CFG.token;aceptarColeccion(DB,'remote');readOnly=false;indexarFirmas();await guardarLocal();programarPush=()=>{};pantallaHifiF15('a');});
 assert.equal(await page.evaluate(()=>totalEscuchas(DB.discos.find(d=>d.id==='a'))),0);
 await page.locator('#f15HifiEscuchado').click();await page.waitForFunction(()=>escuchadoHoy(DB.discos.find(d=>d.id==='a')));assert(await page.locator('#f15HifiEscuchado').isDisabled());
 assert.equal(await page.evaluate(()=>totalEscuchas(DB.discos.find(d=>d.id==='a'))),1);assert.equal(await page.evaluate(()=>totalEscuchas(DB.discos.find(d=>d.id==='b'))),0);
 await page.evaluate(async()=>{await colaGuardadoLocal;});assert.equal(net,0);assert.equal(puts,0);assert.deepEqual(errors,[]);
 console.log('F15 W6 Chromium: local map/filter and unknown, credit exact source, magazine/mobile, PNG export, manual Hi-Fi and explicit listening only, readonly protected, zero external requests PASS');
 await context.close();
}finally{await browser.close();await new Promise(r=>server.close(r));}
