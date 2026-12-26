import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const c=vm.createContext({console,URL,URLSearchParams,localStorage:{getItem:()=>null},navigator:{},document:{addEventListener(){}},window:{addEventListener(){}},setTimeout:()=>0,clearTimeout(){},setInterval:()=>0});
for(const f of ['edition','core','library','transfer','features','metadata','insights','stats','settings','quality'])vm.runInContext(fs.readFileSync('js/'+f+'.js','utf8'),c,{filename:f});
const fixture=[
 {lista:'coleccion',formato:'Vinilo',valoracion:4,escuchas:0},
 {lista:'coleccion',formato:'CD',valoracion:3,escuchasFechas:['2024-01-01']},
 {lista:'coleccion',formato:'CD',valoracion:5,escuchas:2},
 {lista:'deseos',formato:'Vinilo',valoracion:5,escuchas:0}
];
assert.deepEqual(JSON.parse(JSON.stringify(c.resumenNavF17(fixture))),{all:3,wish:1,Vinilo:1,CD:2,fav:2,noesc:1});
assert.deepEqual(JSON.parse(JSON.stringify(c.resumenNavF17([]))),{all:0,wish:0,Vinilo:0,CD:0,fav:0,noesc:0});
assert.equal(c.compactaNavF17(),false);c.localStorage.getItem=()=> 'compacta';assert.equal(c.compactaNavF17(),true);
c.localStorage.getItem=()=> 'invalid';assert.equal(c.compactaNavF17(),false);
console.log('F17 counts exclude wishes; favorites and listens use canonical criteria; preference validated PASS');
