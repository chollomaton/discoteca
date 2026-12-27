import {chromium,webkit,firefox} from 'playwright';
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {createServer} from 'node:http';
const engine=process.env.F15_BROWSER||'chromium',root=process.cwd();
const server=createServer((req,res)=>{try{
 let file=path.resolve(root,'.'+new URL(req.url,'http://local').pathname);
 if(!file.startsWith(root+path.sep)&&file!==root)throw Error('path');
 if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');
 if(file.endsWith('datos.json'))throw Error('real collection prohibited');
 res.setHeader('Content-Type',({'.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webmanifest':'application/manifest+json'})[path.extname(file)]||'text/html');res.end(fs.readFileSync(file));
}catch{res.statusCode=404;res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';
const browser=await ({chromium,webkit,firefox}[engine]).launch({headless:true,...(engine==='chromium'&&process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
const year=new Date().getFullYear(),cover=fs.readFileSync('scripts/f15-final-close-browser.mjs','utf8').match(/data:image\/png;base64,[A-Za-z0-9+/=]+/)[0];
const doc={version:4,discos:[
 {id:'a',titulo:'Fixture album',artista:'Fixture Band',formato:'CD',lista:'coleccion',año:'1999',anioEdicion:'2001',portada:cover,discogsReleaseId:'10',discogsArtistId:'20',discogsMasterId:'100',valoracion:5,notas:'private test',tracklist:[{titulo:'Synthetic track',duracion:'3:00'}]},
 {id:'b',titulo:'Fixture album',artista:'Fixture Band',formato:'Vinilo',lista:'coleccion',anioEdicion:'2002',portada:cover,discogsReleaseId:'11',discogsArtistId:'20',discogsMasterId:'100'},
 {id:'w',titulo:'Wish album',artista:'Fixture Band',formato:'CD',lista:'deseos',discogsReleaseId:'12',discogsArtistId:'20',wishScope:'release',portada:cover},
 {id:'w2',titulo:'Unknown wish',artista:'Other Band',formato:'Vinilo',lista:'deseos',wishScope:'work',portada:cover}
],borrados:[]};for(const d of doc.discos){d.fechaAlta='2024-01-01T00:00:00.000Z';d.mod=d.fechaAlta;}
try{
 const ctx=await browser.newContext({viewport:{width:1440,height:950},colorScheme:'dark',serviceWorkers:'block',reducedMotion:'reduce'});
 await ctx.addInitScript(doc=>{if(!localStorage.getItem('discoteca.local.v4'))localStorage.setItem('discoteca.local.v4',JSON.stringify(doc));},doc);
 let writes=0,prices=0,news=0,versions=0,unexpected=0,bridge=0,bridgeFail=false;
 await ctx.route('https://**/*',r=>{
  const u=new URL(r.request().url()),headers={'Access-Control-Allow-Origin':'*'};
  if(r.request().method()!=='GET')writes++;
  if(u.hostname==='api.discogs.com'&&u.pathname==='/marketplace/stats/12'){prices++;assert.equal(u.searchParams.get('curr_abbr'),'EUR');return r.fulfill({headers,json:{blocked_from_sale:false,num_for_sale:4,lowest_price:{currency:'EUR',value:24.9}}});}
  if(u.hostname==='api.discogs.com'&&u.pathname==='/artists/20/releases'){news++;return r.fulfill({headers,json:{pagination:{pages:2},releases:[{id:101,type:'master',role:'Main',title:'New master',year},{id:13,type:'release',role:'Main',title:'New physical',format:'CD, Album',year},{id:14,type:'release',role:'Main',title:'Cassette',format:'Cassette',year}]}});}
  if(u.hostname==='api.discogs.com'&&u.pathname==='/masters/100/versions'){versions++;return r.fulfill({headers,json:{pagination:{pages:2},versions:[{id:11,released:String(year),format:'Vinyl, LP'},{id:15,released:String(year),format:'CD, Album',catno:'QA-15'}]}});}
  unexpected++;return r.abort();
 });
 const snap=()=>({schema:1,observed:Date.now(),state:'playing',source:'CD',model:'Synthetic Play CD',firmware:'fixture',artist:'Fixture Band',album:'Fixture album',track:'Synthetic track',position:14,duration:180,volume:22,muted:false});
 await ctx.route('http://127.0.0.1:8765/v1/status',r=>{
  const headers={'Access-Control-Allow-Origin':url.slice(0,-1),'Access-Control-Allow-Headers':'Authorization','Access-Control-Allow-Methods':'GET, OPTIONS','Access-Control-Allow-Private-Network':'true'};
  if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers});
  bridge++;assert.equal(r.request().headers().authorization,'Bearer synthetic_pairing_code_001');assert(!r.request().url().includes('fixture-discogs'));
  return r.fulfill({status:bridgeFail?503:200,headers,json:bridgeFail?{error:'device_unavailable'}:snap()});
 });
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(url);await page.waitForFunction(()=>cargaColeccion==='auth_required'&&DB.discos.length===4);
 const before=await page.evaluate(()=>JSON.stringify(DB)),raw=await page.evaluate(()=>localStorage.getItem('discoteca.local.v4'));
 await page.evaluate(()=>{CFG.discogs='fixture-discogs';});
 const escape=()=>page.keyboard.press('Escape');
 const fit=async label=>{assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),label+' document overflow');assert(await page.locator('.scrim').last().locator('.sheet').evaluate(e=>e.scrollWidth<=e.clientWidth+1),label+' modal overflow');};
 fs.mkdirSync('visual-results',{recursive:true});
 await page.locator('#tabs [data-v="wish"]').click();await page.locator('#f22WishRadar').click();
 assert.equal(prices,0);await page.locator('[data-f22-goal="12"]').click();await page.locator('#f22Goal').fill('30');await page.locator('#f22SaveGoal').click();await page.locator('#f22NotePrice').fill('35');await page.locator('#f22AddNote').click();assert.match(await page.locator('#f22Notes').innerText(),/35/);await escape();
 await page.locator('#f22BuyFetch').click();await page.locator('.f22-good').waitFor();assert.equal(prices,1);assert.match(await page.locator('#f22BuyRows').innerText(),/4 ejemplares/);
 await page.locator('#f22BuyFilter').selectOption('deal');assert.equal(await page.locator('.f22-radar-card').count(),1);await fit('purchase desktop');await page.screenshot({path:'visual-results/f22-purchase-'+engine+'.png',animations:'disabled'});await escape();
 await page.evaluate(()=>radarNovedadesF22());assert.equal(news,0);await page.locator('#f22NewsGo').click();await page.getByText('New master',{exact:true}).waitFor();assert.equal(news,1);assert.equal(await page.getByText('Cassette',{exact:true}).count(),0);assert.match(await page.locator('#f22NewsStatus').innerText(),/cobertura parcial/);
 await page.locator('#f22NewsFormat').selectOption('CD');assert.equal(await page.getByText('New physical',{exact:true}).count(),1);
 await page.locator('#f22NewsMode').selectOption('masters');await page.locator('#f22NewsChoice input').first().check();await page.locator('#f22NewsGo').click();await page.waitForFunction(()=>document.querySelector('#f22NewsResults').textContent.includes('QA-15'));assert.equal(versions,1);assert.match(await page.locator('#f22NewsResults').innerText(),/Otra edición/);
 await fit('news desktop');await page.screenshot({path:'visual-results/f22-news-'+engine+'.png',animations:'disabled'});await escape();
 await page.evaluate(()=>seleccionarHifiF15());await page.locator('#f22HifiConnect').click();assert.equal(bridge,0);
 await page.locator('#f22Snapshot').evaluate((e,v)=>{e.value=JSON.stringify(v);},snap());await page.locator('#f22Snapshot').locator('..').locator('summary').click();await page.locator('#f22Import').click();
 await page.getByRole('heading',{name:'Synthetic track'}).waitFor();assert.equal(await page.locator('#f22MatchSelect option').count(),3);assert(await page.locator('#f22Log').isDisabled());await page.locator('#f22MatchSelect').selectOption('a');assert(await page.locator('#f22Log').isDisabled());assert.equal(bridge,0);
 await page.locator('#f22Expand').click();await fit('player desktop');await page.screenshot({path:'visual-results/f22-eversolo-'+engine+'.png',animations:'disabled'});
 await page.setViewportSize({width:390,height:844});await page.waitForFunction(()=>innerWidth===390);await fit('player mobile');await page.screenshot({path:'visual-results/f22-eversolo-mobile-'+engine+'.png',animations:'disabled'});
 // Real browser fetch against a synthetic loopback response; no physical device.
 await page.locator('#f22Pair').fill('synthetic_pairing_code_001');await page.locator('#f22Connect').click();await page.waitForFunction(()=>document.querySelector('#f22DeviceStatus').textContent.includes('Conectado · lectura experimental'),null,{timeout:15000});assert.equal(bridge,1);
 await page.locator('#f22Disconnect').click();assert.match(await page.locator('#f22DeviceStatus').innerText(),/Desconectado/);assert.equal(await page.getByRole('heading',{name:'Synthetic track'}).count(),0);await escape();await escape();
 await page.setViewportSize({width:1440,height:950});await page.reload();await page.waitForFunction(()=>cargaColeccion==='auth_required');assert.equal(await page.evaluate(()=>preferenciasCompraF22()['12'].objetivo),30);
 assert.equal(await page.evaluate(()=>JSON.stringify(DB)),before);assert.equal(await page.evaluate(()=>localStorage.getItem('discoteca.local.v4')),raw);assert.equal(writes,0);assert.equal(unexpected,0);assert.deepEqual(errors,[]);
 console.log('F22 '+engine+': purchase threshold, local notes, exact price, artist/versions, snapshot and loopback fetch, ambiguity, disconnect, mobile, unchanged DB/credentials PASS');
 await ctx.close();
}finally{await browser.close();await new Promise(r=>server.close(r));}
