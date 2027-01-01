import {test} from 'node:test';
import assert from 'node:assert/strict';
import {shouldRedirectHomeOnReload} from '../src/utils/refreshNavigation.js';
import {festivalRecords} from '../src/festivals/festivalData.js';
import {festivalStates,filterFestivals,yearEntries,occurrenceOn,indiaToday,mergeFestivalCatalog,getUpcoming} from '../src/festivals/festivalUtils.js';
import {festivalService} from '../src/festivals/festivalService.js';
test('74 curated festival profiles cover each of the 36 regions with photos and source attribution',()=>{
 assert.equal(festivalStates.length,36);
 assert.equal(festivalRecords.length,74);
 assert.equal(new Set(festivalRecords.map(f=>f.id)).size,festivalRecords.length);
 for(const state of festivalStates)assert.ok(filterFestivals(festivalRecords,{state,includeNational:false}).some(f=>f.states.includes(state)),state);
 for(const f of festivalRecords){
  assert.ok(f.description&&f.significance&&f.history&&f.traditionalFoods.length&&f.bestPlaces.length,f.id);
  assert.ok(f.images[0]?.url.includes('upload.wikimedia.org'),f.id);
  assert.ok(f.images[0].sourceUrl&&f.images[0].author&&f.images[0].license,f.id);
  assert.ok(f.sources.length,f.id);
 }
});
test('state, region, search, category, favorite and date filters combine correctly',()=>{
 const regional=filterFestivals(festivalRecords,{year:2027,state:'Bihar',includeNational:false,search:'thekua'});
 assert.ok(regional.some(f=>f.id==='chhath-puja'));
 assert.ok(regional.some(f=>f.id==='chhath-chaiti'));
 assert.equal(filterFestivals(festivalRecords,{year:2027,state:'Bihar',includeNational:false,category:'Religious Festival',favoriteIds:['chhath-puja']}).length,1);
 assert.ok(filterFestivals(festivalRecords,{state:'Nagaland',includeNational:true}).some(f=>f.id==='republic-day'));
 assert.ok(!filterFestivals(festivalRecords,{state:'Nagaland',includeNational:false}).some(f=>f.id==='republic-day'));
});
test('season-only events remain discoverable but never become fabricated calendar dates',()=>{
 const region=filterFestivals(festivalRecords,{year:2027,state:'Nagaland',includeNational:false,month:11});
 assert.ok(region.some(f=>f.id==='hornbill'));
 assert.equal(yearEntries(region,2027).find(e=>e.festival.id==='hornbill').occurrence,null);
 assert.equal(occurrenceOn(region.find(f=>f.id==='hornbill'),'2027-12-01'),undefined);
 assert.ok(!filterFestivals(region,{year:2027,datedOnly:true}).some(f=>f.id==='hornbill'));
 assert.ok(!filterFestivals(festivalRecords,{year:2027,state:'Telangana',includeNational:false}).some(f=>f.id==='sammakka-saralamma'));
});
test('official dates and India timezone are applied',()=>{
 assert.equal(indiaToday(new Date('2027-01-01T20:00:00Z')),'2027-01-02');
 assert.ok(occurrenceOn(festivalRecords.find(f=>f.id==='holi'),'2027-03-23'));
 assert.ok(occurrenceOn(festivalRecords.find(f=>f.id==='chhath-puja'),'2027-11-04'));
 assert.ok(occurrenceOn(festivalRecords.find(f=>f.id==='chhath-puja'),'2026-11-16'));
 assert.ok(!occurrenceOn(festivalRecords.find(f=>f.id==='chhath-puja'),'2026-11-17'));
 assert.ok(getUpcoming(festivalRecords,'2027-01-02').every(e=>e.occurrence.endDate>='2027-01-02'));
});
test('optional feed does not overwrite richer curated profiles; saved preferences work',()=>{
 const merged=mergeFestivalCatalog(festivalRecords,[{id:'holi',slug:'holi',name:'Holi',dates:[],images:[]}],[{id:'live-deepavali',name:'Deepavali'}]);
 assert.equal(merged.length,74);assert.ok(merged.find(f=>f.id==='holi').images.length);
 const memory=new Map();globalThis.localStorage={getItem:key=>memory.get(key)||null,setItem:(key,val)=>memory.set(key,val)};
 assert.deepEqual(festivalService.getFavorites(),[]);
 assert.deepEqual(festivalService.setFavorite('holi',true),['holi']);
 assert.deepEqual(festivalService.setFavorite('holi',true),['holi']);
 assert.deepEqual(festivalService.setFavorite('holi',false),[]);
 festivalService.setReminder({festivalId:'holi',festivalDate:'2027-03-23'});assert.equal(festivalService.getReminders().length,1);
});

test("festival links survive refresh without changing other page refresh behavior",()=>{assert.equal(shouldRedirectHomeOnReload("reload","/festivals"),false);assert.equal(shouldRedirectHomeOnReload("reload","/travel-guide"),true);});
