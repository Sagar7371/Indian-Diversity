import React from 'react';
import { ArrowRight, CalendarDays, MapPin } from 'lucide-react';
import { festivalRecords } from './festivalData.js';
import FestivalPhoto from './FestivalPhoto.jsx';
import './festivalHomePreview.css';
const featured=['diwali','holi','onam','pongal','durga-puja','rongali-bihu','chhath-puja','harela','hornbill','rath-yatra','ganesh-chaturthi','eid-ul-fitr'];
export default function FestivalHomePreview({onOpen}){
 return <section id="festivals" className="section festivalSection festivalHomePreview">
  <div className="sectionHead"><div><div className="eyebrow dark">FESTIVALS</div><h2>Celebrations across communities</h2><p>Discover the traditions, food and cultural stories behind India's festivals.</p></div><button type="button" className="festivalHomeCalendarButton" onClick={()=>onOpen()}><CalendarDays size={18}/> Open the Festival Calendar <ArrowRight size={15}/></button></div>
  <div className="festivalHomeRegions"><span>Explore by state</span>{['Bihar','Uttar Pradesh','Uttarakhand','West Bengal','Kerala','Rajasthan','Assam'].map(state=><button type="button" key={state} onClick={()=>onOpen('?state='+encodeURIComponent(state))}>{state}</button>)}<button type="button" onClick={()=>onOpen()}>All 36 regions <ArrowRight size={13}/></button></div>
  <div className="festivalHomeGrid">{featured.map(id=>festivalRecords.find(f=>f.id===id)).filter(Boolean).map(f=><article key={f.id} className="festivalResultCard festivalHomeCard"><button type="button" className="festivalHomePhoto" aria-label={'Explore '+f.name} onClick={()=>onOpen('?festival='+encodeURIComponent(f.id))}><FestivalPhoto festival={f}/></button><div><span><MapPin size={12}/>{f.states.includes('Pan India')?'Across India':f.states[0]}</span><h3>{f.name}</h3><p>{f.seasonLabel}</p><button type="button" onClick={()=>onOpen('?festival='+encodeURIComponent(f.id))}>View details <ArrowRight size={13}/></button></div></article>)}</div>
  <p className="festivalHomeMore"><button type="button" className="festivalHomeCalendarButton" onClick={()=>onOpen()}>Explore all {festivalRecords.length} festival profiles <ArrowRight size={16}/></button></p>
 </section>;
}
