import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDownRight, Building2, CalendarDays, ChevronDown, ChevronUp, CloudSun, ExternalLink, Globe, Landmark, MapPin, Mountain, RefreshCw, Search, Trophy, Users, Utensils, Wind } from 'lucide-react';
import { foods } from './biharData.js';
import { cricketers, politicians, destinations, governmentHistory, historySources } from './biharHighlights.js';
import districts from './biharDistricts.json';
import { weatherName } from '../explorers/weatherService.js';
import './biharExplorer.css';

const STATE_STATS = 'https://statedata.bihar.gov.in/';
const ASSEMBLY = 'https://vidhansabha.bihar.gov.in/Knowyourmla.html';
const CEO = 'https://ceoelection.bihar.gov.in/PDF/AssemblyDistrictwise.PDF';
const LGD = 'https://lgdirectory.gov.in/';
const SNAPSHOT = 'https://github.com/in-rolls/lgd/tree/main/data/release';
const DISTRICTS = Object.keys(districts);
const TOTAL_PANCHAYATS = Object.values(districts).reduce((n, d) => n + d.count, 0);
const PAGE_SIZE = 25;
function Source({href, children}) {
  return <a className="biharSource" href={href} target="_blank" rel="noopener noreferrer">{children}<ExternalLink size={12} aria-hidden="true"/></a>;
}
function Heading({kicker, title, children, id}) {
  return <header className="biharHeading"><div className="stateSectionKicker">{kicker}</div><h2 id={id}>{title}</h2>{children && <p>{children}</p>}</header>;
}
const number = value => Number.isFinite(value) ? value.toLocaleString('en-IN') : '—';
const searchText = text => String(text).normalize('NFKC').toLocaleLowerCase().trim();

