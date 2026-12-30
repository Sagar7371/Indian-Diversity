import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link,useLocation } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUpDown, MapPin, Compass, Route as RouteIcon, Clock3, Ruler, LoaderCircle } from 'lucide-react';
import './travelGuide.css';
import TripSharePanel from './TripSharePanel.jsx';
import TransportOptionsPanel from './TransportOptionsPanel.jsx';
import { states as culturalStates } from '../stateData.js';

const apiBase = (import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? 'http://localhost:5000' : '')).replace(/\/$/, '');
// A named travel hub avoids searching in an unpopulated state's geographic centre.
const travelHubs = {
  'Andhra Pradesh':'Tirupati', 'Arunachal Pradesh':'Tawang', Assam:'Guwahati',
  Bihar:'Bodh Gaya', Chhattisgarh:'Raipur', Goa:'Panaji', Gujarat:'Ahmedabad',
  Haryana:'Kurukshetra', 'Himachal Pradesh':'Shimla', 'Jammu and Kashmir':'Srinagar',
  Jharkhand:'Ranchi', Karnataka:'Mysuru', Kerala:'Kochi', 'Madhya Pradesh':'Bhopal',
  Maharashtra:'Mumbai', Manipur:'Imphal', Meghalaya:'Shillong', Mizoram:'Aizawl',
  Nagaland:'Kohima', Odisha:'Puri', Punjab:'Amritsar', Rajasthan:'Jaipur',
  Sikkim:'Gangtok', 'Tamil Nadu':'Madurai', Telangana:'Hyderabad', Tripura:'Agartala',
  'Uttar Pradesh':'Agra', Uttarakhand:'Dehradun', 'West Bengal':'Kolkata'
};

async function travelRequest(path, params, signal) {
  const response = await fetch(`${apiBase}/api/travel/${path}?${new URLSearchParams(params)}`, { signal });
  const data = await response.json().catch(() => null);
  if (response.status === 429) throw new Error('Too many travel searches. Please wait a few minutes and try again.');
  if (!response.ok || !data || data.success === false) throw new Error(data?.error || 'Travel data is temporarily unavailable. Please try again.');
  return data;
}

let leafletPromise;
function loadLeaflet() {
  if (window.L) return Promise.resolve(window.L);
  if (!leafletPromise) leafletPromise = new Promise((resolve, reject) => {
    if (!document.querySelector('link[data-travel-leaflet]')) {
      const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'; link.dataset.travelLeaflet = 'true'; document.head.appendChild(link);
    }
    const existing = document.querySelector('script[data-travel-leaflet]');
    if (existing) { existing.addEventListener('load', () => resolve(window.L), { once:true }); existing.addEventListener('error', reject, { once:true }); return; }
    const script = document.createElement('script'); script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'; script.async = true; script.dataset.travelLeaflet = 'true'; script.onload = () => resolve(window.L); script.onerror = () => reject(new Error('The interactive map library could not be loaded.')); document.head.appendChild(script);
  });
  return leafletPromise;
}

function LocationField({ label, value, onChange, selected, onSelect, placeholder }) {
  const id = useId();
  const [suggestions, setSuggestions] = useState([]);
  const [busy, setBusy] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    setSuggestions([]); setSearchError(''); setBusy(false);
    if (selected?.display_name === value || value.trim().length < 3) return undefined;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setBusy(true);
      try {
        const data = await travelRequest('geocode', {q:value.trim()}, controller.signal);
        if (!controller.signal.aborted) {
          setSuggestions(data.results || []);
          if (!data.results?.length) setSearchError('No matching locations. Try a nearby city.');
        }
      } catch (error) {
        if (!controller.signal.aborted) setSearchError(error.message || 'Location search is unavailable.');
      } finally {
        if (!controller.signal.aborted) setBusy(false);
      }
    }, 1000);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [value, selected, attempt]);
  return <div className="travelField travelLocationField">
    <label htmlFor={id}>{label}</label>
    <div className="travelLocationInput"><MapPin size={17} aria-hidden="true"/><input id={id} value={value} onChange={(event) => { onChange(event.target.value); onSelect(null); }} placeholder={placeholder} autoComplete="off" aria-label={label} maxLength={120} onKeyDown={(event)=>{if(event.key==='Escape')setSuggestions([]);}}/></div>
    {suggestions.length > 0 && <div className="travelSuggestions" aria-label={label+' location suggestions'}>{suggestions.map((item) => <button key={item.place_id} type="button" onClick={() => { onChange(item.display_name); onSelect(item); setSuggestions([]); }}><strong>{item.name || item.display_name.split(',')[0]}</strong><small>{item.display_name}</small></button>)}</div>}
    {busy && <small className="travelFieldBusy" role="status">Finding locations…</small>}
    {searchError && <div className="travelFieldBusy" role="status">{searchError} <button type="button" onClick={()=>setAttempt(n=>n+1)}>Retry</button></div>}
  </div>;
}

