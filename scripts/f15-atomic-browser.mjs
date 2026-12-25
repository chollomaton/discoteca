import {chromium} from 'playwright';
import {createServer} from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const root = process.cwd();
const server = createServer((req,res)=>{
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
  const context=await browser.newContext({serviceWorkers:'block'});
  await context.route('https://**/*',r=>r.abort());
  const page=await context.newPage();
  await page.goto('http://127.0.0.1:'+server.address().port+'/');
  await page.waitForFunction(()=>typeof cargaColeccion!=='undefined'&&cargaColeccion==='auth_required');
  const result=await page.evaluate(async()=>{
    const fixture={version:4,discos:[{id:'one',artista:'Fixture',titulo:'Old'}],borrados:[]};
    const updated={...fixture,discos:[{...fixture.discos[0],titulo:'New'}]};
    await idbSetMany([['lastKnownGood',fixture],[K_DATOS,fixture]]);
    let rejected=false;
    try{await idbSetMany([['lastKnownGood',updated],[undefined,updated]]);}catch{rejected=true;}
    const afterAbort=[(await idbGet('lastKnownGood')).discos[0].titulo,(await idbGet(K_DATOS)).discos[0].titulo];
    // Both keys become visible together in a READONLY transaction.
    await idbSetMany([['lastKnownGood',updated],[K_DATOS,updated]]);
    const afterCommit=[(await idbGet('lastKnownGood')).discos[0].titulo,(await idbGet(K_DATOS)).discos[0].titulo];
    registrarBaseCache(updated);DB=JSON.parse(JSON.stringify(updated)); aceptarColeccion(DB,'cache');
    DB.discos[0].titulo='Captured';
    const pending=guardarLocal(); DB.discos[0].titulo='Later'; await pending;
    const captured=[(await idbGet('lastKnownGood')).discos[0].titulo,(await idbGet(K_DATOS)).discos[0].titulo];
    const native=idbSetMany;
    idbSetMany=()=>Promise.reject(Error('injected quota'));
    localStorage.setItem('discoteca.lastKnownGood',JSON.stringify(fixture));
    const set=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){if(k===LS_KEY)throw Error('injected quota');return set.call(this,k,v);};
    let fallbackRejected=false;
    try{await guardarLocal();}catch{fallbackRejected=true;}
    finally{Storage.prototype.setItem=set;idbSetMany=native;}
    const preserved=JSON.parse(localStorage.getItem('discoteca.lastKnownGood')).discos[0].titulo;
    return {rejected,afterAbort,afterCommit,captured,fallbackRejected,preserved};
  });
  assert.deepEqual(result,{rejected:true,afterAbort:['Old','Old'],afterCommit:['New','New'],captured:['Captured','Captured'],fallbackRejected:true,preserved:'Old'});
  console.log('F15 W1 atomic: abort, paired commit, immutable capture, failed fallback preserve lastKnownGood OK');
  // A local fallback newer than an otherwise healthy but stale IDB is selected at boot.
  await page.evaluate(async()=>{
    DB.discos[0].titulo='Fallback durable';
    const native=idbSetMany;idbSetMany=()=>Promise.reject(Error('injected quota'));
    try{await guardarLocal();}finally{idbSetMany=native;}
  });
  await page.reload();await page.waitForFunction(()=>cargaColeccion==='auth_required');
  assert.equal(await page.evaluate(()=>DB.discos[0].titulo),'Fallback durable');
  console.log('F15 W1 fallback newer than stale IDB survives reload');
  // Two real tabs share the same origin and IndexedDB, but retain independent CFG.
  await page.evaluate(async()=>{CFG={owner:'fixture',repo:'fixture',branch:'main',path:'datos.json',token:'fixture-A',discogs:'fixture-B'};await guardarCfg(false,true);});
  const tab=await context.newPage();
  await tab.goto('http://127.0.0.1:'+server.address().port+'/');
  await tab.waitForFunction(()=>typeof cargaColeccion!=='undefined'&&cargaColeccion!=='loading'&&CFG.token==='fixture-A');
  const stale=await tab.evaluate(()=>CFG);
  await page.evaluate(()=>guardarCfg(true));
  await tab.waitForFunction(()=>!CFG.token&&readOnly&&cargaColeccion==='auth_required');
  await tab.evaluate(async cfg=>{CFG=cfg;await guardarCfg();},stale);
  assert.equal(await tab.evaluate(async()=>((await idbGet(K_CFG))||{}).token),'');
  assert.equal(await tab.evaluate(()=>JSON.parse(localStorage.getItem(LS_CFG)).token),'');
  await tab.reload();await tab.waitForFunction(()=>cargaColeccion==='auth_required');
  assert.equal(await tab.evaluate(()=>CFG.discogs),'');
  console.log('F15 W1 real tabs: disconnect, stale save, reload cannot resurrect fixture token');
  // Actual native transactions from two independent tabs preserve both checkpoints.
  await Promise.all([page.evaluate(()=>crearPuntoRecuperacion('Fixture A')),tab.evaluate(()=>crearPuntoRecuperacion('Fixture B'))]);
  const history=await tab.evaluate(()=>leerHistorialRecuperacion());
  assert(history.some(c=>c.motivo==='Fixture A')&&history.some(c=>c.motivo==='Fixture B'));
  assert(history.every(c=>/^[a-f0-9]{64}$/.test(c.hash)));
  await tab.evaluate(async()=>{const h=await idbGet(K_HISTORIAL); h[0].discos[0].titulo='Tampered';await idbSet(K_HISTORIAL,h);});
  const verified=await tab.evaluate(()=>leerHistorialRecuperacion());
  assert(!verified.some(c=>c.discos[0].titulo==='Tampered'));
  await tab.evaluate(()=>abrirHistorialRecuperacion());
  await tab.getByRole('dialog',{name:'Historial de recuperación'}).waitFor();
  await tab.getByRole('button',{name:'Cerrar',exact:true}).last().click();
  // Encrypted export/import UI never writes credentials until the normal save step.
  const fixtureCfg={owner:'fixture',repo:'collection',branch:'main',path:'datos.json',token:'fixture-import-only',discogs:'fixture-discogs-only'};
  const enc=await tab.evaluate(cfg=>cifrarCopiaCredenciales(cfg,'fixture strong password'),fixtureCfg);
  const oldCfg=await tab.evaluate(()=>CFG);
  await tab.evaluate(()=>pantallaCopiaCredenciales());
  await tab.locator('#f15Pass').fill('fixture strong password');
  await tab.locator('#f15CredFile').setInputFiles({name:'fixture.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(enc))});
  await tab.locator('#f15ImportCred').click();
  await tab.locator('#sToken').waitFor();
  assert.equal(await tab.locator('#sToken').inputValue(),fixtureCfg.token);
  assert.deepEqual(await tab.evaluate(()=>CFG),oldCfg);
  assert.equal(await tab.evaluate(async()=>((await idbGet(K_CFG))||{}).token),'');
  console.log('F15 history concurrent transactions, corruption filtered, native encrypted review UI without persistence OK');
  // Recovery is allowed only after a validated connection, and never overwrites another disc.
  await tab.evaluate(async()=>{
    CFG={owner:'fixture',repo:'collection',branch:'main',path:'datos.json',token:'fixture-restore'};
    remotoValidado=destinoConfig(CFG)+'|'+CFG.token;
    readOnly=false;programarPush=()=>{};window.confirm=()=>true;
    DB={version:4,actualizado:nowISO(),discos:[normDisc({id:'keep',artista:'Fixture',titulo:'Keep',notas:'personal'})],borrados:[{id:'gone',fecha:'2026-12-01T00:00:00Z'}]};
    aceptarColeccion(DB,'remote');indexarFirmas();await guardarLocal();
    window.__restoreFixture={version:4,discos:[{id:'gone',artista:'Fixture',titulo:'Recovered',notas:'old notes'}],borrados:[],motivo:'Fixture',creado:nowISO(),checkpointVersion:1};
    __restoreFixture.hash=await hashCheckpoint(__restoreFixture);
  });
  assert.equal(await tab.evaluate(()=>restaurarDiscoCheckpoint(__restoreFixture,'gone')),true);
  assert.deepEqual(await tab.evaluate(()=>DB.discos.map(d=>[d.id,d.titulo,d.notas])),[['keep','Keep','personal'],['gone','Recovered','old notes']]);
  assert.equal(await tab.evaluate(()=>DB.borrados.some(b=>b.id==='gone')),false);
  assert.equal(await tab.evaluate(async()=>{try{await restaurarDiscoCheckpoint(__restoreFixture,'gone');return false;}catch{return true;}}),true);
  // A second tab changes persisted state after the first tab captured its CAS baseline.
  const baseline=await tab.evaluate(()=>huellaEstadoLocal(DB));
  await page.evaluate(async()=>{const doc=await idbGet(K_DATOS);doc.discos[0].titulo='Other tab';await idbSetMany([[K_DATOS,doc],['lastKnownGood',doc]]);});
  assert.equal(await tab.evaluate(async h=>{try{await guardarLocalProtegido(h,DB);return false;}catch{return true;}},baseline),true);
  assert.equal(await tab.evaluate(async()=>(await idbGet(K_DATOS)).discos[0].titulo),'Other tab');
  // Undo requires the post-operation state in memory and on disk to be unchanged.
  await tab.evaluate(async()=>{
    const doc=await idbGet(K_DATOS);registrarBaseCache(doc);DB={version:4,actualizado:doc.actualizado,discos:doc.discos,borrados:doc.borrados};
    aceptarColeccion(DB,'remote');indexarFirmas();
    guardarDeshacer([DB.discos[0]],'Fixture undo');DB.discos[0].titulo='Changed';persist(true);await pilaDeshacer.guardado;
    await deshacer();
  });
  assert.equal(await tab.evaluate(()=>DB.discos.find(d=>d.id==='keep').titulo),'Other tab');
  await tab.evaluate(async()=>{guardarDeshacer([DB.discos.find(d=>d.id==='keep')],'Fixture stale undo');DB.discos.find(d=>d.id==='keep').titulo='Changed again';persist(true);await pilaDeshacer.guardado;});
  await page.evaluate(async()=>{const doc=await idbGet(K_DATOS);doc.discos.find(d=>d.id==='keep').titulo='Later remote tab';await idbSetMany([[K_DATOS,doc],['lastKnownGood',doc]]);});
  await tab.evaluate(()=>deshacer());
  assert.equal(await tab.evaluate(async()=>(await idbGet(K_DATOS)).discos.find(d=>d.id==='keep').titulo),'Later remote tab');
  console.log('F15 protected individual recovery, duplicate refusal, native CAS and stale undo preserve other-tab writes OK');
  // Wipe must refuse a stale local tab; a successful explicit wipe has a verified backup.
  assert.equal(await tab.evaluate(()=>vaciarColeccionProtegido(true)),false);
  assert.equal(await tab.evaluate(async()=>(await idbGet(K_DATOS)).discos.find(d=>d.id==='keep').titulo),'Later remote tab');
  await tab.evaluate(async()=>{
    const doc=await idbGet(K_DATOS);registrarBaseCache(doc);DB={version:4,actualizado:doc.actualizado,discos:doc.discos,borrados:doc.borrados};
    aceptarColeccion(DB,'remote');indexarFirmas();await guardarLocal();
  });
  const expectedWipe=await tab.evaluate(()=>DB.discos.map(d=>d.id).sort());
  assert.equal(await tab.evaluate(()=>vaciarColeccionProtegido()),false);
  assert.deepEqual(await tab.evaluate(()=>DB.discos.map(d=>d.id).sort()),expectedWipe);
  assert.equal(await tab.evaluate(()=>vaciarColeccionProtegido(true)),true);
  assert.equal(await tab.evaluate(()=>DB.discos.length),0);
  assert.equal(await tab.evaluate(async()=>(await idbGet('lastKnownGood')).discos.length),0);
  assert.deepEqual(await tab.evaluate(async()=>(await leerPuntoRecuperacion()).discos.map(d=>d.id).sort()),expectedWipe);
  assert.equal(await tab.evaluate(()=>cargaColeccion),'empty_confirmed');
  await tab.evaluate(()=>deshacer());
  assert.deepEqual(await tab.evaluate(()=>DB.discos.map(d=>d.id).sort()),expectedWipe);
  // Restore a verified checkpoint of one record and keep tombstones.
  await tab.evaluate(async()=>{
    const c={version:4,discos:[DB.discos[0]],borrados:[],motivo:'Fixture partial replacement',creado:nowISO(),checkpointVersion:1};
    c.hash=await hashCheckpoint(c);await guardarCheckpointAtomico('recuperacion',c);
  });
  const keepId=await tab.evaluate(()=>DB.discos[0].id);
  assert.equal(await tab.evaluate(()=>restaurarCheckpoint()),true);
  assert.deepEqual(await tab.evaluate(()=>DB.discos.map(d=>d.id)),[keepId]);
  assert(await tab.evaluate(()=>DB.borrados.length>0));
  // Existing 400 tombstone retention makes larger destructive replacements unsafe.
  assert.equal(await tab.evaluate(()=>{try{construirRestauracionCompleta({discos:[],borrados:[]},{discos:Array.from({length:401},(_,i)=>({id:'s'+i})),borrados:[]},nowISO());return false;}catch{return true;}}),true);
  console.log('F15 confirmed wipe, verified recovery, undo, stale wipe refusal and tombstone capacity OK');
  // Ordinary edits in a stale tab never overwrite the winner or send a PUT.
  await page.reload();await page.waitForFunction(()=>cargaColeccion==='auth_required');
  await tab.reload();await tab.waitForFunction(()=>cargaColeccion==='auth_required');
  for(const p of [page,tab])await p.evaluate(()=>{
    CFG={owner:'fixture',repo:'collection',branch:'main',path:'datos.json',token:'fixture-cas'};
    remotoValidado=destinoConfig(CFG)+'|'+CFG.token;
    aceptarColeccion(DB,'remote');readOnly=false;indexarFirmas();window.__puts=0;
    window.fetch=async(u,o)=>{if(o?.method==='PUT')window.__puts++;throw Error('unexpected network');};
  });
  await page.evaluate(async()=>{DB.discos[0].titulo='Winner';persist(true);await colaGuardadoLocal;clearTimeout(saveTimer);saveTimer=null;});
  assert.equal(await page.evaluate(async()=>(await idbGet(K_DATOS)).discos[0].titulo),'Winner');
  assert.equal(await page.evaluate(async()=>{
    const before=JSON.stringify(await idbGet(K_DATOS));persist(true);await colaGuardadoLocal;
    return before===JSON.stringify(await idbGet(K_DATOS)) && saveTimer===null;
  }),true,'no-op persist must not create another write or PUT timer');
  await page.evaluate(()=>abrirRendimientoLocal());
  await page.getByRole('dialog',{name:'Rendimiento local'}).waitFor();
  assert.equal(await page.getByRole('dialog',{name:'Rendimiento local'}).getByText('Guardado local').count(),1);
  await page.keyboard.press('Escape');
  await tab.evaluate(async()=>{DB.discos[0].titulo='Stale draft';persist(true);await colaGuardadoLocal;await push();await pull(true);});
  assert.equal(await tab.evaluate(()=>conflictoLocalActivo&&readOnly&&remotoValidado===''&&saveTimer===null),true);
  assert.equal(await tab.evaluate(()=>window.__puts),0);
  assert.equal(await tab.evaluate(async()=>(await idbGet(K_DATOS)).discos[0].titulo),'Winner');
  assert.equal(await tab.evaluate(()=>leerBorradorConflicto().discos[0].titulo),'Stale draft');
  await tab.reload();await tab.waitForFunction(()=>cargaColeccion==='auth_required');
  assert.equal(await tab.evaluate(()=>DB.discos[0].titulo),'Winner');
  assert.equal(await tab.evaluate(()=>leerBorradorConflicto().discos[0].titulo),'Stale draft');
  assert.equal(await tab.evaluate(()=>typeof exportarBorradorConflicto),'function');
  console.log('F15 ordinary stale edit: atomic refusal, zero PUT, winner and session draft survive reload');
  await context.close();
}finally{await browser.close();server.close();}
