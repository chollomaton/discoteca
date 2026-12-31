import {chromium,webkit,firefox} from 'playwright';
import {createServer} from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const hash=s=>createHash('sha256').update(s).digest('hex');
const engine=process.env.F15_BROWSER||'chromium',type={chromium,webkit,firefox}[engine];
assert(type,'supported browser engine');
const root=process.cwd();
const server=createServer((req,res)=>{try{
 const file=path.resolve(root,'.'+new URL(req.url,'http://local').pathname),p=fs.statSync(file).isDirectory()?path.join(file,'index.html'):file;
 if(!p.startsWith(root+path.sep)||p.endsWith('datos.json'))throw Error('fixture only');
 res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type',({'.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webmanifest':'application/manifest+json'})[path.extname(p)]||'text/html');res.end(fs.readFileSync(p));
}catch{res.statusCode=404;res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/';
const covers=["data:image/png;base64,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", "data:image/png;base64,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", "data:image/png;base64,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"];
const doc={version:4,discos:Array.from({length:170},(_,i)=>({id:'c'+i,titulo:i===0?'Una edición con título extraordinariamente largo para comprobar que nunca se desborda al ampliar la ficha':'Fixture album '+String(i).padStart(3,'0'),artista:'Fixture artista de nombre largo',formato:i%2?'CD':'Vinilo',lista:'coleccion',año:'1999',portada:covers[i%3],discogsReleaseId:String(2000+i),tracklist:[{titulo:'Synthetic track '+i}],notas:'Fixture local',mbid:i===0?'fixture-mbid':'',fechaAlta:'2025-01-01T00:00:00.000Z',mod:'2026-12-20T00:00:00.000Z'})),borrados:[]};
let browser;
try{
 browser=await type.launch({headless:true});
 const context=await browser.newContext({viewport:{width:1440,height:900},colorScheme:'dark',serviceWorkers:'block',reducedMotion:'reduce'});
 await context.addInitScript(doc=>{if(!localStorage.getItem('discoteca.local.v4'))localStorage.setItem('discoteca.local.v4',JSON.stringify(doc));},doc);
 let requests=0,puts=0;await context.route('https://**/*',r=>{requests++;if(r.request().method()==='PUT')puts++;return r.abort();});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url);await page.waitForFunction(()=>typeof cargaColeccion!=='undefined'&&cargaColeccion==='auth_required'&&DB.discos.length===170);
 const before=hash(await page.evaluate(()=>JSON.stringify(DB)));
 const storedBefore=hash(await page.evaluate(()=>localStorage.getItem('discoteca.local.v4')));
 const assertFit=async label=>{const fit=await page.evaluate(()=>({w:innerWidth,scroll:document.documentElement.scrollWidth,offenders:[...document.querySelectorAll('body *')].map(e=>({tag:e.tagName,id:e.id,cls:typeof e.className==='string'?e.className:'',right:Math.round(e.getBoundingClientRect().right)})).filter(e=>e.right>innerWidth+2).slice(0,20)}));assert(fit.scroll<=fit.w+1,label+' document overflow '+JSON.stringify(fit));};
 fs.mkdirSync('visual-results',{recursive:true});
 for(const [w,h] of [[320,568],[390,844],[768,1024],[1024,768],[1100,450],[1440,900]]){
  await page.setViewportSize({width:w,height:h});await page.evaluate(()=>window.scrollTo(0,0));await assertFit(w+' library');
  assert.equal(await page.locator('.private-hero').getAttribute('data-covers'),'3');
  if(w===390||w===1440)await page.screenshot({path:'visual-results/f15-close-'+engine+'-'+w+'-dark.png',animations:'disabled'});
  await page.locator('[data-private="buscar"]').click();await page.locator('#pq').fill('https://www.discogs.com/release/2000');
  assert.equal(await page.locator('#pres .palrow').count(),1);
  await page.keyboard.press('Escape');
  await page.evaluate(()=>openDetail('c0'));const sheet=page.locator('.album-sheet .sheet');await sheet.waitFor();await assertFit(w+' detail');
  const box=await sheet.boundingBox();assert(box.x>=-1&&box.x+box.width<=w+1,w+' detail bounds');
  assert(await sheet.evaluate(x=>x.scrollWidth<=x.clientWidth+1),w+' detail content overflow');
  const cover=page.locator('#cov');assert.equal(await cover.getAttribute('aria-pressed'),'false');
  assert(await cover.locator('.caraA img').isVisible(),w+' cover must be front-facing');
  assert.equal(await cover.locator('.caraB').isVisible(),false,w+' no involuntary reverse');
  const close=sheet.locator('[data-close]:visible').first();const closeRect=await close.boundingBox();assert(closeRect.y>=-1,w+' close control in viewport');
  if(w===390||w===1440){
   await cover.focus();await page.keyboard.press('Enter');assert.equal(await cover.getAttribute('aria-pressed'),'true');
   await cover.locator('.caraB').waitFor({state:'visible',timeout:2000});await cover.locator('.caraA').waitFor({state:'hidden',timeout:2000});
   assert(await cover.locator('.caraB').isVisible());assert.equal(await cover.locator('.caraA').isVisible(),false);
   await page.keyboard.press('Space');assert.equal(await cover.getAttribute('aria-pressed'),'false');
   await cover.locator('.caraA img').waitFor({state:'visible',timeout:2000});await cover.locator('.caraB').waitFor({state:'hidden',timeout:2000});
   assert(await cover.locator('.caraA img').isVisible());assert.equal(await cover.locator('.caraB').isVisible(),false);
   await page.evaluate(()=>document.querySelector('.album-sheet').scrollTop=0);
  }
  if(w===390||w===1440)await page.screenshot({path:'visual-results/f15-close-'+engine+'-'+w+'-detail-dark.png',animations:'disabled'});
  await page.keyboard.press('Escape');await page.locator('.album-sheet').waitFor({state:'detached'});
 }
 await page.setViewportSize({width:390,height:844});await page.evaluate(()=>aplicarTema('claro'));await assertFit('light');
 await page.locator('[data-pagina="1"]').click();assert.equal(await page.locator('#board .private-pager-counter').textContent(),'Página 2 de 2');assert(await page.locator('[data-pagina="1"]').isDisabled());await page.locator('[data-pagina="-1"]').click();assert.equal(await page.locator('#board .private-pager-counter').textContent(),'Página 1 de 2');
 // Explicit fixture-only art-count variants, never stored or synchronized.
 for(const n of [0,1,2,3]){
  await page.evaluate(({n,covers})=>{DB.discos.forEach((d,i)=>d.portada=n?covers[i%n]:'');paintCol();},{n,covers});
  assert.equal(await page.locator('.private-hero').getAttribute('data-covers'),String(n));
  assert.equal(await page.locator('.private-cover').count(),n);assert.equal(await page.locator('#f25Shuffle').isDisabled(),n<2);await assertFit('hero artwork '+n);
  await page.evaluate(()=>verArtista(DB.discos[0].artista));const art=page.locator('.private-artist-art');await art.waitFor();assert.equal(await art.getAttribute('data-covers'),String(n));await assertFit('artist artwork '+n);
  await page.keyboard.press('Escape');await page.locator('.private-artist').waitFor({state:'detached'});
 }
 await page.reload();await page.waitForFunction(()=>cargaColeccion==='auth_required'&&DB.discos.length===170);
 assert.equal(await page.locator('html').getAttribute('data-tema'),'claro');assert.equal(hash(await page.evaluate(()=>JSON.stringify(DB))),before,'fixture record data unchanged after reload');
 assert.equal(hash(await page.evaluate(()=>localStorage.getItem('discoteca.local.v4'))),storedBefore,'local snapshot byte-for-byte unchanged');
 assert.equal(puts,0);assert.equal(requests,0,'no external traffic');assert.deepEqual(errors,[]);
 await context.close();
 // Fresh profile without credentials: never a legitimate empty collection.
 const fresh=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
 await fresh.route('https://**/*',r=>r.abort());const p=await fresh.newPage();await p.goto(url);await p.waitForFunction(()=>typeof cargaColeccion!=='undefined'&&cargaColeccion==='auth_required');
 assert.match(await p.locator('body').innerText(),/Conecta GitHub para cargar tu colección/);assert.equal(await p.locator('#board .tile').count(),0);assert(await p.evaluate(()=>readOnly));
 await fresh.close();
 console.log(engine+' FINAL: 6 tamaños, oscuro/claro, búsqueda Release exacto, ficha larga, paginación, 0-3 carátulas, persistencia, no-token, 0 escritura/red PASS');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
