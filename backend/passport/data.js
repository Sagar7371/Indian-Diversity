// Original travel collection, not an official travel document.
// Regional grouping is a product convention, not an administrative classification.
const r=(id,name,zone,kind,motif,color,mapIds=[id])=>({id,name,zone,kind,motif,color,mapIds});
const S='State', U='Union Territory';
export const regions=[
r('ap','Andhra Pradesh','South',S,'Kuchipudi & temple towers','#a54d31'),
r('ar','Arunachal Pradesh','Northeast',S,'Tawang monastery & mountains','#365b69'),
r('as','Assam','Northeast',S,'One-horned rhinoceros & tea','#4d713b'),
r('br','Bihar','East',S,'Bodhi tree & Madhubani','#9a4a41'),
r('ct','Chhattisgarh','Central',S,'Bastar metal craft & forests','#795b38'),
r('ga','Goa','West',S,'Coast & Old Goa churches','#287b83'),
r('gj','Gujarat','West',S,'Asiatic lion & stepwell','#b87528'),
r('hr','Haryana','North',S,'Wheat fields & rural life','#767c38'),
r('hp','Himachal Pradesh','North',S,'Himalayan peaks & Himachali cap','#3d687e'),
r('jh','Jharkhand','East',S,'Sohrai painting & waterfalls','#965538'),
r('ka','Karnataka','South',S,'Hampi stone chariot','#8a563c'),
r('kl','Kerala','South',S,'Houseboats & coconut palms','#287158'),
r('mp','Madhya Pradesh','Central',S,'Sanchi stupa & tiger country','#987049'),
r('mh','Maharashtra','West',S,'Gateway of India & forts','#ad6945'),
r('mn','Manipur','Northeast',S,'Loktak Lake & circular floating islands','#507f79'),
r('ml','Meghalaya','Northeast',S,'Living root bridges & mist','#36714e'),
r('mz','Mizoram','Northeast',S,'Bamboo & rolling hills','#546d39'),
r('nl','Nagaland','Northeast',S,'Hornbill & woven textile','#9e4b48'),
r('or','Odisha','East',S,'Konark Sun Temple wheel','#a66b32'),
r('pb','Punjab','North',S,'Golden Temple & fields','#a78131'),
r('rj','Rajasthan','North',S,'Desert, camel & fort','#b66d3e'),
r('sk','Sikkim','Northeast',S,'Himalayas & prayer flags','#49799a'),
r('tn','Tamil Nadu','South',S,'Dravidian gopuram','#864b67'),
r('tg','Telangana','South',S,'Charminar & Deccan heritage','#7d526b'),
r('tr','Tripura','Northeast',S,'Neermahal water palace','#587c8a'),
r('up','Uttar Pradesh','North',S,'Taj Mahal & the Yamuna','#647b88'),
r('ut','Uttarakhand','North',S,'Himalayan temples & river','#4e7876'),
r('wb','West Bengal','East',S,'Victoria Memorial & literary heritage','#a04f60'),
r('an','Andaman and Nicobar Islands','South',U,'Turquoise reefs & islands','#237d8a'),
r('ch','Chandigarh','North',U,'Open Hand monument & modernism','#657271'),
r('dh','Dadra and Nagar Haveli and Daman and Diu','West',U,'Coastal fort & woodland','#477c60',['dn','dd']),
r('dl','Delhi','North',U,'Qutb Minar & historic skyline','#ac5944'),
r('jk','Jammu and Kashmir','North',U,'Dal Lake shikara & mountains','#507d8a',['jk']),
r('la','Ladakh','North',U,'High desert & monasteries','#967751',['jk']),
r('ld','Lakshadweep','South',U,'Coral atolls & coconut palms','#338c91'),
r('py','Puducherry','South',U,'French Quarter & flowering bougainvillea','#af6a7f')
];
export const zones=['North','South','East','West','Central','Northeast'];
const p=(id,name,region,source,heritage=false)=>({id,name,region,source,heritage});
const UNESCO='https://whc.unesco.org/en/list/';
export const places=[
p('taj','Taj Mahal','up',UNESCO+'252',true),p('qutb','Qutb Minar','dl',UNESCO+'233',true),p('sanchi','Buddhist Monuments at Sanchi','mp',UNESCO+'524',true),p('rani','Rani-ki-Vav','gj',UNESCO+'922',true),p('hampi','Group of Monuments at Hampi','ka',UNESCO+'241',true),p('konark','Sun Temple, Konark','or',UNESCO+'246',true),p('agra-fort','Agra Fort','up',UNESCO+'251',true),p('red-fort','Red Fort Complex','dl',UNESCO+'231',true),p('ajanta','Ajanta Caves','mh',UNESCO+'242',true),p('ellora','Ellora Caves','mh',UNESCO+'243',true),p('bodh-gaya','Mahabodhi Temple Complex, Bodh Gaya','br',UNESCO+'1056',true),p('darjeeling','Darjeeling Himalayan Railway','wb',UNESCO+'944',true),p('nilgiri','Nilgiri Mountain Railway','tn',UNESCO+'944',true),p('kalka','Kalka–Shimla Railway (Shimla section)','hp',UNESCO+'944',true),p('kaziranga','Kaziranga National Park','as',UNESCO+'337'),p('keoladeo','Keoladeo National Park','rj',UNESCO+'340'),p('sundarbans','Sundarbans National Park','wb',UNESCO+'452'),p('nanda','Nanda Devi and Valley of Flowers National Parks','ut',UNESCO+'335'),p('great-himalayan','Great Himalayan National Park','hp',UNESCO+'1406'),p('khangchendzonga','Khangchendzonga National Park','sk',UNESCO+'1513')
];
export const collections=[
{id:'unesco',title:'UNESCO World Heritage · selected sites',description:'A curated subset of inscribed properties and railway components, not the entire official list.',items:places.map(x=>x.id)},
{id:'forts',title:'Historic forts',description:'Explore two iconic UNESCO-listed fort complexes.',items:['agra-fort','red-fort']},
{id:'temples',title:'Sacred architecture',description:'Selected historic temple and sacred complexes.',items:['hampi','konark','bodh-gaya','sanchi']},
{id:'parks',title:'National parks',description:'Selected protected landscapes with verified World Heritage references.',items:['kaziranga','keoladeo','sundarbans','nanda','great-himalayan','khangchendzonga']},
{id:'himalaya',title:'Himalayan discoveries',description:'Mountain railways and protected landscapes.',items:['darjeeling','kalka','nanda','great-himalayan','khangchendzonga']},
{id:'rail',title:'Scenic mountain railways',description:'Three components of the UNESCO Mountain Railways of India property.',items:['darjeeling','nilgiri','kalka']}
];
export const regionById=Object.fromEntries(regions.map(x=>[x.id,x]));
export const placeById=Object.fromEntries(places.map(x=>[x.id,x]));
export const levels=[{name:'Beginner Traveller',xp:0},{name:'Curious Explorer',xp:300},{name:'Cultural Wanderer',xp:850},{name:'Heritage Explorer',xp:1600},{name:'India Adventurer',xp:2600},{name:'Master Traveller',xp:3800},{name:'Incredible India Champion',xp:4500}];
export const normalizeName=v=>String(v||'').normalize('NFKC').trim().toLocaleLowerCase('en-IN').replace(/\s+/g,' ');
const coastal=['ap','ga','gj','ka','kl','mh','or','tn','wb','an','dh','ld','py'];
const himalayan=['ar','hp','jk','la','sk','ut'];
const count=(set,ids)=>ids.filter(x=>set.has(x)).length;
const badge=(id,title,target,description,measure)=>({id,title,target,description,measure});
const definitions=[
...[[1,'First Footstep'],[5,'Curious Traveller'],[10,'India Explorer'],[15,'Cultural Wanderer'],[20,'Great Indian Traveller'],[30,'Master Explorer'],[36,'Incredible India Champion']].map(([n,title])=>badge('regions-'+n,title,n,'Visit '+n+' distinct '+(n===1?'region':'regions'),s=>s.regions.size)),
badge('all-states','All States Explorer',28,'Visit every state',s=>count(s.regions,regions.filter(x=>x.kind===S).map(x=>x.id))),
badge('all-ut','Union Territory Explorer',8,'Visit every Union Territory',s=>count(s.regions,regions.filter(x=>x.kind===U).map(x=>x.id))),
badge('himalayan','Himalayan Explorer',himalayan.length,'Visit all six passport-defined Himalayan regions',s=>count(s.regions,himalayan)),
badge('northeast','Northeast Explorer',8,'Visit all eight Northeast states',s=>count(s.regions,regions.filter(x=>x.zone==='Northeast').map(x=>x.id))),
badge('south','Southern Explorer',regions.filter(x=>x.zone==='South').length,'Complete the passport South region group',s=>count(s.regions,regions.filter(x=>x.zone==='South').map(x=>x.id))),
badge('heritage','Heritage Hunter',10,'Record ten distinct curated heritage sites',s=>s.heritage.size),
badge('coastal','Coastal Explorer',coastal.length,'Visit all 13 passport-defined coastal regions',s=>count(s.regions,coastal)),
...collections.map(c=>badge('collection-'+c.id,c.title+' complete',c.items.length,'Collect every stamp in this themed set',s=>count(s.places,c.items)))
];
export function derivePassport(visits,wishlist=[]){
 const stamps={},s={regions:new Set(),cities:new Set(),places:new Set(),destinations:new Set(),heritage:new Set()},unlocked={},xpEvents=[];
 const ordered=[...visits].sort((a,b)=>new Date(a.createdAt||a.date).getTime()-new Date(b.createdAt||b.date).getTime()||String(a._id||'').localeCompare(String(b._id||'')));
 for(const v of ordered){
  if(!regionById[v.region])continue;
  const at=v.createdAt||v.date, d=v.date;
  if(!stamps[v.region])stamps[v.region]={count:0,first:d,latest:d,collectedAt:at};
  const stamp=stamps[v.region];stamp.count++;if(d<stamp.first)stamp.first=d;if(d>stamp.latest)stamp.latest=d;
  if(!s.regions.has(v.region)){s.regions.add(v.region);xpEvents.push({label:regionById[v.region].name+' stamp',xp:100,at});}
  for(const city of v.cities||[]){const key=v.region+':'+normalizeName(city);if(!s.cities.has(key)){s.cities.add(key);xpEvents.push({label:city+' city',xp:20,at});}}
  for(const name of v.destinations||[])s.destinations.add(v.region+':'+normalizeName(name));
  for(const id of v.placeIds||[]){const p=placeById[id];if(!p||p.region!==v.region)continue;s.places.add(id);s.destinations.add(v.region+':'+normalizeName(p.name));if(p.heritage&&!s.heritage.has(id)){s.heritage.add(id);xpEvents.push({label:p.name+' heritage',xp:25,at});}}
  for(const b of definitions)if(!unlocked[b.id]&&b.measure(s)>=b.target){unlocked[b.id]=at;xpEvents.push({label:b.title,xp:50,at});}
 }
 const achievements=definitions.map(({measure,...b})=>({...b,progress:Math.min(b.target,measure(s)),unlocked:Boolean(unlocked[b.id]),unlockedAt:unlocked[b.id]||null}));
 const xp=xpEvents.reduce((sum,e)=>sum+e.xp,0);let idx=levels.findLastIndex(l=>xp>=l.xp);if(idx<0)idx=0;
 const visited=s.regions.size;
 return {stamps,achievements,xp,xpEvents:xpEvents.reverse().slice(0,15),level:{number:idx+1,...levels[idx],next:levels[idx+1]||null},stats:{visited,states:count(s.regions,regions.filter(x=>x.kind===S).map(x=>x.id)),uts:count(s.regions,regions.filter(x=>x.kind===U).map(x=>x.id)),percentage:Math.round(visited/36*1000)/10,trips:visits.length,cities:s.cities.size,destinations:s.destinations.size,wishlist:wishlist.length,remaining:36-visited,latest:xpEvents.find(x=>x.xp===100)?.label||null,zoneProgress:zones.map(zone=>({zone,visited:count(s.regions,regions.filter(x=>x.zone===zone).map(x=>x.id)),total:regions.filter(x=>x.zone===zone).length}))},collections:collections.map(c=>({...c,collected:c.items.filter(id=>s.places.has(id))}))};
}