export default function TravelGuidePage() {
  const location=useLocation();
  const [fromText,setFromText]=useState(''); const [toText,setToText]=useState(()=>new URLSearchParams(location.search).get('destination')?.slice(0,120)||'');
  const [from,setFrom]=useState(null); const [to,setTo]=useState(null);
  const [travelDate,setTravelDate]=useState(''); const [mode,setMode]=useState('car');
  const [routeData,setRouteData]=useState(null); const [selectedRoute,setSelectedRoute]=useState(0);
  const [loading,setLoading]=useState(false); const [status,setStatus]=useState('');
  const [activeState,setActiveState]=useState('Uttar Pradesh'); const [places,setPlaces]=useState([]); const [selectedPlace,setSelectedPlace]=useState(null); const [placesLoading,setPlacesLoading]=useState(false); const [placesError,setPlacesError]=useState('');
  const [placePhotos,setPlacePhotos]=useState([]); const [photosLoading,setPhotosLoading]=useState(false); const [photosError,setPhotosError]=useState(''); const [activePhotoIndex,setActivePhotoIndex]=useState(0);
  const [mapReady,setMapReady]=useState(false); const [mapError,setMapError]=useState('');
  const [travelHub,setTravelHub]=useState(travelHubs['Uttar Pradesh']);
  const [refreshCount,setRefreshCount]=useState(0);
  const [savedPlaces,setSavedPlaces]=useState(()=>{try{const items=JSON.parse(localStorage.getItem('indian-diversity-saved-travel-places')||'[]');return Array.isArray(items)?items:[];}catch{return [];}});
  const [weather,setWeather]=useState(null); const [weatherLoading,setWeatherLoading]=useState(false); const [weatherError,setWeatherError]=useState('');
  const [tripDays,setTripDays]=useState('3'); const [budget,setBudget]=useState({transport:'3000',stay:'5000',food:'2000',activities:'1500',other:'1000'}); const [placeFilter,setPlaceFilter]=useState('all'); const [roadTripStops,setRoadTripStops]=useState([]);
  const routeRequest=useRef(null);
  const mapNode=useRef(null); const mapRef=useRef(null); const routeLayers=useRef([]); const placeLayers=useRef([]);
  const selected=routeData?.routes?.[selectedRoute];
  useEffect(()=>{
    if(!mapReady||!mapNode.current||typeof ResizeObserver==='undefined')return;
    const observer=new ResizeObserver(()=>mapRef.current?.invalidateSize({pan:false}));
    observer.observe(mapNode.current);
    return ()=>observer.disconnect();
  },[mapReady]);
  useEffect(()=>{
    if(!selectedPlace){setPlacePhotos([]);setPhotosError('');setActivePhotoIndex(0);setPhotosLoading(false);return undefined;}
    const controller=new AbortController();
    setPlacePhotos([]);setPhotosError('');setActivePhotoIndex(0);setPhotosLoading(true);
    const query=[selectedPlace.name,activeState,'India'].filter(Boolean).join(' ');
    travelRequest('place-photos',{q:query,name:selectedPlace.name,lat:selectedPlace.lat,lon:selectedPlace.lon,article:selectedPlace.wikipedia||''},controller.signal)
      .then((data)=>{if(!controller.signal.aborted)setPlacePhotos(data.results||[]);})
      .catch((error)=>{if(!controller.signal.aborted)setPhotosError(error.message||'Could not load destination photos.');})
      .finally(()=>{if(!controller.signal.aborted)setPhotosLoading(false);});
    return ()=>controller.abort();
  },[selectedPlace,activeState]);
  useEffect(() => {
    let active=true;
    loadLeaflet().then((L) => {
      if (!active || !mapNode.current || mapRef.current) return;
      const map=L.map(mapNode.current,{scrollWheelZoom:false}).setView([22.8,79.0],5);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap contributors'}).addTo(map);
      mapRef.current=map; setMapReady(true);
    }).catch((error)=>{if(active)setMapError(error.message);});
    return ()=>{active=false; routeLayers.current=[];placeLayers.current=[];if(mapRef.current){mapRef.current.remove();mapRef.current=null;}};
  },[]);
  useEffect(() => {
    const L=window.L; const map=mapRef.current;
    if(!L || !map || !mapReady) return;
    routeLayers.current.forEach((layer)=>map.removeLayer(layer)); routeLayers.current=[];
    if(!routeData || !from || !to) return;
    const bounds=[];
    routeData.routes.forEach((route,index)=>{
      const coordinates=route.geometry.coordinates.map(([lon,lat])=>[lat,lon]);
      const line=L.polyline(coordinates,{color:index===selectedRoute?'#286e72':'#8d9a9d',weight:index===selectedRoute?6:4,opacity:index===selectedRoute ? .95 : .48,dashArray:index===selectedRoute?null:'7 8'}).addTo(map);
      routeLayers.current.push(line);
      if(index===selectedRoute) bounds.push(...coordinates);
    });
    const popup=(text)=>{const element=document.createElement('span');element.textContent=text;return element;};
    const start=L.marker([from.lat,from.lon]).bindPopup(popup(`Start: ${from.display_name}`)).addTo(map);
    const end=L.marker([to.lat,to.lon]).bindPopup(popup(`Destination: ${to.display_name}`)).addTo(map);
    routeLayers.current.push(start,end);
    if(bounds.length) map.fitBounds(L.latLngBounds(bounds),{padding:[35,35]});
  },[routeData,selectedRoute,from,to,mapReady]);
  useEffect(()=>{
    const L=window.L;const map=mapRef.current;
    if(!L||!map||!mapReady)return;
    placeLayers.current.forEach((layer)=>map.removeLayer(layer));placeLayers.current=[];
    const bounds=[];
    places.forEach((place)=>{
      const isSelected=selectedPlace?.id===place.id;
      const marker=L.circleMarker([place.lat,place.lon],{radius:isSelected?9:6,color:isSelected?'#9b3f75':'#176e73',weight:2,fillColor:isSelected?'#e5a4ca':'#58b8ad',fillOpacity:.9});
      marker.bindPopup(`<strong>${String(place.name).replace(/[&<>"]/g,'')}</strong><br/>${String(place.category).replace(/[&<>"]/g,'')}`);
      marker.on('click',()=>setSelectedPlace(place));
      marker.addTo(map);placeLayers.current.push(marker);bounds.push([place.lat,place.lon]);
    });
    if(bounds.length&&!routeData)map.fitBounds(L.latLngBounds(bounds),{padding:[28,28],maxZoom:13});
    return ()=>{placeLayers.current.forEach((layer)=>map.removeLayer(layer));placeLayers.current=[];};
  },[places,selectedPlace,routeData,mapReady]);
  useEffect(()=>{
    routeRequest.current?.abort();
    setRouteData(null);setStatus('');setLoading(false);
    return ()=>routeRequest.current?.abort();
  },[from,to,mode,roadTripStops]);
  const searchRoute=async(event)=>{
    event.preventDefault(); setStatus('');
    if(!from || !to){setStatus('Choose both locations from the autocomplete suggestions so their coordinates can be verified.');return;}
    if(from.place_id===to.place_id){setStatus('Choose two different locations.');return;}
    if(mode!=='car'){setStatus(`${mode[0].toUpperCase()+mode.slice(1)} timetable or dedicated routing data is not connected yet. No road route will be shown as a substitute.`);setRouteData(null);return;}
    routeRequest.current?.abort();const controller=new AbortController();routeRequest.current=controller;
    setLoading(true); setRouteData(null);
    try{
      const params=new URLSearchParams({fromLat:from.lat,fromLon:from.lon,toLat:to.lat,toLon:to.lon,mode,stops:JSON.stringify(roadTripStops.map(({lat,lon})=>({lat,lon})))});
      const data=await travelRequest('route',params,controller.signal);
      if(!data.routes?.length) throw new Error('No road route was returned for these locations.');
      if(!controller.signal.aborted){setRouteData(data);setSelectedRoute(0);}
    }catch(error){if(!controller.signal.aborted)setStatus(error.message||'Route search failed. Please try again.');}
    finally{if(!controller.signal.aborted)setLoading(false);}
  };
  const swap=()=>{setFromText(toText);setToText(fromText);setFrom(to);setTo(from);setRouteData(null);setStatus('');};
  useEffect(()=>{try{localStorage.setItem('indian-diversity-saved-travel-places',JSON.stringify(savedPlaces));}catch{}},[savedPlaces]);
  const isSaved=(place)=>savedPlaces.some((item)=>item.id===place.id);
  const toggleSaved=(place)=>setSavedPlaces((items)=>items.some((item)=>item.id===place.id)?items.filter((item)=>item.id!==place.id):[...items,{id:place.id,name:place.name,category:place.category,state:activeState,lat:place.lat,lon:place.lon}]);
  const exportItinerary=()=>{const rows=itineraryDays.map((day)=>'Day '+day.day+':\n'+(day.attractions.length?day.attractions.map((place)=>'- '+place.name).join('\n'):'- '+chosenState.heritage+'\n- '+chosenState.food+'\n- '+chosenState.festival+' and '+chosenState.dance)+(day.food?'\n- Food stop: '+day.food.name:'')).join('\n\n');const content=tripDays+'-day '+chosenState.name+' travel itinerary\nGenerated by Indian Diversity\n\n'+rows+'\n\nEstimated budget: INR '+budgetTotal.toLocaleString('en-IN')+'\nPlease verify opening hours and local travel conditions before departure.';const blob=new Blob([content],{type:'text/plain;charset=utf-8'});const url=URL.createObjectURL(blob);const anchor=document.createElement('a');anchor.href=url;anchor.download=chosenState.name.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'-itinerary.txt';document.body.appendChild(anchor);anchor.click();anchor.remove();URL.revokeObjectURL(url);};
  const formatDistance=(meters)=>(meters/1000).toLocaleString('en-IN',{maximumFractionDigits:1})+' km';
  const formatDuration=(seconds)=>{const totalMinutes=Math.round(seconds/60);const hours=Math.floor(totalMinutes/60);const minutes=totalMinutes%60;return hours? `${hours} hr ${minutes} min`:`${minutes} min`;};
  const directions=useMemo(()=>selected?.legs?.flatMap((leg)=>leg.steps||[])||[],[selected]);
  const chosenState=culturalStates.find((item)=>item.name===activeState)||culturalStates[0];
  const budgetTotal=Object.values(budget).reduce((sum,value)=>sum+Math.max(0,Number(value)||0),0);
  const distanceKm=(a,b)=>{const radians=(degrees)=>degrees*Math.PI/180;const dLat=radians(Number(b.lat)-Number(a.lat));const dLon=radians(Number(b.lon)-Number(a.lon));const lat1=radians(Number(a.lat));const lat2=radians(Number(b.lat));const h=Math.sin(dLat/2)**2+Math.cos(lat1)*Math.cos(lat2)*Math.sin(dLon/2)**2;return 6371*2*Math.atan2(Math.sqrt(h),Math.sqrt(1-h));};
  const nearbyAttractions=useMemo(()=>{if(!selectedPlace)return [];return places.filter((place)=>place.id!==selectedPlace.id&&['attraction','museum','viewpoint'].some((kind)=>(place.category||'').toLowerCase().includes(kind))).map((place)=>({...place,distance:distanceKm(selectedPlace,place)})).filter((place)=>Number.isFinite(place.distance)&&place.distance<=30).sort((a,b)=>a.distance-b.distance).slice(0,5);},[places,selectedPlace]);
  const filteredPlaces=places.filter((place)=>placeFilter==='all'||(place.category||'').toLowerCase().includes(placeFilter));
  const attractionPlaces=places.filter((place)=>['attraction','museum','viewpoint'].some((kind)=>(place.category||'').toLowerCase().includes(kind)));
  const foodPlaces=places.filter((place)=>['restaurant','cafe'].some((kind)=>(place.category||'').toLowerCase().includes(kind)));
  const itineraryDays=Array.from({length:Number(tripDays)},(_,index)=>({day:index+1,attractions:attractionPlaces.slice(index*2,index*2+2),food:foodPlaces[index]||null}));
  const providerLinks=()=>{
    const origin=encodeURIComponent(fromText.trim()),destination=encodeURIComponent(toText.trim());
    const mapMode=mode==='bike'?'bicycling':'walking';
    if(mode==='bike'||mode==='walking') return [{label:mode==='bike'?'Open cycling directions':'Open walking directions',url:`https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}&travelmode=${mapMode}`}];
    if(mode==='train') return [{label:'IRCTC train search',url:'https://www.irctc.co.in/nget/train-search'}];
    if(mode==='bus') return [{label:'redBus',url:'https://www.redbus.in/'}];
    if(mode==='flight') return [{label:'Google Flights',url:`https://www.google.com/travel/flights?q=${encodeURIComponent('Flights from '+fromText+' to '+toText)}`}];
    return [];
  };
  const loadStateTravel=(name)=>{
    if(name!==activeState){setSelectedPlace(null);setPlaceFilter('all');}
    setActiveState(name);setRefreshCount(n=>n+1);
  };
  useEffect(()=>{
    const controller=new AbortController();
    const hub=travelHubs[activeState]||activeState;
    setTravelHub(hub);setPlaces([]);setWeather(null);setPlacesError('');setWeatherError('');
    setPlacesLoading(true);setWeatherLoading(true);
    (async()=>{
      try {
        const geo=await travelRequest('geocode',{q:`${hub}, ${activeState}, India`},controller.signal);
        if(!geo.results?.length) throw new Error('Could not locate this destination. Try refreshing.');
        const point=geo.results[0];
        if(controller.signal.aborted)return;
        setTravelHub(point.name||hub);
        const coordinates={lat:point.lat,lon:point.lon};
        await Promise.allSettled([
          travelRequest('places',{...coordinates,radius:15000},controller.signal)
            .then(data=>{if(!controller.signal.aborted)setPlaces(data.results||[]);})
            .catch(error=>{if(!controller.signal.aborted)setPlacesError(error.message);})
            .finally(()=>{if(!controller.signal.aborted)setPlacesLoading(false);}),
          travelRequest('weather',coordinates,controller.signal)
            .then(data=>{if(!controller.signal.aborted)setWeather(data);})
            .catch(error=>{if(!controller.signal.aborted)setWeatherError(error.message);})
            .finally(()=>{if(!controller.signal.aborted)setWeatherLoading(false);})
        ]);
      } catch(error) {
        if(!controller.signal.aborted){
          setPlacesError(error.message);setWeatherError(error.message);
          setPlacesLoading(false);setWeatherLoading(false);
        }
      }
    })();
    return ()=>controller.abort();
  },[activeState,refreshCount]);
  const modalOpen=Boolean(selectedPlace);
  useEffect(()=>{
    if(!modalOpen)return;
    const previousFocus=document.activeElement;
    const previousOverflow=document.body.style.overflow;
    document.body.style.overflow='hidden';
    const close=document.querySelector('.travelPlaceModalClose');
    close?.focus();
    const onKey=(event)=>{
      if(event.key==='Escape')setSelectedPlace(null);
      if(event.key==='Tab'){
        const items=[...document.querySelectorAll('.travelPlaceModal button:not(:disabled),.travelPlaceModal a[href]')];
        if(!items.length)return;
        if(event.shiftKey&&document.activeElement===items[0]){event.preventDefault();items.at(-1).focus();}
        else if(!event.shiftKey&&document.activeElement===items.at(-1)){event.preventDefault();items[0].focus();}
      }
    };
    window.addEventListener('keydown',onKey);
    return ()=>{window.removeEventListener('keydown',onKey);document.body.style.overflow=previousOverflow;previousFocus?.focus?.();};
  },[modalOpen]);
  return <div className="travelGuidePage">
    <header className="travelGuideNav">
      <Link className="travelGuideBrand" to="/"><span className="travelGuideBrandMark"><Compass size={19} aria-hidden="true"/></span>INDIAN DIVERSITY</Link>
      <nav className="travelGuideNavLinks" aria-label="Travel navigation"><Link to="/"><ArrowLeft size={15}/> Explore Culture</Link><Link className="travelGuideNavCta" to="/travel-guide" aria-current="page"><Compass size={15}/> Travel Guide</Link></nav>
    </header>
    <section className="travelGuideHero"><div className="travelGuideHeroContent"><div className="travelGuideEyebrow">CULTURE • LANDSCAPES • JOURNEYS</div><h1>Explore India,<br/><em>one journey at a time.</em></h1><p>Discover destinations, plan routes and make every journey memorable.</p></div></section>
    <div className="travelSearchWrap"><form className="travelSearchPanel" onSubmit={searchRoute}>
      <div className="travelSearchPanelTop"><h2><RouteIcon size={22} aria-hidden="true"/> Plan your journey</h2><span>Route finder · India</span></div>
      <div className="travelSearchGrid">
        <LocationField label="FROM" value={fromText} onChange={setFromText} selected={from} onSelect={setFrom} placeholder="Starting city or place"/>
        <button className="travelSwapButton" type="button" onClick={swap} aria-label="Swap locations"><ArrowUpDown size={18}/></button>
        <LocationField label="TO" value={toText} onChange={setToText} selected={to} onSelect={setTo} placeholder="Where are you going?"/>
        <div className="travelField travelDateField"><label htmlFor="travel-date">TRAVEL DATE</label><input id="travel-date" type="date" min={new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10)} value={travelDate} onChange={(e)=>setTravelDate(e.target.value)}/></div>
        <div className="travelField travelModeField"><label htmlFor="travel-mode">TRAVEL MODE</label><select id="travel-mode" value={mode} onChange={(e)=>{setMode(e.target.value);setRouteData(null);}}><option value="car">Car</option><option value="bike">Bike</option><option value="bus">Bus</option><option value="train">Train</option><option value="flight">Flight</option><option value="walking">Walking</option></select></div>
        <button className="travelSearchButton" type="submit" disabled={loading}>{loading?<><LoaderCircle size={16}/> Finding…</>:<>Search route <ArrowRight size={16}/></>}</button>
      </div>
      <p className="travelHelper">Start typing any Indian city, town, landmark or address and select a verified suggestion. Road routing currently uses the driving profile.</p>
    </form></div>
    <main className="travelShell travelContent">
      <section aria-labelledby="route-heading"><div className="travelSectionHeading"><div><div className="eyebrow">YOUR JOURNEY, MAPPED</div><h2 id="route-heading">Route finder</h2></div><p>Explore the road network with a live map, route alternatives and turn-by-turn instructions returned by the routing service.</p></div>
        {status&&<div className={status.toLowerCase().includes('not connected')||status.toLowerCase().includes('choose')?'travelStatus':'travelStatus error'} role="status">{status}</div>}
        {mode!=='car'&&<div className="travelProviderPanel"><strong>Continue with a mode-specific provider</strong><p>Live timetables and ticket availability are not available inside this page. Open the relevant provider to check current options.</p>{providerLinks().map((provider)=><a key={provider.label} href={provider.url} target="_blank" rel="noreferrer">{provider.label} <ArrowRight size={13}/></a>)}</div>}
        <div className="travelRouteLayout"><div className="travelMapCard"><div ref={mapNode} className="travelMap" aria-label="Interactive route map"/>{(!mapReady||(!routeData&&places.length===0))&&<div className="travelMapLoading" role="status">{mapError||(!mapReady?'Loading the interactive map…':placesLoading?'Finding nearby places…':'Choose a destination or search a route to map your journey.')}</div>}</div>
          <aside className="travelRouteCard"><h3>{selected?'Your road journey':'Journey details'}</h3><p>{selected?`${from?.display_name?.split(',')[0]} to ${to?.display_name?.split(',')[0]}`:'Choose two locations above to calculate a real route.'}</p>
            {selected?<><div className="travelRouteMetrics"><div className="travelMetric"><Ruler size={17} aria-hidden="true"/><strong>{formatDistance(selected.distance)}</strong><span>Road distance</span></div><div className="travelMetric"><Clock3 size={17} aria-hidden="true"/><strong>{formatDuration(selected.duration)}</strong><span>Estimated drive</span></div></div><h4>Available routes ({routeData.routes.length})</h4><div className="travelAlternatives">{routeData.routes.map((route,index)=><button key={index} className={selectedRoute===index?'travelAlternative active':'travelAlternative'} type="button" onClick={()=>setSelectedRoute(index)} aria-pressed={selectedRoute===index}><span><strong>Route {index+1}</strong><small>{route.summary||'Road route'}</small></span><span><strong>{formatDistance(route.distance)}</strong><small>{formatDuration(route.duration)}</small></span></button>)}</div><div className="travelDirections"><h4>Turn-by-turn directions</h4><ol>{directions.map((step,index)=><li key={index}>{step.instruction} · {formatDistance(step.distance)}</li>)}</ol></div></>:<div className="travelModeNote">Distances and durations appear only after the routing provider returns a valid route. Traffic, closures and real-time conditions are not included in this estimate.</div>}
          </aside>
        </div>
        <TransportOptionsPanel from={from} to={to} />
      </section>
      <section className="travelDiscoveryIntro">
        <div className="travelSectionHeading"><div><div className="eyebrow">DISCOVER INDIA</div><h2>Choose a state to explore.</h2></div><p>Destination ideas are connected to the same cultural state records used by Indian Diversity.</p></div>
        <div className="travelMobileDestination"><label htmlFor="travel-state-select">Choose a state</label><select id="travel-state-select" value={activeState} onChange={event=>loadStateTravel(event.target.value)}>{culturalStates.map(item=><option key={item.name} value={item.name}>{item.name}</option>)}</select></div>
        <div className="travelDestinationGrid">{culturalStates.map((item)=><button type="button" key={item.name} className={activeState===item.name?'travelDestinationCard active':'travelDestinationCard'} aria-pressed={activeState===item.name} onClick={()=>loadStateTravel(item.name)}><span>{item.region}</span><strong>{item.name}</strong><small>{item.heritage}</small><ArrowRight className="travelDestinationArrow" size={16} aria-hidden="true"/></button>)}</div>
        <div className="travelStateDetail"><div className="travelStateCulture"><div className="eyebrow">CULTURE CONNECTION</div><h3>{chosenState.name}</h3><p><b>Heritage:</b> {chosenState.heritage}</p><p><b>Food:</b> {chosenState.food}</p><p><b>Festival:</b> {chosenState.festival}</p><p><b>Dance:</b> {chosenState.dance}</p><p><b>Languages:</b> {chosenState.languages}</p></div>
          <div className="travelLivePanel"><div className="travelLiveHeading"><div><h3>Places to explore</h3><p className="travelHubLabel"><MapPin size={13}/> Within 15 km of {travelHub}</p></div><button type="button" onClick={()=>loadStateTravel(activeState)} disabled={placesLoading||weatherLoading}>Refresh</button></div><div className="travelPlaceFilters">{[['all','All'],['attraction','Attractions'],['museum','Museums'],['viewpoint','Viewpoints'],['hotel','Hotels'],['restaurant','Restaurants'],['cafe','Cafes']].map(([value,label])=><button key={value} type="button" className={placeFilter===value?'active':''} aria-pressed={placeFilter===value} onClick={()=>setPlaceFilter(value)}>{label}</button>)}</div>{placesLoading?<p className="travelMuted">Finding mapped places…</p>:placesError?<p className="travelError">{placesError}</p>:filteredPlaces.length?<div className="travelPlaceList">{filteredPlaces.map((place)=><article key={place.id}><strong>{place.name}</strong><span>{place.category}</span>{place.address&&<small>{place.address}</small>}{place.cuisine&&<small>Cuisine: {place.cuisine}</small>}{place.opening_hours&&<small>Hours: {place.opening_hours}</small>}<div className="travelPlaceActions"><button type="button" onClick={()=>setSelectedPlace(place)}>View details</button><button type="button" className={isSaved(place)?'saved':''} onClick={()=>toggleSaved(place)}>{isSaved(place)?'♥ Saved':'♡ Save'}</button><a href={`https://www.openstreetmap.org/?mlat=${place.lat}&mlon=${place.lon}#map=16/${place.lat}/${place.lon}`} target="_blank" rel="noreferrer">View map</a>{place.website&&<a href={place.website} target="_blank" rel="noreferrer">Website</a>}</div><button type="button" disabled={roadTripStops.some((stop)=>stop.id===place.id)||roadTripStops.length>=5} onClick={()=>setRoadTripStops((items)=>[...items,{...place,display_name:place.name+', '+activeState}])}>{roadTripStops.some((stop)=>stop.id===place.id)?'Added to road trip':'Add as road-trip stop'}</button></article>)}</div>:<p className="travelMuted">No mapped places found for this category in the selected area.</p>}</div>
          <div className="travelWeatherPanel"><div className="eyebrow">WEATHER SNAPSHOT</div><h3>{travelHub}</h3>{weatherLoading?<p className="travelMuted">Loading forecast…</p>:weatherError?<p className="travelError">{weatherError}</p>:weather?<><strong className="travelTemperature">{Math.round(weather.current.temperature)}°C</strong><p>{weather.current.description}</p><small>Feels like {Math.round(weather.current.apparent_temperature)}°C · Wind {Math.round(weather.current.wind_speed)} km/h</small><div className="travelForecast">{weather.daily.slice(0,3).map((day)=><span key={day.date}>{day.date}<b>{Math.round(day.max)}° / {Math.round(day.min)}°</b></span>)}</div></>:<p className="travelMuted">Choose a state to view its weather.</p>}</div>
        </div>
      </section>
      <section className="travelPlannerSection"><div className="travelSectionHeading"><div><div className="eyebrow">BUILD YOUR TRIP</div><h2>Road trip, itinerary & budget.</h2></div><p>Add mapped places as intermediate stops. Select start and destination above to calculate a route through them.</p></div><div className="travelSavedPlacesCard"><div><h3>Saved destinations</h3><span>{savedPlaces.length} saved</span></div>{savedPlaces.length?<ul>{savedPlaces.map((place)=><li key={place.id}><button type="button" onClick={()=>{loadStateTravel(place.state);setSelectedPlace(place);}}>{place.name} <small>{place.state} · {place.category}</small></button><button type="button" onClick={()=>setSavedPlaces((items)=>items.filter((item)=>item.id!==place.id))} aria-label={`Remove ${place.name} from saved destinations`}>Remove</button></li>)}</ul>:<p className="travelMuted">Save places from the explorer to build a personal shortlist. Your saved destinations stay in this browser.</p>}</div><div className="travelRoadTripCard"><div><h3>Your road-trip stops</h3><p>Up to five mapped stops can be included between your start and destination.</p></div>{roadTripStops.length?<ol>{roadTripStops.map((stop,index)=><li key={stop.id}><span>{index+1}. {stop.name}</span><button type="button" onClick={()=>setRoadTripStops((items)=>items.filter((item)=>item.id!==stop.id))}>Remove</button></li>)}</ol>:<p className="travelMuted">No stops added yet. Add an attraction, hotel or restaurant from Places to explore.</p>}<button type="button" className="travelClearStops" disabled={!roadTripStops.length} onClick={()=>setRoadTripStops([])}>Clear stops</button></div>
        <TripSharePanel from={from} to={to} stops={roadTripStops} />
        <div className="travelPlannerGrid"><div className="travelItineraryCard"><label htmlFor="travel-days">Trip duration</label><select id="travel-days" value={tripDays} onChange={(event)=>setTripDays(event.target.value)}>{['1','2','3','5','7'].map((day)=><option key={day} value={day}>{day} {day==='1'?'day':'days'}</option>)}</select><h3>{tripDays}-day {chosenState.name} inspiration</h3><button className="travelExportButton" type="button" onClick={exportItinerary}>Download itinerary (.txt)</button><ol>{itineraryDays.map((day)=>{const fallback=[['Explore heritage',chosenState.heritage],['Taste local cuisine',chosenState.food],['Experience local culture',chosenState.festival+' · '+chosenState.dance],['Meet the traditions',chosenState.languages],['Explore regional crafts',chosenState.art]][(day.day-1)%5];return <li key={day.day}><b>Day {day.day}: {day.attractions.length?'Mapped places to visit':fallback[0]}</b>{day.attractions.length?day.attractions.map((place)=><span key={place.id}>{place.name}</span>):<span>{fallback[1]} (cultural suggestion)</span>}{day.food&&<span>Food stop: {day.food.name}</span>}</li>})}</ol><small>{attractionPlaces.length?'Attractions are taken from mapped OpenStreetMap records.':'Select a state and load mapped places to generate an itinerary from real listed attractions.'} Confirm opening hours, local transport and travel times before departure.</small></div>
          <div className="travelBudgetCard"><h3>Trip budget estimator</h3><p>Enter your expected total spend in INR.</p><div className="travelBudgetFields">{Object.entries({transport:'Transport',stay:'Stay',food:'Food',activities:'Activities',other:'Other'}).map(([key,label])=><label key={key}>{label}<input type="number" min="0" value={budget[key]} onChange={(event)=>setBudget((current)=>({...current,[key]:event.target.value}))}/></label>)}</div><div className="travelBudgetTotal"><span>Estimated total</span><strong>₹{budgetTotal.toLocaleString('en-IN')}</strong></div></div>
        </div>
      </section>
      <div className="travelPhaseNote">Data transparency: nearby places are OpenStreetMap mapped features around the named travel hub, not the entire state; weather is an Open-Meteo forecast for that hub; state culture comes from Indian Diversity's existing state data. Budget values are user-entered estimates. No hotel room availability, restaurant ratings, ticket prices, train/flight schedules or traffic data are invented. Saved destinations are stored locally in this browser; itinerary export downloads a text file. Dedicated bus, train, flight, bike and walking providers are not connected yet.</div>
    </main>
    {selectedPlace&&<div className="travelPlaceModalBackdrop" role="presentation" onMouseDown={(event)=>{if(event.target===event.currentTarget)setSelectedPlace(null);}}><section className="travelPlaceModal" role="dialog" aria-modal="true" aria-labelledby="travel-place-title"><button className="travelPlaceModalClose" type="button" onClick={()=>setSelectedPlace(null)} aria-label="Close place details">×</button><div className="eyebrow">DESTINATION DETAILS · {activeState.toUpperCase()}</div><h2 id="travel-place-title">{selectedPlace.name}</h2><span className="travelPlaceModalCategory">{selectedPlace.category}</span>{(placePhotos.length>0||selectedPlace.image)&&<div className="travelPhotoGallery"><div className="travelPhotoGalleryMain">{placePhotos.length>0?<img src={placePhotos[activePhotoIndex]?.thumbUrl||placePhotos[activePhotoIndex]?.url} alt={placePhotos[activePhotoIndex]?.title||selectedPlace.name} loading="lazy"/>:<img src={selectedPlace.image} alt={selectedPlace.name} loading="lazy"/>}</div>{placePhotos.length>0?<><div className="travelPhotoThumbs" aria-label="Destination photo gallery">{placePhotos.map((photo,index)=><button type="button" key={photo.title} className={activePhotoIndex===index?'active':''} onClick={()=>setActivePhotoIndex(index)} aria-label={`Show photo ${index+1}: ${photo.title}`}><img src={photo.thumbUrl||photo.url} alt="" loading="lazy"/></button>)}</div><p className="travelPhotoCredit">Photo: {placePhotos[activePhotoIndex]?.artist||'Wikimedia Commons contributor'} · License: {placePhotos[activePhotoIndex]?.license||'See source'} · <a href={placePhotos[activePhotoIndex]?.sourceUrl} target="_blank" rel="noreferrer">View source</a></p></>:<p className="travelPhotoCredit">Photo provided in OpenStreetMap place data.</p>}</div>}{photosLoading&&<p className="travelPhotoState">Finding destination photos…</p>}{!photosLoading&&!photosError&&placePhotos.length===0&&!selectedPlace.image&&<p className="travelPhotoState">No additional photos were found for this place.</p>}{photosError&&<p className="travelPhotoState">{photosError} {selectedPlace.image?'Showing the available mapped photo instead.':'No mapped photo is available for this place.'}</p>}<p className="travelPlaceModalIntro">Mapped place information from OpenStreetMap. Details are shown only when the map data provider supplies them.</p>{nearbyAttractions.length>0&&<section className="travelNearbyModal"><div className="eyebrow">EXPLORE AROUND HERE</div><h3>Nearby attractions</h3><p>Other mapped attractions within 30 km, sorted by straight-line distance.</p><div className="travelNearbyModalList">{nearbyAttractions.map((place)=><button type="button" key={place.id} onClick={()=>setSelectedPlace(place)}><span><strong>{place.name}</strong><small>{place.category}</small></span><b>{place.distance.toFixed(1)} km</b></button>)}</div></section>}<dl>{selectedPlace.address&&<div><dt>Address</dt><dd>{selectedPlace.address}</dd></div>}{selectedPlace.cuisine&&<div><dt>Cuisine</dt><dd>{selectedPlace.cuisine}</dd></div>}{selectedPlace.opening_hours&&<div><dt>Opening hours</dt><dd>{selectedPlace.opening_hours}</dd></div>}{selectedPlace.phone&&<div><dt>Phone</dt><dd>{selectedPlace.phone}</dd></div>}{selectedPlace.description&&<div><dt>About</dt><dd>{selectedPlace.description}</dd></div>}<div><dt>Coordinates</dt><dd>{Number(selectedPlace.lat).toFixed(5)}, {Number(selectedPlace.lon).toFixed(5)}</dd></div></dl><div className="travelPlaceModalActions"><a href={`https://www.google.com/maps/dir/?api=1&destination=${selectedPlace.lat},${selectedPlace.lon}`} target="_blank" rel="noreferrer">Navigate with Google Maps <ArrowRight size={14}/></a>{selectedPlace.website&&<a href={selectedPlace.website} target="_blank" rel="noreferrer">Official website</a>}{selectedPlace.wikipedia&&<a href={selectedPlace.wikipedia} target="_blank" rel="noreferrer">Wikipedia</a>}</div></section></div>}
    <footer className="travelGuideFooter">Indian Diversity · Travel Guide · Plan thoughtfully, travel responsibly.</footer>
  </div>;
}

