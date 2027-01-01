import React, { useEffect, useMemo, useRef, useState } from 'react';
import indiaMap from '@svg-maps/india';
import { ArrowRight, BookOpen, CalendarDays, Check, Compass, GraduationCap, Landmark, MapPin, PartyPopper, Plane, Sprout, Users } from 'lucide-react';
import { mapRegionChoices } from '../../components/HeritageRegionMap.jsx';
import { REGIONS, REGION, dailyIndia, formatMetric, indiaDate, layerColor, layers, mapRegionId, regionInfo } from './dashboardData.js';
import { progressCounts, toggleExplored, useExplored } from './exploredProgress.js';
import './indiaDashboard.css';
const icons={culture:Landmark,population:Users,literacy:GraduationCap,tourism:Plane,agriculture:Sprout,festivals:PartyPopper};
const dateLabel=date=>new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Kolkata'}).format(new Date(date+'T12:00:00+05:30'));
const shortDate=date=>new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'long',timeZone:'Asia/Kolkata'}).format(new Date('2028-'+date+'T12:00:00+05:30'));
const number=v=>v==null?'Not reported':v.toLocaleString('en-IN');

function DailyPanel({onFestivals}){
  const [date,setDate]=useState(()=>indiaDate());
  useEffect(()=>{
    const refresh=()=>setDate(indiaDate());
    const timer=setInterval(refresh,30000);
    document.addEventListener('visibilitychange',refresh);
    return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',refresh);};
  },[]);
  const {historical,nextHistory,todayFestivals,nextFestivals}=useMemo(()=>dailyIndia(date),[date]);
  return <article className="dashboardCard dashboardToday">
    <div className="dashboardCardTitle"><CalendarDays size={22}/><div><h3>Today's India</h3><p>{dateLabel(date)} · India time</p></div></div>
    <div className="dashboardDailyGrid">
      <div className="dashboardDailyItem">
        <span className="dashboardKicker"><BookOpen size={15}/> On this day</span>
        {historical.length?historical.map(item=><div key={item.title}><h4>{item.title}{item.year&&<span> · {item.year}</span>}</h4><p>{item.description}</p><a href={item.source} target="_blank" rel="noreferrer">Read source ↗</a></div>):<><p>No verified anniversary in our collection today.</p><h4>{shortDate(nextHistory.date)} · Next in our collection</h4><p>{nextHistory.title}</p><a href={nextHistory.source} target="_blank" rel="noreferrer">Read source ↗</a></>}
      </div>
      <div className="dashboardDailyItem">
        <span className="dashboardKicker"><PartyPopper size={15}/> Festival calendar</span>
        {todayFestivals.length?<>{todayFestivals.map(({festival})=><div key={festival.id}><h4>{festival.name}</h4><p>{festival.shortDescription}</p></div>)}</>:<><p>No festival is listed for today in the calendar.</p>{nextFestivals.length>0&&<><h4>Next · {dateLabel(nextFestivals[0].startDate)}</h4><p>{nextFestivals.map(({festival})=>festival.name).join(' · ')}</p></>}</>}
        <button type="button" className="dashboardTextButton" onClick={onFestivals}>Explore festival calendar <ArrowRight size={14}/></button>
      </div>
    </div>
  </article>;
}

function ProgressPanel({explored,onSelect}){
  const counts=progressCounts(explored);
  const [expanded,setExpanded]=useState(false);
  return <article className="dashboardCard dashboardProgress">
    <div className="dashboardCardTitle"><Compass size={22}/><div><h3>Your India journey</h3><p>Discover at your own pace</p></div></div>
    <div className="dashboardProgressBody">
      <div className="dashboardProgressRing" style={{'--progress':counts.total/36*100+'%'}} aria-label={counts.total+' of 36 regions explored'}><div><strong>{Math.round(counts.total/36*100)}%</strong><small>explored</small></div></div>
      <div className="dashboardProgressStats">
        <div><span>States</span><b>{counts.states}/28</b><progress max="28" value={counts.states} aria-label="States explored"/></div>
        <div><span>Union territories</span><b>{counts.uts}/8</b><progress max="8" value={counts.uts} aria-label="Union territories explored"/></div>
      </div>
    </div>
    <p className="dashboardMuted">Opening a cultural profile records it automatically. You can also mark a region yourself. Saved on this browser.</p>
    <button className="dashboardTextButton" type="button" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>{expanded?'Hide':'View'} explored regions <ArrowRight size={14}/></button>
    {expanded&&<div className="dashboardChips">{explored.length?REGIONS.filter(r=>explored.includes(r.id)).map(r=><button type="button" key={r.id} onClick={()=>onSelect(r.id)}><Check size={13}/>{r.name}</button>):<span className="dashboardMuted">No regions explored yet.</span>}</div>}
  </article>
}

