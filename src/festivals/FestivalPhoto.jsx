import React,{useEffect,useState} from 'react';
import {ImageOff,ExternalLink} from 'lucide-react';
export default function FestivalPhoto({festival,className='',credit=false}){
 const photo=festival.images?.[0];const [attempt,setAttempt]=useState(0);
 useEffect(()=>setAttempt(0),[festival.id,photo?.url]);
 const alt=photo?.alt||festival.name;
 const fallback=photo?.sourceUrl?.includes('commons.wikimedia.org/wiki/File')?photo.sourceUrl.replace(/\/wiki\/File(?:%3A|:)/i,'/wiki/Special:FilePath/')+'?width=640':null;
 const src=attempt===0?photo?.url:attempt===1?fallback:null;
 return <div className={'festivalPhoto '+className}>
  {src?<img src={src} alt={alt} loading="lazy" decoding="async" onError={()=>setAttempt(a=>a+1)}/>:<div className="festivalPhotoFallback" role="img" aria-label={'Photo not available for '+festival.name}><ImageOff size={20}/><small>{photo?'Photo temporarily unavailable':'Photo not available'}</small></div>}
  {credit&&photo?.sourceUrl&&<div className="festivalPhotoCredit">{photo.caption&&<span>{photo.caption} · </span>}Photo: {photo.author||'Wikimedia Commons'} · <a href={photo.licenseUrl||photo.sourceUrl} target="_blank" rel="noreferrer">{photo.license||'Licence'}</a> · <a href={photo.sourceUrl} target="_blank" rel="noreferrer">Original <ExternalLink size={11}/></a></div>}
 </div>
}
