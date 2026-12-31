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
