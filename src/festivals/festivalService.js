import { festivalRecords } from './festivalData.js';
import { filterFestivals, getUpcoming, mergeFestivalCatalog, occurrenceOn, normalizeText, indiaToday } from './festivalUtils.js';

const env=import.meta.env||{};
const apiBase=(env.VITE_API_BASE_URL||env.VITE_FESTIVAL_API_BASE||(env.DEV?'http://localhost:5000':'')).replace(/\/$/,'');
const LIVE_FESTIVAL_API='https://api.dharun.dev/v1/festivals';
const FAVORITES_KEY='indian-diversity-festival-favorites';
const REMINDERS_KEY='indian-diversity-festival-reminders';
const yearCache=new Map();
function read(key,fallback=[]){try{const value=JSON.parse(localStorage.getItem(key));return Array.isArray(value)?value:fallback;}catch{return fallback;}}
function write(key,value){try{localStorage.setItem(key,JSON.stringify(value));}catch{}return value;}
async function jsonFetch(url,timeout=6500){
 const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),timeout);
 try{const response=await fetch(url,{signal:controller.signal,headers:{Accept:'application/json'}});if(!response.ok)throw Error('Calendar service unavailable');return await response.json();}finally{clearTimeout(timer);}
}
function normalizeLive(item,year){
 const date=item.date||item.startDate;if(!/^\d{4}-\d{2}-\d{2}$/.test(date||'')||!item.name)return null;
 const endDate=/^\d{4}-\d{2}-\d{2}$/.test(item.endDate||'')&&item.endDate>=date?item.endDate:date;
 const slug=normalizeText(item.name).replace(/ /g,'-'),kind=String(item.kind||item.religion||'cultural').toLowerCase(),religious=['hindu','islamic','christian','sikh','jain','buddhist'].includes(kind);
 const type=kind==='national'?'Civic':religious?'Religious':'Cultural';
 const states=Array.isArray(item.states)?item.states.filter(s=>typeof s==='string'):['Pan India'];
 return {id:'live-'+slug,slug:'live-'+slug,name:item.name,states,regions:['Pan India'],dates:[{year:Number(date.slice(0,4))||year,startDate:date,endDate}],category:type==='Civic'?'National Festival':religious?'Religious Festival':'Cultural Observance',traditionType:type,scale:'Major',tags:[type==='Civic'?'National':type,'Calendar feed'],description:'Date supplied by the optional external calendar. A detailed cultural profile is not yet available.',shortDescription:'Calendar-feed entry; regional customs and exact dates may vary.',significance:'',history:'',traditions:[],rituals:[],traditionalFoods:[],traditionalClothing:[],dances:[],music:[],bestPlaces:[],relatedStates:[],relatedFestivals:[],images:[],sources:[{title:'India API — festival calendar',url:'https://api.dharun.dev/docs/festivals'}],isLiveCalendarEntry:true,dateNote:'Third-party calendar date; not independently verified.'};
}
async function getLiveYear(year){
 if(yearCache.has(year))return yearCache.get(year);
 const request=jsonFetch(LIVE_FESTIVAL_API+'/'+year).then(body=>{
  if(!Array.isArray(body.data))throw Error('External calendar response was invalid');
  const map=new Map();
  body.data.map(item=>normalizeLive(item,year)).filter(Boolean).forEach(f=>{if(map.has(f.id))map.get(f.id).dates.push(...f.dates);else map.set(f.id,f);});
  return [...map.values()];
 }).catch(error=>{yearCache.delete(year);throw error;});
 yearCache.set(year,request);
 return request;
}
let managedPromise;
async function getManaged(){
 if(!apiBase)return [];
 if(!managedPromise)managedPromise=jsonFetch(apiBase+'/api/festivals').then(data=>Array.isArray(data.festivals)?data.festivals:[]).catch(()=>{managedPromise=null;return [];});
 return managedPromise;
}
export const festivalService={
 async catalog(year,{includeLive=false}={}){
  const managed=await getManaged();
  let live=[];let feedError=false;
  if(includeLive)try{live=await getLiveYear(Number(year));}catch{feedError=true;}
  return {records:mergeFestivalCatalog(festivalRecords,managed,live),feedError};
 },
 async list(filters={}){
  const {records}=await this.catalog(filters.year||Number(indiaToday().slice(0,4)),{includeLive:filters.includeLive});
  return filterFestivals(records,filters);
 },
 async getById(id,year=Number(indiaToday().slice(0,4))){
  const local=festivalRecords.find(f=>f.id===id||f.slug===id);if(local)return local;
  const {records}=await this.catalog(year,{includeLive:String(id).startsWith('live-')});return records.find(f=>f.id===id||f.slug===id)||null;
 },
 async getByDate(date,state=''){
  const {records}=await this.catalog(Number(date.slice(0,4)));return filterFestivals(records,{state}).filter(f=>occurrenceOn(f,date));
 },
 async getUpcoming(date,limit=5,filters={}){
  const {records}=await this.catalog(Number(date.slice(0,4)),{includeLive:filters.includeLive});return getUpcoming(records,date,limit,filters);
 },
 getFavorites(){return [...new Set(read(FAVORITES_KEY).filter(id=>typeof id==='string'))];},
 setFavorite(id,on){const set=new Set(this.getFavorites());if(on)set.add(id);else set.delete(id);return write(FAVORITES_KEY,[...set]);},
 getReminders(){return read(REMINDERS_KEY);},
 setReminder(reminder){
  const entries=this.getReminders().filter(item=>item.festivalId!==reminder.festivalId||item.festivalDate!==reminder.festivalDate);entries.push(reminder);return write(REMINDERS_KEY,entries);
 }
};