export default function IndiaDashboard({states,politics,onAskExplore,onOpenState,onPolitics,onPassport,onTravel,onFestivals,passportRegionId}){
  const [layerId,setLayerId]=useState('culture');
  const [selected,setSelected]=useState('pb');
  const [tooltip,setTooltip]=useState(null);
  const mapRef=useRef(null);
  const explored=useExplored();
  const layer=layers[layerId];
  const info=regionInfo(selected,states,politics);
  const isExplored=explored.includes(selected);
  const select=id=>{if(REGION[id]){setSelected(id);setTooltip(null);}};
  function show(event,id,center=false){
    const bounds=mapRef.current?.getBoundingClientRect();
    if(!bounds)return;
    const target=event.currentTarget.getBoundingClientRect();
    const x=(center?target.left+target.width/2:event.clientX)-bounds.left;
    const y=(center?target.top+target.height/2:event.clientY)-bounds.top;
    const width=Math.min(250,bounds.width-20);
    setSelected(id);
    setTooltip({id,left:Math.max(10,Math.min(x+15,bounds.width-width-10)),top:Math.max(10,Math.min(y+12,bounds.height-195))});
  }
  function activate(event,location){
    select(mapRegionId(location.id));
    onAskExplore(mapRegionChoices(location),event.currentTarget);
  }
  const tip=tooltip&&regionInfo(tooltip.id,states,politics);
  const ranked=layer.get?REGIONS.map(r=>({...r,value:layer.get(r.id)})).filter(r=>r.value!=null).sort((a,b)=>b.value-a.value).slice(0,5):[];
  return <section id="map" className="section mapSection indiaDashboard">
    <div className="sectionHead"><div><div className="eyebrow dark">INTERACTIVE INDIA MAP</div><h2>Explore India, one region at a time</h2><p>Discover culture, compare state-wise data and track your journey across the country.</p></div></div>
    <div className="dashboardLayers" role="group" aria-label="Map layers">
      {Object.entries(layers).map(([id,item])=>{const Icon=icons[id];return <button type="button" key={id} className={id===layerId?'selected':''} aria-pressed={id===layerId} onClick={()=>{setLayerId(id);setTooltip(null);}}><Icon size={18}/>{item.label}</button>})}
    </div>
    <div className="dashboardMapLayout">
      <article className="dashboardCard dashboardMapCard">
        <header className="dashboardMapHeader"><div><h3>{layer.label} map</h3><p>{layer.subtitle}</p></div><label className="dashboardRegionSelect"><span>Find a region</span><select value={selected} onChange={e=>select(e.target.value)}>{REGIONS.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label></header>
        <div ref={mapRef} className="dashboardMapStage" onMouseLeave={()=>setTooltip(null)}>
          <svg viewBox={indiaMap.viewBox} role="group" aria-label={layer.label+' map of India'} className="dashboardMapSvg">
            <defs><pattern id="dashboard-missing" patternUnits="userSpaceOnUse" width="7" height="7"><rect width="7" height="7" fill="#8795a0"/><path d="M0 7L7 0" stroke="#c6ced4" strokeWidth="2"/></pattern></defs>
            {indiaMap.locations.map((location,index)=>{
              const id=mapRegionId(location.id), region=REGION[id];
              if(!region)return null;
              const combined=location.id==='jk';
              const active=id===selected||(combined&&selected==='la');
              const fill=combined&&layer.get?'url(#dashboard-missing)':layerColor(layerId,id,index)||'url(#dashboard-missing)';
              return <path key={location.id} d={location.path} className={'dashboardBoundary'+(active?' active':'')} style={{fill}} tabIndex={0} role="button" aria-label={'Explore '+(combined?'Jammu and Kashmir / Ladakh':region.name)} onMouseEnter={e=>show(e,id)} onMouseMove={e=>show(e,id)} onMouseLeave={()=>setTooltip(null)} onFocus={e=>show(e,id,true)} onBlur={()=>setTooltip(null)} onClick={e=>activate(e,location)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();activate(e,location);}}}/>;
            })}
          </svg>
          {tip&&<div className="dashboardMapTooltip" style={{left:tooltip.left,top:tooltip.top}} role="status"><strong>{tip.name}{tooltip.id==='jk'&&' · shared outline'}</strong><span>Population · {number(tip.population)} (2011)</span><span>Capital · {tip.capital}</span><span>Languages · {tip.languages}</span><span>Food · {tip.food}</span></div>}
        </div>
        {layer.ranges&&<div className="dashboardLegend" aria-label="Map colour legend">{layer.ranges.map((range,index)=><span key={range}><i style={{background:layer.colors[index]}}/>{range}</span>)}<span><i className="dashboardHatch"/>No data / shared outline</span></div>}
        <div className="dashboardMapNotes"><p>Hover or focus to preview · Click or tap to explore. The existing map shares the J&amp;K/Ladakh outline; use the region selector for their individual figures.</p>{layer.note&&<p>{layer.note}</p>}{layer.source&&<a href={layer.source[1]} target="_blank" rel="noreferrer">Source: {layer.source[0]} ↗</a>}{layer.extraSource&&<a href={layer.extraSource[1]} target="_blank" rel="noreferrer">{layer.extraSource[0]} ↗</a>}</div>
      </article>
      <aside className="dashboardCard dashboardFocus">
        <div className="dashboardKicker"><MapPin size={16}/> REGION FOCUS <span>{info.kind==='UT'?'Union territory':'State'}</span></div>
        <h3>{info.name}</h3>
        {info.profile?.tradition&&<p className="dashboardIntro">{info.profile.tradition}</p>}
        {layer.get&&<div className="dashboardMetric"><span>{layer.subtitle}</span><strong>{formatMetric(layerId,selected)}</strong></div>}
        <div className="dashboardFacts">
          <div><span>Population · 2011</span><b>{number(info.population)}</b></div>
          <div><span>Capital</span><b>{info.capital}</b></div>
          <div><span>Languages</span><b>{info.languages}</b></div>
          <div><span>Famous food</span><b>{info.food}</b></div>
          {info.profile&&[['Region',info.profile.region],['Dress',info.profile.dress],['Festival',info.profile.festival],['Dance',info.profile.dance]].map(([label,value])=>value&&<div key={label}><span>{label}</span><b>{value}</b></div>)}
        </div>
        {layerId==='festivals'&&<div className="dashboardChips">{info.festivals.length?info.festivals.map(f=><span key={f.id}>{f.name}</span>):<span className="dashboardMuted">No festivals catalogued for this region yet.</span>}</div>}
        {info.political&&<div className="dashboardPolitics"><span>Politics</span><b>Chief Minister: {info.political.chiefMinister}</b><button className="dashboardTextButton" type="button" onClick={()=>onPolitics(info.political)}>Open politics details <ArrowRight size={14}/></button></div>}
        <div className="dashboardActions">
          <button className="dashboardPrimary" type="button" onClick={()=>info.profile?onOpenState(info.profile):onTravel(info.name)}>{info.profile?'Open full details':'Explore travel guide'} <ArrowRight size={16}/></button>
          <button className={'dashboardSecondary'+(isExplored?' done':'')} type="button" aria-pressed={isExplored} onClick={()=>toggleExplored(selected)}>{isExplored?<Check size={16}/>:<Compass size={16}/>} {isExplored?'Explored · Undo':'Mark as explored'}</button>
          {(passportRegionId(info.profile?.name || info.name) || selected)&&<button className="dashboardTextButton" type="button" onClick={()=>onPassport(passportRegionId(info.profile?.name || info.name) || selected)}>Mark as visited · Premium <ArrowRight size={14}/></button>}
        </div>
      </aside>
    </div>
    {ranked.length>0&&<article className="dashboardCard dashboardRanking"><h3>Top regions · {layer.label}</h3><div>{ranked.map((r,i)=><button key={r.id} type="button" onClick={()=>select(r.id)} className={selected===r.id?'selected':''}><span>{i+1}. {r.name}</span><b>{formatMetric(layerId,r.id)}</b></button>)}</div></article>}
    <div className="dashboardLowerGrid"><ProgressPanel explored={explored} onSelect={select}/><DailyPanel onFestivals={onFestivals}/></div>
  </section>;
}
