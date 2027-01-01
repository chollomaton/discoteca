import {chromium,webkit,firefox} from 'playwright';
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {createServer} from 'node:http';
const engine=process.env.F15_BROWSER||'chromium',root=process.cwd();
const server=createServer((req,res)=>{try{
 const filePath=path.resolve(root,'.'+new URL(req.url,'http://local').pathname),f=fs.statSync(filePath).isDirectory()?path.join(filePath,'index.html'):filePath;
 if(!f.startsWith(root+path.sep)||f.endsWith('/datos.json'))throw Error('real collection prohibited');
 res.setHeader('Content-Type',({'.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webmanifest':'application/manifest+json'})[path.extname(f)]||'text/html');res.end(fs.readFileSync(f));
}catch{res.statusCode=404;res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';
const browser=await ({chromium,webkit,firefox}[engine]).launch({headless:true});
const fixture=Array.from({length:182},(_,i)=>({id:'s'+i,titulo:['Horizonte lunar','Onda de medianoche','El sonido del silencio','Luz del norte','Tiempo suspendido','Cinta de estudio'][i%6]+' '+String(i+1).padStart(3,'0'),artista:['Estudio Ámbar','Norte Magnético','Julio Vega','Trío Horizonte','Colectivo Atlas','Dúo Niebla'][i%6],formato:i%2?'CD':'Vinilo',lista:i>=180?'deseos':'coleccion',fechaAlta:'2025-01-01T00:00:00.000Z',mod:'2025-01-01T00:00:00.000Z',valoracion:i%5,escuchas:i%3,discogsReleaseId:String(9000+i),'año':'2001',genero:['Jazz','Rock','Electrónica'][i%3],sello:'Edición de prueba',tracklist:[{titulo:'Primera toma',duracion:'4:12'},{titulo:'Segunda toma',duracion:'5:25'}],color:['87,68,49','20,61,72','93,45,38'][i%3],notas:'Fixture local'}));
fixture[180].wishScope='release';fixture[180].valorMercado=15;fixture[180].tecnica={precio:{tipo:'simple',release:'9180',fuente:'Discogs',bajo:12,moneda:'EUR'},precioFecha:new Date().toISOString()};fixture[181].wishScope='work';fixture[181].discogsReleaseId='';
try{
 const ctx=await browser.newContext({viewport:{width:1440,height:1000},colorScheme:'dark',reducedMotion:'reduce',serviceWorkers:'block'});
 await ctx.addInitScript(discs=>{
  if(localStorage.getItem('discoteca.local.v4'))return;
  const colors=[['#141c22','#ca8f55'],['#151923','#81b6b9'],['#211a20','#d28569'],['#211b17','#e1bf87'],['#172327','#abc2a0'],['#211b2a','#bc9acc']];
  // Original synthetic artwork for QA only; no external artwork or protected user data.
  const covers=colors.map(([dark,light],i)=>{const c=document.createElement('canvas');c.width=c.height=480;const g=c.getContext('2d');const grad=g.createLinearGradient(0,0,480,480);grad.addColorStop(0,dark);grad.addColorStop(1,light);g.fillStyle=grad;g.fillRect(0,0,480,480);g.strokeStyle=light;g.lineWidth=2;for(let j=0;j<14;j++){g.beginPath();g.ellipse(245+i*7,210,42+j*13,42+j*13,i*.15,0,Math.PI*2);g.stroke();}g.fillStyle=dark;g.fillRect(0,360,480,120);g.fillStyle='#efe9df';g.font='600 25px Georgia';g.fillText(['HORIZONTE','MEDIANOCHE','SILENCIO','NORTE','TIEMPO','ESTUDIO'][i],24,411);g.font='15px Arial';g.fillText('Grabación de ensayo • '+(i+1),25,440);return c.toDataURL('image/jpeg',.84);});
  const thumbs=covers.map((src,i)=>{const c=document.createElement('canvas');c.width=c.height=160;const g=c.getContext('2d');g.fillStyle=colors[i][0];g.fillRect(0,0,160,160);g.strokeStyle=colors[i][1];g.lineWidth=2;for(let j=0;j<7;j++){g.beginPath();g.arc(80,80,10+j*10,0,Math.PI*2);g.stroke();}return c.toDataURL('image/jpeg',.75);});discs.forEach((d,i)=>d.portada=i<12?covers[i%6]:thumbs[i%6]);localStorage.setItem('discoteca.local.v4',JSON.stringify({version:4,discos:discs,borrados:[]}));
 },fixture);
 let requests=0,puts=0;await ctx.route('https://**/*',r=>{requests++;if(r.request().method()==='PUT')puts++;return r.abort();});
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url);await page.waitForFunction(()=>cargaColeccion==='auth_required'&&DB.discos.length===182&&document.querySelector('.f18-results'));
 const before=await page.evaluate(()=>JSON.stringify(DB));const raw=await page.evaluate(()=>localStorage.getItem('discoteca.local.v4'));
 const portadas=()=>page.locator('[data-premium-album]').evaluateAll(els=>els.map(e=>({id:e.dataset.premiumAlbum,src:e.querySelector('img')?.getAttribute('src')})));
 // En WebKit la geometría y los media queries pueden tardar un frame tras una recarga.
 // No basta con que DB y la cabecera estén montadas: comprobar que el menú de escritorio se ha recuperado.
 const escritorioListo=()=>page.waitForFunction(()=>innerWidth===1440&&matchMedia('(min-width:1100px)').matches&&getComputedStyle(document.getElementById('nav')).backgroundColor==='rgb(25, 25, 28)',null,{timeout:10000});
 await escritorioListo();
 const primeras=await portadas();assert.equal(primeras.length,3);assert.equal(new Set(primeras.map(d=>d.src)).size,3);
 await page.evaluate(()=>paintCol());assert.deepEqual(await portadas(),primeras,'F21 stable repaint');
 await page.reload();await page.waitForFunction(()=>cargaColeccion==='auth_required'&&DB.discos.length===182&&document.querySelector('.f18-results'));await escritorioListo();
 const segundas=await portadas();assert.equal(segundas.length,3);assert(segundas.every(d=>primeras.every(a=>a.id!==d.id&&a.src!==d.src)),'F21 different albums and art on reload');
 await page.reload();await page.waitForFunction(()=>cargaColeccion==='auth_required'&&DB.discos.length===182&&document.querySelector('.f18-results'));await escritorioListo();
 const terceras=await portadas();assert.equal(terceras.length,3);assert(terceras.every(d=>[...primeras,...segundas].every(a=>a.id!==d.id&&a.src!==d.src)),'F21 whole rotating sequence');
 console.log('F21 '+engine+': 3 openings, 9 distinct artworks and albums; stable repaint PASS');
 const check=async(fn,label)=>assert(await page.evaluate(fn),label);
 const shot=async label=>{await page.evaluate(()=>window.scrollTo(0,0));await page.locator('.private-cover img,.album-sheet .cov img,.f15-hifi-cover img').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode().catch(()=>{}))));await page.screenshot({path:'visual-results/f18-'+label+'-'+engine+'.png',animations:'disabled'});};
 const fit=async label=>{await check(()=>document.documentElement.scrollWidth<=innerWidth+1,label+' overflow');await check(()=>{const h=document.querySelector('.private-hero');if(!h||!h.getBoundingClientRect().height)return true;const bounds=h.getBoundingClientRect();return [...h.querySelectorAll('.private-cover,.f18-hero-listen button,.private-search')].every(e=>e.getBoundingClientRect().bottom<=bounds.bottom-6)},label+' hero clipping');};
 fs.mkdirSync('visual-results',{recursive:true});
 // Dark palette, hero layout, direct density control and contextual menu.
 assert.equal(await page.locator('html').evaluate(x=>getComputedStyle(x).getPropertyValue('--blue').trim()),'#c5ab83');
 assert.equal(await page.locator('#nav').evaluate(x=>getComputedStyle(x).backgroundColor),'rgb(25, 25, 28)');
 assert.equal(await page.locator('.f18-hero-listen [data-collection-action="sesion"]').count(),1);
 assert.equal(await page.locator('.f18-home-tools .private-shortcuts button,.f18-home-tools .collection-actions button').count(),9);
 assert(!(await page.locator('.f18-home-tools').isVisible()));assert(!(await page.locator('#f27ShowcasePanel').isVisible()));
 assert.match(await page.locator('.f18-results').innerText(),/1–120 de 180/);
 await page.evaluate(()=>{readOnly=false;document.body.classList.remove('ro');syncState='ok';syncMsg='';pintarSync();paintCol();});
 await shot('desktop-dark');await fit('desktop dark');
 // F26: compact equal-sized cover strip, direct tool launch, manual rotation
 // and intact collection/credentials with no additional network or data writes.
 assert.equal(await page.locator('.f25-hero').count(),1);assert((await page.locator('.f25-hero').boundingBox()).height<=110,'compact hero leaves room for collection');await page.locator('#f27Showcase').click();
 assert(await page.evaluate(()=>{const a=[...document.querySelectorAll('.private-cover>span')].map(e=>e.getBoundingClientRect());return a.length===3&&a.every(r=>r.width>=40&&r.width<=70)&&Math.max(...a.map(r=>r.width))-Math.min(...a.map(r=>r.width))<2;}),'three uniformly compact covers');
 const beforeRenew=await portadas();await page.locator('#f25Shuffle').click();const afterRenew=await portadas();assert.equal(afterRenew.length,3);assert(afterRenew.every(d=>beforeRenew.every(a=>a.id!==d.id&&a.src!==d.src)),'renew changes three covers');
 await page.evaluate(()=>paintCol());assert.deepEqual(await portadas(),afterRenew,'renew stays stable on repaint');await fit('renewed showcase');
 await page.locator('#f27Showcase').click();await page.locator('#f26MobileTools').click();await page.locator('[data-private="galeria"]').click();await page.locator('#f24GalleryStage').waitFor();await page.keyboard.press('Escape');
 await page.locator('[data-private="estanteria"]').click();await page.locator('#f24ShelfStage').waitFor();await page.keyboard.press('Escape');
 await page.locator('#f26MobileTools').click();await page.setViewportSize({width:1366,height:800});await page.waitForFunction(()=>innerWidth===1366);
 await page.evaluate(()=>window.scrollTo(0,0));await fit('F26 1366x800');
 const readOnlyLayout=await page.locator('#board .tile .art').first().boundingBox();assert(readOnlyLayout.y<=530,'F26 consultation banner leaves room for collection');
 // Model only the absence of the conditional banner in the connected, complete-library state.
 // No real credentials, remote fetches, fixture record mutations or storage edits.
 await page.evaluate(()=>{const old=configurado,oldPendientes=pendientes;try{configurado=()=>true;pendientes=()=>[];paintBanner();}finally{configurado=old;pendientes=oldPendientes;}});
 const compactLayout=await page.evaluate(()=>{const a=document.querySelector('#board .tile .art').getBoundingClientRect();return {top:a.top,bottom:a.bottom,hero:document.querySelector('.private-hero').getBoundingClientRect().height,toolbar:document.querySelector('.f18-home-tools').getBoundingClientRect().height};});
 console.log('F26 '+engine+' 1366x800 '+JSON.stringify(compactLayout));assert(compactLayout.hero<=110&&compactLayout.top<=280&&compactLayout.bottom<=650,'F26 at least one full collection artwork row visible');
 await shot('f27-collection-1366');
 const reuse=await page.evaluate(()=>{const a=[...document.querySelectorAll('#board .tile')].find(x=>x._f27Markup);if(!a)return false;const id=a.dataset.id;paintCol();return document.querySelector('#board .tile[data-id="'+id+'"]')===a;});assert(reuse,'unchanged card keeps DOM identity');
 await page.locator('#f27FilterMore summary').click();assert(await page.locator('#segType [data-f="verified"]').isVisible());await page.locator('#f27FilterMore summary').click();
 await page.locator('#f26MobileTools').click();await page.locator('[data-private="revision"]').click();await page.locator('.f27-review-tabs').waitFor();assert.equal(await page.locator('.f27-review-tabs button').count(),5);await page.keyboard.press('Escape');
 await page.locator('[data-private="ruta"]').click();await page.locator('.f27-route-grid').waitFor();assert(await page.locator('.f27-route-grid article').count()>0);await page.keyboard.press('Escape');await page.locator('#f26MobileTools').click();await page.evaluate(()=>paintBanner());await page.setViewportSize({width:1440,height:1000});await escritorioListo();
 await shot('f25-showcase-dark');
 await page.locator('.private-search').click();await page.locator('#pq').waitFor();await page.keyboard.press('Escape');
 await page.locator('#f26MobileTools').click();await page.getByRole('button',{name:'Ver discos',exact:true}).click();await page.waitForFunction(()=>document.activeElement?.classList.contains('f18-results'));
 await page.locator('#f19Focus').click();assert.equal(await page.locator('html').getAttribute('data-concentracion'),'si');assert(!(await page.locator('.private-hero').count()));await shot('focus-dark');
 await page.locator('#f19Focus').click();assert.equal(await page.locator('html').getAttribute('data-concentracion'),'no');await page.locator('.private-hero').waitFor();
 await page.locator('#q').fill('qzqxnoexiste');await page.waitForFunction(()=>document.querySelector('.f18-results')?.textContent.includes('0 discos'));await page.getByRole('button',{name:'Quitar filtros',exact:true}).click();await page.locator('.private-hero').waitFor();
 await page.locator('#f18Density').selectOption('compacta');const compact=await page.locator('#board .grid').evaluate(x=>getComputedStyle(x).gridTemplateColumns.split(' ').length);
 await page.locator('#f18Density').selectOption('grande');const large=await page.locator('#board .grid').evaluate(x=>getComputedStyle(x).gridTemplateColumns.split(' ').length);assert(compact>large);
 await page.locator('#f18Density').selectOption('equilibrada');
 await page.locator('.tile .f18-tile-menu').first().focus();await page.keyboard.press('Enter');await page.getByRole('dialog',{name:/Acciones ·/}).waitFor();await page.keyboard.press('Escape');
 await page.locator('#f27Showcase').click();await page.locator('[data-premium-album]').first().click();await page.locator('.album-sheet .private-personal').waitFor();await shot('detail-dark');await page.keyboard.press('Escape');await page.locator('#f27Showcase').click();
 await page.evaluate(()=>pantallaHifiF15('s0'));await page.getByRole('dialog',{name:/Escucha Hi-Fi ·/}).waitFor();await page.locator('#f16Exposicion').click();await shot('hifi-dark');await page.keyboard.press('Escape');
 await page.evaluate(()=>aplicarTema('claro'));assert.equal(await page.locator('html').evaluate(x=>getComputedStyle(x).getPropertyValue('--blue').trim()),'#785b33');await shot('desktop-light');assert.equal(await page.locator('.private-hero').evaluate(e=>getComputedStyle(e).color),'rgb(247, 243, 235)'); // F25 intentional cinematic dark surface in light theme
 await page.locator('#tabs [data-v="db"]').click();await page.locator('#f18Retomar').waitFor();await shot('settings-light');await page.locator('[data-a="f27backups"]').click();await page.locator('#f27BackupPrefs').waitFor();assert(await page.locator('#f27BackupStudio').isVisible());await page.keyboard.press('Escape');
 await page.locator('#tabs [data-v="stats"]').click();await shot('statistics-light');assert.equal(await page.locator('.f27-format-legend button').count(),3);assert.equal(await page.locator('.f27-activity-chart button').count(),24);
 assert.equal(await page.locator('.f19-stats-hero progress').getAttribute('max'),'180');assert.equal(await page.locator('.f19-stats-hero progress').getAttribute('value'),'120');
 await page.locator('[data-f19-chapter="escuchas"]').click();assert.equal(await page.evaluate(()=>document.activeElement.id),'f19Stats-escuchas');
 assert.equal(await page.locator('.f19-stats-extras').getAttribute('open'),null);await page.locator('.f19-stats-extras summary').click();assert(await page.locator('#quiz').isVisible());
 await page.locator('#tabs [data-v="wish"]').click();assert.match(await page.locator('.f19-wish-prices').innerText(),/12 EUR/);assert.match(await page.locator('.f19-manual-price').innerText(),/15 €/);
 await shot('wishes-light');assert(!(await page.locator('#f19WishReset').isVisible()));await page.locator('#f19WishScope').selectOption('release');assert.equal(await page.locator('#f19WishGrid .tile').count(),1);
 await page.locator('#f19WishScope').selectOption('work');assert.equal(await page.locator('#f19WishGrid .tile').count(),1);
 await page.locator('#f19WishQ').fill('qzqxnoexiste');assert.equal(await page.locator('#f19WishGrid .tile').count(),0);
 await page.locator('#f19WishReset').click();assert.equal(await page.locator('#f19WishGrid .tile').count(),2);await page.locator('#f19WishSort').selectOption('titulo');assert.equal(await page.locator('#f19WishGrid .tile').count(),2);
 await page.setViewportSize({width:320,height:680});await fit('wish mobile');await shot('wishes-mobile');await page.setViewportSize({width:1440,height:1000});
 await page.locator('#tabs [data-v="col"]').click();await page.evaluate(()=>aplicarTema('oscuro'));if(await page.locator('#f26MobileTools').getAttribute('aria-expanded')==='true')await page.locator('#f26MobileTools').click();
 // Adaptive small screens and accessible density/menu actions.
 for(const w of [1100,768,390,320]){await page.setViewportSize({width:w,height:844});await page.waitForFunction(w=>innerWidth===w,w);await fit('viewport '+w);}
 await page.setViewportSize({width:390,height:844});await page.waitForFunction(()=>innerWidth===390);await page.locator('#f26MobileTools').waitFor();assert.equal(await page.locator('#f26MobileTools').getAttribute('aria-expanded'),'false');assert(!(await page.locator('.f18-home-tools').isVisible()));
 await page.locator('#f26MobileTools').click();assert.equal(await page.locator('#f26MobileTools').getAttribute('aria-expanded'),'true');assert.equal(await page.locator('.f18-home-tools .private-shortcuts button:visible,.f18-home-tools .collection-actions button:visible').count(),9);
 await page.locator('#f26MobileTools').click();assert(!(await page.locator('.f18-home-tools').isVisible()));await page.evaluate(()=>window.scrollTo(0,0));const mobileLayout=await page.evaluate(()=>({hero:document.querySelector('.private-hero').getBoundingClientRect().height,top:document.querySelector('#board .tile .art').getBoundingClientRect().top}));console.log('F26 '+engine+' mobile '+JSON.stringify(mobileLayout));assert(mobileLayout.hero<=165&&mobileLayout.top<=570,'F26 mobile actual collection visible without scrolling');await shot('mobile-dark');
 // Retain page, position and filters on reload; search text is intentionally not persisted.
 await page.setViewportSize({width:1440,height:1000});await page.waitForFunction(()=>innerWidth===1440);await page.locator('[data-pagina="1"]').click();await page.waitForFunction(()=>paginaBiblioteca===1);
 await page.evaluate(()=>window.scrollTo(0,800));await page.waitForFunction(()=>scrollY>700);await page.reload();
 await page.waitForFunction(()=>cargaColeccion==='auth_required'&&paginaBiblioteca===1&&scrollY>650);assert.match(await page.locator('.f18-results').innerText(),/121–180 de 180/);
 await page.locator('#tabs [data-v="wish"]').click();await page.reload();await page.waitForFunction(()=>cargaColeccion==='auth_required'&&view==='wish');assert(await page.locator('#wishBody').isVisible());
 await page.locator('#tabs [data-v="col"]').click();await page.locator('#q').fill('Norte');await page.waitForFunction(()=>document.querySelector('.f18-results')?.textContent.includes('Resultados'));await page.reload();await page.waitForFunction(()=>cargaColeccion==='auth_required');assert.equal(await page.locator('#q').inputValue(),'');
 await page.locator('#tabs [data-v="db"]').click();await page.locator('#f18Retomar').click();assert.equal(await page.locator('#f18Retomar').getAttribute('aria-pressed'),'false');await page.reload();await page.waitForFunction(()=>cargaColeccion==='auth_required'&&view==='col');
 assert.equal(await page.evaluate(()=>JSON.stringify(DB)),before);assert.equal(await page.evaluate(()=>localStorage.getItem('discoteca.local.v4')),raw);assert.equal(puts,0);assert.equal(requests,0);assert.deepEqual(errors,[]);
 await ctx.close();
 const noData=await browser.newContext({viewport:{width:1280,height:800},serviceWorkers:'block'});await noData.route('https://**/*',r=>r.abort());await noData.addInitScript(()=>localStorage.setItem('discoteca.vista.f18',JSON.stringify({v:'wish',pagina:0,y:500,firma:'{}'})));const p=await noData.newPage();await p.goto(url);await p.waitForFunction(()=>cargaColeccion==='auth_required'&&view==='col');await p.locator('#tabs [data-v="wish"]').click();assert.match(await p.locator('#wishBody').innerText(),/Conecta GitHub/);await p.locator('#tabs [data-v="stats"]').click();assert.match(await p.locator('#statsBody').innerText(),/Conecta GitHub/);await noData.close();
 console.log('F18/F19 '+engine+': focus, zero results, chapter navigation, Discogs/manual prices, wish search/filter/sort, Signature dark/light, artwork, 4 breakpoints, density, context, pager/scroll/view, no-token, opt-out, no writes/network PASS');
}finally{await browser.close();await new Promise(r=>server.close(r));}
