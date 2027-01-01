import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { foods } from '../src/features/uttarPradesh/upData.js';
import { cricketers, politicians, destinations } from '../src/features/uttarPradesh/upHighlights.js';
import { governmentHistory, historySources } from '../src/features/uttarPradesh/upHistory.js';

const read = path => JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
const districts=read('../src/features/uttarPradesh/upDistricts.json');
const panchayats=Object.fromEntries(Object.keys(districts).map(district=>[district,read('../public/data/up-panchayats/'+district+'.json')]));

test('UP has all 75 districts, all 403 unique Assembly seats and official LGD panchayats',()=>{
  assert.equal(Object.keys(districts).length,75);
  assert.deepEqual(Object.keys(districts),Object.keys(panchayats));
  const seats=Object.values(districts).flatMap(d=>d.mlas).sort((a,b)=>a[0]-b[0]);
  assert.deepEqual(seats.map(r=>r[0]),Array.from({length:403},(_,i)=>i+1));
  assert.equal(seats.find(r=>r[0]===273)[2],'Chandrabhanu Paswan');
  assert.equal(seats.find(r=>r[0]===292)[2],'Rakesh Kumar Yadav');
  assert.equal(seats.find(r=>r[0]===354)[2],'Vacant');
  assert.equal(seats.find(r=>r[0]===122)[2],'Vacant');
  assert.equal(seats.find(r=>r[0]===403)[2],'Vacant');
  assert.deepEqual(seats.filter(r=>r[2]==='Vacant').map(r=>r[0]),[69,93,122,126,348,354,358,403]);
  assert.equal(seats.find(r=>r[0]===136)[2],'Arvind Kumar Singh');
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
  assert.equal(codes.length,57694);
  assert.equal(new Set(codes).size,codes.length);
});
test('UP cuisine, people and destinations are distinct, sourced and photographed',()=>{
  for(const [items,min] of [[foods,20],[cricketers,16],[politicians,24],[destinations,23]]){
    assert.ok(items.length>=min);
    assert.equal(new Set(items.map(e=>e.name)).size,items.length);
    for(const e of items)assert.ok(e.image.startsWith('https://')&&e.imageSource&&e.credit&&e.source);
  }
  assert.equal(foods.filter(f=>f.name.includes('Malaiyo')).length,1);
  assert.ok(foods.some(f=>f.name.includes('Petha')&&f.place==='Agra'));
  assert.ok(foods.some(f=>f.name.includes('Peda')&&f.place.includes('Mathura')));
  assert.ok(foods.some(f=>f.name.includes('Laddu')&&f.place==='Kanpur'));
  for(const p of politicians)assert.ok(p.party);
});
test('UP government chronology covers 1937–present and ten President’s Rule periods',()=>{
  assert.equal(governmentHistory[0].start,'1937-04-03');
  assert.equal(governmentHistory.at(-1).name,'Yogi Adityanath');
  assert.equal(governmentHistory.at(-1).start,'2022-03-25');
  assert.equal(governmentHistory.at(-1).end,null);
  assert.equal(governmentHistory.filter(x=>x.end===null).length,1);
  assert.equal(governmentHistory.filter(x=>x.name==='President’s Rule').length,10);
  for(let i=0;i<governmentHistory.length;i++){
    const t=governmentHistory[i];
    assert.ok(t.party&&t.government&&historySources[t.source]);
    assert.ok(i===0||governmentHistory[i-1].start<=t.start);
    assert.ok(!t.end||t.end>=t.start);
  }
});
