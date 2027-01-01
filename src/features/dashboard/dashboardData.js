import { REGIONS, REGION } from '../explorers/regions.js';
import { POPULATION_BY_ID, CENSUS_SOURCES } from '../explorers/populationData.js';
import { agStats } from '../explorers/agricultureData.js';
import { RBI_SOURCES } from '../explorers/rbiAgriculture.js';
import { festivalRecords } from '../../festivals/festivalData.js';

export { REGIONS, REGION };
const normalize = (value) => String(value || '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z]/g, '');
const regionNames = new Map(REGIONS.map(region => [normalize(region.name), region.id]));
for (const [name, id] of Object.entries({ 'Orissa':'or','Uttaranchal':'ut','Pondicherry':'py','Dadra and Nagar Haveli':'dh','Daman and Diu':'dh','New Delhi':'dl','Andaman and Nicobar':'an' })) regionNames.set(normalize(name), id);
export const regionIdForName = name => regionNames.get(normalize(name));
export const mapRegionId = id => id === 'dn' || id === 'dd' ? 'dh' : id;
export const population = id => POPULATION_BY_ID[id]?.total ?? null;

// 2011 Census; AP/Telangana values use the post-division state statistical abstract.
export const literacy = {
  an:86.63,ap:67.35,ar:65.39,as:72.19,br:61.80,ch:86.05,ct:70.28,dl:86.21,ga:88.70,gj:78.03,hr:75.55,hp:82.80,jh:66.41,ka:75.37,kl:94,ld:91.85,mp:69.32,mh:82.34,mn:76.94,ml:74.43,mz:91.33,nl:79.60,or:72.87,py:85.85,pb:75.84,rj:66.11,sk:81.42,tn:80.09,tg:66.54,tr:87.22,up:67.68,ut:78.82,wb:76.26
};
// 2024 domestic tourist visits (not unique travellers), Ministry of Tourism 2026, table 4.1.2.
export const tourism = {
  an:710397,ap:287334995,ar:869912,as:7608169,br:65463304,ch:998605,ct:31487900,dh:1358901,dl:46257000,ga:9941286,gj:184014075,hr:1892251,hp:18041929,jk:23012707,jh:54040789,ka:304563569,kl:22246989,la:336682,ld:67430,mp:133176410,mh:189371541,mn:29102,ml:1585535,mz:421888,nl:125516,or:10998819,py:2119792,pb:27745183,rj:230084198,sk:1540421,tn:306842014,tg:88239675,tr:600651,up:646807146,ut:60849060,wb:184475527
};
const festivals = Object.fromEntries(REGIONS.map(({id}) => [id, festivalRecords.filter(f => [...(f.states || []), ...(f.relatedStates || [])].some(name => regionIdForName(name) === id))]));
export const festivalList = id => festivals[id] || [];
const tourismSource = 'https://www.tourism.gov.in/static/uploads/2026/09/a1ff37713ad3922f69778dca13aa65ab.pdf#page=94';
export const layers = {
  culture: {label:'Culture', subtitle:'Discover cultures across 28 states and 8 union territories', colors:['#c78d44','#65a7a6','#9b8cc1','#d48473','#b0b96c']},
  population: {label:'Population', subtitle:'Population · Census 2011', get:population, thresholds:[1e6,1e7,3e7,7e7], ranges:['Under 10 lakh','10 lakh–1 cr','1–3 cr','3–7 cr','7 cr+'], colors:['#e5e5fc','#b8baf2','#8784dc','#6156bd','#41318f'], source:CENSUS_SOURCES[0], format:v=>v.toLocaleString('en-IN')},
  literacy: {label:'Literacy', subtitle:'Literacy rate, age 7+ · Census 2011', get:id=>literacy[id] ?? null, thresholds:[65,75,80,90], ranges:['Under 65%','65–75%','75–80%','80–90%','90%+'], colors:['#f3e6bd','#d4ddb0','#99cfa5','#58ae9a','#187b79'], source:['RBI, Table 6','https://rbi.org.in/Scripts/PublicationsView.aspx?id=22794'], extraSource:['Telangana statistical abstract','https://des.telangana.gov.in/publications/Telangana_at_Glance_2017.pdf#page=73'], note:'Separate rates for the reorganised Jammu & Kashmir, Ladakh and merged Dadra & Nagar Haveli and Daman & Diu are not in this series.', format:v=>v.toFixed(2)+'%'},
  tourism: {label:'Tourism', subtitle:'Domestic tourist visits · 2024', get:id=>tourism[id] ?? null, thresholds:[1e6,1e7,5e7,15e7], ranges:['Under 10 lakh','10 lakh–1 cr','1–5 cr','5–15 cr','15 cr+'], colors:['#ffedbb','#f6ce85','#e9a250','#d77342','#9b3d35'], source:['Ministry of Tourism, 2026 report, Table 4.1.2',tourismSource], format:v=>v.toLocaleString('en-IN')+' visits'},
  agriculture: {label:'Agriculture', subtitle:'Foodgrain production · 2024–25', get:id=>agStats(id,'2024-25').production, thresholds:[1,5,15,30], ranges:['Under 1 Mt','1–5 Mt','5–15 Mt','15–30 Mt','30 Mt+'], colors:['#e9efbb','#bfd68a','#87b765','#518e50','#285b3c'], source:RBI_SOURCES[0], note:'Foodgrain production only; Mt = million tonnes.', format:v=>v.toLocaleString('en-IN',{maximumFractionDigits:3})+' Mt'},
  festivals: {label:'Festivals', subtitle:'Festivals listed in our catalogue', get:id=>festivalList(id).length, thresholds:[1,2,4,6], ranges:['None listed','1','2–3','4–5','6+'], colors:['#f4e6f2','#e7b6df','#cd84c0','#a85b9e','#733b79'], note:'Catalogue coverage, not a count of all festivals celebrated in each region.', format:v=>v+' listed'}
};
export function layerColor(layerId,id,index=0){
  const layer=layers[layerId];
  if(!layer.get) return layer.colors[index%layer.colors.length];
  const value=layer.get(id);
  if(value==null || !Number.isFinite(value)) return null;
  return layer.colors[layer.thresholds.filter(t=>value>=t).length];
}
export const formatMetric=(layerId,id)=>{
  const layer=layers[layerId],value=layer.get?.(id);
  return value==null || !Number.isFinite(value) ? 'Not reported' : layer.format(value);
};
const utCulture={
  an:['Sri Vijaya Puram','Hindi, Bengali, Tamil, Telugu','Fish curry, coconut dishes'],
  ch:['Chandigarh','Hindi, Punjabi','Chole bhature, Punjabi thali'],
  dh:['Daman','Gujarati, Hindi, Marathi, Varli','Seafood, Gujarati thali'],
  dl:['New Delhi','Hindi, Punjabi, Urdu','Chole bhature, chaat'],
  jk:['Srinagar (summer), Jammu (winter)','Kashmiri, Dogri, Urdu','Rogan josh, kalari'],
  la:['Leh','Ladakhi, Balti, Purgi','Thukpa, skyu'],
  ld:['Kavaratti','Malayalam, Mahl','Tuna curry, coconut rice'],
  py:['Puducherry','Tamil, Telugu, Malayalam','Creole curries, dosa']
};
export function regionInfo(id,states=[],politics=[]){
  const region=REGION[id];
  if(!region) return null;
  const profile=states.find(s=>regionIdForName(s.name)===id);
  const political=politics.find(s=>regionIdForName(s.name)===id);
  const fallback=utCulture[id];
  const capital= id==='ut'?'Dehradun (winter), Gairsain (summer)':id==='hp'?'Shimla (summer), Dharamshala (winter)':fallback?.[0]||political?.capital||({as:'Dispur',hr:'Chandigarh',pb:'Chandigarh'}[id])||region.city;
  return {...region,profile,political,capital,languages:profile?.languages||fallback?.[1]||'Not listed',food:profile?.food||fallback?.[2]||'Not listed',population:population(id),festivals:festivalList(id)};
}
const scienceDays='https://www.indiascienceandtechnology.gov.in/important-st-days';
const republic='https://www.india.gov.in/explore-india/facts-of-india/republic-day';
export const anniversaries=[
  ['01-02','1954','India introduces civilian honours','The original Padma Vibhushan regulations were notified on 2 January 1954.','https://padmaawards.gov.in/Document/pdf/PDFS/StatutesRules.pdf'],
  ['01-12','1863','National Youth Day','The birth anniversary of Swami Vivekananda is observed as National Youth Day.',scienceDays],
  ['01-26','1950','Republic Day','India’s Constitution came into force and the country became a republic.',republic],
  ['02-28','1928','National Science Day','The day commemorates C. V. Raman’s discovery of the Raman effect.',scienceDays],
  ['03-08',null,'International Women’s Day','A day to recognise women’s achievements and equality.',scienceDays],
  ['04-22',null,'Earth Day','A worldwide observance promoting environmental care.',scienceDays],
  ['05-22',null,'International Day for Biological Diversity','A day to reflect on India’s remarkable biodiversity.',scienceDays],
  ['06-05',null,'World Environment Day','An opportunity to learn about protecting India’s diverse ecosystems.',scienceDays],
  ['07-30',null,'International Day of Friendship','A global observance celebrating friendship across cultures.',scienceDays],
  ['08-15','1947','Independence Day','India achieved independence from British rule.',republic],
  ['09-05','1888','Teachers’ Day','India honours teachers on the birth anniversary of Dr. S. Radhakrishnan.',scienceDays],
  ['09-15','1861','Engineers’ Day','India honours Sir M. Visvesvaraya on his birth anniversary.',scienceDays],
  ['09-27',null,'World Tourism Day','A day to celebrate responsible exploration and cultural exchange.',scienceDays],
  ['10-02','1869','Gandhi Jayanti','The birth anniversary of Mahatma Gandhi.','https://gandhi.gov.in/'],
  ['11-14','1889','Children’s Day','India observes Children’s Day on Jawaharlal Nehru’s birth anniversary.',scienceDays],
  ['11-26','1949','Constitution Day','The Constituent Assembly adopted the Constitution of India.','https://www.pib.gov.in/PressReleseDetailm.aspx?PRID=2342098&lang=1&reg=1'],
  ['12-22','1887','National Mathematics Day','The birth anniversary of mathematician Srinivasa Ramanujan.','https://www.indiascienceandtechnology.gov.in/']
].map(([date,year,title,description,source])=>({date,year,title,description,source}));
export function indiaDate(now=new Date()){
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now).map(p=>[p.type,p.value]));
  return parts.year+'-'+parts.month+'-'+parts.day;
}
export function dailyIndia(date){
  const mmdd=date.slice(5);
  const historical=anniversaries.filter(x=>x.date===mmdd);
  const nextHistory=anniversaries.find(x=>x.date>mmdd)||anniversaries[0];
  const occurrences=festivalRecords.flatMap(festival=>(festival.dates||[]).filter(d=>d.startDate&&d.endDate).map(d=>({...d,festival})));
  const todayFestivals=occurrences.filter(d=>d.startDate<=date&&d.endDate>=date);
  const nextFestivals=occurrences.filter(d=>d.startDate>date).sort((a,b)=>a.startDate.localeCompare(b.startDate));
  return {historical,nextHistory,todayFestivals,nextFestivals:nextFestivals.filter(d=>d.startDate===nextFestivals[0]?.startDate)};
}
