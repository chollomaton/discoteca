import {chromium,webkit,firefox} from 'playwright';
import {createServer} from 'node:http';
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';
import {execFileSync} from 'node:child_process';import assert from 'node:assert/strict';
const engine=process.env.F15_BROWSER||'chromium',browserType={chromium,webkit,firefox}[engine];assert(browserType,'supported browser engine');
const root=process.cwd(),profile=fs.mkdtempSync(path.join(os.tmpdir(),'discoteca-f15-release-'));
const historical=engine!=='webkit',baseline='4f3a1948b144596522e7ee3d67e430a909726bf9';
const gitFile=f=>execFileSync('git',['show',baseline+':'+f],{maxBuffer:4*1024*1024});
const candidateWorker=fs.readFileSync('sw.js','utf8');
const oldWorker=historical?gitFile('sw.js').toString():candidateWorker.replace(/discoteca-v\d+/,'discoteca-v6700');
const assets=JSON.parse(oldWorker.match(/var SHELL = (\[[^;]+\])/)[1].replace(/'/g,'"')).map(x=>x.replace(/^\.\//,''));
const f14=new Map(['sw.js',...assets].map(f=>[f,f==='sw.js'?Buffer.from(oldWorker):historical?gitFile(f):fs.readFileSync(f)]));
const oldCache=oldWorker.match(/var CACHE = '([^']+)'/)[1],newCache=fs.readFileSync('sw.js','utf8').match(/var CACHE = '([^']+)'/)[1];
assert.notEqual(oldCache,newCache,'release must use distinct cache generations');
let version='F14',failNetwork=false,puts=0,unexpected=0,reads=0;
const fixture={version:4,actualizado:'2026-12-20T00:00:00Z',discos:[
 {id:'vin',titulo:'Fixture edition',artista:'Fixture',lista:'coleccion',formato:'Vinilo',discogsReleaseId:'10',notas:'Conservar nota',estado:'VG+',escuchas:2,escuchasFechas:['2026-12-20','2026-12-21'],ultimaEscucha:'2026-12-21',fechaAlta:'2025-01-01T00:00:00Z',mod:'2026-12-20T00:00:00Z'},
 {id:'cd',titulo:'Fixture edition',artista:'Fixture',lista:'coleccion',formato:'CD',discogsReleaseId:'11',notas:'Otra edición',fechaAlta:'2025-01-01T00:00:00Z',mod:'2026-12-20T00:00:00Z'},
 {id:'wish',titulo:'Future fixture',artista:'Fixture',lista:'deseos',formato:'CD',discogsReleaseId:'20',notas:'Deseo',fechaAlta:'2025-01-01T00:00:00Z',mod:'2026-12-20T00:00:00Z'}
],borrados:[]};
const initialRemote=JSON.stringify(fixture),expected={owner:'fixture',repo:'collection',token:'fixture-github',discogs:'fixture-discogs',anthropic:'fixture-anthropic',lastfm:'fixture-lastfm',ticketmaster:'fixture-ticketmaster',audd:'fixture-audd'};
function mockGithub(method,pathname){
 if(method==='PUT'){puts++;return {status:409,data:{}};}
 if(failNetwork)return null;
 reads++;
 return {status:200,data:pathname.includes('/contents/')?{sha:'fixture',content:Buffer.from(initialRemote).toString('base64')}:{private:true,permissions:{push:true}}};
}
const server=createServer((req,res)=>{try{
 const requestUrl=new URL(req.url,'http://local');
 if(requestUrl.pathname.startsWith('/__f15_mock_github/')){
  const result=mockGithub(req.method,requestUrl.pathname.slice('/__f15_mock_github'.length));
  if(!result){res.destroy();return;}
  res.writeHead(result.status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(result.data));return;
 }
 if(requestUrl.pathname==='/__f15_unexpected'){unexpected++;res.writeHead(403);res.end();return;}
 let file=path.resolve(root,'.'+new URL(req.url,'http://local').pathname);
 if(file!==root&&!file.startsWith(root+path.sep))throw Error('path');
 if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');
 if(file.endsWith('datos.json'))throw Error('real collection prohibited');
 const name=path.relative(root,file),body=version==='F14'&&f14.has(name)?f14.get(name):fs.readFileSync(file);
 res.setHeader('Cache-Control',file.endsWith('/sw.js')?'no-store':'public, max-age=0, must-revalidate');res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.png')?'image/png':file.endsWith('.webmanifest')?'application/manifest+json':'text/html');res.end(body);
}catch{res.statusCode=404;res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';
let context,page,diagnostics=[];
async function open(){
 context=await browserType.launchPersistentContext(profile,{headless:true,reducedMotion:'reduce'});
 await context.route('https://**/*',r=>{
  const req=r.request(),u=new URL(req.url());
  if(u.hostname!=='api.github.com'){unexpected++;return r.abort();}
  const result=mockGithub(req.method(),u.pathname);
  if(!result)return r.abort();
  return r.fulfill({status:result.status,contentType:'application/json',body:JSON.stringify(result.data)});
 });
 // WebKit's persistent SW contexts can bypass Playwright's cross-origin route
 // interception (a synthetic token reached an HTTP 401 on exact F14).
 // Keep the worker, caches and application bytes real; redirect only the fixture
 // API fetch transport to the local HTTP server before any application code runs.
 if(engine==='webkit')await context.addInitScript(()=>{
  const original=globalThis.fetch.bind(globalThis);
  globalThis.fetch=(input,init)=>{
   const target=new URL(input instanceof Request?input.url:input,location.href);
   if(target.origin===location.origin)return original(input,init);
   if(target.origin!=='https://api.github.com')return original('/__f15_unexpected').then(()=>{throw new TypeError('External fixture request blocked');});
   const request=new Request(input,init);
   return original('/__f15_mock_github'+target.pathname+target.search,{method:request.method,headers:request.headers,cache:'no-store',body:['GET','HEAD'].includes(request.method)?undefined:request.body});
  };
 });
 page=await context.newPage();
 page.on('pageerror',e=>diagnostics.push('JS '+e.message));
 page.on('requestfailed',r=>diagnostics.push('failed '+new URL(r.url()).pathname+' '+r.failure()?.errorText));
 page.on('response',r=>{if(r.status()>=400)diagnostics.push('HTTP '+r.status()+' '+new URL(r.url()).pathname);});
 await page.goto(url);await page.waitForFunction(()=>typeof cargaColeccion!=='undefined'&&cargaColeccion!=='loading');
}
async function check(label,cache,online=true){
 try{await page.waitForFunction(online=>typeof DB!=='undefined'&&typeof cargaColeccion!=='undefined'&&DB.discos.some(d=>d.id==='vin')&&(online?cargaColeccion==='loaded'&&syncState==='ok'&&!readOnly:cargaColeccion==='offline_cached'&&readOnly&&syncState==='err'),online);}
 catch(e){
  console.error('release fixture diagnostic',label,diagnostics.slice(-25),await page.evaluate(async()=>({url:location.pathname,doc:document.title,scripts:[...document.scripts].map(x=>x.getAttribute('src')),state:typeof cargaColeccion==='undefined'?'not booted':cargaColeccion,hasDB:typeof DB!=='undefined',configured:typeof configurado==='function'&&configurado(),controller:navigator.serviceWorker.controller?.state,keys:await caches.keys(),entries:await Promise.all((await caches.keys()).map(async k=>({k,paths:(await (await caches.open(k)).keys()).map(x=>new URL(x.url).pathname)})))})));
  throw e;
 }
 const result=await page.evaluate(async()=>({cfg:CFG,count:DB.discos.length,state:cargaColeccion,discos:DB.discos.map(d=>({id:d.id,r:d.discogsReleaseId,notas:d.notas,lista:d.lista,estado:d.estado,escuchas:d.escuchas})),caches:(await caches.keys()).filter(k=>k.startsWith('discoteca-v')),sync:syncState,readonly:readOnly}));
 for(const [k,v] of Object.entries(expected))assert.equal(result.cfg[k],v,label+': '+k);
 assert.equal(result.count,3);assert.equal(result.discos.find(d=>d.id==='vin').notas,'Conservar nota');assert.equal(result.discos.find(d=>d.id==='vin').estado,'VG+');assert.equal(result.discos.find(d=>d.id==='vin').escuchas,2);assert.equal(result.discos.find(d=>d.id==='cd').r,'11');assert.equal(result.discos.find(d=>d.id==='wish').lista,'deseos');
 assert.deepEqual(result.caches,[cache]);
 if(online){assert.equal(result.state,'loaded');assert.equal(result.sync,'ok');assert.equal(result.readonly,false);}
 else assert.equal(result.readonly,true);
 assert.equal(puts,0,label+': no automatic PUT');console.log('✓ '+label);
}
async function update(to,cache){
 version=to;const prior=page.url();
 await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update();});
 await page.getByRole('button',{name:'Actualizar',exact:true}).click();
 await page.waitForURL(u=>u.href!==prior&&u.searchParams.has('app-update'));
 await page.waitForFunction(c=>caches.keys().then(keys=>keys.includes(c)),cache);
 await check('actualización explícita a '+to,cache);
 assert.equal(await page.evaluate(()=>typeof verificarBaseAntesDeSubir),to==='F15'||!historical?'function':'undefined');
}
try{
 await open();await page.evaluate(()=>pantallaSync());
 for(const [id,key] of Object.entries({sOwner:'owner',sRepo:'repo',sToken:'token',sDisc:'discogs',sAntropic:'anthropic',sLastfm:'lastfm',sTM:'ticketmaster',sAudd:'audd'}))await page.locator('#'+id).fill(expected[key]);
 if(await page.locator('#sRecordar').count())await page.locator('#sRecordar').uncheck();
 page.once('dialog',d=>d.accept()); // Explicit fixture-only destination confirmation in the F14 UI.
 await page.locator('#sOk').click();
 try{await page.waitForFunction(()=>cargaColeccion==='loaded'&&!configuracionEnCurso&&syncState==='ok');}catch(e){console.error('F14 connection fixture state',await page.evaluate(()=>({state:cargaColeccion,sync:syncState,configured:configurado(),readOnly,dialog:!!document.querySelector('#sOk'),message:(document.querySelector('#snote')||{}).textContent||''})));throw e;}
 await page.evaluate(()=>navigator.serviceWorker.ready);await page.reload();await check(historical?'F14 productiva exacta, perfil y credenciales':'F15 real, generación de prueba y credenciales',oldCache);
 await update('F15',newCache);await page.reload();await check('F15 reload normal',newCache);
 // Simulate storage eviction; every missing app asset must be restored by verified bytes.
 await page.evaluate(c=>caches.delete(c),newCache);
 await page.reload();await check('F15 caché eliminada: recuperación verificada sin perder claves',newCache);
 failNetwork=true;await page.reload();await check('F15 offline conserva copia y claves',newCache,false);failNetwork=false;
 await page.reload();await check('F15 recupera conexión',newCache);
 await update('F14',oldCache);await page.reload();await check(historical?'rollback F14 exacta':'rollback a generación de prueba F15',oldCache);
 await update('F15',newCache);
 await context.close();await open();await check('F15 reapertura de perfil persistente',newCache);
 assert(reads>=8,'real fixture reads across transitions');assert.equal(puts,0);assert.equal(unexpected,0,'no external metadata requests at startup');
 console.log('F15 W8 full release: '+(historical?'exact F14→F15→F14→F15':'real F15 shell across two cache generations')+', cache eviction, all credentials, exact editions, personal data, API offline and zero PUT PASS');
}finally{await context?.close();await new Promise(r=>server.close(r));fs.rmSync(profile,{recursive:true,force:true});}
