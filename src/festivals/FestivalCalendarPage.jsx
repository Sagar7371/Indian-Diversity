import React,{useEffect,useMemo,useRef,useState} from 'react';
import {useNavigate,useSearchParams} from 'react-router-dom';
import {ArrowLeft,ArrowRight,Bell,CalendarDays,ChevronDown,ChevronLeft,ChevronRight,ExternalLink,Heart,ImageOff,MapPin,Moon,Search,SlidersHorizontal,Sun,X,BookOpen,PartyPopper,Compass,Download,Share2} from 'lucide-react';
import {festivalRecords,festivalYears} from './festivalData.js';
import {festivalService} from './festivalService.js';
import {festivalStates,festivalRegions,monthNames,indiaToday,isoDate,formatDate,occurrenceOn,occurrenceLabel,occurrencesFor,filterFestivals,yearEntries,sortEntries,getUpcoming,entryStatus,localRegions,isNational} from './festivalUtils.js';
import {useCultureTheme} from '../components/useCultureTheme.js';
import {states as stateProfiles} from '../stateData.js';
import RegionalFestivalAI from './RegionalFestivalAI.jsx';
import FestivalPhoto from './FestivalPhoto.jsx';
import './festivalCalendar.css';

const weekdays=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const regionGroups=[...new Set(Object.values(festivalRegions))];
const pageSize=12;
const tagOptions=['Harvest','Religious','National','Tribal','Seasonal','Cultural','Folk','Arts'];
const statusClass={Upcoming:'future','Happening now':'now',Past:'past','Date not announced':'unknown'};
function regionText(f){const regions=localRegions(f);return isNational(f)?'Across India':regions.slice(0,2).join(' · ')||f.regions?.join(' · ')||'India';}
function FestivalCard({entry,today,favorite,onFavorite,onOpen}){
 const {festival:f,occurrence}=entry;const status=entryStatus(occurrence,today);
 return <article className="festivalResultCard compactFestivalCard" data-festival-type={f.traditionType || "Cultural"}>
  <button className="festivalCardPhotoButton" type="button" onClick={()=>onOpen(entry)} aria-label={'View '+f.name}><FestivalPhoto festival={f}/></button>
  <div className="festivalCardCopy">
   <div className="festivalCardTop"><span className={'festivalStatus '+statusClass[status]}>{occurrence?status:'Seasonal'}</span><button type="button" className="festivalCardLike" aria-label={favorite?'Remove '+f.name+' from My Festivals':'Save '+f.name+' to My Festivals'} aria-pressed={favorite} onClick={()=>onFavorite(f.id)}><Heart size={16} fill={favorite?'currentColor':'none'}/></button></div>
   <button type="button" className="festivalCardTitle" onClick={()=>onOpen(entry)}>{f.name}</button>
   <span className="festivalCardLocation"><MapPin size={12}/>{regionText(f)}</span>
   <span className="festivalCardDate"><CalendarDays size={12}/>{occurrence?occurrenceLabel(occurrence):f.seasonLabel||'Date varies'}</span>
   <p>{f.shortDescription}</p>
   <button className="festivalCardLink" type="button" onClick={()=>onOpen(entry)}>Explore festival <ArrowRight size={13}/></button>
  </div>
 </article>;
}
function QuickFestival({entry,onOpen}){
 return <button className="festivalQuickCard" type="button" onClick={()=>onOpen(entry)}><FestivalPhoto festival={entry.festival}/><span><strong>{entry.festival.name}</strong><small>{occurrenceLabel(entry.occurrence)}</small></span><ChevronRight size={15}/></button>;
}
function CalendarPanel({year,month,selectedDate,today,records,onMonth,onDay,onToday}){
 const days=new Date(year,month+1,0).getDate(),first=new Date(year,month,1).getDay();
 const cells=Array.from({length:Math.ceil((first+days)/7)*7},(_,i)=>i-first+1);
 return <section className="festivalCalendarPanel" aria-label={monthNames[month]+' '+year+' calendar'}>
  <div className="festivalPanelHead"><div><h2>{monthNames[month]} {year}</h2><span>Choose a date</span></div><div className="festivalCalendarArrows"><button type="button" onClick={()=>onMonth(-1)} aria-label="Previous month"><ChevronLeft size={18}/></button><button type="button" onClick={()=>onMonth(1)} aria-label="Next month"><ChevronRight size={18}/></button></div></div>
  <div className="festivalCalendarWeek">{weekdays.map(d=><span key={d}>{d}</span>)}</div>
  <div className="festivalCalendarGrid">{cells.map((day,i)=>{
   if(day<1||day>days)return <span key={'blank'+i} aria-hidden="true"/>;
   const date=isoDate(year,month,day),count=records.filter(f=>occurrenceOn(f,date)).length;
   return <button type="button" key={date} className={['festivalCalendarDay',date===selectedDate?'is-selected':'',date===today?'is-today':'',count?'has-festival':''].join(' ')} aria-label={formatDate(date)+(count?', '+count+' festival'+(count===1?'':'s'):'')} aria-pressed={selectedDate===date} aria-current={today===date?'date':undefined} onClick={()=>onDay(date)}><span>{day}</span>{count>0&&<i>{count}</i>}</button>
  })}</div>
  <div className="festivalCalendarLegend"><span><i/>Festival date</span><button type="button" onClick={onToday}>Jump to today</button></div>
 </section>;
}
function DetailBlock({title,items,text}){
 if(!text&&!items?.length)return null;
 return <section className="festivalDetailBlock"><h3>{title}</h3>{text&&<p>{text}</p>}{items?.length>0&&<ul>{items.map((item,i)=><li key={item+i}>{item}</li>)}</ul>}</section>;
}
function FestivalDetail({entry,today,year,isFavorite,onFavorite,onClose,onOpen,onState,records}){
 const {festival:f,occurrence}=entry;const dialogRef=useRef(null);
 const [message,setMessage]=useState('');
 useEffect(()=>{const dialog=dialogRef.current;dialog.showModal();const prev=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{dialog.close();document.body.style.overflow=prev;};},[]);
 useEffect(()=>{setMessage('');dialogRef.current?.querySelector('.festivalModalInner')?.scrollTo(0,0);},[f.id]);
 const related=[...new Set(f.relatedFestivals||[])].map(id=>records.find(r=>r.id===id)).filter(Boolean);
 const stat=entryStatus(occurrence,today);
 const saveCalendar=()=>{
  if(!occurrence)return;
  festivalService.setReminder({festivalId:f.id,festivalDate:occurrence.startDate,reminderPreference:'local-calendar'});
  const next=new Date(occurrence.endDate+'T12:00:00Z');next.setUTCDate(next.getUTCDate()+1);
  const safe=s=>String(s).replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;');
  const ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Indian Diversity//Festival Calendar//EN','BEGIN:VEVENT','UID:'+f.id+'-'+occurrence.startDate+'@indian-diversity','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,''),'DTSTART;VALUE=DATE:'+occurrence.startDate.replace(/-/g,''),'DTEND;VALUE=DATE:'+next.toISOString().slice(0,10).replace(/-/g,''),'SUMMARY:'+safe(f.name),'DESCRIPTION:'+safe(f.shortDescription||f.name),'END:VEVENT','END:VCALENDAR'].join('\r\n');
  const url=URL.createObjectURL(new Blob([ics],{type:'text/calendar'}));const link=document.createElement('a');link.href=url;link.download=f.id+'.ics';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);setMessage('Calendar file downloaded. Import it into your calendar to enable notifications.');
 };
 const copy=async()=>{try{await navigator.clipboard.writeText(window.location.href);setMessage('Festival link copied.');}catch{setMessage('Copy the festival URL from your address bar.');}};
 return <dialog ref={dialogRef} className="festivalDetailModal" aria-labelledby="festivalModalTitle" onCancel={e=>{e.preventDefault();onClose();}} onClick={e=>{if(e.target===dialogRef.current)onClose();}}>
  <div className="festivalModalInner">
   <header className="festivalModalHeader"><span><BookOpen size={16}/> Festival details</span><button className="festivalModalClose" type="button" onClick={onClose} aria-label="Close festival details" autoFocus><X size={21}/></button></header>
   <div className="festivalModalHero"><figure><FestivalPhoto festival={f} credit/></figure><div><span className="festivalEyebrow">{f.category} · {f.traditionType}</span><h2 id="festivalModalTitle">{f.name}</h2><p>{f.shortDescription}</p><div className="festivalDetailMeta"><span><CalendarDays size={16}/>{occurrence?occurrenceLabel(occurrence):f.seasonLabel||'Date varies'}</span><span><MapPin size={16}/>{regionText(f)}</span><span className={'festivalStatus '+statusClass[stat]}>{stat}</span></div><p className="festivalDateNote">{f.dateNote}{!occurrence?' No confirmed date for '+year+'.':''}</p><div className="festivalModalActions"><button type="button" className="festivalPrimaryButton" onClick={()=>onFavorite(f.id)}><Heart size={16} fill={isFavorite?'currentColor':'none'}/>{isFavorite?'Saved to My Festivals':'Save festival'}</button><button type="button" disabled={!occurrence} className="festivalSecondaryButton" onClick={saveCalendar}><Download size={16}/> Add to calendar</button><button type="button" className="festivalSecondaryButton" onClick={copy}><Share2 size={15}/> Copy link</button></div>{message&&<p className="festivalReminderMessage" role="status">{message}</p>}</div></div>
   <div className="festivalModalBody">
    <div className="festivalDetailFacts"><div><span>Usual season</span><b>{f.seasonLabel||'Varies'}</b></div><div><span>Duration</span><b>{f.duration||'Varies by community'}</b></div><div><span>Category</span><b>{f.category}</b></div><div><span>Celebrated in</span><b>{isNational(f)?'Across India':localRegions(f).join(', ')||regionText(f)}</b></div></div>
    {f.isLiveCalendarEntry&&<p className="festivalNotice">This is a calendar-feed entry. Cultural details have not yet been independently curated.</p>}
    <div className="festivalDetailColumns">
     <DetailBlock title="About the festival" text={f.description}/>
     <DetailBlock title="Cultural significance & origin" text={f.significance||f.history}/>
     {f.history&&f.history!==f.significance&&<DetailBlock title="History & origin" text={f.history}/>}
     <DetailBlock title="How it is celebrated" items={f.traditions}/>
     <DetailBlock title="Rituals & customs" items={f.rituals}/>
     <DetailBlock title="Traditional food" items={f.traditionalFoods}/>
     <DetailBlock title="Traditional clothing" items={f.traditionalClothing}/>
     <DetailBlock title="Music & dance" items={[...(f.music||[]),...(f.dances||[])]}/>
     <DetailBlock title="Best places to experience it" items={f.bestPlaces}/>
    </div>
    {localRegions(f).length>0&&<section className="festivalRelated"><h3>Explore these states & territories</h3><div>{localRegions(f).map(state=><button type="button" key={state} onClick={()=>onState(state)}>{state}<ArrowRight size={13}/></button>)}</div></section>}
    {related.length>0&&<section className="festivalRelated"><h3>Related festivals</h3><div>{related.map(item=><button key={item.id} type="button" onClick={()=>onOpen({festival:item,occurrence:occurrencesFor(item,year)[0]||null})}>{item.name}<ArrowRight size={13}/></button>)}</div></section>}
    {f.sources?.length>0&&<section className="festivalSources"><h3>Sources & further reading</h3>{f.sources.map(source=><a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.title}<ExternalLink size={13}/></a>)}</section>}
   </div>
  </div>
 </dialog>
}

