import {REGIONS,REGION,readStorage,writeStorage} from './regions.js';

const CACHE='indian-diversity-weather-v1',TTL=15*60*1000,MAX_STALE=24*60*60*1000;
const climateCache=new Map(),climatePending=new Map();
let cached=null,pending=null;
const current='temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,surface_pressure,wind_speed_10m,wind_direction_10m';
const hourly='visibility,uv_index,precipitation_probability';
const daily='weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,sunrise,sunset,precipitation_sum';

async function getJSON(url,params){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),18000);
 try{const res=await fetch(url+'?'+new URLSearchParams(params),{signal:controller.signal});if(!res.ok)throw new Error('Weather API '+res.status);const data=await res.json();if(data.error)throw new Error(data.reason||'Weather API error');return data;}finally{clearTimeout(timer);}
}
function normalize(payload,region){
 if(!payload?.current||!payload.daily?.time?.length)return null;
 const h=payload.hourly;const currentHour=payload.current.time?.slice(0,13)+':00';const i=h?.time?.indexOf(currentHour)??-1;
 return {id:region.id,current:payload.current,daily:payload.daily,hourly:{visibility:i>=0?h.visibility?.[i]:null,uv_index:i>=0?h.uv_index?.[i]:null,precipitation_probability:i>=0?h.precipitation_probability?.[i]:null},fetched:Date.now(),timezone:payload.timezone||'Asia/Kolkata'};
}
export function weatherSnapshot(){
 const saved=cached||readStorage(CACHE)||{};return Object.fromEntries(Object.entries(saved).filter(([,v])=>v&&Date.now()-v.fetched<MAX_STALE));
}
export async function fetchWeather(force=false){
 if(pending)return pending;
 const old=weatherSnapshot();const needed=REGIONS.filter(r=>force||!old[r.id]||Date.now()-old[r.id].fetched>=TTL);
 if(!needed.length)return {data:old,failed:0};
 const chunks=[];for(let i=0;i<needed.length;i+=12)chunks.push(needed.slice(i,i+12));
 pending=(async()=>{
  const results=await Promise.allSettled(chunks.map(async group=>{
   const json=await getJSON('https://api.open-meteo.com/v1/forecast',{latitude:group.map(r=>r.lat).join(','),longitude:group.map(r=>r.lon).join(','),current,hourly,daily,timezone:'Asia/Kolkata',forecast_days:'7'});
   const payload=Array.isArray(json)?json:[json];return group.map((r,i)=>normalize(payload[i],r)).filter(Boolean);
  }));
  const data={...old};let success=0;for(const result of results)if(result.status==='fulfilled')for(const item of result.value){data[item.id]=item;success++;}
  cached=data;writeStorage(CACHE,data);return {data,failed:needed.length-success};
 })().finally(()=>{pending=null;});return pending;
}
export const WEATHER_REFRESH=TTL;
export const isStale=w=>w&&Date.now()-w.fetched>=TTL;
export function weatherName(code){
 if(code===0)return 'Clear sky';if(code===1||code===2)return 'Partly cloudy';if(code===3)return 'Overcast';
 if([45,48].includes(code))return 'Fog';if([51,53,55,56,57].includes(code))return 'Drizzle';if([61,63,65,66,67,80,81,82].includes(code))return 'Rain';
 if([71,73,75,77,85,86].includes(code))return 'Snow';if([95,96,99].includes(code))return 'Thunderstorm';return 'Unavailable';
}
export const direction=deg=>Number.isFinite(deg)?['N','NE','E','SE','S','SW','W','NW'][Math.round(deg/45)%8]:'—';
const BASE={start_date:'2015-01-01',end_date:'2024-12-31',timezone:'Asia/Kolkata',daily:'temperature_2m_mean,precipitation_sum'};
export const CLIMATE_PERIOD='2015–2024';
function aggregateClimate(d){
 const years={},seasons={Winter:{t:[],rain:[]},Summer:{t:[],rain:[]},Monsoon:{t:[],rain:[]},'Post-monsoon':{t:[],rain:[]}};
 d.time.forEach((date,i)=>{const y=date.slice(0,4),m=Number(date.slice(5,7)),s=m===12||m<=2?'Winter':m<=5?'Summer':m<=9?'Monsoon':'Post-monsoon';const group=years[y]??={t:[],rain:[],days:0};group.days++;const temp=d.temperature_2m_mean?.[i],rain=d.precipitation_sum?.[i];if(Number.isFinite(temp)){group.t.push(temp);seasons[s].t.push(temp);}if(Number.isFinite(rain)){group.rain.push(rain);seasons[s].rain.push(rain);}});
 const mean=arr=>arr.length?arr.reduce((a,b)=>a+b,0)/arr.length:null;
 const summary=Object.entries(years).sort().map(([year,v])=>({year,temp:v.t.length===v.days?mean(v.t):null,rain:v.rain.length===v.days?v.rain.reduce((a,b)=>a+b,0):null}));
 const annualRain=mean(summary.map(x=>x.rain).filter(Number.isFinite));
 return {annual:summary,annualRain,meanTemp:mean(summary.map(x=>x.temp).filter(Number.isFinite)),completeRainYears:summary.filter(x=>x.rain!=null).length,seasons:Object.entries(seasons).map(([name,v])=>({name,temp:mean(v.t),rainPerDay:mean(v.rain)})),fetched:Date.now()};
}
export async function fetchClimate(id){
 if(!REGION[id])throw new Error('Unknown region');
 const key='indian-diversity-climate-v1-'+id;const old=climateCache.get(id)||readStorage(key);if(old&&Date.now()-old.fetched<7*24*60*60*1000)return old;if(climatePending.has(id))return climatePending.get(id);
 const r=REGION[id]; const task=getJSON('https://archive-api.open-meteo.com/v1/archive',{...BASE,latitude:r.lat,longitude:r.lon}).then(json=>{if(!json.daily?.time?.length)throw new Error('Climate data not available');const result=aggregateClimate(json.daily);climateCache.set(id,result);writeStorage(key,result);return result;}).finally(()=>climatePending.delete(id));climatePending.set(id,task);return task;
}
