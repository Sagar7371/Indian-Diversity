import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { foods } from '../src/features/uttarakhand/ukData.js';
import { cricketers, politicians, destinations } from '../src/features/uttarakhand/ukHighlights.js';
import { governmentHistory, historySources } from '../src/features/uttarakhand/ukHistory.js';
const read = path => JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
const districts = read('../src/features/uttarakhand/ukDistricts.json');
test('Uttarakhand directory contains all 13 districts, 70 seats, 7817 uniquely coded LGD gram panchayats',()=>{
  assert.equal(Object.keys(districts).length,13);
  const seats=Object.values(districts).flatMap(d=>d.mlas).sort((a,b)=>a[0]-b[0]);
  assert.deepEqual(seats.map(r=>r[0]),Array.from({length:70},(_,i)=>i+1));
  assert.equal(seats.find(r=>r[0]===55)[2],'Pushkar Singh Dhami');
  assert.equal(seats.find(r=>r[0]===7)[2],'Asha Nautiyal');
  assert.equal(seats.find(r=>r[0]===4)[2],'Lakhpat Singh Butola');
  const codes=[]; let blocks=0;
  for(const [name,district] of Object.entries(districts)){
    const dir=read('../public/data/uk-panchayats/'+name+'.json');
    assert.deepEqual(Object.keys(dir),Object.keys(district.blocks));
    assert.equal(Object.values(dir).flat().length,district.count);
    for(const [block,rows] of Object.entries(dir)){
      if(block!=='Block not recorded in LGD')blocks++;
      assert.equal(rows.length,district.blocks[block]);
      for(const [code,name] of rows){assert.ok(code&&name);codes.push(code);}
    }
  }
  assert.equal(blocks,95);
  assert.equal(codes.length,7817);assert.equal(new Set(codes).size,codes.length);
  assert.equal(districts['Pauri Garhwal'].blocks['Block not recorded in LGD'],1);
});
test('Uttarakhand food, people and travel profiles are distinct, sourced and include their locality',()=>{
  for(const [entries,min] of [[foods,18],[cricketers,12],[politicians,26],[destinations,28]]){
    assert.ok(entries.length>=min);assert.equal(new Set(entries.map(x=>x.name)).size,entries.length);
    for(const entry of entries){assert.ok(entry.image?.startsWith('https://'),entry.name);assert.ok(entry.source&&entry.imageSource&&entry.credit&&entry.place||entry.source&&entry.imageSource&&entry.credit&&entry.district,entry.name);}
  }
  assert.equal(foods.find(f=>f.name==='Bal Mithai').place,'Almora · Kumaon');
  assert.equal(cricketers.find(e=>e.name==='Rishabh Pant').place,'Haridwar / Roorkee');
  assert.ok(politicians.every(e=>e.party));
  assert.ok(destinations.some(e=>e.name==='Kedarnath Temple'&&e.district==='Rudraprayag'));
});
test('government timeline starts at state formation and includes both 2016 President’s Rule intervals',()=>{
  assert.equal(governmentHistory[0].start,'2000-11-09');assert.equal(governmentHistory.length,16);
  assert.equal(governmentHistory.filter(x=>x.name==='President’s Rule').length,2);
  assert.equal(governmentHistory.at(-1).name,'Pushkar Singh Dhami');assert.equal(governmentHistory.at(-1).start,'2022-03-23');
  assert.equal(governmentHistory.at(-1).end,null);assert.equal(governmentHistory.filter(x=>!x.end).length,1);
  for(let i=0;i<governmentHistory.length;i++){const x=governmentHistory[i];assert.ok(x.party&&x.government&&historySources[x.source]);assert.ok(!x.end||x.start<=x.end);assert.ok(!i||governmentHistory[i-1].start<=x.start);}
});
