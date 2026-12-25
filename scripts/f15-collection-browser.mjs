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
try{
 const context=await browser.newContext({serviceWorkers:'block',viewport:{width:1280,height:900}});
 let writes=0,unexpected=0,ticketCalls=0,discographyCalls=0,ticketFailure=false;
 const row=(id,instance,title,format='Vinyl')=>({id,instance_id:instance,date_added:'2024-01-02T10:00:00Z',basic_information:{id,title,artists:[{name:'Fixture'}],formats:[{name:format}],labels:[{name:'Fixture label',catno:'CAT-'+id}],year:2001}});
 const rows=[row(10,1,'Same title'),row(10,2,'Same title'),row(11,3,'Same title','CD'),row(20,4,'New release'),row(30,5,'Exact wish'),row(40,6,'Work wish'),row(10,2,'Same title')];
 await context.route('https://**/*',r=>{
   const u=new URL(r.request().url());if(r.request().method()!=='GET')writes++;
   const h={'Access-Control-Allow-Origin':'*'};
   if(u.hostname==='api.discogs.com'&&u.pathname==='/releases/10')return r.fulfill({json:{id:10,title:'Same title',artists:[{name:'Fixture'}],formats:[{name:'Vinyl'}]},headers:h});
   if(u.hostname==='api.discogs.com'&&u.pathname==='/oauth/identity')return r.fulfill({json:{username:'synthetic'},headers:h});
   if(u.hostname==='api.discogs.com'&&u.pathname==='/users/synthetic/collection/folders/0/releases')return r.fulfill({json:{releases:rows,pagination:{pages:1}},headers:h});
   if(u.hostname==='api.discogs.com'&&u.pathname==='/artists/7/releases'){
     discographyCalls++;return r.fulfill({json:{releases:[{id:100,type:'master',title:'Same title',format:'Album',year:1999},{id:101,type:'master',title:'Old price',format:'Album',year:2001},{id:102,type:'master',title:'Newer album',format:'Album',year:2022}],pagination:{pages:1}},headers:h});
   }
   if(u.hostname==='app.ticketmaster.com'&&u.pathname==='/discovery/v2/events.json'){
     ticketCalls++;assert.equal(u.searchParams.get('countryCode'),'ES');assert.equal(u.searchParams.has('latlong'),false);
     if(ticketFailure)return r.fulfill({status:503,json:{},headers:h});
     return r.fulfill({json:{page:{totalElements:1},_embedded:{events:[{id:'synthetic-event',name:'Fixture live',url:'https://example.test/event',dates:{start:{localDate:'2027-01-10'}},_embedded:{attractions:[{name:'Fixture'}],venues:[{name:'Fixture venue',city:{name:'Fixture city'}}]}}]}},headers:h});
   }
   unexpected++;return r.abort();
 });
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+server.address().port+'/');
 await page.waitForFunction(()=>typeof cargaColeccion!=='undefined'&&cargaColeccion==='auth_required');
 await page.evaluate(async()=>{
   CFG={owner:'fixture',repo:'collection',branch:'main',path:'datos.json',token:'fixture-github',discogs:'fixture-discogs',ticketmaster:'fixture-ticketmaster'};
   remotoValidado=destinoConfig(CFG)+'|'+CFG.token;
   const fixture=(id,title,release,extras={})=>normDisc({id,titulo:title,artista:'Fixture',lista:'coleccion',formato:'Vinilo',discogsReleaseId:release,editionStatus:'verified',...extras});
   const price=(release,moneda,valor)=>({precio:{tipo:'simple',release,moneda,fuente:'Discogs',bajo:valor},precioFecha:nowISO(),valor});
   DB={version:4,discos:[fixture('owned','Same title','10',{notas:'Personal note',estado:'VG+',escuchas:7,año:'1999',discogsArtistId:'7',discogsMasterId:'100',fechaCompra:'2024-02-01',tecnica:price('10','USD',12)}),
     fixture('owned2','Different album','99',{tecnica:price('99','EUR',25)}),
     fixture('legacy','Old price','98',{tecnica:{valor:100}}),
     fixture('wish','Exact wish','30',{lista:'deseos',wishScope:'release',notas:'Wish note'}),
     fixture('work','Work wish','',{lista:'deseos',wishScope:'work',notas:'Keep wish'})],borrados:[]};
   aceptarColeccion(DB,'remote');readOnly=false;indexarFirmas();await guardarLocal();programarPush=()=>{};
 });
 assert.equal(await page.evaluate(async()=>Number((await resolverDiscogs({artista:'Fixture',titulo:'Same title',formato:'Vinilo',lista:'coleccion'})).id)),10);
 const before=await page.evaluate(()=>JSON.stringify(DB.discos.find(x=>x.id==='owned')));
 await page.evaluate(()=>valorColeccion());
 const v=page.getByRole('dialog',{name:'Valor de la colección'});await v.waitFor();
 assert.match(await v.innerText(),/EUR · 25.00/);assert.match(await v.innerText(),/USD · 12.00/);assert.match(await v.innerText(),/1 sin precio acreditado/);
 assert.equal(await page.evaluate(()=>localStorage.getItem('discoteca.valorHistorico.f15')),null);
 await page.keyboard.press('Escape');
 await page.evaluate(()=>cronologiaAdquisiciones());const cr=page.getByRole('dialog',{name:'Cronología de adquisiciones'});assert.match(await cr.innerText(),/1 con fecha de compra conocida · 2 sin fecha/);await page.keyboard.press('Escape');
 await page.evaluate(()=>coleccionesInteligentes());await page.getByRole('button',{name:/Pendientes de escucha/}).click();assert.equal(await page.evaluate(()=>fType),'noesc');
 await page.evaluate(()=>pantallaDiscogs());const dg=page.getByRole('dialog',{name:'Tu colección de Discogs'});await dg.locator('#dgAdd').waitFor();
 assert.match(await dg.innerText(),/1 ejemplares ya presentes por Release · 1 nuevos · 1 deseos exactos · 3 posibles ediciones\/ejemplares adicionales · 1 no importables/);
 assert.equal(await dg.locator('[data-dgi]:checked').count(),1);
 // Confirm exact wish and a distinct Release; additional copy and work wish remain pending.
 await dg.locator('label').filter({hasText:'Release 30'}).locator('input').check();
 await dg.locator('label').filter({hasText:'Release 11'}).locator('input').check();
 await dg.locator('#dgAdd').click();await dg.waitFor({state:'detached'});
 assert.equal(await page.evaluate(()=>JSON.stringify(DB.discos.find(x=>x.id==='owned'))),before);
 const after=await page.evaluate(()=>DB.discos.map(d=>({id:d.id,r:Edition.release(d),lista:d.lista,fechaCompra:d.fechaCompra,notas:d.notas,formato:d.formato})));
 assert(after.some(x=>x.r==='11'&&x.formato==='CD'));assert(after.some(x=>x.r==='20'&&!x.fechaCompra));assert.equal(after.find(x=>x.id==='wish').lista,'coleccion');assert.equal(after.find(x=>x.id==='wish').notas,'Wish note');assert.equal(after.find(x=>x.id==='work').lista,'deseos');
 assert.equal(await page.evaluate(async()=>{const c=await leerPuntoRecuperacion();await comprobarCheckpoint(c);return c.discos.length;}),5);
 await page.evaluate(()=>compararEdicionesF15());await page.getByRole('dialog',{name:'Comparar ediciones'}).getByRole('button',{name:/Same title/}).click();assert.match(await page.locator('#f15CmpDetalle').innerText(),/Releases distintos/);
 await page.keyboard.press('Escape');await page.keyboard.press('Escape');
 const beforeRadar=await page.evaluate(()=>JSON.stringify(DB));
 await page.evaluate(()=>{window.geoCalls=0;if(navigator.geolocation)navigator.geolocation.getCurrentPosition=()=>{window.geoCalls++;throw Error('Geolocation prohibited');};conciertosCerca();});
 await page.locator('#f15RadarGo').waitFor();assert.equal(ticketCalls,0);assert.equal(await page.evaluate(()=>geoCalls),0);
 await page.locator('#f15RadarGo').click();await page.locator('#f15RadarRes').getByText('Fixture live',{exact:false}).waitFor();assert.equal(ticketCalls,1);
 ticketFailure=true;await page.locator('#f15RadarGo').click();await page.locator('#f15RadarRes').getByText('1 sin respuesta',{exact:false}).waitFor();assert.equal(ticketCalls,2);
 await page.keyboard.press('Escape');
 await page.evaluate(()=>buscarNovedades());await page.locator('#f15NovedadGo').waitFor();assert.equal(discographyCalls,0);
 await page.locator('#f15NovedadGo').click();await page.locator('#f15NovedadRes .trk').filter({hasText:'Newer album'}).waitFor({timeout:10000}).catch(async e=>{throw Error('Radar novedades: '+await page.locator('#f15NovedadRes').innerText()+' · '+e.message);});assert.equal(discographyCalls,1);
 assert.equal(await page.locator('#f15NovedadRes .trk').filter({hasText:'Old price'}).count(),0);
 await page.keyboard.press('Escape');await page.evaluate(()=>verHuecos('Fixture'));
 await page.locator('#hlist').getByText('Posible por título · revisar',{exact:true}).waitFor();assert.match(await page.locator('#hnote').innerText(),/1 coincidencias identificadas.*1 posibles por título/);
 await page.keyboard.press('Escape');
 // Failed local barcode photo offers a text draft, never an unsolicited paid call.
 await page.evaluate(()=>{window.BarcodeDetector=undefined;window.cargarZX=()=>Promise.reject(Error('synthetic unreadable'));escanear();});
 await page.locator('#btnFoto').click();await page.locator('#filePhoto').setInputFiles({name:'unreadable.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0yQAAAAASUVORK5CYII=','base64')});
 await page.locator('#fotoManual').waitFor();assert.equal(await page.locator('#identPortada').count(),0);await page.locator('#scanCancel').click();
 await page.evaluate(()=>{CFG.anthropic='synthetic-key';escanear(()=>{});});
 await page.locator('#btnFoto').click();await page.locator('#filePhoto').setInputFiles({name:'unreadable.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0yQAAAAASUVORK5CYII=','base64')});
 await page.waitForFunction(()=>document.getElementById('snote')?.textContent.includes('No se distingue el código.'));assert.equal(await page.locator('#fotoManual,#identPortada').count(),0);await page.locator('#scanCancel').click();
 assert.equal(await page.evaluate(()=>JSON.stringify(DB)),beforeRadar);
 assert.equal(writes,0);assert.equal(unexpected,0);assert.deepEqual(errors,[]);
 console.log('F15 W5 Chromium: separate currencies, local timeline and pending listens, personal Discogs exact Release and copies, checkpoint, explicit wish, preserved notes, compare distinct, zero writes/network outside mocks PASS');
 await context.close();
}finally{await browser.close();await new Promise(r=>server.close(r));}
