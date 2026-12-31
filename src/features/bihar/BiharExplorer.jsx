import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDownRight, Building2, CloudSun, ExternalLink, Globe, Landmark, MapPin, Mountain, RefreshCw, Search, Trophy, Users, Utensils, Wind } from 'lucide-react';
import { foods, cricket, leaders } from './biharData.js';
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
    <nav className="biharJump" aria-label="Bihar profile sections">{[['bihar-cuisine','Regional cuisine',Utensils],['bihar-districts','Districts & local government',Building2],['bihar-cricket','Cricketers',Trophy],['bihar-leaders','Political leaders',Landmark]].map(([id,label,Icon])=><a key={id} href={'#'+id}><Icon size={18}/><span>{label}</span><ArrowDownRight size={16}/></a>)}</nav>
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
  const [loadStatus,setLoadStatus] = useState('loading');
  const [retry,setRetry] = useState(0);
  const districtInfo = districts[district];
  useEffect(()=>{
    let active=true;
    const controller=new AbortController();
    setLoadStatus('loading');
    fetch(import.meta.env.BASE_URL+'data/bihar-panchayats.json',{signal:controller.signal}).then(r=>{if(!r.ok)throw new Error('Directory unavailable');return r.json();}).then(data=>{if(!data.Bhojpur||!data.Patna)throw new Error('Invalid directory');if(active){setPanchayats(data);setLoadStatus('ready');}}).catch(()=>{if(active)setLoadStatus('error');});
    return ()=>{active=false;controller.abort();};
  },[retry]);
  const chooseDistrict = name => {setDistrict(name);setBlock('All');setQuery('');setPage(0);};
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
        <div className="biharDirectoryPanel"><h3><Building2 size={20}/> Gram panchayats</h3><p>LGD snapshot dated 8 Dec 2026. Panchayat names are not village names; changes after this date may not appear.</p>
          <div className="biharPanchayatControls"><label className="biharSelectLabel">Block<select aria-label="Select block" value={block} onChange={e=>{setBlock(e.target.value);setPage(0);}}><option value="All">All blocks</option>{Object.keys(districtInfo.blocks).map(b=><option key={b} value={b}>{b} ({districtInfo.blocks[b]})</option>)}</select></label><label className="biharSelectLabel">Panchayat name / LGD code<input type="search" aria-label="Search panchayat name or LGD code" value={query} onChange={e=>{setQuery(e.target.value);setPage(0);}} placeholder="English, Hindi or code…"/></label></div>
          {loadStatus==='loading'?<p className="biharEmpty" role="status">Loading the panchayat directory…</p>:loadStatus==='error'?<div className="biharEmpty">Could not load the directory. <button type="button" onClick={()=>setRetry(v=>v+1)}>Retry</button> <Source href={LGD}>Official LGD</Source></div>:<>
            <p className="biharResult" aria-live="polite">{number(panchayatRows.length)} matching panchayats · {district}{block!=='All'?' / '+block:''}</p>
            {panchayatRows.length?<div className="biharPanchayatList"><div className="biharPanchayatHead"><span>Panchayat name</span><span>Block</span><span>LGD code</span></div>{panchayatRows.slice(currentPage*PAGE_SIZE,(currentPage+1)*PAGE_SIZE).map(row=><div className="biharPanchayatRow" key={row.code}><div><strong>{row.english}</strong>{row.hindi&&<small lang="hi">{row.hindi}</small>}</div><span>{row.block}</span><span className="biharCode">{row.code}</span></div>)}</div>:<p className="biharEmpty">No matching panchayats. Try a different name or block.</p>}
            {panchayatRows.length>PAGE_SIZE&&<div className="biharPagination"><button type="button" disabled={currentPage===0} onClick={()=>setPage(p=>p-1)}>Previous</button><span>Page {currentPage+1} of {pageCount}</span><button type="button" disabled={currentPage>=pageCount-1} onClick={()=>setPage(p=>p+1)}>Next</button></div>}
          </>}
          <div className="biharSources"><Source href={LGD}>Official LGD</Source><Source href={SNAPSHOT}>Archived LGD dataset</Source></div>
        </div>
      </div>
    </div>
  </section>;
}
function PeopleSection({id,kicker,title,description,entries,Icon}) {
  return <section className="biharSection" id={id} aria-labelledby={id+'-title'}><Heading kicker={kicker} title={title} id={id+'-title'}>{description}</Heading><div className="biharPeopleGrid">{entries.map(([name,place,role,summary,source])=><article key={name} className="biharPerson"><div className="biharPersonTop"><span className="biharPersonIcon"><Icon size={24}/></span><span>{role}</span></div><h3>{name}</h3><div className="biharPlace"><MapPin size={15}/>{place}</div><p>{summary}</p><Source href={source}>Profile & source</Source></article>)}</div></section>;
}
export function BiharPeople() {
  return <><PeopleSection id="bihar-cricket" kicker="SPORTING HERITAGE" title="Bihar's cricketers" description="Selected players born in Bihar or closely associated with its cricket history. Domestic teams may differ from their home state." entries={cricket} Icon={Trophy}/><PeopleSection id="bihar-leaders" kicker="PUBLIC LIFE" title="Political leaders of Bihar" description="Selected historical and contemporary leaders, with documented roles and links to their profiles. Explore the district directory for the Assembly roster." entries={leaders} Icon={Landmark}/></>;
}