export default function FestivalCalendarPage(){
 const navigate=useNavigate(),[params,setParams]=useSearchParams(),[theme,setTheme]=useCultureTheme();
 const [today,setToday]=useState(()=>indiaToday()),[year,setYear]=useState(()=>(/^20[0-9]{2}$/.test(params.get('year')||'')?Number(params.get('year')):Number(indiaToday().slice(0,4)))),[month,setMonth]=useState(()=>Number(indiaToday().slice(5,7))-1),[selectedDate,setSelectedDate]=useState(()=>indiaToday());
 const [search,setSearch]=useState(''),[state,setState]=useState(()=>festivalStates.includes(params.get('state'))?params.get('state'):''),[region,setRegion]=useState(''),[category,setCategory]=useState(''),[type,setType]=useState(''),[scale,setScale]=useState(''),[tag,setTag]=useState(''),[includeNational,setIncludeNational]=useState(false),[datedOnly,setDatedOnly]=useState(false),[includeLive,setIncludeLive]=useState(false),[moreFilters,setMoreFilters]=useState(false),[scope,setScope]=useState(()=>params.get('state')?'year':'month'),[sort,setSort]=useState('date'),[limit,setLimit]=useState(pageSize);
 const [records,setRecords]=useState(festivalRecords),[feedError,setFeedError]=useState(false),[loadingFeed,setLoadingFeed]=useState(false),[favoriteIds,setFavoriteIds]=useState(()=>festivalService.getFavorites()),[entry,setEntry]=useState(null),[statesExpanded,setStatesExpanded]=useState(false);
 const resultsRef=useRef(null);
 useEffect(()=>{const tick=setInterval(()=>setToday(indiaToday()),30000);return()=>clearInterval(tick);},[]);
 useEffect(()=>{let active=true;setLoadingFeed(includeLive);setFeedError(false);if(!includeLive)setRecords(current=>current.filter(f=>!f.isLiveCalendarEntry));festivalService.catalog(year,{includeLive}).then(data=>{if(active){setRecords(data.records);setFeedError(data.feedError);setLoadingFeed(false);}}).catch(()=>{if(active){setRecords(festivalRecords);setFeedError(includeLive);setLoadingFeed(false);}});return()=>{active=false;};},[year,includeLive]);
 const festivalId=params.get('festival');
 useEffect(()=>{
  if(!festivalId){setEntry(null);return;}
  let active=true;
  festivalService.getById(festivalId,year).then(f=>{if(active&&f){const date=occurrencesFor(f,year)[0]||null;setEntry(previous=>previous?.festival.id===f.id?previous:{festival:f,occurrence:date});if(date&&(!entry||entry.festival.id!==f.id)){setMonth(Number(date.startDate.slice(5,7))-1);setSelectedDate(date.startDate);}}}).catch(()=>{});
  return()=>{active=false;};
 },[festivalId,year]);
 const filter={year,state,region,category,type,scale,tag,search,includeNational,datedOnly,...(scope==='saved'?{favoriteIds}: {})};
 const filtered=useMemo(()=>filterFestivals(records,filter),[records,year,state,region,category,type,scale,tag,search,includeNational,datedOnly,scope,favoriteIds]);
 const entries=useMemo(()=>{
  if(scope==='day')return sortEntries(filtered.map(f=>({festival:f,occurrence:occurrenceOn(f,selectedDate)})).filter(item=>item.occurrence),sort);
  const matching=scope==='month'?filterFestivals(filtered,{year,month,datedOnly}):filtered;
  return sortEntries(yearEntries(matching,year),sort).filter(e=>scope!=='month'||!e.occurrence||e.occurrence.startDate<=isoDate(year,month,new Date(year,month+1,0).getDate())&&e.occurrence.endDate>=isoDate(year,month,1));
 },[filtered,scope,year,month,selectedDate,sort,datedOnly]);
 const upcoming=useMemo(()=>getUpcoming(filtered,today,4),[filtered,today]);
 const todayList=useMemo(()=>records.filter(f=>occurrenceOn(f,today)),[records,today]);
 const categories=[...new Set(records.map(f=>f.category))].sort();
 const stateCounts=useMemo(()=>Object.fromEntries(festivalStates.map(s=>[s,filterFestivals(festivalRecords,{state:s,includeNational:false}).length])),[]);
 const datedCount=entries.filter(e=>e.occurrence).length;
 const changeScope=value=>{setScope(value);setLimit(pageSize);};
 const chooseState=value=>{setState(value);setRegion(value?festivalRegions[value]:'');setLimit(pageSize);if(value)setScope('year');};
 const chooseRegion=value=>{setRegion(value);if(state&&festivalRegions[state]!==value)setState('');setLimit(pageSize);if(value)setScope('year');};
 const changeYear=value=>{setYear(Number(value));setSelectedDate(isoDate(Number(value),month,1));setLimit(pageSize);};
 const chooseMonth=value=>{setMonth(Number(value));setSelectedDate(isoDate(year,Number(value),1));setScope('month');setLimit(pageSize);};
 const moveMonth=offset=>{const d=new Date(year,month+offset,1);setYear(d.getFullYear());setMonth(d.getMonth());setSelectedDate(isoDate(d.getFullYear(),d.getMonth(),1));setScope('month');setLimit(pageSize);};
 const jumpToday=()=>{setYear(Number(today.slice(0,4)));setMonth(Number(today.slice(5,7))-1);setSelectedDate(today);setScope('day');setLimit(pageSize);};
 const clearFilters=()=>{setSearch('');setState('');setRegion('');setCategory('');setType('');setScale('');setTag('');setIncludeNational(false);setDatedOnly(false);setScope('month');setLimit(pageSize);};
 const toggleFavorite=id=>setFavoriteIds(festivalService.setFavorite(id,!favoriteIds.includes(id)));
 const openDetails=selection=>{setEntry(selection);const next=new URLSearchParams(params);next.set('festival',selection.festival.id);next.set('year',String(year));setParams(next,{replace:true});};
 const closeDetails=()=>{setEntry(null);const next=new URLSearchParams(params);next.delete('festival');setParams(next,{replace:true});};
 const goState=name=>{if(stateProfiles.some(s=>s.name===name))navigate('/state/'+encodeURIComponent(name));else{closeDetails();chooseState(name);resultsRef.current?.scrollIntoView({block:'start',behavior:'smooth'});}};
 const filtersActive=Boolean(search||state||region||category||type||scale||tag||datedOnly);
 const stateChoices=festivalStates.filter(s=>!region||festivalRegions[s]===region);
 const yearOptions=[...new Set([...festivalYears,year])].sort();
 return <div className={'festivalCalendarPage theme-'+theme}>
  <header className="festivalThemeToolbar"><button type="button" className="festivalBackButton" onClick={()=>window.history.state?.idx>0?navigate(-1):navigate('/')}><ArrowLeft size={18}/> Back to explorer</button><button type="button" className="festivalBrand" onClick={()=>navigate('/')}><span>✦</span> INDIAN DIVERSITY</button><button type="button" className="festivalThemeButton" aria-label={theme==='dark'?'Switch to light mode':'Switch to dark mode'} aria-pressed={theme==='dark'} onClick={()=>setTheme(t=>t==='dark'?'light':'dark')}>{theme==='dark'?<Sun size={18}/>:<Moon size={18}/>}<span>{theme==='dark'?'Light mode':'Dark mode'}</span></button></header>
  <main className="festivalCalendarMain">
   <section className="festivalPageHeading"><div><span className="festivalEyebrow"><CalendarDays size={14}/> CULTURE THROUGHOUT THE YEAR</span><h1>Festivals of <em>India</em></h1><p>Discover celebrations, regional traditions and the stories behind them.</p><div className="festivalHeroStats"><span><strong>{festivalRecords.length}</strong> festival profiles</span><span><strong>28</strong> states</span><span><strong>8</strong> union territories</span></div></div><div className="festivalHeroPhotos" aria-hidden="true">{['holi','durga-puja','diwali'].map(id=><FestivalPhoto festival={festivalRecords.find(f=>f.id===id)} key={id}/>)}</div></section>
   <section className="festivalToday"><div className="festivalTodayIcon"><Sun size={21}/></div><div><b>Today · {formatDate(today,{day:'numeric',month:'long',year:'numeric'})} (IST)</b>{todayList.length?<div className="festivalTodayList">{todayList.map(f=><button type="button" key={f.id} onClick={()=>openDetails({festival:f,occurrence:occurrenceOn(f,today)})}>{f.name} <ArrowRight size={13}/></button>)}</div>:<p>No festival is listed for today. Browse the calendar to plan ahead.</p>}</div><button type="button" onClick={jumpToday}>View today <ArrowRight size={15}/></button></section>
   <section className="festivalFilters festivalCalendarPanel" aria-label="Festival filters">
    <div className="festivalFilterHeading"><h2><SlidersHorizontal size={17}/> Find festivals</h2><button type="button" className="festivalTextButton" onClick={clearFilters} disabled={!filtersActive&&scope!=='saved'}>Reset filters</button></div>
    <div className="festivalFilterGrid">
     <label className="festivalSearch"><span>Search</span><div><Search size={18}/><input value={search} onChange={e=>{setSearch(e.target.value);setLimit(pageSize);if(e.target.value)setScope('year');}} placeholder="Festival, food, state…" aria-label="Search festivals"/>{search&&<button type="button" aria-label="Clear search" onClick={()=>setSearch('')}><X size={15}/></button>}</div></label>
     <label><span>Region</span><select value={region} onChange={e=>chooseRegion(e.target.value)}><option value="">All India</option>{regionGroups.map(g=><option key={g}>{g}</option>)}</select></label>
     <label><span>State / union territory</span><select value={state} onChange={e=>chooseState(e.target.value)}><option value="">All states & UTs</option>{stateChoices.map(s=><option key={s}>{s}</option>)}</select></label>
     <label><span>Category</span><select value={category} onChange={e=>{setCategory(e.target.value);setLimit(pageSize);setScope('year');}}><option value="">All categories</option>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
     <label><span>Year</span><select value={year} onChange={e=>changeYear(e.target.value)}>{yearOptions.map(y=><option key={y} value={y}>{y}</option>)}</select></label>
     <label><span>Month</span><select value={scope==='year'||scope==='saved'?'all':month} onChange={e=>e.target.value==='all'?changeScope('year'):chooseMonth(e.target.value)}><option value="all">All months</option>{monthNames.map((m,i)=><option key={m} value={i}>{m}</option>)}</select></label>
    </div>
    <div className="festivalFilterBottom"><div className="festivalTagFilters">{tagOptions.map(t=><button key={t} type="button" aria-pressed={tag===t} onClick={()=>{setTag(tag===t?'':t);setLimit(pageSize);setScope('year');}}>{t}</button>)}</div><button type="button" className="festivalTextButton" aria-expanded={moreFilters} onClick={()=>setMoreFilters(v=>!v)}>More filters <ChevronDown size={15}/></button></div>
    {moreFilters&&<div className="festivalMoreFilters"><label><span>Tradition</span><select value={type} onChange={e=>{setType(e.target.value);setScope('year');setLimit(pageSize);}}><option value="">All traditions</option>{[...new Set(records.map(f=>f.traditionType))].sort().map(t=><option key={t}>{t}</option>)}</select></label><label><span>Scale</span><select value={scale} onChange={e=>{setScale(e.target.value);setScope('year');setLimit(pageSize);}}><option value="">All scales</option>{[...new Set(records.map(f=>f.scale))].sort().map(t=><option key={t}>{t}</option>)}</select></label><label className="festivalCheck"><input type="checkbox" checked={includeNational} onChange={e=>setIncludeNational(e.target.checked)}/> Include national festivals in region filters</label><label className="festivalCheck"><input type="checkbox" checked={datedOnly} onChange={e=>setDatedOnly(e.target.checked)}/> Confirmed / published dates only</label><label className="festivalCheck"><input type="checkbox" checked={includeLive} onChange={e=>setIncludeLive(e.target.checked)}/> Include third-party calendar-only entries</label></div>}
    {(state||region)&&<p className="festivalFilterHint">{includeNational?'Including nationwide observances.':'Showing festivals linked to this region.'}<button type="button" className="festivalTextButton" onClick={()=>setIncludeNational(v=>!v)}>{includeNational?'Regional only':'Include all-India observances'}</button></p>}
    {loadingFeed&&<p className="festivalFilterHint" role="status">Loading external calendar entries…</p>}{feedError&&<p className="festivalFilterHint" role="status">External feed unavailable; the curated catalogue is still available.</p>}
   </section>
   <section className="festivalStateExplorer"><div className="festivalFilterHeading"><h2><MapPin size={17}/> Explore by state</h2><button type="button" className="festivalTextButton" aria-expanded={statesExpanded} onClick={()=>setStatesExpanded(v=>!v)}>{statesExpanded?'Show less':'All 36 states & UTs'} <ChevronDown size={15}/></button></div><div className="festivalStateChips">{(statesExpanded?festivalStates:['Bihar','Uttar Pradesh','Uttarakhand','Rajasthan','Gujarat','Maharashtra','West Bengal','Kerala','Punjab','Assam']).map(s=><button key={s} type="button" aria-pressed={state===s} onClick={()=>chooseState(state===s?'':s)}>{s}<span>{stateCounts[s]}</span></button>)}</div></section>
   <div className="festivalExplorerLayout">
    <aside className="festivalCalendarSidebar">
     <CalendarPanel year={year} month={month} selectedDate={selectedDate} today={today} records={filtered} onMonth={moveMonth} onDay={date=>{setSelectedDate(date);changeScope('day');}} onToday={jumpToday}/>
     <section className="festivalQuickUpcoming"><div className="festivalPanelHead"><div><h2>Coming up</h2><span>Listed dates only</span></div><PartyPopper size={18}/></div>{upcoming.length?upcoming.map(e=><QuickFestival key={e.festival.id+e.occurrence.startDate} entry={e} onOpen={openDetails}/>):<p className="festivalMuted">No upcoming dates for these filters.</p>}</section>
    </aside>
    <section className="festivalCatalogue" ref={resultsRef} aria-labelledby="festivalResultsTitle">
     <div className="festivalCatalogueHeader"><div><span className="festivalEyebrow">{state||region||'EXPLORE INDIA'}</span><h2 id="festivalResultsTitle">{scope==='saved'?'My Festivals':scope==='day'?formatDate(selectedDate,{day:'numeric',month:'long',year:'numeric'}):scope==='month'?monthNames[month]+' '+year:'Festivals of '+year}</h2><p aria-live="polite">{entries.length} listed {entries.length===1?'festival':'festivals'} · {datedCount} with published dates</p></div><label className="festivalSort"><span>Sort</span><select value={sort} onChange={e=>setSort(e.target.value)}><option value="date">Date</option><option value="name">A–Z</option></select></label></div>
     <div className="festivalScope" role="group" aria-label="Festival browsing mode">{[['month','This month'],['year','Full year'],['day','Selected day'],['saved','My Festivals ('+favoriteIds.length+')']].map(([id,label])=><button key={id} type="button" aria-pressed={scope===id} onClick={()=>changeScope(id)}>{id==='saved'&&<Heart size={14}/>} {label}</button>)}</div>
     {entries.length?<><div className="festivalResultGrid">{entries.slice(0,limit).map(item=><FestivalCard key={item.festival.id+(item.occurrence?.startDate||'seasonal')} entry={item} today={today} favorite={favoriteIds.includes(item.festival.id)} onFavorite={toggleFavorite} onOpen={openDetails}/>)}</div>{limit<entries.length&&<div className="festivalMoreResults"><button type="button" className="festivalSecondaryButton" onClick={()=>setLimit(n=>n+pageSize)}>Show more festivals <ChevronDown size={16}/></button><small>Showing {Math.min(limit,entries.length)} of {entries.length}</small></div>}</>:<div className="festivalEmpty"><CalendarDays size={34}/><h3>{scope==='saved'?'No saved festivals match':'No festivals match these filters'}</h3><p>{scope==='day'?'Choose another highlighted day or browse the full month.':'Try a different state, period, or search.'}</p><button className="festivalSecondaryButton" type="button" onClick={scope==='day'?()=>changeScope('month'):clearFilters}>{scope==='day'?'Browse this month':'Clear filters'}</button></div>}
     <p className="festivalCatalogueNote">Festival dates can vary by locality, lunar calendar and moon sighting. Seasonal profiles without a confirmed date are shown separately from calendar markers. Official calendars and photo credits are linked in each detail profile.</p>
    </section>
   </div>
   <RegionalFestivalAI/>
  </main>
  {entry&&<FestivalDetail entry={entry} today={today} year={year} isFavorite={favoriteIds.includes(entry.festival.id)} onFavorite={toggleFavorite} onClose={closeDetails} onOpen={openDetails} onState={goState} records={records}/>}
 </div>;
}
