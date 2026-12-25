import {chromium} from 'playwright';
import {createServer} from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const root=process.cwd(), profile=fs.mkdtempSync(path.join(os.tmpdir(),'discoteca-credentials-'));
let version=0, corruptShell=false, rollbackShell=false;
const previousShell=new Map();
const previousCommit='28209e3524475c54de40d2f7df5d87bf50fa2955';
const priorWorker=execFileSync('git',['show',previousCommit+':sw.js'],{encoding:'utf8'});
const priorAssets=JSON.parse(priorWorker.match(/var SHELL = (\[[^;]+\])/)[1].replace(/'/g,'"')).map(x=>x.replace(/^\.\//,''));
for(const file of ['sw.js',...priorAssets]){
 previousShell.set(file,execFileSync('git',['show',previousCommit+':'+file],{maxBuffer:4*1024*1024}));
}
const fixtureCollection={version:4,discos:[{id:'pwa-fixture',artista:'Fixture',titulo:'Disco de prueba',notas:'Conservar'}],borrados:[]};
const server=createServer((req,res)=>{try{
 let file=path.join(root,new URL(req.url,'http://local').pathname);if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');
 if(file.endsWith('/datos.json'))throw Error('real collection prohibited');
 let body=process.env.CREDENTIAL_BASELINE && file.endsWith('/js/core.js') ? execFileSync('git',['show',process.env.CREDENTIAL_BASELINE+':js/core.js'],{maxBuffer:4*1024*1024}) : (rollbackShell&&previousShell.get(path.relative(root,file)))||fs.readFileSync(file);
 if(corruptShell&&file.endsWith('/js/core.js'))body=Buffer.concat([body,Buffer.from('\n// fixture incomplete deployment')]);
 if(file.endsWith('/sw.js'))body=Buffer.from(body.toString().replace(/discoteca-v\d+/,`discoteca-v${900+version}`));
 res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.png')?'image/png':'text/html');res.end(body);
}catch{res.statusCode=404;res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/`;
let context,page;
const expected={owner:'fixture',repo:'collection',token:'fixture-token',discogs:'fixture-discogs',anthropic:'fixture-anthropic',lastfm:'fixture-lastfm',ticketmaster:'fixture-ticketmaster',audd:'fixture-audd'};
const open=async()=>{
 context=await chromium.launchPersistentContext(profile,{headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
 await context.route('https://**/*',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(r.request().url().includes('/contents/')?{sha:'fixture',content:Buffer.from(JSON.stringify(fixtureCollection)).toString('base64')}:{private:true,permissions:{push:true}})}));
 page=await context.newPage();page.on('dialog',d=>d.accept());await page.goto(url);await page.waitForFunction(()=>typeof cargaColeccion!=='undefined'&&cargaColeccion!=='loading');
};
const check=async label=>{await page.waitForFunction(()=>typeof cargaColeccion!=='undefined'&&['loaded','empty_confirmed','offline_cached','auth_required','error','load_error'].includes(cargaColeccion));const cfg=await page.evaluate(()=>CFG);for(const [k,v] of Object.entries(expected))assert.equal(cfg[k],v,`${label}: ${k}`);console.log('✓ '+label);};
try{
 await open();await page.evaluate(()=>pantallaSync());
 for(const [id,k] of Object.entries({sOwner:'owner',sRepo:'repo',sToken:'token',sDisc:'discogs',sAntropic:'anthropic',sLastfm:'lastfm',sTM:'ticketmaster',sAudd:'audd'}))await page.locator('#'+id).fill(expected[k]);
 if(await page.locator('#sRecordar').count())await page.locator('#sRecordar').uncheck();
 await page.locator('#sOk').click();await page.waitForFunction(()=>CFG.token==='fixture-token'&&!configuracionEnCurso);await page.evaluate(()=>guardarCfg());
 await page.reload();await check('guardar desde UI → boot tras reload normal');
 await page.evaluate(()=>navigator.serviceWorker.ready);await page.reload();
 for(let n=1;n<=3;n++){
  const previous=page.url();version++;await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update();});
  await page.getByRole('button',{name:'Actualizar',exact:true}).click();await page.waitForURL(u=>u.href!==previous&&u.searchParams.has('app-update'));await check('nuevo SW + botón Actualizar '+n);
  await page.reload();await check('reload posterior '+n);
 }
 // Refuse a mixed deployment; the active shell and fixture data stay usable.
 const activeCache=await page.evaluate(async()=> (await caches.keys()).filter(k=>k.startsWith('discoteca-v')));
 version++;corruptShell=true;
 const state=await page.evaluate(async()=>{
  const reg=await navigator.serviceWorker.getRegistration();
  return new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error('worker rejection timeout')),15000);
   reg.addEventListener('updatefound',()=>{
    const worker=reg.installing;
    const inspect=()=>{if(['redundant','installed'].includes(worker.state)){clearTimeout(timer);resolve(worker.state);}};
    worker.addEventListener('statechange',inspect);inspect();
   },{once:true});
   reg.update().catch(e=>{clearTimeout(timer);reject(e);});
  });
 });
 assert.equal(state,'redundant');
 assert.deepEqual(await page.evaluate(async()=> (await caches.keys()).filter(k=>k.startsWith('discoteca-v'))),activeCache);
 await page.reload();await check('shell incompleto rechazado; versión activa conserva credenciales');
 const verifyCollection=async()=>{await page.waitForFunction(()=>DB.discos.some(d=>d.id==='pwa-fixture'));assert.equal(await page.evaluate(()=>DB.discos.find(d=>d.id==='pwa-fixture').notas),'Conservar');};
 await verifyCollection();
 // Deploy the exact previous F15 shell with a fresh worker cache generation.
 corruptShell=false;rollbackShell=true;version++;
 let previous=page.url();await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update();});
 await page.getByRole('button',{name:'Actualizar',exact:true}).click();
 await page.waitForURL(u=>u.href!==previous&&u.searchParams.has('app-update'));
 await check('rollback al checkpoint anterior F15');await verifyCollection();
 assert.equal(await page.evaluate(()=>typeof verificarBaseAntesDeSubir),'undefined');
 rollbackShell=false;version++;
 previous=page.url();await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update();});
 await page.getByRole('button',{name:'Actualizar',exact:true}).click();
 await page.waitForURL(u=>u.href!==previous&&u.searchParams.has('app-update'));
 await check('regreso a candidato F15');await verifyCollection();
 assert.equal(await page.evaluate(()=>typeof verificarBaseAntesDeSubir),'function');
 await context.close();await open();await check('cierre/reapertura de navegador con mismo perfil');
 await page.evaluate(async()=>{await idbSet(K_CFG,{});});await page.reload();await check('IDB vacío, localStorage válido');
 await context.addInitScript(()=>{indexedDB.open=()=>{throw Error('fixture IDB unavailable');};});
 await page.reload();await check('IDB fallando, localStorage válido');
 await page.evaluate(async()=>{for(const k of CLAVES_CFG.concat(['owner','repo']))CFG[k]='';await guardarCfg();});await check('vacíos no sustituyen credenciales válidas');
 await page.reload();await check('fallback persiste tras reload');
 await context.close();await open();await check('recuperación de IDB');
 await page.evaluate(()=>pantallaSync());await page.locator('#sOff').click();
 // Confirmación visible solo después de completar ambas escrituras, no por CFG vacío en memoria.
 await page.waitForFunction(()=>!CFG.token&&!configuracionEnCurso&&!document.querySelector('#sOff'));await page.waitForFunction(async()=>!(await idbGet(K_CFG)).token);
 const cleared=await page.evaluate(async()=>({idb:await idbGet(K_CFG),local:JSON.parse(localStorage.getItem(LS_CFG)),session:sessionStorage.getItem(SS_CFG_UPDATE)}));
 for(const storage of [cleared.idb,cleared.local])for(const k of Object.keys(expected).filter(k=>!['owner','repo'].includes(k)))assert.equal(storage[k],'');assert.equal(cleared.session,null);
 await page.reload();assert.equal(await page.evaluate(()=>CFG.token),'');console.log('✓ Desconectar limpia las tres copias y no resucita tras reload');
}finally{await context?.close();server.close();fs.rmSync(profile,{recursive:true,force:true});}
