import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const store=new Map(),c=vm.createContext({console,URL,URLSearchParams,localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},navigator:{},document:{addEventListener(){}},window:{addEventListener(){}},setTimeout:()=>0,clearTimeout(){},setInterval:()=>0});
for(const f of ['edition','core','library','transfer','features','metadata','insights','stats','settings','quality'])vm.runInContext(fs.readFileSync('js/'+f+'.js','utf8'),c,{filename:f});
const x={v:'col',pagina:1,y:800,firma:'{}'};
assert.deepEqual(JSON.parse(JSON.stringify(c.validarVistaF18(x))),x);
for(const value of [null,{}, {...x,v:'db'}, {...x,v:'external'}, {...x,pagina:-1},{...x,pagina:1.5},{...x,pagina:1001},{...x,y:-1},{...x,y:Infinity},{...x,firma:'x'.repeat(5001)}])assert.equal(c.validarVistaF18(value),null);
assert(c.retomarF18());store.set('discoteca.retomar.f18','no');assert.equal(c.retomarF18(),false);
store.set('discoteca.vista.f18',JSON.stringify(x));c.borrarVistaF18();assert(!store.has('discoteca.vista.f18'));
const css=fs.readFileSync('styles.css','utf8');for(const v of ['#c5ab83','#19191c','#111113','#f4f2ee','--f18-editorial','.f18-tile-menu','.f18-results'])assert(css.includes(v),v);
console.log('F18 view schema, local opt-out, bounds, private state and Signature palette PASS');

const wishes=[{id:'a',titulo:'La noche',artista:'Ámbar',wishScope:'release',fechaAlta:'2025-01-01',discogsReleaseId:'123'},{id:'b',titulo:'El día',artista:'Norte',wishScope:'work',fechaAlta:'2026-01-01'}];
const filtra=op=>Array.from(c.filtrarDeseosF19(wishes,op),x=>x.id);
assert.deepEqual(filtra({q:'ambar noche',alcance:'todo',orden:'recientes'}),['a']);assert.deepEqual(filtra({q:'123',alcance:'release'}),['a']);assert.deepEqual(filtra({alcance:'work'}),['b']);assert.deepEqual(filtra({orden:'recientes'}),['b','a']);assert.deepEqual(filtra({orden:'antiguos'}),['a','b']);assert.deepEqual(wishes.map(d=>d.id),['a','b']);
console.log('F19 wish filtering, exact release, sorting and immutable fixtures PASS');
