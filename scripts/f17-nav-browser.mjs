import {chromium,webkit,firefox} from 'playwright';
import {createServer} from 'node:http';import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
const root=process.cwd(),engine=process.env.F15_BROWSER||'chromium';
const server=createServer((req,res)=>{try{
 let file=path.resolve(root,'.'+new URL(req.url,'http://local').pathname);
 if(!file.startsWith(root+path.sep)&&file!==root)throw Error('path');
 if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');
 if(file.endsWith('datos.json'))throw Error('real collection prohibited');
 res.setHeader('Content-Type',({'.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webmanifest':'application/manifest+json'})[path.extname(file)]||'text/html');res.end(fs.readFileSync(file));
}catch{res.statusCode=404;res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await ({chromium,webkit,firefox}[engine]).launch({headless:true});
const covers=fs.readFileSync('scripts/f15-final-close-browser.mjs','utf8').match(/data:image\/png;base64,[A-Za-z0-9+/=]+/g).slice(0,3);
const disc=(i)=>({id:'f17-'+i,titulo:'Álbum de prueba '+String(i).padStart(2,'0'),artista:['Grupo Aurora','Grupo Mar','Grupo Estudio'][i%3],formato:i%2?'CD':'Vinilo',lista:i>=24?'deseos':'coleccion',fechaAlta:'2024-01-01T00:00:00.000Z',mod:'2024-01-01T00:00:00.000Z',portada:covers[i%3],color:['63,82,82','115,78,43','50,84,108'][i%3],valoracion:i%4===0?5:3,escuchas:i%3===0?0:1,discogsReleaseId:String(1000+i),anioEdicion:'2001'});
const doc={version:4,discos:Array.from({length:28},(_,i)=>disc(i)),borrados:[]};
try{
 const ctx=await browser.newContext({viewport:{width:1440,height:960},serviceWorkers:'block',reducedMotion:'reduce',colorScheme:'dark'});
 await ctx.addInitScript(doc=>{if(!localStorage.getItem('discoteca.local.v4'))localStorage.setItem('discoteca.local.v4',JSON.stringify(doc));},doc);
 let requests=0,puts=0;await ctx.route('https://**/*',r=>{requests++;if(r.request().method()==='PUT')puts++;return r.abort();});
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));const url='http://127.0.0.1:'+server.address().port+'/';
 await page.goto(url);await page.waitForFunction(()=>typeof cargaColeccion!=='undefined'&&cargaColeccion==='auth_required'&&DB.discos.length===28);
 const before=await page.evaluate(()=>JSON.stringify(DB));
 const check=async(fn,label)=>assert(await page.evaluate(fn),label);
 const count=async(k)=>page.locator('[data-f17-count="'+k+'"]').innerText();
 assert.equal(await count('all'),'24');assert.equal(await count('wish'),'4');assert.equal(await count('Vinilo'),'12');assert.equal(await count('CD'),'12');assert.equal(await count('fav'),'6');assert.equal(await count('noesc'),'8');
 assert.equal(await page.locator('#btnPal').evaluate(x=>x.parentElement.id),'f17Primary');
 assert.equal(await page.locator('#syncBadge').evaluate(x=>x.parentElement.id),'f17Footer');
 assert(await page.locator('#f17NavToggle').isVisible());assert.equal(await page.locator('#f17NavToggle').getAttribute('aria-expanded'),'true');
 assert((await page.locator('#nav').boundingBox()).width>=245);
 await page.locator('[data-f17-filter="CD"]').click();await check(()=>fType==='CD'&&view==='col','quick filter uses canonical type');
 assert.equal(await page.locator('[data-f17-filter="CD"]').getAttribute('aria-pressed'),'true');
 assert.equal(await page.locator('#segType [data-f="CD"]').getAttribute('aria-pressed'),'true');
 await page.locator('#segType [data-f="fav"]').click();await page.waitForFunction(()=>document.querySelector('[data-f17-filter="fav"]').getAttribute('aria-pressed')==='true');
 await page.locator('[data-f17-filter="fav"]').click();await check(()=>fType==='all','reclick removes type filter');
 await page.locator('#tabs [data-v="wish"]').click();await check(()=>view==='wish'&&[...document.querySelectorAll('[data-f17-filter]')].every(b=>b.getAttribute('aria-pressed')==='false'),'different view clears active filter state');
 await page.locator('[data-f17-filter="Vinilo"]').click();await check(()=>view==='col'&&fType==='Vinilo','filter from noncollection');
 await page.locator('[data-f17-filter="Vinilo"]').click();
 await page.locator('#btnPal').click();await page.locator('#pq').waitFor();await page.keyboard.press('Escape');
 await page.locator('#f17Hifi').click();await page.getByRole('dialog',{name:'Escucha Hi-Fi'}).waitFor();await page.keyboard.press('Escape');
 await page.locator('#f17Audiophile').click();await page.getByRole('dialog',{name:'Audiophile Edition'}).waitFor();await page.keyboard.press('Escape');
 // Settings discovery, including search across title and description, no dangerous operation opened.
 await page.locator('#tabs [data-v="db"]').click();await page.locator('#f17SettingsSearch').fill('copia credenciales');
 assert(await page.locator('[data-a="copiaCred"]').isVisible());assert(!(await page.locator('[data-a="hifiF15"]').isVisible()));
 assert(await page.locator('#dbBody .estado').isVisible());assert(!(await page.locator('#dbBody .peligro').evaluate(x=>x.open)));
 await page.locator('#f17SettingsSearch').fill('no-existe-zzzz');assert.match(await page.locator('#f17SettingsResults').innerText(),/No hay ajustes/);
 await page.locator('#f17SettingsClear').click();assert(await page.locator('[data-a="hifiF15"]').isVisible());
 await page.locator('#f17SettingsSearch').fill('discogs');await page.evaluate(()=>paintDb());assert.equal(await page.locator('#f17SettingsSearch').inputValue(),'discogs');
 await page.locator('#f17SettingsClear').click();
 await fs.promises.mkdir('visual-results',{recursive:true});await page.screenshot({path:'visual-results/f17-settings-'+engine+'.png',animations:'disabled'});
 await page.locator('#tabs [data-v="col"]').click();
 // Render authenticated-looking controls without storing credentials or invoking network.
 await page.evaluate(()=>{readOnly=false;document.body.classList.remove('ro');syncState='ok';syncMsg='';pintarSync();});
 await page.screenshot({path:'visual-results/f17-sidebar-desktop-'+engine+'.png',animations:'disabled'});
 await page.setViewportSize({width:1280,height:720});await page.waitForFunction(()=>innerWidth===1280&&innerHeight===720);
 await check(()=>document.querySelector('#syncBadge').getBoundingClientRect().bottom<=innerHeight+1,'sync visible on short laptop');
 const geometry=await page.evaluate(()=>{
  const nav=document.querySelector('#nav .nav-in'),footer=document.querySelector('#f17Footer').getBoundingClientRect(),rows=[...document.querySelectorAll('#tabs button,#f17Filters button,#f17Tools button,#f17Utility button')].filter(e=>e.getBoundingClientRect().height>0).map(e=>{const r=e.getBoundingClientRect();return {name:e.getAttribute('aria-label')||e.title,h:r.height,y:r.top,bottom:r.bottom};});
  const groups=['#tabs','#f17Filters','#f17Tools','#f17Utility'].map(sel=>Array.from(document.querySelectorAll(sel+' button')).filter(e=>e.getBoundingClientRect().height>0).map(e=>e.getBoundingClientRect())).map(rects=>rects.slice(1).map((r,i)=>r.top-rects[i].bottom));
  return {scroll:nav.scrollHeight,client:nav.clientHeight,footerTop:footer.top,rows,gaps:groups.flat()};
 });
 await page.screenshot({path:'visual-results/f20-sidebar-720-'+engine+'.png',animations:'disabled'});
 assert(geometry.rows.length>=13,'all 13 navigation rows retained');assert(geometry.rows.every(r=>r.h>=31&&r.h<=34.5),'sidebar rows 32–34 px: '+JSON.stringify(geometry.rows));
 assert(geometry.gaps.every(g=>g>=-0.1&&g<=3),'sidebar row gaps <=3 px: '+JSON.stringify(geometry.gaps));
 assert(geometry.rows.every(r=>r.y>=0&&r.bottom<=geometry.footerTop+1)&&geometry.scroll<=geometry.client+1,'all rows and footer visible at 720px: '+JSON.stringify(geometry));
 console.log('F20 sidebar '+engine+': '+geometry.rows.length+' rows; '+Math.max(...geometry.rows.map(r=>r.h))+'px; max gap '+Math.max(...geometry.gaps)+'px; '+geometry.scroll+'/'+geometry.client+'px');
 await page.locator('#btnDice').scrollIntoViewIfNeeded();assert(await page.locator('#btnDice').isVisible());await page.setViewportSize({width:1440,height:960});await page.waitForFunction(()=>innerWidth===1440&&innerHeight===960);
 assert(await page.locator('#btnAdd').isVisible());await page.locator('#btnScan').click();await page.getByRole('dialog',{name:'Modo tienda'}).waitFor();await page.keyboard.press('Escape');
 await page.locator('#f17NavToggle').click();assert.equal(await page.locator('#f17NavToggle').getAttribute('aria-expanded'),'false');await page.waitForFunction(()=>document.querySelector('#nav').getBoundingClientRect().width<=77);assert((await page.locator('#nav').boundingBox()).width<=77);
 assert(await page.locator('#btnPal').isVisible());assert.equal(await page.locator('#btnPal').getAttribute('aria-label'),'Buscar en la colección');
 await page.screenshot({path:'visual-results/f17-compact-desktop-'+engine+'.png',animations:'disabled'});
 await page.reload();await page.waitForFunction(()=>cargaColeccion==='auth_required'&&DB.discos.length===28);
 assert.equal(await page.locator('html').getAttribute('data-f17-nav'),'compacta');await page.locator('#f17NavToggle').click();assert.equal(await page.locator('html').getAttribute('data-f17-nav'),'amplia');
 // Reflow preserves original nodes, keyboard and four destinations in classic and narrow widths.
 await page.evaluate(()=>aplicarAparienciaF15({visual:'clasica'}));assert.equal(await page.locator('#btnPal').evaluate(x=>x.parentElement.id),'navActions');assert(!(await page.locator('#f17NavToggle').isVisible()));
 await page.evaluate(()=>aplicarAparienciaF15({visual:'premium'}));assert.equal(await page.locator('#btnPal').evaluate(x=>x.parentElement.id),'f17Primary');
 for(const width of [1100,1099,768,390,320]){
   await page.setViewportSize({width,height:844});
   await page.waitForFunction(w=>document.querySelector('#btnPal').parentElement.id===(w>=1100?'f17Primary':'navActions'),width);
   for(const id of ['btnPal','btnScan','btnSel','btnAdd','syncBadge'])assert.equal(await page.locator('#'+id).count(),1);
   await check(()=>document.documentElement.scrollWidth<=innerWidth+1,'viewport '+width+' no overflow');
 }
 await page.setViewportSize({width:390,height:844});await page.evaluate(()=>{readOnly=false;document.body.classList.remove('ro');});
 assert(await page.locator('#fabTienda .f17-store-label').isVisible());assert(await page.locator('#tabbar [data-v="col"]').isVisible());
 await page.screenshot({path:'visual-results/f17-mobile-'+engine+'.png',animations:'disabled'});
 assert.equal(await page.evaluate(()=>JSON.stringify(DB)),before,'navigation must not mutate library');
 assert.equal(puts,0);assert.equal(requests,0,'local navigation no external calls');assert.deepEqual(errors,[]);
 await ctx.close();
 const fresh=await browser.newContext({viewport:{width:1440,height:960},serviceWorkers:'block'});await fresh.route('https://**/*',r=>r.abort());const p=await fresh.newPage();await p.goto(url);await p.waitForFunction(()=>typeof cargaColeccion!=='undefined'&&cargaColeccion==='auth_required');assert.equal(await p.locator('[data-f17-count="all"]').textContent(),'');await p.locator('#tabs [data-v="db"]').click();assert.match(await p.locator('#dbBody .efilas').innerText(),/Sin confirmar/);await fresh.close();
 console.log('F17 '+engine+': navigation/counts, filters, settings search, keyboard/roles, classic and mobile reflow, compact persistence, no token, no writes PASS');
}finally{await browser.close();await new Promise(r=>server.close(r));}
