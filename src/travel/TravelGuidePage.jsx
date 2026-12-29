import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUpDown, CarFront, MapPin, Navigation, Route as RouteIcon, Clock3, Ruler, LoaderCircle } from 'lucide-react';
import './travelGuide.css';

const apiBase = (import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? 'http://localhost:5000' : '')).replace(/\/$/, '');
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
  const [suggestions, setSuggestions] = useState([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (selected?.display_name === value || value.trim().length < 3) { setSuggestions([]); return undefined; }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setBusy(true);
      try {
        const response = await fetch(`${apiBase}/api/travel/geocode?q=${encodeURIComponent(value.trim())}`, { signal:controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Location search failed.');
        setSuggestions(data.results || []);
      } catch (error) { if (error.name !== 'AbortError') setSuggestions([]); }
      finally { if (!controller.signal.aborted) setBusy(false); }
    }, 1000);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [value, selected]);
  return <div className="travelField travelLocationField">
    <label>{label}</label>
    <input value={value} onChange={(event) => { onChange(event.target.value); onSelect(null); }} placeholder={placeholder} autoComplete="off" aria-label={label} />
    {suggestions.length > 0 && <div className="travelSuggestions" role="listbox">{suggestions.map((item) => <button key={item.place_id} type="button" onClick={() => { onChange(item.display_name); onSelect(item); setSuggestions([]); }}><strong>{item.name || item.display_name.split(',')[0]}</strong><small>{item.display_name}</small></button>)}</div>}
    {busy && <small className="travelFieldBusy">Finding locations…</small>}
  </div>;
}

