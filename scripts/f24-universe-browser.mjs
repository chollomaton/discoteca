import {chromium,webkit,firefox} from 'playwright';
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {createServer} from 'node:http';
const engine=process.env.F15_BROWSER||'chromium',root=process.cwd();
const server=createServer((req,res)=>{try{
 const filePath=path.resolve(root,'.'+new URL(req.url,'http://local').pathname),f=fs.statSync(filePath).isDirectory()?path.join(filePath,'index.html'):filePath;
 if(!f.startsWith(root+path.sep)||f.endsWith('/datos.json'))throw Error('real collection prohibited');
 res.setHeader('Content-Type',({'.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webmanifest':'application/manifest+json'})[path.extname(f)]||'text/html');res.end(fs.readFileSync(f));
}catch{res.statusCode=404;res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';
const browser=await ({chromium,webkit,firefox}[engine]).launch({headless:true,...(engine==='chromium'&&process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
const doc={version:4,discos:Array.from({length:11},(_,i)=>({id:'u'+i,titulo:['Velvet Hour','Río de luz','Nocturne','Arcadia','Amber','Última ola','Daylight','Aire','Intervalo','Órbita','Deseo'][i],artista:['Harbor Quartet','Mara Norte','Solaire','Cedar Lane','Ficción Sonora','Banda Bruma','Orchid','Milo','Nadir','Sin nexo','Deseo'][i],formato:i%2?'CD':'Vinilo',lista:i===10?'deseos':'coleccion',sello:i<9||i===10?'Luna Records':'Otro sello',discogsArtistId:String(200+i),discogsReleaseId:String(800+i),tecnica:{releaseId:String(800+i),creditos:i<4||i===10?{'Producción':'Ana Luce',...(i===0||i===1?{'Mezcla':'Sam Vela'}:{})}:{}},fechaAlta:'2025-01-01T00:00:00.000Z',mod:'2025-01-01T00:00:00.000Z',notas:'PRIVATE QA'})),borrados:[]};
try{
 const ctx=await browser.newContext({viewport:{width:1440,height:1000},colorScheme:'dark',reducedMotion:'reduce',serviceWorkers:'block'});
 await ctx.addInitScript(doc=>{
  if(localStorage.getItem('discoteca.local.v4'))return;
  const colors=['#a35a47','#377e88','#836991','#a88a51','#4e8971','#ac5769','#4f74a0','#776452','#915d99','#786349','#6f726e'];
  doc.discos.forEach((d,i)=>{const c=document.createElement('canvas');c.width=c.height=160;const g=c.getContext('2d');const grad=g.createLinearGradient(0,0,160,160);grad.addColorStop(0,'#1b2028');grad.addColorStop(1,colors[i]);g.fillStyle=grad;g.fillRect(0,0,160,160);g.strokeStyle=colors[i];g.lineWidth=2;for(let j=0;j<7;j++){g.beginPath();g.arc(80,65,10+j*10,0,Math.PI*2);g.stroke();}g.fillStyle='#202027';g.fillRect(0,125,160,35);g.fillStyle='#eee';g.font='600 12px Georgia';g.fillText(d.titulo,8,145,144);d.portada=c.toDataURL('image/jpeg',.78);});
  localStorage.setItem('discoteca.local.v4',JSON.stringify(doc));
 },doc);
 let requests=0,writes=0;await ctx.route('https://**/*',r=>{requests++;if(r.request().method()!=='GET')writes++;return r.abort();});
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(url);await page.waitForFunction(()=>cargaColeccion==='auth_required'&&DB.discos.length===11&&document.querySelector('[data-private="mapa"]'));
 const before=await page.evaluate(()=>JSON.stringify(DB)),raw=await page.evaluate(()=>localStorage.getItem('discoteca.local.v4'));
 const esc=()=>page.keyboard.press('Escape');
 const fit=async()=>assert(await page.evaluate(()=>{const s=Array.from(document.querySelectorAll('.scrim .sheet')).pop();return document.documentElement.scrollWidth<=innerWidth+1&&s&&s.scrollWidth<=s.clientWidth+1;}),'overflow');
 const shot=async label=>{await page.locator('.f24-node-art img').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode().catch(()=>{}))));await page.screenshot({path:'visual-results/f24-'+label+'-'+engine+'.png',animations:'disabled'});};
 fs.mkdirSync('visual-results',{recursive:true});
 await page.locator('#f26MobileTools').click();await page.locator('[data-private="mapa"]').click();await page.getByRole('dialog',{name:'Universo musical'}).waitFor();
 await page.locator('#f24UniverseSearch').fill('Harbor Quartet');await page.locator('#f24UniverseArtist').selectOption({index:1});
 assert.match(await page.locator('#f24UniverseCount').innerText(),/Harbor Quartet · 8 conexiones/);
 assert.equal(await page.locator('.f24-neighbor').count(),6);assert.equal(await page.locator('.f24-network-lines line').count(),6);await fit();await shot('desktop');
 await page.locator('#f24UniverseNext').click();assert.equal(await page.locator('.f24-neighbor').count(),2);assert.match(await page.locator('#f24UniversePage').innerText(),/7–8 de 8/);
 await page.locator('#f24UniversePrev').click();await page.locator('#f24UniverseType').selectOption('credito');assert.equal(await page.locator('.f24-neighbor').count(),3);
 await page.locator('[data-f24-why="0"]').click();await page.getByRole('dialog',{name:'Por qué están conectados'}).waitFor();assert.match(await page.locator('#f24EvidenceRows').innerText(),/Ana Luce/);assert.match(await page.locator('#f24EvidenceRows').innerText(),/Discogs/);assert.equal(await page.locator('#f24EvidenceRows a[href="https://www.discogs.com/release/800"]').count(),2);await fit();await shot('evidence');await esc();
 await page.locator('[data-f24-neighbor="0"]').focus();await page.keyboard.press('Enter');assert.match(await page.locator('#f24UniverseCount').innerText(),/Mara Norte/);assert.equal(await page.evaluate(()=>document.activeElement?.classList.contains('f24-center')),true);
 await page.locator('#f24UniverseBack').click();assert.match(await page.locator('#f24UniverseCount').innerText(),/Harbor Quartet/);
 await page.locator('#f24UniverseType').selectOption('sello');assert.match(await page.locator('#f24UniverseCount').innerText(),/8 conexiones/);assert.equal(await page.locator('.f24-edge-label').count(),6);
 await page.locator('[data-f24-why="0"]').click();assert.match(await page.locator('#f24EvidenceRows').innerText(),/Ficha local/);assert.equal(await page.locator('#f24EvidenceRows a').count(),0);await esc();
 await page.locator('#f24UniverseSearch').fill('Sin nexo');await page.locator('#f24UniverseArtist').selectOption({index:1});assert.match(await page.locator('#f24UniverseCount').innerText(),/0 conexiones/);assert.equal(await page.locator('.f24-neighbor').count(),0);
 await page.locator('#f24UniverseSearch').fill('qzqxnoexiste');assert.match(await page.locator('#f24SearchCount').innerText(),/0 artistas/);
 await page.locator('#f24UniverseBack').click();await page.locator('#f24UniverseType').selectOption('todo');
 await page.locator('#f24UniverseAlbums').click();await page.getByRole('dialog',{name:'Harbor Quartet',exact:true}).waitFor();assert.equal(await page.locator('#f15LocalLista button').count(),1);await esc();
 await page.evaluate(()=>aplicarTema('claro'));await shot('light');await page.evaluate(()=>aplicarTema('oscuro'));
 await page.setViewportSize({width:390,height:844});await page.waitForFunction(()=>innerWidth===390);await fit();await shot('mobile');
 await page.setViewportSize({width:320,height:680});await page.waitForFunction(()=>innerWidth===320);await fit();
 await page.setViewportSize({width:1440,height:1000});await page.locator('#f24Geo').click();await page.getByRole('dialog',{name:'Mapa de mi colección'}).waitFor();assert.equal(await page.locator('.scrim').count(),1);await page.locator('#f24OpenUniverse').click();await page.getByRole('dialog',{name:'Universo musical'}).waitFor();assert.equal(await page.locator('.scrim').count(),1);await esc();
 assert.equal(await page.evaluate(()=>JSON.stringify(DB)),before);assert.equal(await page.evaluate(()=>localStorage.getItem('discoteca.local.v4')),raw);assert.equal(requests,0);assert.equal(writes,0);assert.deepEqual(errors,[]);
 await ctx.close();console.log('F24.1 '+engine+': entry, constellation, pagination, source evidence, keyboard, back, filters, empty/search, geo, light/dark/mobile, no DB/network writes PASS');
}finally{await browser.close();await new Promise(r=>server.close(r));}
