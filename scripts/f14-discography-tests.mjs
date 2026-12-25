import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const src=fs.readFileSync('js/core.js','utf8'),mem=new Map();let calls=0;
const c=vm.createContext({console,DB:{discos:[{id:'a',artista:'Band',titulo:'Studio',discogsMasterId:'10',discogsArtistId:'1',lista:'coleccion'},{id:'wish',artista:'Band',titulo:'Live',lista:'deseos',wishScope:'work'}]},plain:s=>String(s||'').toLowerCase(),limpiaNombre:s=>s,hayDiscogs:()=>true,localStorage:{get length(){return mem.size;},key:i=>Array.from(mem.keys())[i],getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)},dgGet:async()=>{calls++;return{releases:[{id:10,type:'master',title:'Studio',format:'Album'},{id:11,type:'master',title:'Live',format:'Album, Live'},{id:12,type:'master',title:'Hits',format:'Compilation'},{id:10,type:'master',title:'Studio',format:'Album'}],pagination:{pages:1}};}});
vm.runInContext(fs.readFileSync('js/edition.js','utf8'),c);vm.runInContext(src.slice(src.indexOf('function claveObra'),src.indexOf('/* ---------- color dominante')),c);
let rows=await c.huecosArtista('Band');assert.equal(rows.length,3);assert.equal(rows[0].tengo,true);assert.equal(rows[1].tengo,false);assert.equal(rows[1].deseo,true);assert.equal(rows[2].tipo,'compilation');assert.equal(rows[0].fuente,'Discogs');assert.equal(rows[0].cobertura,'catalogada');assert.equal(rows[1].deseoConfirmado,false);
c.DB.discos.push({id:'other',artista:'Band',titulo:'Hits',discogsMasterId:'99',lista:'coleccion'});rows=await c.huecosArtista('Band');assert.equal(rows[2].tengo,false);assert.equal(rows[2].posible,true);
c.ignorarObra('Band',rows[0]);rows=await c.huecosArtista('Band');assert.equal(rows[0].ignorado,true);assert.equal(calls,1);
for(const [k,v] of mem)if(k.includes('.discografia.'))mem.set(k,JSON.stringify({...JSON.parse(v),time:Date.now()-2*86400000}));c.dgGet=async()=>{throw Error('offline')};rows=await c.huecosArtista('Band');assert.equal(rows[0].offline,true);assert.equal(rows[0].tengo,true);
// Provider identity is isolated: a MusicBrainz cache never hides a Discogs result.
c.hayDiscogs=()=>false;c.huecosMusicBrainz=async()=>[{id:'mb1',titulo:'MusicBrainz only',tipo:'studio'}];
rows=await c.huecosArtista('Band');assert.equal(rows[0].titulo,'MusicBrainz only');
c.hayDiscogs=()=>true;rows=await c.huecosArtista('Band');assert.equal(rows[0].titulo,'Studio');assert.equal(rows[0].offline,true);
for(const [k,v] of mem)if(k.includes('.discografia.v2.dg.'))mem.set(k,JSON.stringify({...JSON.parse(v),time:Date.now()-31*86400000}));
await assert.rejects(c.huecosArtista('Band'),/offline/);
mem.set('discoteca.ignorados.example','keep');for(let i=0;i<40;i++)c.guardarCacheDiscografia('discoteca.discografia.v2.mb.test'+i,[{titulo:'fixture'}]);
assert(Array.from(mem.keys()).filter(k=>k.startsWith('discoteca.discografia.')).length<=32);assert.equal(mem.get('discoteca.ignorados.example'),'keep');
console.log('W5: Master dedup, studio/live/compilation, wishes not owned, ignored and cached offline OK');