export default function TravelGuidePage() {
  const [fromText,setFromText]=useState(''); const [toText,setToText]=useState('');
  const [from,setFrom]=useState(null); const [to,setTo]=useState(null);
  const [travelDate,setTravelDate]=useState(''); const [mode,setMode]=useState('car');
  const [routeData,setRouteData]=useState(null); const [selectedRoute,setSelectedRoute]=useState(0);
  const [loading,setLoading]=useState(false); const [status,setStatus]=useState('');
  const mapNode=useRef(null); const mapRef=useRef(null); const routeLayers=useRef([]);
  const selected=routeData?.routes?.[selectedRoute];
  useEffect(() => {
    let active=true;
    loadLeaflet().then((L) => {
      if (!active || !mapNode.current || mapRef.current) return;
      const map=L.map(mapNode.current,{scrollWheelZoom:false}).setView([22.8,79.0],5);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap contributors'}).addTo(map);
      mapRef.current=map;
    }).catch((error)=>setStatus(error.message));
    return ()=>{active=false; if(mapRef.current){mapRef.current.remove();mapRef.current=null;}};
  },[]);
  useEffect(() => {
    const L=window.L; const map=mapRef.current;
    if(!L || !map || !routeData) return;
    routeLayers.current.forEach((layer)=>map.removeLayer(layer)); routeLayers.current=[];
    const bounds=[];
    routeData.routes.forEach((route,index)=>{
      const coordinates=route.geometry.coordinates.map(([lon,lat])=>[lat,lon]);
      const line=L.polyline(coordinates,{color:index===selectedRoute?'#286e72':'#8d9a9d',weight:index===selectedRoute?6:4,opacity:index===selectedRoute ? .95 : .48,dashArray:index===selectedRoute?null:'7 8'}).addTo(map);
      routeLayers.current.push(line);
      if(index===selectedRoute) bounds.push(...coordinates);
    });
    const start=L.marker([from.lat,from.lon]).bindPopup(`Start: ${from.display_name}`).addTo(map);
    const end=L.marker([to.lat,to.lon]).bindPopup(`Destination: ${to.display_name}`).addTo(map);
    routeLayers.current.push(start,end);
    if(bounds.length) map.fitBounds(L.latLngBounds(bounds),{padding:[35,35]});
  },[routeData,selectedRoute,from,to]);
  const searchRoute=async(event)=>{
    event.preventDefault(); setStatus('');
    if(!from || !to){setStatus('Choose both locations from the autocomplete suggestions so their coordinates can be verified.');return;}
    if(from.place_id===to.place_id){setStatus('Choose two different locations.');return;}
    if(mode!=='car'){setStatus(`${mode[0].toUpperCase()+mode.slice(1)} timetable or dedicated routing data is not connected yet. No road route will be shown as a substitute.`);setRouteData(null);return;}
    setLoading(true); setRouteData(null);
    try{
      const params=new URLSearchParams({fromLat:from.lat,fromLon:from.lon,toLat:to.lat,toLon:to.lon,mode});
      const response=await fetch(`${apiBase}/api/travel/route?${params}`);
      const data=await response.json();
      if(!response.ok) throw new Error(data.error||'Unable to calculate this route.');
      if(!data.routes?.length) throw new Error('No road route was returned for these locations.');
      setRouteData(data); setSelectedRoute(0);
    }catch(error){setStatus(error.message||'Route search failed. Please try again.');}
    finally{setLoading(false);}
  };
  const swap=()=>{setFromText(toText);setToText(fromText);setFrom(to);setTo(from);setRouteData(null);setStatus('');};
  const formatDistance=(meters)=>(meters/1000).toLocaleString('en-IN',{maximumFractionDigits:1})+' km';
  const formatDuration=(seconds)=>{const hours=Math.floor(seconds/3600);const minutes=Math.round((seconds%3600)/60);return hours? `${hours} hr ${minutes} min`:`${minutes} min`;};
  const directions=useMemo(()=>selected?.legs?.flatMap((leg)=>leg.steps||[])||[],[selected]);
  return <div className="travelGuidePage">
    <header className="travelGuideNav">
      <Link className="travelGuideBrand" to="/"><span className="travelGuideBrandMark">✦</span>Indian Culture</Link>
      <nav className="travelGuideNavLinks" aria-label="Travel navigation"><Link to="/">Explore Culture</Link><Link className="travelGuideNavCta" to="/travel-guide">Travel Guide</Link></nav>
    </header>
    <section className="travelGuideHero"><div className="travelGuideHeroContent"><div className="travelGuideEyebrow">CULTURE • LANDSCAPES • JOURNEYS</div><h1>Explore India, One Journey at a Time.</h1><p>Discover destinations, plan routes and make every journey memorable.</p></div></section>
    <div className="travelSearchWrap"><form className="travelSearchPanel" onSubmit={searchRoute}>
      <div className="travelSearchPanelTop"><h2>Plan your journey</h2><span>Route finder · India</span></div>
      <div className="travelSearchGrid">
        <LocationField label="FROM" value={fromText} onChange={setFromText} selected={from} onSelect={setFrom} placeholder="Starting city or place"/>
        <button className="travelSwapButton" type="button" onClick={swap} aria-label="Swap locations"><ArrowUpDown size={18}/></button>
        <LocationField label="TO" value={toText} onChange={setToText} selected={to} onSelect={setTo} placeholder="Where are you going?"/>
        <div className="travelField travelDateField"><label htmlFor="travel-date">TRAVEL DATE</label><input id="travel-date" type="date" min={new Date().toISOString().slice(0,10)} value={travelDate} onChange={(e)=>setTravelDate(e.target.value)}/></div>
        <div className="travelField travelModeField"><label htmlFor="travel-mode">TRAVEL MODE</label><select id="travel-mode" value={mode} onChange={(e)=>{setMode(e.target.value);setRouteData(null);}}><option value="car">Car</option><option value="bike">Bike</option><option value="bus">Bus</option><option value="train">Train</option><option value="flight">Flight</option><option value="walking">Walking</option></select></div>
        <button className="travelSearchButton" type="submit" disabled={loading}>{loading?<><LoaderCircle size={16}/> Finding…</>:<>Search route <ArrowRight size={16}/></>}</button>
      </div>
      <p className="travelHelper">Start typing any Indian city, town, landmark or address and select a verified suggestion. Road routing currently uses the driving profile.</p>
    </form></div>
    <main className="travelShell travelContent">
      <section aria-labelledby="route-heading"><div className="travelSectionHeading"><div><div className="eyebrow">YOUR JOURNEY, MAPPED</div><h2 id="route-heading">Route finder</h2></div><p>Explore the road network with a live map, route alternatives and turn-by-turn instructions returned by the routing service.</p></div>
        {status&&<div className={status.toLowerCase().includes('not connected')||status.toLowerCase().includes('choose')?'travelStatus':'travelStatus error'} role="status">{status}</div>}
        <div className="travelRouteLayout"><div className="travelMapCard"><div ref={mapNode} className="travelMap" aria-label="Interactive route map"/>{!routeData&&<div className="travelMapLoading">Search a route to display its map and directions.</div>}</div>
          <aside className="travelRouteCard"><h3>{selected?'Your road journey':'Journey details'}</h3><p>{selected?`${from?.display_name?.split(',')[0]} to ${to?.display_name?.split(',')[0]}`:'Choose two locations above to calculate a real route.'}</p>
            {selected?<><div className="travelRouteMetrics"><div className="travelMetric"><strong>{formatDistance(selected.distance)}</strong><span>Road distance</span></div><div className="travelMetric"><strong>{formatDuration(selected.duration)}</strong><span>Estimated drive</span></div></div><h4>Available routes ({routeData.routes.length})</h4><div className="travelAlternatives">{routeData.routes.map((route,index)=><button key={index} className={selectedRoute===index?'travelAlternative active':'travelAlternative'} type="button" onClick={()=>setSelectedRoute(index)}><span><strong>Route {index+1}</strong><small>{route.summary||'Road route'}</small></span><span><strong>{formatDistance(route.distance)}</strong><small>{formatDuration(route.duration)}</small></span></button>)}</div><div className="travelDirections"><h4>Turn-by-turn directions</h4><ol>{directions.map((step,index)=><li key={index}>{step.instruction} · {formatDistance(step.distance)}</li>)}</ol></div></>:<div className="travelModeNote">Distances and durations appear only after the routing provider returns a valid route. Traffic, closures and real-time conditions are not included in this estimate.</div>}
          </aside>
        </div>
      </section>
      <section className="travelDiscoveryIntro"><div className="travelSectionHeading"><div><div className="eyebrow">MORE TO COME</div><h2>Travel, beyond the route.</h2></div><p>Destination discovery, stays, local dining, road-trip stops, weather and itinerary planning will connect to verified data sources in the next phases.</p></div><div className="travelPhaseNote">Transport coverage: car routes are available through the current road-routing provider. Bike, bus, train, flight and walking routing are deliberately marked unavailable until suitable mode-specific providers are connected. No timetable, ticket price, attraction rating or live availability is fabricated.</div></section>
    </main>
    <footer className="travelGuideFooter">Indian Diversity · Travel Guide · Plan thoughtfully, travel responsibly.</footer>
  </div>;
}
