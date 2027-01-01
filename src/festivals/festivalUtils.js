import { festivalRegions, festivalStates } from './regionalFestivalData.js';
export { festivalRegions, festivalStates };
export const monthNames=['January','February','March','April','May','June','July','August','September','October','November','December'];
export const normalizeText=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
export const indiaToday=(now=new Date())=>{
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now).map(p=>[p.type,p.value]));
 return parts.year+'-'+parts.month+'-'+parts.day;
};
export const isoDate=(year,month,day)=>year+'-'+String(month+1).padStart(2,'0')+'-'+String(day).padStart(2,'0');
export const formatDate=(date,options={day:'numeric',month:'short',year:'numeric'})=>date?new Intl.DateTimeFormat('en-IN',{...options,timeZone:'Asia/Kolkata'}).format(new Date(date+'T12:00:00+05:30')):'Date not announced';
export const occurrencesFor=(f,year)=>(f.dates||[]).filter(d=>Number(d.year)===Number(year));
export const occurrenceOn=(f,date)=>(f.dates||[]).find(d=>d.startDate<=date&&d.endDate>=date);
export const occurrenceLabel=(d)=>!d?'Date not announced':d.startDate===d.endDate?formatDate(d.startDate):formatDate(d.startDate,{day:'numeric',month:'short'})+' – '+formatDate(d.endDate);
export const localRegions=f=>[...new Set([...(f.states||[]),...(f.relatedStates||[])].filter(s=>festivalStates.includes(s)))];
export const isNational=f=>(f.states||[]).includes('Pan India');
export const matchesState=(f,state,includeNational=true)=>!state||localRegions(f).includes(state)||(includeNational&&isNational(f));
export const activeInYear=(f,year)=>!f.activeYears?.length||f.activeYears.includes(Number(year));
export const monthOverlap=(date,year,month)=>date.startDate<=isoDate(year,month,new Date(year,month+1,0).getDate())&&date.endDate>=isoDate(year,month,1);
export function filterFestivals(records,filters={}){
 const {year,month,state,region,category,type,scale,tag,search,favoriteIds,includeNational=true,datedOnly=false}=filters;
 const query=normalizeText(search),saved=favoriteIds?new Set(favoriteIds):null;
 return records.filter(f=>{
  if(year&&!activeInYear(f,year))return false;
  if(!matchesState(f,state,includeNational))return false;
  if(region&&!(f.regions||[]).includes(region)&&!localRegions(f).some(s=>festivalRegions[s]===region)&&!(includeNational&&isNational(f)))return false;
  if(category&&f.category!==category||type&&f.traditionType!==type||scale&&f.scale!==scale||tag&&!(f.tags||[]).includes(tag)||saved&&!saved.has(f.id))return false;
  const dates=year?occurrencesFor(f,year):f.dates||[];
  if(datedOnly&&!dates.length)return false;
  if(month!=null&&month!==''&&year&&!dates.some(d=>monthOverlap(d,year,Number(month)))&&(dates.length||datedOnly||!f.seasonMonths?.includes(Number(month)+1)))return false;
  return !query||query.split(' ').every(term=>normalizeText([f.name,f.id,f.category,f.traditionType,f.description,...(f.states||[]),...(f.relatedStates||[]),...(f.tags||[]),...(f.bestPlaces||[]),...(f.traditionalFoods||[])].join(' ')).includes(term));
 });
}
export function yearEntries(records,year){
 return records.filter(f=>activeInYear(f,year)).flatMap(f=>{
  const dates=occurrencesFor(f,year);
  return dates.length?dates.map(occurrence=>({festival:f,occurrence})): [{festival:f,occurrence:null}];
 });
}
export function sortEntries(entries,sort='date'){
 return [...entries].sort((a,b)=>{
  if(sort==='name')return a.festival.name.localeCompare(b.festival.name);
  return (a.occurrence?.startDate||('9999-'+String(a.festival.seasonMonths?.[0]||99).padStart(2,'0'))).localeCompare(b.occurrence?.startDate||('9999-'+String(b.festival.seasonMonths?.[0]||99).padStart(2,'0')))||a.festival.name.localeCompare(b.festival.name);
 });
}
export function entryStatus(occurrence,today){
 if(!occurrence)return 'Date not announced';
 if(occurrence.endDate<today)return 'Past';
 if(occurrence.startDate<=today)return 'Happening now';
 return 'Upcoming';
}
export function getUpcoming(records,date,limit=5,filters={}){
 return filterFestivals(records,{...filters,year:undefined,month:undefined,datedOnly:false}).flatMap(f=>(f.dates||[]).filter(d=>d.endDate>=date&&activeInYear(f,d.year)).map(occurrence=>({festival:f,occurrence}))).sort((a,b)=>a.occurrence.startDate.localeCompare(b.occurrence.startDate)).slice(0,limit);
}
const nameAliases={'deepavali':'diwali','eid ul fitr':'eid al fitr','id ul fitr':'eid al fitr','eid ul adha':'eid al adha bakrid','id ul zuha':'eid al adha bakrid','ram navmi':'ram navami','dussehra':'vijayadashami','guru nanak birthday':'guru nanak gurpurab','guru nanak jayanti':'guru nanak gurpurab','krishna janmashtami':'krishna janmashtami','buddha purnima':'buddha purnima'};
export function mergeFestivalCatalog(local,managed=[],live=[]){
 const map=new Map(local.map(f=>[f.id,f]));
 const nameMap=new Map(local.map(f=>[normalizeText(f.name),f.id]));
 for(const record of managed){
  const id=record.slug||record.id; if(!id||!record.name)continue;
  const existing=map.get(id)||map.get(nameMap.get(normalizeText(record.name)));
  if(existing){
   // Bundled entries have verified dates, expanded fields and photo credits; retain those.
   map.set(existing.id,{...record,...existing,aliases:[...(existing.aliases||[]),record.name]});
  } else map.set(id,{...record,id,slug:id,dates:record.dates||[],images:record.images||[],sources:record.sources||[],seasonMonths:record.seasonMonths||[],shortDescription:record.shortDescription||record.summary||record.description||'Calendar entry',relatedStates:record.relatedStates||[]});
 }
 const known=new Set([...map.values()].flatMap(f=>[normalizeText(f.name),normalizeText(f.id)]));
 for(const f of live){const n=normalizeText(f.name);if(!known.has(n)&&!known.has(nameAliases[n])&&!map.has(f.id)){map.set(f.id,f);known.add(n);}}
 return [...map.values()];
}
