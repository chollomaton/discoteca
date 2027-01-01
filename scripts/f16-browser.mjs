import {chromium,webkit,firefox} from 'playwright';
import {createServer} from 'node:http';import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
const root=process.cwd(),engine=process.env.F15_BROWSER||'chromium';
const server=createServer((req,res)=>{try{
 let file=path.resolve(root,'.'+new URL(req.url,'http://local').pathname);
 if(!file.startsWith(root+path.sep)&&file!==root)throw Error('path');
 if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');
 if(file.endsWith('datos.json'))throw Error('real collection prohibited');
 res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');res.end(fs.readFileSync(file));
}catch{res.statusCode=404;res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await ({chromium,webkit,firefox}[engine]).launch({headless:true});
const cover=fs.readFileSync('scripts/f15-final-close-browser.mjs','utf8').match(/data:image\/png;base64,[A-Za-z0-9+/=]+/)[0];
const doc={version:4,discos:[
 {id:'a',titulo:'Fixture album',artista:'Fixture Band',formato:'CD',lista:'coleccion',año:'1999',anioEdicion:'2001',portada:cover,discogsReleaseId:'10',discogsArtistId:'20',fechaCompra:'2024-01-02',escuchasFechas:['2024-01-03'],notas:'antes',tracklist:[{titulo:'Synthetic track one',duracion:'3:00'},{titulo:'Synthetic track two',duracion:'4:00'}]},
 {id:'b',titulo:'Fixture album',artista:'Fixture Band',formato:'Vinilo',lista:'coleccion',anioEdicion:'2002',portada:cover,discogsReleaseId:'11',discogsArtistId:'20',fechaCompra:'2024-02-01'},
 {id:'w',titulo:'Fixture album',artista:'Fixture Band',formato:'CD',lista:'deseos',discogsReleaseId:'12',discogsArtistId:'20',portada:cover}
],borrados:[]};
for(const d of doc.discos){d.fechaAlta='2024-01-01T00:00:00.000Z';d.mod=d.fechaAlta;}
try{
 const context=await browser.newContext({viewport:{width:1440,height:1000},serviceWorkers:'block',reducedMotion:'reduce'});
 await context.addInitScript(doc=>{if(!localStorage.getItem('discoteca.local.v4'))localStorage.setItem('discoteca.local.v4',JSON.stringify(doc));},doc);
 let puts=0;await context.route('https://**/*',r=>{if(r.request().method()==='PUT')puts++;if(r.request().url()==='https://i.discogs.com/fixture.png')return r.fulfill({contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAeklEQVR4nO3PUQkAIBTAwFfKKIaxvSH8OITBAtzm7PV1wwUNaEEDWtCAFjSgBQ1oQQNa0IAWNKAFDWhBA1rQgBY0oAUNaEEDWtCAFjSgBQ1oQQNa0IAWNKAFDWhBA1rQgBY0oAUNaEEDWtCAFjSgBQ1oQQNa0IAWPHYBU68w8WfQwgoAAAAASUVORK5CYII=','base64')});return r.abort();});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+server.address().port+'/');
 await page.waitForFunction(()=>typeof cargaColeccion!=='undefined'&&cargaColeccion==='auth_required'&&DB.discos.length===3);
 const before=await page.evaluate(()=>JSON.stringify(DB));
 const escape=()=>page.keyboard.press('Escape');
 await page.locator('#f26MobileTools').click();await page.locator('[data-private="audiophile"]').click();
 const dashboard=page.getByRole('dialog',{name:'Audiophile Edition'});assert.equal(await dashboard.locator('[data-f16-tool]').count(),9);
 await dashboard.locator('[data-f16-tool="palette"]').click();await page.locator('[data-palette="nogal"]').click();assert.equal(await page.locator('html').getAttribute('data-f16-palette'),'nogal');
 await escape();await escape();await page.reload();await page.waitForFunction(()=>cargaColeccion==='auth_required'&&DB.discos.length===3);assert.equal(await page.locator('html').getAttribute('data-f16-palette'),'nogal');
 await page.evaluate(()=>{CFG.discogs='fixture-discogs';window.f16Mode='ok';window.f16Release={id:10,title:'Fixture album',artists:[{id:20,name:'Fixture Band'}],formats:[{name:'CD'}],year:2001,images:[{type:'primary',uri:'https://i.discogs.com/fixture.png',width:64,height:64}]};
  dgGet=async function(p){if(window.f16Mode==='offline')throw Error('offline');if(p==='releases/10')return {...f16Release,id:window.f16Mode==='wrong'?999:10};if(p==='artists/20')return {id:20,name:'Fixture Band',images:f16Release.images};if(p.startsWith('database/search?'))return {results:[f16Release,{...f16Release,id:12}, {...f16Release,id:99,title:'Unrelated'}]};throw Error('fixture unexpected endpoint');};
  leerCuentaDiscogsF15=async()=>({todos:[{id:10,basic_information:f16Release}]});});
 await page.evaluate(()=>openDetail('a'));await page.locator('[data-f16-detail="art"]').click();await page.locator('#f16ArteHD').click();
 await page.waitForFunction(()=>{const t=document.querySelector('[data-f16-status]').textContent;return t.includes('Discogs · Release')||t.includes('No se pudo')||t.includes('no está disponible');},null,{timeout:10000});
 assert.match(await page.locator('[data-f16-status]').innerText(),/Discogs · Release 10 · 64 × 64 px/);assert.equal(await page.locator('.f16-art-stage img').evaluate(i=>i.naturalWidth),64);await page.locator('#f16ArteZoom').click();await page.locator('.f16-big-art img').waitFor();await escape();
 await page.evaluate(()=>window.f16Mode='wrong');await page.locator('#f16ArteHD').click();await page.waitForFunction(()=>document.querySelector('[data-f16-status]').textContent.includes('No se pudo'));assert.equal(await page.locator('.f16-art-stage img').evaluate(i=>i.naturalWidth),64);
 await escape();await escape();await page.evaluate(()=>{window.f16Mode='ok';verArtista('Fixture Band');});await page.getByRole('button',{name:'Fotografía Discogs'}).click();await page.locator('.f16-artist-photo').waitFor();await escape();
 await page.evaluate(()=>auditarDiscogsF16());await page.locator('#f16AuditGo').click();await page.waitForFunction(()=>document.querySelector('#f16AuditRows').textContent.includes('Otra edición'));assert.match(await page.locator('[data-f16-status]').innerText(),/1 de 2/);await page.locator('#f16AuditFiltro').selectOption('all');await page.locator('[data-f16-audit]').first().click();await page.locator('#f16AuditExact').click();await page.locator('.f16-comparison').waitFor();assert.match(await page.locator('.f16-compare-head').innerText(),/Ficha local.*Discogs/s);await escape();await escape();
 await page.evaluate(()=>compraF16());await page.locator('[data-f16-buy]').click();await page.locator('#f16Find').click();await page.locator('#f16BuyResults a').first().waitFor();assert.equal(await page.locator('#f16BuyResults a').count(),2);assert.match(await page.locator('#f16BuyResults').innerText(),/Ya tienes este Release/);await page.evaluate(()=>window.f16Mode='offline');await page.locator('#f16Find').click();await page.waitForFunction(()=>document.querySelector('[data-f16-status]').textContent.includes('no disponible'));await escape();await escape();
 await page.evaluate(()=>anuarioF16());await page.locator('#f16Year').selectOption('2024');assert.match(await page.locator('#f16YearBody').innerText(),/Adquisiciones\s+2.*Escuchas\s+1/s);assert.equal(await page.locator('.f16-month').count(),12);await escape();
 await page.evaluate(()=>diagnosticoClavesF16());await page.waitForFunction(()=>document.querySelector('#f16CredRows').textContent.includes('Discogs'));assert.doesNotMatch(await page.locator('#f16CredRows').innerText(),/fixture-discogs/);await escape();
 await page.evaluate(()=>compararGrupoF15(DB.discos.slice(0,2)));assert.match(await page.locator('#f15CmpDetalle').innerText(),/Releases distintos/);assert.match(await page.locator('.f16-comparison').innerText(),/Descripción del formato/);await escape();
 await page.evaluate(()=>pantallaHifiF15('a'));await page.locator('#f16Exposicion').click();assert(await page.locator('.f16-exhibition').isVisible());assert.equal(await page.locator('.f16-exhibition').evaluate(x=>getComputedStyle(x).getPropertyValue('--txt').trim()),'#f5f2eb');assert(!(await page.locator('#f15HifiPistas').isVisible()));await page.locator('#f15HifiPistaSiguiente').click();assert.match(await page.locator('#f15HifiActual').innerText(),/Synthetic track two/);
 const exhibition=await page.locator('.f16-exhibition').boundingBox();assert(Math.abs(exhibition.y)<=1&&exhibition.height>=999&&exhibition.width>=1439,'exhibition must fill desktop viewport');await fs.promises.mkdir('visual-results',{recursive:true});await page.screenshot({path:'visual-results/f16-exhibition-desktop-'+engine+'.png',animations:'disabled'});
 await page.setViewportSize({width:320,height:680});assert(await page.locator('.f16-exhibition .f15-hifi-cover img').isVisible());assert(!(await page.locator('#f15HifiExpandir').isVisible()));assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await fs.promises.mkdir('visual-results',{recursive:true});await page.screenshot({path:'visual-results/f16-exhibition-'+engine+'.png',animations:'disabled'});await escape();
 assert.equal(await page.evaluate(()=>JSON.stringify(DB)),before,'read-only F16 must not mutate collection');
 await page.evaluate(async()=>{CFG={owner:'fixture',repo:'collection',branch:'main',path:'datos.json',token:'fixture-github',discogs:'fixture-discogs'};remotoValidado=destinoConfig(CFG)+'|'+CFG.token;aceptarColeccion(DB,'remote');readOnly=false;indexarFirmas();programarPush=()=>{};await guardarLocal();DB.discos[0].notas='después';await guardarLocal();});
 await page.waitForFunction(async()=>Array.isArray(await idbGet(claveHistoriaF16()))&&(await idbGet(claveHistoriaF16())).some(x=>x.k==='notas'));
 await page.evaluate(()=>historialCampoF16('a'));await page.locator('[data-f16-restore]').waitFor();page.once('dialog',d=>d.accept());await page.locator('[data-f16-restore]').click();await page.waitForFunction(()=>DB.discos[0].notas==='antes');assert.equal(await page.evaluate(async()=>{const c=await leerPuntoRecuperacion();await comprobarCheckpoint(c);return c.discos[0].notas;}),'después');
 assert.equal(await page.evaluate(()=>DB.discos[0].discogsReleaseId),'10');assert.equal(puts,0);assert.deepEqual(errors,[]);
 console.log('F16 browser '+engine+': 10 surfaces, precise artwork and fallback, artist, audit, purchase offline, local palette, yearly counts, credential privacy, Hi-Fi, verified checkpoint restoration PASS');
}finally{await browser.close();await new Promise(r=>server.close(r));}
