import {chromium,webkit,firefox} from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
const engine=process.env.F15_BROWSER||'chromium',root=process.cwd();
const server=createServer((req,res)=>{try{
 const filePath=path.resolve(root,'.'+new URL(req.url,'http://local').pathname),f=fs.statSync(filePath).isDirectory()?path.join(filePath,'index.html'):filePath;
 if(!f.startsWith(root+path.sep)||f.endsWith('/datos.json'))throw Error('real collection prohibited');
 res.setHeader('Content-Type',({'.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webmanifest':'application/manifest+json'})[path.extname(f)]||'text/html');res.end(fs.readFileSync(f));
}catch{res.statusCode=404;res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';
const browser=await ({chromium,webkit,firefox}[engine]).launch({headless:true,...(engine==='chromium'&&process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
const fixture=Array.from({length:26},(_,i)=>({id:'g'+i,titulo:['Velvet Hour','Río de luz','Nocturne','Arcadia','Kind of Amber','La última ola'][i%6]+' '+(i+1),artista:['Harbor Quartet','Mara Norte','Solaire','Cedar Lane','Ficción Sonora','Banda Bruma'][i%6],formato:i%2?'CD':'Vinilo',lista:i>=24?'deseos':'coleccion',fechaAlta:'2025-01-01T00:00:00.000Z',mod:'2025-01-01T00:00:00.000Z',valoracion:4,discogsReleaseId:String(2000+i),'año':'2001',genero:['Jazz','Rock','Electrónica'][i%3],sello:'Edición de prueba',tracklist:[{titulo:'Primera toma',duracion:'4:12'}],color:['173,99,57','64,123,137','98,72,131','170,139,92','66,128,106','148,68,71'][i%6]}));
async function seed(ctx){
 await ctx.addInitScript(discs=>{
  const colors=[['#241b21','#cc8653'],['#102d40','#7dc0c3'],['#19172e','#b68bc5'],['#392a1d','#edcb83'],['#182923','#96d0af'],['#311c20','#ce7175']];
  if(localStorage.getItem('discoteca.local.v4'))return;
  const covers=colors.map(([dark,light],i)=>{const c=document.createElement('canvas');c.width=c.height=320;const g=c.getContext('2d');const grad=g.createLinearGradient(0,0,320,320);grad.addColorStop(0,dark);grad.addColorStop(1,light);g.fillStyle=grad;g.fillRect(0,0,320,320);g.strokeStyle=light;g.lineWidth=2;for(let j=0;j<12;j++){g.beginPath();g.ellipse(145+i*7,140,28+j*10,28+j*10,i*.15,0,Math.PI*2);g.stroke();}g.fillStyle=dark;g.fillRect(0,240,320,80);g.fillStyle='#efe9df';g.font='600 23px Georgia';g.fillText(['VELVET HOUR','RÍO DE LUZ','NOCTURNE','ARCADIA','KIND OF AMBER','LA ÚLTIMA OLA'][i],14,280);g.font='12px Arial';g.fillText('STUDIO RECORDING · QA',14,304);return c.toDataURL('image/jpeg',.78);});
  discs.forEach((d,i)=>d.portada=i===23?'':covers[i%6]);localStorage.setItem('discoteca.local.v4',JSON.stringify({version:4,discos:discs,borrados:[]}));
 },fixture);
}
const artSelector='#board .tile .art';
const artState=(p,sel=artSelector)=>p.locator(sel).first().evaluate(e=>{const c=getComputedStyle(e),b=getComputedStyle(e,'::before');return {transform:c.transform,shadow:c.boxShadow,radius:c.borderRadius,animation:c.animationName,transition:c.transitionDuration,reflect:b.backgroundPosition,reflectTransition:b.transitionDuration,hit:b.pointerEvents,display:b.display,content:b.content,filter:e.querySelector('img')?getComputedStyle(e.querySelector('img')).filter:null,src:e.querySelector('img')?.getAttribute('src')};});
try{
 fs.mkdirSync('visual-results',{recursive:true});
 const ctx=await browser.newContext({viewport:{width:1440,height:1000},colorScheme:'dark',reducedMotion:'no-preference',serviceWorkers:'block'});
 await seed(ctx);let requests=0,writes=0;await ctx.route('https://**/*',r=>{requests++;if(r.request().method()!=='GET')writes++;return r.abort();});
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(url);await page.waitForFunction(()=>cargaColeccion==='auth_required'&&DB.discos.length===26&&document.querySelector('.private-hero'));
 const fine=await page.evaluate(()=>matchMedia('(hover:hover) and (pointer:fine)').matches);
 // Headless Firefox on Linux can report no primary pointing device. Check the
 // actual media capabilities rather than forcing the app into the wrong mode.
 if(engine==='chromium'||engine==='webkit')assert(fine,'desktop pointer should support hover');
 console.log('F23 '+engine+' fine pointer: '+fine);
 const before=await page.evaluate(()=>JSON.stringify(DB)),raw=await page.evaluate(()=>localStorage.getItem('discoteca.local.v4'));
 const shot=async label=>{await page.screenshot({path:'visual-results/f23-'+label+'-'+engine+'.png',animations:'disabled'});};
 const fit=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'viewport overflow');
 const first=page.locator(artSelector).first();await first.scrollIntoViewIfNeeded();
 await page.waitForFunction(()=>Array.from(document.querySelectorAll('#board .tile .art img,.private-cover img')).slice(0,10).every(e=>e.complete&&e.naturalWidth>0));
 await page.mouse.move(1,1);
 const normal=await artState(page);assert.equal(normal.transform,'none');assert.equal(normal.filter,'none');assert.equal(normal.hit,'none');assert.notEqual(normal.content,'none');assert.equal(normal.animation,'none');
 assert.equal(await page.locator('#board .tile.vin .art').first().evaluate(e=>getComputedStyle(e).borderRadius),'3px');
 assert.equal(await page.locator('#board .tile:not(.vin) .art').first().evaluate(e=>getComputedStyle(e).borderRadius),'7px');
 assert.equal(await page.locator('#board .tile[data-id="g23"] .art').evaluate(e=>getComputedStyle(e,'::before').content),'none','no sheen on missing art');
 await page.evaluate(()=>scrollTo(0,0));await fit();await shot('gallery-dark');
 await first.hover();if(fine){
 await page.waitForFunction(()=>getComputedStyle(document.querySelector('#board .tile .art')).transform!=='none'&&getComputedStyle(document.querySelector('#board .tile .art'),'::before').backgroundPosition!=='145% 0%');
 await page.waitForFunction(()=>getComputedStyle(document.querySelector('#board .tile .art'),'::before').backgroundPosition==='-45% 0%',null,{timeout:5000});
 const hovered=await artState(page);assert.notEqual(hovered.transform,normal.transform);assert.notEqual(hovered.shadow,normal.shadow);assert.equal(hovered.src,normal.src);assert.equal(hovered.filter,'none');
 assert.equal(await page.locator(artSelector).nth(1).evaluate(e=>getComputedStyle(e).transform),'none','only one cover lifted');
 await shot('hover');await page.mouse.move(1,1);await page.waitForFunction(()=>getComputedStyle(document.querySelector('#board .tile .art')).transform==='none');
 await page.locator('#f27Showcase').click();const hero=page.locator('.private-cover>span').first();await hero.hover();await page.waitForFunction(()=>getComputedStyle(document.querySelector('.private-cover>span')).transform!=='none');await page.mouse.move(1,1);
 }else{const staticArt=await artState(page);assert.equal(staticArt.transform,'none');assert.equal(staticArt.reflectTransition,'0s');assert.equal(staticArt.src,normal.src);await shot('static-pointer');await page.mouse.move(1,1);}
 // Individual record clicks and focus stay intact. No overlay intercepts a hit.
 await first.click();await page.locator('.album-sheet .cov').waitFor();await shot('detail');await page.keyboard.press('Escape');
 await page.evaluate(()=>pantallaHifiF15('g0'));await page.locator('.f15-hifi-cover').waitFor();await page.locator('#f16Exposicion').click();await shot('hifi');await page.keyboard.press('Escape');
 // Reduced motion and focus-mode suppress the new movement including desktop hover.
 await page.emulateMedia({reducedMotion:'reduce'});await first.hover();assert.equal((await artState(page)).transform,'none');assert.equal((await artState(page)).reflectTransition,'0s');
 await page.emulateMedia({reducedMotion:'no-preference'});await page.evaluate(()=>{aplicarAparienciaF15({concentracion:true});paintCol();});await first.hover();assert.equal((await artState(page)).transform,'none');await page.evaluate(()=>{aplicarAparienciaF15({concentracion:false});paintCol();});
 await page.evaluate(()=>{document.body.classList.add('modosel');});await first.hover();assert.equal((await artState(page)).display,'none');assert.equal((await artState(page)).transform,'none');await page.evaluate(()=>document.body.classList.remove('modosel'));
 // Light palette, original src and classical opt-out.
 await page.mouse.move(1,1);await page.evaluate(()=>{aplicarTema('claro');scrollTo(0,0);});assert.equal(await page.locator('#f18Density').evaluate(e=>getComputedStyle(e).colorScheme),'light');await fit();await shot('gallery-light');assert.equal((await artState(page)).src,normal.src);
 await page.evaluate(()=>{aplicarAparienciaF15({visual:'clasica'});paintCol();});assert.equal((await artState(page)).content,'none');await page.evaluate(()=>{aplicarAparienciaF15({visual:'premium'});paintCol();});
 await page.locator('#tabs [data-v="wish"]').click();await page.locator('#f19WishGrid .tile .art').first().hover();assert.equal((await artState(page,'#f19WishGrid .tile .art')).hit,'none');await fit();
 assert.equal(await page.evaluate(()=>JSON.stringify(DB)),before);assert.equal(await page.evaluate(()=>localStorage.getItem('discoteca.local.v4')),raw);assert.equal(requests,0);assert.equal(writes,0);assert.deepEqual(errors,[]);
 await ctx.close();
 // Real coarse-pointer viewport; preserve same square artwork and no horizontal overflow.
 const mobile=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce',colorScheme:'dark',serviceWorkers:'block'});
 await seed(mobile);await mobile.route('https://**/*',r=>r.abort());const mp=await mobile.newPage();await mp.goto(url);await mp.waitForFunction(()=>cargaColeccion==='auth_required'&&document.querySelector('.private-hero'));
 if(engine==='chromium')assert(await mp.evaluate(()=>matchMedia('(pointer:coarse)').matches||matchMedia('(hover:none)').matches));assert.equal((await artState(mp)).transform,'none');
 assert(await mp.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await mp.screenshot({path:'visual-results/f23-mobile-'+engine+'.png',animations:'disabled'});
 await mobile.close();
 console.log('F23 '+engine+': archival frame, CD/vinyl, hover/return, no filter, no overlay hit testing, detail, Hi-Fi, focus, reduced motion, selection, classic/light/mobile, no DB/network writes PASS');
}finally{await browser.close();await new Promise(r=>server.close(r));}