function PatnaWeather() {
  const [retry, setRetry] = useState(0);
  const [weather, setWeather] = useState(null);
  const [pending, setPending] = useState(true);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    let controller;
    let timeout;
    async function load() {
      setPending(true); setFailed(false);
      controller = new AbortController();
      timeout = setTimeout(() => controller.abort(), 14000);
      try {
        const params = new URLSearchParams({latitude:'25.5941',longitude:'85.1376',current:'temperature_2m,apparent_temperature,weather_code,relative_humidity_2m,wind_speed_10m',timezone:'Asia/Kolkata',forecast_days:'1'});
        const response = await fetch('https://api.open-meteo.com/v1/forecast?' + params, {signal:controller.signal});
        if (!response.ok) throw new Error('Weather unavailable');
        const data = await response.json();
        if (!Number.isFinite(data.current?.temperature_2m)) throw new Error('Missing temperature');
        if (active) {setWeather(data); setFailed(false);}
      } catch {
        if (active) setFailed(true);
      } finally {clearTimeout(timeout); if(active) setPending(false);}
    }
    load();
    const interval = setInterval(load, 15 * 60 * 1000);
    return () => {active = false; controller?.abort(); clearTimeout(timeout); clearInterval(interval);};
  }, [retry]);
  const current = weather?.current;
  return <div className="biharWeather">
    <div className="biharWeatherTitle"><div><span className="biharWeatherLocation"><MapPin size={14}/> Patna · capital</span><h3>Local weather</h3></div><CloudSun size={36} strokeWidth={1.4}/></div>
    <div className="biharWeatherReading" aria-live="polite">
      <strong>{current ? Math.round(current.temperature_2m) + '°C' : '—'}</strong>
      <div><b>{current ? weatherName(current.weather_code) : pending ? 'Checking weather…' : 'Weather unavailable'}</b><small>{current && Number.isFinite(current.apparent_temperature) ? 'Feels like ' + Math.round(current.apparent_temperature) + '°C' : 'Current conditions for Patna'}</small></div>
    </div>
    <div className="biharWeatherMetrics"><span><Mountain size={16}/><b>~53 m</b> above sea level</span><span><Wind size={16}/><b>{Number.isFinite(current?.wind_speed_10m) ? Math.round(current.wind_speed_10m)+' km/h' : '—'}</b> wind</span><span><b>{Number.isFinite(current?.relative_humidity_2m) ? current.relative_humidity_2m+'%' : '—'}</b> humidity</span></div>
    <div className="biharWeatherFooter"><small>{failed ? current ? 'Refresh failed · last available reading' : 'Could not reach weather service' : current?.time ? 'Model update: '+current.time.replace('T',' ')+' IST' : 'Live model forecast'}</small><button type="button" disabled={pending} onClick={()=>setRetry(n=>n+1)} aria-label="Refresh Patna weather"><RefreshCw size={15}/></button></div>
    <Source href="https://open-meteo.com/">Open-Meteo · local conditions</Source><Source href="https://patna.nic.in/demography/">Patna district · altitude</Source>
  </div>;
}
export function BiharOverview() {
  return <section className="biharSection biharOverview" aria-labelledby="bihar-overview-title">
    <Heading kicker="BIHAR AT A GLANCE" title="Know Bihar" id="bihar-overview-title">From the fertile Gangetic plain to the cultural regions of Mithila, Magadh and Bhojpur.</Heading>
    <div className="biharOverviewGrid">
      <div className="biharStatGrid">
        {[
          [Users,'13.07 crore','Population','2023 Bihar survey · 13,07,25,310'],
          [Users,'10.41 crore','Census population','2011 Census · 10,40,99,452'],
          [Globe,'94,163 km²','Area','State statistical profile'],
          [Building2,'38','Districts','Browse district directory'],
          [Landmark,'243','Assembly constituencies','Legislative Assembly'],
          [MapPin,number(TOTAL_PANCHAYATS),'Gram panchayats','LGD snapshot · 8 Dec 2026']
        ].map(([Icon,value,label,note])=><article className="biharStat" key={label}><Icon size={20} aria-hidden="true"/><strong>{value}</strong><b>{label}</b><small>{note}</small></article>)}
      </div><PatnaWeather/>
    </div>
    <div className="biharSources"><Source href={STATE_STATS}>Bihar statistics / Census 2011</Source><Source href="https://newsonair.gov.in/hi/%E0%A4%AC%E0%A4%BF%E0%A4%B9%E0%A4%BE%E0%A4%B0-%E0%A4%B8%E0%A4%B0%E0%A4%95%E0%A4%BE%E0%A4%B0-%E0%A4%A8%E0%A5%87-%E0%A4%9C%E0%A4%BE%E0%A4%A4%E0%A4%BF-%E0%A4%86%E0%A4%A7%E0%A4%BE%E0%A4%B0%E0%A4%BF/">2023 survey</Source><Source href={LGD}>Local Government Directory</Source></div>
    <nav className="biharJump" aria-label="Bihar profile sections">{[['bihar-places','Places to visit',MapPin],['bihar-cuisine','Regional cuisine',Utensils],['bihar-districts','Districts & local government',Building2],['bihar-cricket','Cricketers',Trophy],['bihar-leaders','Political leaders',Landmark],['bihar-government','Government history',CalendarDays]].map(([id,label,Icon])=><a key={id} href={'#'+id}><Icon size={18}/><span>{label}</span><ArrowDownRight size={16}/></a>)}</nav>
  </section>;
}
function FoodPhoto({food}) {
  const [broken, setBroken] = useState(false);
  return <figure className="biharFoodPhoto">
    {broken ? <div className="biharPhotoFallback"><Utensils size={36}/><span>Photo temporarily unavailable</span><Source href={food.imageSource}>View original photo</Source></div> : <img src={food.image} alt={food.name} loading="lazy" decoding="async" onError={()=>setBroken(true)}/>}
    <figcaption><span>{food.type}</span><a href={food.imageSource} target="_blank" rel="noopener noreferrer" title="Photo credit and original source">{food.representative ? 'Representative · ' : ''}{food.credit}</a></figcaption>
  </figure>;
}
export function BiharCuisine() {
  const [category,setCategory] = useState('All');
  const [query,setQuery] = useState('');
  const matched = useMemo(()=>foods.filter(food=>(category==='All'||food.type===category)&&searchText([food.name,food.hindi,food.place,food.description].join(' ')).includes(searchText(query))),[category,query]);
  return <section className="biharSection" id="bihar-cuisine" aria-labelledby="bihar-cuisine-title">
    <Heading kicker="A TASTE OF BIHAR" title="Flavours of Bihar" id="bihar-cuisine-title">Discover {foods.length} distinct delicacies, the places they are famous for, and the ingredients behind them.</Heading>
    <div className="biharControls"><div className="biharFilters" aria-label="Filter cuisine">{['All','Sweet','Savoury','Produce','Drink'].map(type=><button type="button" key={type} className={category===type?'active':''} aria-pressed={category===type} onClick={()=>setCategory(type)}>{type}</button>)}</div><label className="biharSearch"><Search size={18}/><input type="search" value={query} onChange={e=>setQuery(e.target.value)} aria-label="Search Bihar cuisine by food or district" placeholder="Search food or district…"/></label></div>
    <p className="biharResult" aria-live="polite">{matched.length} of {foods.length} regional specialities</p>
    <div className="biharFoodGrid">{matched.map(food=><article className="biharFoodCard" key={food.name}><FoodPhoto food={food}/><div className="biharFoodBody"><span className="biharFoodHindi" lang="hi">{food.hindi}</span><h3>{food.name}</h3><div className="biharPlace"><MapPin size={15}/>{food.place}</div><p>{food.description}</p><Source href={food.source}>Learn about this speciality</Source></div></article>)}</div>
    {!matched.length&&<p className="biharEmpty">No food matches your search. Try another name or choose All.</p>}
  </section>;
}
export function BiharDistrictExplorer() {
  const [district,setDistrict] = useState('Bhojpur');
  const [districtQuery,setDistrictQuery] = useState('');
  const [block,setBlock] = useState('All');
  const [query,setQuery] = useState('');
  const [page,setPage] = useState(0);
  const [panchayats,setPanchayats] = useState(null);
  const [loadStatus,setLoadStatus] = useState('idle');
  const [panchayatOpen,setPanchayatOpen] = useState(false);
  const [retry,setRetry] = useState(0);
  const districtInfo = districts[district];
  useEffect(()=>{
    if(!panchayatOpen || panchayats) return;
    let active=true;
    const controller=new AbortController();
    setLoadStatus('loading');
    fetch(import.meta.env.BASE_URL+'data/bihar-panchayats.json',{signal:controller.signal}).then(r=>{if(!r.ok)throw new Error('Directory unavailable');return r.json();}).then(data=>{if(!data.Bhojpur||!data.Patna)throw new Error('Invalid directory');if(active){setPanchayats(data);setLoadStatus('ready');}}).catch(()=>{if(active)setLoadStatus('error');});
    return ()=>{active=false;controller.abort();};
  },[retry,panchayatOpen,panchayats]);
  const chooseDistrict = name => {if(name===district)return;setDistrict(name);setBlock('All');setQuery('');setPage(0);setPanchayatOpen(false);};
  const districtMatches = DISTRICTS.filter(d=>searchText(d).includes(searchText(districtQuery))|| (['Champaran','Pashchim Champaran'].some(v=>searchText(v).includes(searchText(districtQuery)))&&d==='West Champaran')|| (['Champaran','Purbi Champaran'].some(v=>searchText(v).includes(searchText(districtQuery)))&&d==='East Champaran')|| (d==='Kaimur'&&searchText('Bhabua').includes(searchText(districtQuery))));
  const panchayatRows=useMemo(()=>Object.entries(panchayats?.[district]||{}).flatMap(([name,rows])=>(block==='All'||block===name)?rows.map(([code,english,hindi])=>({code,english,hindi,block:name})):[]).filter(row=>searchText([row.english,row.hindi,row.code,row.block].join(' ')).includes(searchText(query))),[panchayats,district,block,query]);
  const pageCount=Math.max(1,Math.ceil(panchayatRows.length/PAGE_SIZE));
  const currentPage=Math.min(page,pageCount-1);
  return <section className="biharSection" id="bihar-districts" aria-labelledby="bihar-districts-title">
    <Heading kicker="DISTRICT EXPLORER" title="Explore all 38 districts" id="bihar-districts-title">Find your district, its Assembly representatives and gram panchayats by block.</Heading>
    <div className="biharDirectory">
      <aside className="biharDistrictList"><h3>Choose a district</h3><label className="biharSearch"><Search size={16}/><input aria-label="Search the 38 districts" type="search" placeholder="Search district…" value={districtQuery} onChange={e=>setDistrictQuery(e.target.value)}/></label>
        <label className="biharSelectLabel">All districts<select aria-label="Select district" value={district} onChange={e=>chooseDistrict(e.target.value)}>{DISTRICTS.map(name=><option key={name}>{name}</option>)}</select></label>
        <div className="biharDistrictButtons">{districtMatches.map(name=><button type="button" key={name} aria-pressed={district===name} className={district===name?'active':''} onClick={()=>chooseDistrict(name)}><span>{name}</span><small>{number(districts[name].count)}</small></button>)}</div>
        {!districtMatches.length&&<p className="biharEmpty">No matching district.</p>}
      </aside>
      <div className="biharDistrictContent">
        <div className="biharDistrictBanner"><div><span><MapPin size={14}/> DISTRICT PROFILE</span><h3>{district}</h3></div><div className="biharDistrictStats"><span><b>{districtInfo.mlas.length}</b> Assembly seats</span><span><b>{Object.keys(districtInfo.blocks).length}</b> blocks in snapshot</span><span><b>{number(districtInfo.count)}</b> panchayats</span></div></div>
        <div className="biharDirectoryPanel"><h3><Landmark size={20}/> Members of Legislative Assembly (MLAs)</h3><p>Official Assembly roster · accessed 1 Jan 2027. Constituencies grouped by the Chief Electoral Officer's district list.</p><div className="biharMlaList">{districtInfo.mlas.map(([seat,name,person,party])=><div className="biharMla" key={seat}><span className="biharSeat">{seat}</span><div><strong>{person.toLocaleLowerCase()}</strong><small>{name}</small></div><span className="biharParty">{party}</span></div>)}</div><div className="biharSources"><Source href={ASSEMBLY}>Official MLA roster</Source><Source href={CEO}>District–constituency mapping</Source></div></div>
        <div className="biharDirectoryPanel biharPanchayatPanel">
          <button className="biharDisclosure" type="button" aria-expanded={panchayatOpen} aria-controls="bihar-panchayat-list" onClick={()=>setPanchayatOpen(open=>!open)}>
            <span className="biharDisclosureIcon"><Building2 size={22}/></span><span className="biharDisclosureText"><strong>Gram panchayats</strong><small>{number(districtInfo.count)} panchayats · {district}</small></span><span className="biharDisclosureAction">{panchayatOpen?'Hide list':'View list'}{panchayatOpen?<ChevronUp size={19}/>:<ChevronDown size={19}/>}</span>
          </button>
          {panchayatOpen&&<div id="bihar-panchayat-list" className="biharPanchayatBody"><p>LGD snapshot dated 8 Dec 2026. Panchayat names are not village names; changes after this date may not appear.</p>
          <div className="biharPanchayatControls"><label className="biharSelectLabel">Block<select aria-label="Select block" value={block} onChange={e=>{setBlock(e.target.value);setPage(0);}}><option value="All">All blocks</option>{Object.keys(districtInfo.blocks).map(b=><option key={b} value={b}>{b} ({districtInfo.blocks[b]})</option>)}</select></label><label className="biharSelectLabel">Panchayat name / LGD code<input type="search" aria-label="Search panchayat name or LGD code" value={query} onChange={e=>{setQuery(e.target.value);setPage(0);}} placeholder="English, Hindi or code…"/></label></div>
          {loadStatus==='loading'||loadStatus==='idle'?<p className="biharEmpty" role="status">Loading the panchayat directory…</p>:loadStatus==='error'?<div className="biharEmpty">Could not load the directory. <button type="button" onClick={()=>setRetry(v=>v+1)}>Retry</button> <Source href={LGD}>Official LGD</Source></div>:<>
            <p className="biharResult" aria-live="polite">{number(panchayatRows.length)} matching panchayats · {district}{block!=='All'?' / '+block:''}</p>
            {panchayatRows.length?<div className="biharPanchayatList"><div className="biharPanchayatHead"><span>Panchayat name</span><span>Block</span><span>LGD code</span></div>{panchayatRows.slice(currentPage*PAGE_SIZE,(currentPage+1)*PAGE_SIZE).map(row=><div className="biharPanchayatRow" key={row.code}><div><strong>{row.english}</strong>{row.hindi&&<small lang="hi">{row.hindi}</small>}</div><span>{row.block}</span><span className="biharCode">{row.code}</span></div>)}</div>:<p className="biharEmpty">No matching panchayats. Try a different name or block.</p>}
            {panchayatRows.length>PAGE_SIZE&&<div className="biharPagination"><button type="button" disabled={currentPage===0} onClick={()=>setPage(p=>p-1)}>Previous</button><span>Page {currentPage+1} of {pageCount}</span><button type="button" disabled={currentPage>=pageCount-1} onClick={()=>setPage(p=>p+1)}>Next</button></div>}
          </>}
          <div className="biharSources"><Source href={LGD}>Official LGD</Source><Source href={SNAPSHOT}>Archived LGD dataset</Source></div></div>}
        </div>
      </div>
    </div>
  </section>;
}
function HighlightPhoto({entry,Icon,portrait=false}) {
  const [failed,setFailed]=useState(false);
  return <figure className={portrait?'biharHighlightPhoto biharPortrait':'biharHighlightPhoto'}>
    {failed?<div className="biharPhotoFallback"><Icon size={35}/><span>Photo temporarily unavailable</span><Source href={entry.imageSource}>View original</Source></div>:<img src={entry.image} alt={entry.name} loading="lazy" decoding="async" onError={()=>setFailed(true)}/>}
    <figcaption><a href={entry.imageSource} target="_blank" rel="noopener noreferrer" title="Original photograph and credit">{entry.credit}</a></figcaption>
  </figure>;
}
const GALLERY_LIMIT=6;
function ViewMore({expanded,setExpanded,count,label}) {
  if(count<=GALLERY_LIMIT)return null;
  return <div className="biharViewMore"><button className="biharExpandButton" type="button" aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}>{expanded?'View less':`View more ${label} (${count-GALLERY_LIMIT})`}{expanded?<ChevronUp size={17}/>:<ChevronDown size={17}/>}</button></div>;
}
function PeopleSection({id,kicker,title,description,entries,Icon}) {
  const [query,setQuery]=useState('');
  const [expanded,setExpanded]=useState(false);
  const matched=entries.filter(entry=>searchText([entry.name,entry.place,entry.role,entry.party,entry.summary].join(' ')).includes(searchText(query)));
  const shown=expanded?matched:matched.slice(0,GALLERY_LIMIT);
  return <section className="biharSection" id={id} aria-labelledby={id+'-title'}>
    <Heading kicker={kicker} title={title} id={id+'-title'}>{description}</Heading>
    <div className="biharGalleryTools"><label className="biharSearch"><Search size={17}/><input type="search" aria-label={id==='bihar-cricket'?'Search cricketers':'Search political leaders'} placeholder={id==='bihar-cricket'?'Search name or district…':'Search name, party or district…'} value={query} onChange={e=>{setQuery(e.target.value);setExpanded(false);}}/></label><p className="biharResult" aria-live="polite">Showing {shown.length} of {matched.length} profiles</p></div>
    <div className="biharPeopleGrid">{shown.map(entry=><article key={entry.name} className="biharPerson biharPhotoPerson"><HighlightPhoto entry={entry} Icon={Icon} portrait/><div className="biharPersonBody"><div className="biharPersonTop"><span>{entry.role}</span>{entry.party&&<span className="biharAffiliation">{entry.party}</span>}</div><h3>{entry.name}</h3><div className="biharPlace"><MapPin size={15}/>{entry.place}</div><p>{entry.summary}</p><Source href={entry.source}>Profile & source</Source></div></article>)}</div>
    {!matched.length&&<p className="biharEmpty">No matching profiles. Try another name or location.</p>}
    <ViewMore expanded={expanded} setExpanded={setExpanded} count={matched.length} label={id==='bihar-cricket'?'cricketers':'politicians'}/>
  </section>;
}
export function BiharPlaces() {
  const [query,setQuery]=useState('');
  const [category,setCategory]=useState('All');
  const [expanded,setExpanded]=useState(false);
  const matched=destinations.filter(entry=>(category==='All'||entry.type===category)&&searchText([entry.name,entry.district,entry.summary].join(' ')).includes(searchText(query)));
  const shown=expanded?matched:matched.slice(0,GALLERY_LIMIT);
  return <section className="biharSection" id="bihar-places" aria-labelledby="bihar-places-title">
    <Heading kicker="TRAVEL & HERITAGE" title="Places to visit in Bihar" id="bihar-places-title">Discover {destinations.length} destinations across Bihar — ancient monuments, pilgrimage sites, museums, forests and waterfalls.</Heading>
    <div className="biharControls"><div className="biharFilters" aria-label="Filter Bihar attractions">{['All','Heritage','Pilgrimage','Nature & adventure','Museum'].map(type=><button type="button" key={type} aria-pressed={category===type} className={category===type?'active':''} onClick={()=>{setCategory(type);setExpanded(false);}}>{type}</button>)}</div><label className="biharSearch"><Search size={17}/><input type="search" aria-label="Search Bihar places to visit" placeholder="Search place or district…" value={query} onChange={e=>{setQuery(e.target.value);setExpanded(false);}}/></label></div>
    <p className="biharResult" aria-live="polite">Showing {shown.length} of {matched.length} destinations</p>
    <div className="biharFoodGrid">{shown.map(entry=><article className="biharFoodCard biharDestination" key={entry.name}><HighlightPhoto entry={entry} Icon={MapPin}/><div className="biharFoodBody"><span className="biharFoodHindi">{entry.type}</span><h3>{entry.name}</h3><div className="biharPlace"><MapPin size={15}/>{entry.district}</div><p>{entry.summary}</p><div className="biharDestinationLinks"><Source href={entry.source}>Travel information</Source><Source href={'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(entry.name+', '+entry.district+', Bihar, India')}>Map</Source></div></div></article>)}</div>
    {!matched.length&&<p className="biharEmpty">No destinations match your search.</p>}
    <ViewMore expanded={expanded} setExpanded={setExpanded} count={matched.length} label="places"/>
  </section>;
}
const formatTermDate=date=>{
  if(!date)return 'Present';
  if(date.length===4)return date;
  const value=new Date(date.length===7?date+'-01T00:00:00Z':date+'T00:00:00Z');
  return new Intl.DateTimeFormat('en-IN',{year:'numeric',month:'short',...(date.length===10?{day:'numeric'}:{}),timeZone:'UTC'}).format(value);
};
export function BiharGovernment() {
  const [query,setQuery]=useState('');
  const [era,setEra]=useState('All');
  const [order,setOrder]=useState('newest');
  const [expanded,setExpanded]=useState(false);
  const current=governmentHistory.at(-1);
  const eras=[['All','All periods'],['1937','1937–1966'],['1967','1967–1989'],['1990','1990–2004'],['2005','2005–present']];
  const yearFits=(year)=>era==='All'||(era==='1937'?year<1967:era==='1967'?year>=1967&&year<1990:era==='1990'?year>=1990&&year<2005:year>=2005);
  const matched=governmentHistory.filter(record=>yearFits(Number(record.start.slice(0,4)))&&searchText([record.name,record.party,record.government,record.start,record.end].join(' ')).includes(searchText(query)));
  const ordered=order==='newest'?[...matched].reverse():matched;
  const shown=expanded?ordered:ordered.slice(0,GALLERY_LIMIT);
  const currentPerson=politicians.find(p=>p.name===current.name);
  return <section className="biharSection" id="bihar-government" aria-labelledby="bihar-government-title">
    <Heading kicker="BIHAR'S GOVERNMENT HISTORY" title="Chief Ministers & governments" id="bihar-government-title">Explore Bihar’s provincial premiers and elected governments from 1937 to the present, including President’s Rule and major changes of party or governing alliance.</Heading>
    <article className="biharCurrentGovernment"><HighlightPhoto entry={currentPerson} Icon={Landmark} portrait/><div><span className="biharCurrentLabel">Current government · verified 1 Jan 2027</span><h3>{current.name}</h3><div className="biharCurrentTags"><span>{current.party}</span><span>{current.government}</span></div><p>Chief Minister since {formatTermDate(current.start)}.</p><Source href={historySources.archive}>Official Chief Minister Secretariat</Source></div></article>
    <div className="biharHistoryControls"><label className="biharSelectLabel">Period<select aria-label="Filter government history by period" value={era} onChange={e=>{setEra(e.target.value);setExpanded(false);}}>{eras.map(([value,label])=><option value={value} key={value}>{label}</option>)}</select></label><label className="biharSelectLabel">Order<select aria-label="Government history order" value={order} onChange={e=>{setOrder(e.target.value);setExpanded(false);}}><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select></label><label className="biharSearch"><Search size={17}/><input type="search" aria-label="Search Bihar government history" placeholder="Search CM, party or year…" value={query} onChange={e=>{setQuery(e.target.value);setExpanded(false);}}/></label></div>
    <p className="biharResult" aria-live="polite">Showing {shown.length} of {matched.length} periods · CM party and governing alliance shown separately</p>
    <div className="biharTimeline">{shown.map(record=><article key={record.start+record.name} className={'biharTimelineItem'+(!record.end?' isCurrent':'')+(record.name==='President’s Rule'?' isDirect':'')}><div className="biharTimelineDate"><CalendarDays size={15}/><time>{formatTermDate(record.start)}</time><span>to</span><time>{formatTermDate(record.end)}</time></div><div className="biharTimelineContent"><h3>{record.name}</h3><span className="biharAffiliation">{record.party}</span><p>{record.government}</p>{record.note&&<small>{record.note}</small>}<Source href={historySources[record.source]||historySources.archive}>Period source</Source></div></article>)}</div>
    {!matched.length&&<p className="biharEmpty">No matching government history records.</p>}
    <ViewMore expanded={expanded} setExpanded={setExpanded} count={matched.length} label="government periods"/>
    <div className="biharHistoryNote"><p>Historical geography includes undivided Bihar before Jharkhand separated in 2000. Dates follow the cited official records; discrepancies are noted. Alliance descriptions are summaries, not exhaustive lists of all supporting parties. Party or government status is not live-updated.</p><div className="biharSources"><Source href={historySources.archive}>CM Secretariat archive</Source><Source href={historySources.assembly}>Vidhan Sabha chronology</Source><Source href={historySources.presidentsRule}>Raj Bhavan · President’s Rule</Source><Source href={historySources.affiliations}>Historical party affiliations</Source><Source href={historySources.coalitions}>Coalition changes</Source></div></div>
  </section>;
}
export function BiharPeople() {
  return <><PeopleSection id="bihar-cricket" kicker="SPORTING HERITAGE" title="Bihar's cricketers" description="Players born in Bihar, Bihar domestic players and those with documented family roots in the state. Domestic teams may differ from their home state." entries={cricketers} Icon={Trophy}/><PeopleSection id="bihar-leaders" kicker="PUBLIC LIFE" title="Political leaders of Bihar" description="Historical and contemporary leaders with photographs, constituency or place, and party or political affiliation for the cited role or period. Current Assembly names are available in the district directory." entries={politicians} Icon={Landmark}/><BiharGovernment/></>;
}
