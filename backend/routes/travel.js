import { Router } from 'express';

export const travelRouter = Router();
const numberParam = (value) => Number.isFinite(Number(value)) ? Number(value) : null;
const validCoordinate = (value, min, max) => value !== null && value >= min && value <= max;
let lastNominatimRequestAt = 0;
let nominatimQueue = Promise.resolve();

travelRouter.get('/geocode', async (req, res) => {
  const query = String(req.query.q || '').trim();
  if (query.length < 3 || query.length > 120) return res.status(400).json({ success:false, error:'Enter a location between 3 and 120 characters.' });
  try {
    const url = new URL('https://nominatim.openstreetmap.org/search');
    url.search = new URLSearchParams({ q:query, format:'jsonv2', addressdetails:'1', limit:'6', countrycodes:'in' }).toString();
    const lookup = nominatimQueue.then(async () => {
      const wait = Math.max(0, 1100 - (Date.now() - lastNominatimRequestAt));
      if (wait) await new Promise((resolve) => setTimeout(resolve, wait));
      lastNominatimRequestAt = Date.now();
      return fetch(url, { headers:{ 'User-Agent':'IndianDiversityTravelGuide/1.0 (public travel guide)', 'Accept-Language':'en-IN,en;q=0.8' }, signal:AbortSignal.timeout(10000) });
    });
    nominatimQueue = lookup.then(() => undefined, () => undefined);
    const response = await lookup;
    if (!response.ok) return res.status(502).json({ success:false, error:'The location search provider is temporarily unavailable.' });
    const rows = await response.json();
    res.json({ success:true, results:rows.map((item)=>({ place_id:item.place_id, name:item.name || item.display_name.split(',')[0], display_name:item.display_name, lat:Number(item.lat), lon:Number(item.lon), type:item.type })).filter((item)=>Number.isFinite(item.lat)&&Number.isFinite(item.lon)) });
  } catch { res.status(503).json({ success:false, error:'Could not reach the location search service. Please try again.' }); }
});

travelRouter.get('/route', async (req, res) => {
  const fromLat=numberParam(req.query.fromLat), fromLon=numberParam(req.query.fromLon), toLat=numberParam(req.query.toLat), toLon=numberParam(req.query.toLon);
  if (![validCoordinate(fromLat,-90,90),validCoordinate(toLat,-90,90),validCoordinate(fromLon,-180,180),validCoordinate(toLon,-180,180)].every(Boolean)) return res.status(400).json({ success:false, error:'Valid start and destination coordinates are required.' });
  if (req.query.mode !== 'car') return res.status(400).json({ success:false, error:'The connected road provider supports car routing only.' });
  try {
    const coordinates=`${fromLon},${fromLat};${toLon},${toLat}`;
    const url=`https://router.project-osrm.org/route/v1/driving/${coordinates}`;
    const response=await fetch(`${url}?${new URLSearchParams({ alternatives:'true', steps:'true', overview:'full', geometries:'geojson' })}`,{headers:{'User-Agent':'IndianDiversityTravelGuide/1.0'},signal:AbortSignal.timeout(20000)});
    if(!response.ok) return res.status(502).json({success:false,error:'The road-routing provider is temporarily unavailable.'});
    const payload=await response.json();
    if(payload.code!=='Ok'||!Array.isArray(payload.routes)) return res.status(404).json({success:false,error:'No road route was found between these locations.'});
    const routes=payload.routes.map((route)=>({distance:route.distance,duration:route.duration,summary:route.legs?.map((leg)=>leg.summary).filter(Boolean).join(' · ')||'Road route',geometry:route.geometry,legs:(route.legs||[]).map((leg)=>({distance:leg.distance,duration:leg.duration,steps:(leg.steps||[]).map((step)=>({distance:step.distance,instruction:[step.maneuver?.type,step.maneuver?.modifier,step.name].filter(Boolean).join(' ')||'Continue',name:step.name||''}))}))}));
    res.json({success:true,provider:'OpenStreetMap / OSRM',profile:'driving',routes});
  } catch { res.status(503).json({success:false,error:'Could not reach the road-routing service. Please try again.'}); }
});
