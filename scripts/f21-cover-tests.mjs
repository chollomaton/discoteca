import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const store=new Map(),writes=[],ls={getItem:k=>store.get(k)??null,setItem:(k,v)=>{store.set(k,v);writes.push(k)},removeItem:k=>store.delete(k)};
function abrir(storage=ls){
 const c=vm.createContext({console,URL,URLSearchParams,localStorage:storage,navigator:{},document:{addEventListener(){}},window:{addEventListener(){}},setTimeout:()=>0,clearTimeout(){},setInterval:()=>0});
 for(const f of ['edition','core','library','transfer','features','metadata','insights','stats','settings','quality'])vm.runInContext(fs.readFileSync('js/'+f+'.js','utf8'),c,{filename:f});
 return c;
}
const discos=Array.from({length:267},(_,i)=>({id:'f'+i,titulo:'Disco '+i,lista:i>=265?'deseos':'coleccion',portada:'data:image/png;base64,'+Buffer.from(String(i)).toString('base64')}));
const antes=JSON.stringify(discos),ids=(c,ds=discos)=>Array.from(c.elegirPortadasF21(ds),d=>d.id);
let anterior=[],vistas=new Set();
for(let i=0;i<89;i++){
 const c=abrir(),r=ids(c);assert.equal(r.length,3);assert.equal(new Set(r).size,3);
 assert(!r.includes('f265')&&!r.includes('f266'));
 assert(!r.some(id=>anterior.includes(id)),'no repeat across successive openings');
 const n=writes.length;assert.deepEqual(ids(c,discos.slice().reverse()),r,'stable with repaint/reorder');assert.equal(writes.length,n);
 r.forEach(id=>vistas.add(id));anterior=r;
}
assert.equal(vistas.size,265,'cycle visits every eligible cover');
assert.equal(JSON.stringify(discos),antes);assert(writes.every(k=>k==='discoteca.portadas.f21'));
const c=abrir(),r=ids(c);const r2=ids(c,discos.filter(d=>d.id!==r[0]));assert.equal(r2.length,3);assert(!r2.includes(r[0]));assert(r.slice(1).every(id=>r2.includes(id)));
const small=[discos[0],{...discos[1],portada:discos[0].portada},discos[2],{id:'mal',portada:'javascript:alert(1)'},{...discos[265]}];
const a=ids(abrir(),small),b=ids(abrir(),small);assert.equal(a.length,2);assert.equal(b.length,2);assert.notEqual(a[0],b[0]);assert.deepEqual(a.slice().sort(),b.slice().sort());
const n=writes.length;assert.deepEqual(ids(abrir(),[]),[]);assert.equal(writes.length,n);
assert.deepEqual(ids(abrir(),[{id:'solo',portada:'javascript:alert(1)'}]),[]);
store.set('discoteca.portadas.f21','ausente');assert.equal(ids(abrir()).length,3);
const sinAlmacen={getItem(){throw Error('bloqueado')},setItem(){throw Error('bloqueado')}};
const bloqueado=abrir(sinAlmacen),seleccion=ids(bloqueado);assert.equal(seleccion.length,3);assert.deepEqual(ids(bloqueado),seleccion);
console.log('F21: 89 openings/265 unique covers, no consecutive repeats, stable repaints, deletion, duplicate/invalid artwork, wish exclusion, small collections, blocked storage, no mutation PASS');
