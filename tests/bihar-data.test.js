import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { foods } from '../src/features/bihar/biharData.js';

const read = path => JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
const districts = read('../src/features/bihar/biharDistricts.json');
const panchayats = read('../public/data/bihar-panchayats.json');

test('Bihar directory has every district, unique Assembly seat and unique LGD panchayat',()=>{
  assert.equal(Object.keys(districts).length,38);
  assert.deepEqual(Object.keys(districts),Object.keys(panchayats));
  const seats=Object.values(districts).flatMap(d=>d.mlas.map(mla=>mla[0])).sort((a,b)=>a-b);
  assert.deepEqual(seats,Array.from({length:243},(_,i)=>i+1));
  const codes=[];
  for(const [district,data] of Object.entries(districts)){
    const blocks=panchayats[district];
    assert.deepEqual(Object.keys(data.blocks),Object.keys(blocks));
    assert.equal(data.count,Object.values(blocks).flat().length);
    for(const [block,rows] of Object.entries(blocks)){
      assert.equal(data.blocks[block],rows.length);
      for(const [code,name] of rows){assert.ok(code&&name);codes.push(code);}
    }
  }
  assert.equal(codes.length,8051);
  assert.equal(new Set(codes).size,8051);
});
test('Bihar cuisine uses unique names, sourced images and regional locations',()=>{
  assert.equal(foods.length,new Set(foods.map(food=>food.name)).size);
  assert.equal(foods.filter(food=>food.name==='Litti Chokha').length,1);
  assert.equal(foods.filter(food=>food.name==='Thekua').length,1);
  assert.ok(foods.some(food=>food.name.includes('Khurma')&&food.place.includes('Bhojpur')));
  assert.ok(foods.some(food=>food.name.includes('Litchi')&&food.place.includes('Muzaffarpur')));
  for(const food of foods)assert.ok(food.place&&food.image.startsWith('https://')&&food.imageSource&&food.source);
});

import { cricketers, politicians, destinations, governmentHistory, historySources } from '../src/features/bihar/biharHighlights.js';
test('Bihar photo collections have distinct names, attributed photos, source links and affiliations',()=>{
  for(const [list,min] of [[cricketers,16],[politicians,24],[destinations,23]]){
    assert.ok(list.length>=min);
    assert.equal(new Set(list.map(e=>e.name)).size,list.length);
    for(const entry of list)assert.ok(entry.image.startsWith('https://')&&entry.imageSource&&entry.credit&&entry.source);
  }
  for(const entry of politicians)assert.ok(entry.party);
});
test('Bihar government chronology includes provincial history, eight periods of President rule and current CM',()=>{
  assert.equal(governmentHistory[0].start,'1937-04-01');
  assert.equal(governmentHistory.at(-1).name,'Samrat Choudhary');
  assert.equal(governmentHistory.at(-1).start,'2026-04-15');
  assert.equal(governmentHistory.at(-1).end,null);
  assert.equal(governmentHistory.filter(t=>t.end===null).length,1);
  assert.equal(governmentHistory.filter(t=>t.name==='President’s Rule').length,8);
  for(let i=0;i<governmentHistory.length;i++){
    const t=governmentHistory[i];
    assert.ok(t.party&&t.government&&historySources[t.source]);
    if(i)assert.ok(t.start>=governmentHistory[i-1].start);
    if(t.end)assert.ok(t.end>=t.start);
  }
  assert.ok(governmentHistory.some(t=>t.name==='Nitish Kumar'&&t.party==='Samata Party'));
  assert.ok(governmentHistory.some(t=>t.name==='Lalu Prasad Yadav'&&t.party==='RJD'));
});
