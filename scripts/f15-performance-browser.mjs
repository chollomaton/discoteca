import {chromium} from 'playwright';
import {createServer} from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const baseline='7aaf7e7271c1b4f67ab1cd27656c20611496bc7d', root=process.cwd();
const baselineAssets=new Map();
const previousWorker=execFileSync('git',['show',baseline+':sw.js'],{encoding:'utf8'});
const files=JSON.parse(previousWorker.match(/var SHELL = (\[[^;]+\])/)[1].replace(/'/g,'"')).map(x=>x.replace(/^\.\//,''));
for(const file of ['sw.js',...files])baselineAssets.set(file,execFileSync('git',['show',baseline+':'+file],{maxBuffer:4*1024*1024}));
const server=createServer((req,res)=>{
 try{
  const [,variant,...parts]=new URL(req.url,'http://local').pathname.split('/');
  const file=parts.join('/')||'index.html';
  if(!['baseline','candidate'].includes(variant)||file.includes('..')||file==='datos.json')throw Error('fixture only');
  const content=variant==='baseline'?baselineAssets.get(file):fs.readFileSync(path.join(root,file));
  if(!content)throw Error('not found');
  res.setHeader('Content-Type',({'.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webmanifest':'application/manifest+json'})[path.extname(file)]||'text/html');
  res.setHeader('Cache-Control','no-store');res.end(content);
 }catch{res.statusCode=404;res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({headless:true});
const median=a=>[...a].sort((a,b)=>a-b)[Math.floor(a.length/2)];
const report=[];
try{
 for(const size of [250,1000,5000]){
  const doc={version:4,borrados:[],discos:Array.from({length:size},(_,i)=>({id:'f15-'+i,artista:'The Artista '+(i%97),titulo:'Álbum '+i,año:String(1980+i%40),formato:i%2?'CD':'Vinilo',lista:'coleccion',sello:'Sello '+i%9,genero:'Rock '+i%5,portada:'',notas:'',etiquetas:[],escuchasFechas:[],tracklist:Array.from({length:8},(_,j)=>({titulo:'Canción '+j,duracion:'03:00'})),mod:'2020-01-01T00:00:00Z'}))};
  for(const variant of ['baseline','candidate']){
   const context=await browser.newContext({viewport:{width:1440,height:844},serviceWorkers:'block',reducedMotion:'reduce'});
   const errors=[],requests=[];
   await context.addInitScript(doc=>localStorage.setItem('discoteca.local.v4',JSON.stringify(doc)),doc);
   const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
   await page.route('https://**/*',r=>{requests.push(r.request().url());return r.abort();});
   const start=Date.now();await page.goto('http://127.0.0.1:'+server.address().port+'/'+variant+'/');await page.waitForSelector('.tile');
   const startup=Date.now()-start;
   const times=await page.evaluate(()=>{
    const before=JSON.stringify(DB), q=document.getElementById('q');
    const med=a=>a.sort((a,b)=>a-b)[Math.floor(a.length/2)];
    function time(fn){const t=performance.now();fn();return performance.now()-t;}
    const filters=[],sorts=[],paints=[];
    for(let i=0;i<9;i++){
      q.value='canción '+i%8;
      filters.push(time(()=>{if(filtrados(coleccion()).length!==DB.discos.length)throw Error('false negative');}));
      q.value='';
      sorts.push(time(()=>ordenar(coleccion())));
      paints.push(time(()=>paintCol()));
    }
    const hiddenStats=document.getElementById('statsBody').children.length;
    const nav=time(()=>setView('stats'));
    const statsVisible=!!document.querySelector('[aria-label="Uso de tu colección"]');setView('col');
    return {search:med(filters.slice(1)),sort:med(sorts.slice(1)),paint:med(paints.slice(1)),nav,hiddenStats,statsVisible,unchanged:before===JSON.stringify(DB),nodes:document.querySelectorAll('.tile').length};
   });
   assert(times.unchanged&&times.statsVisible&&times.nodes<=160,variant+' UI/state');
   assert.deepEqual(errors,[]);assert.deepEqual(requests,[],'no external traffic');
   const cdp=await context.newCDPSession(page);await cdp.send('HeapProfiler.collectGarbage');
   const heap=await cdp.send('Runtime.getHeapUsage');
   if(variant==='candidate'){
    assert.equal(times.hiddenStats,0,'hidden stats deferred');
    const tested=await page.evaluate(()=>{
      const d=DB.discos[0], q=document.getElementById('q');
      q.value='áLbuM 0';const title=filtrados(coleccion()).some(x=>x===d);
      q.value='pruebaúnica';const before=filtrados(coleccion()).length;
      d.notas='Prueba única';const notes=filtrados(coleccion()).some(x=>x===d);
      d.notas='';d.tracklist[0].titulo='Prueba única';const track=filtrados(coleccion()).some(x=>x===d);
      d.tracklist[0].titulo='Canción 0';d.etiquetas.push('Prueba única');const tag=filtrados(coleccion()).some(x=>x===d);
      d.etiquetas.pop();const removed=filtrados(coleccion()).length;
      const replacement=Object.assign({},d,{titulo:'Prueba única'});DB.discos[0]=replacement;
      const replace=filtrados(coleccion()).some(x=>x===replacement);DB.discos[0]=d;q.value='';
      return {title,before,notes,track,tag,removed,replace};
    });
    assert.deepEqual(tested,{title:true,before:0,notes:true,track:true,tag:true,removed:0,replace:true});
    if(size===250 && await page.evaluate(()=>typeof precargarArteAdyacente==='function')){
     // Native image decoding, tightly bounded public preload, no secret-bearing URL.
     await page.unroute('https://**/*');let images=0;
     const png=fs.readFileSync('icon-192-v2.png');
     await page.route('https://**/*',r=>{images++;return r.fulfill({status:200,contentType:'image/png',headers:{'Access-Control-Allow-Origin':'*'},body:png});});
     await page.evaluate(()=>precargarArteAdyacente({portada:'https://i.discogs.com/fixture.png?token=forbidden'},document.body));
     await page.waitForTimeout(400);assert.equal(images,0);
     for(let i=0;i<7;i++){
      await page.evaluate(i=>precargarArteAdyacente({portada:'https://i.discogs.com/f15-test-'+i+'.png'},document.body),i);
      await page.waitForFunction(i=>arteAdyacente.has('https://i.discogs.com/f15-test-'+i+'.png'),i);
     }
     assert.equal(await page.evaluate(()=>arteAdyacente.size),6);
     assert(await page.evaluate(()=>bytesArteAdyacente<=8*1024*1024));
     assert(await page.evaluate(()=>atributosArtePrecargado('https://i.discogs.com/f15-test-6.png').includes('anonymous')));
     await page.evaluate(()=>precargarArteAdyacente({portada:'https://i.discogs.com/f15-test-6.png'},document.body));
     await page.waitForTimeout(400);assert.equal(images,7);
     console.log('F15 W2 artwork: native decode, public allowlist, no token URL, 6-entry limit, cached reuse OK');
    }
   }
   report.push({variant,size,startup,...times,heapMiB:Math.round(heap.usedSize/104857.6)/10});
   await context.close();
  }
 }
 for(const row of report)console.log('F15 W2 '+JSON.stringify(row));
 fs.mkdirSync('visual-results',{recursive:true});fs.writeFileSync('visual-results/f15-performance.json',JSON.stringify({baseline,report},null,2));
}finally{await browser.close();server.close();}
