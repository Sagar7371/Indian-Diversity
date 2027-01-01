import {test} from 'node:test';
import assert from 'node:assert/strict';
import {REGIONS,regionIdForName,regionInfo,layers,layerColor,formatMetric,indiaDate,dailyIndia,mapRegionId} from '../src/features/dashboard/dashboardData.js';
import {normalizeExplored,progressCounts,markExplored,toggleExplored,recordProfileExplored,EXPLORED_KEY} from '../src/features/dashboard/exploredProgress.js';
import {states} from '../src/stateData.js';

test('all 28 states and eight UTs have selectable region data and correctly named profiles',()=>{
 assert.equal(REGIONS.length,36);
 assert.equal(REGIONS.filter(r=>r.kind==='State').length,28);
 assert.equal(REGIONS.filter(r=>r.kind==='UT').length,8);
 for(const r of REGIONS){
   assert.equal(regionIdForName(r.name),r.id);
   const info=regionInfo(r.id,states);
   assert.ok(info.population>0);
   assert.ok(info.capital);
   assert.ok(info.languages);
   assert.ok(info.food);
   if(r.kind==='State')assert.ok(info.profile,r.id);
 }
 assert.equal(regionInfo('as',states).capital,'Dispur');
 assert.equal(regionInfo('pb',states).capital,'Chandigarh');
 assert.equal(regionInfo('hr',states).capital,'Chandigarh');
 assert.equal(mapRegionId('dd'),'dh');
 assert.equal(mapRegionId('dn'),'dh');
 assert.equal(regionIdForName('Jammu and Kashmir'),'jk');
});
test('five data layers provide distinct colours, units and missing-data handling',()=>{
 for(const [id,layer] of Object.entries(layers)){
   if(!layer.get)continue;
   for(const r of REGIONS.filter(r=>r.kind==='State')){
     assert.equal(typeof layer.get(r.id),'number',id+' '+r.id);
     assert.ok(layerColor(id,r.id));
     assert.notEqual(formatMetric(id,r.id),'Not reported');
   }
 }
 assert.equal(layers.literacy.get('br'),61.8);
 assert.equal(layers.tourism.get('up'),646807146);
 assert.equal(layerColor('literacy','la'),null);
 assert.equal(formatMetric('literacy','la'),'Not reported');
 assert.equal(layers.population.get('up'),199812341);
});
test('Today panel uses IST date and only displays actual dated occurrences',()=>{
 assert.equal(indiaDate(new Date('2027-01-01T20:00:00Z')),'2027-01-02');
 const today=dailyIndia('2027-01-02');
 assert.equal(today.historical[0].year,'1954');
 assert.equal(today.todayFestivals.length,0);
 assert.ok(today.nextFestivals.every(x=>x.startDate>'2027-01-02'));
 assert.ok(dailyIndia('2027-01-15').todayFestivals.some(x=>x.festival.id==='pongal'));
 assert.equal(dailyIndia('2027-08-15').historical[0].year,'1947');
 assert.equal(dailyIndia('2027-03-01').historical.length,0);
});
test('exploration progress is deduplicated, durable and distinct from visits',()=>{
 const store=new Map();
 globalThis.localStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)};
 assert.deepEqual(normalizeExplored(['br','br','bogus','la']),['br','la']);
 recordProfileExplored('Bihar');
 recordProfileExplored('Bihar');
 markExplored('la');
 assert.deepEqual(JSON.parse(store.get(EXPLORED_KEY)),['br','la']);
 assert.deepEqual(progressCounts(['br','la','br']),{states:1,uts:1,total:2});
 toggleExplored('br');
 assert.deepEqual(JSON.parse(store.get(EXPLORED_KEY)),['la']);
});
