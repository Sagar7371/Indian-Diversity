import { useSyncExternalStore } from 'react';
import { REGION, REGIONS, regionIdForName } from './dashboardData.js';

export const EXPLORED_KEY='indian-diversity.explored-regions.v1';
export function normalizeExplored(value){
  return Array.isArray(value)?[...new Set(value.filter(id=>Object.hasOwn(REGION,id)))]:[];
}
function read(){
  try{return normalizeExplored(JSON.parse(localStorage.getItem(EXPLORED_KEY)));}catch{return [];}
}
let snapshot=read();
const listeners=new Set();
function notify(){listeners.forEach(fn=>fn());}
function write(value){
  snapshot=normalizeExplored(value);
  try{localStorage.setItem(EXPLORED_KEY,JSON.stringify(snapshot));}catch{}
  notify();
}
function onStorage(e){if(e.key===EXPLORED_KEY||e.key===null){snapshot=read();notify();}}
function subscribe(fn){
  if(!listeners.size&&typeof window!=='undefined'){window.addEventListener('storage',onStorage);snapshot=read();}
  listeners.add(fn);
  return ()=>{listeners.delete(fn);if(!listeners.size&&typeof window!=='undefined')window.removeEventListener('storage',onStorage);};
}
const getSnapshot=()=>snapshot;
export const useExplored=()=>useSyncExternalStore(subscribe,getSnapshot,getSnapshot);
export function markExplored(id){
  if(!Object.hasOwn(REGION,id))return;
  // Merge persisted IDs so opening another tab does not overwrite earlier progress.
  const next=normalizeExplored([...read(),...snapshot,id]);
  if(next.length!==snapshot.length||next.some((v,i)=>v!==snapshot[i]))write(next);
}
export function recordProfileExplored(name){markExplored(regionIdForName(name));}
export function toggleExplored(id){
  const current=normalizeExplored([...read(),...snapshot]);
  if(current.includes(id))write(current.filter(x=>x!==id));else markExplored(id);
}
export const progressCounts=ids=>{
  const set=new Set(normalizeExplored(ids));
  return {states:REGIONS.filter(r=>r.kind==='State'&&set.has(r.id)).length,uts:REGIONS.filter(r=>r.kind==='UT'&&set.has(r.id)).length,total:set.size};
};
