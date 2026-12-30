import { Router } from 'express';

export const travelRouter = Router();
const numberParam = (value) => value !== undefined && value !== null && String(value).trim() !== '' && Number.isFinite(Number(value)) ? Number(value) : null;
const validCoordinate = (value, min, max) => value !== null && value >= min && value <= max;
let lastNominatimRequestAt = 0;
let nominatimQueue = Promise.resolve();
export function nominatimFetch(url) {
  const lookup = nominatimQueue.then(async () => {
    const wait = Math.max(0, 1100 - (Date.now() - lastNominatimRequestAt));
    if (wait) await new Promise((resolve) => setTimeout(resolve, wait));
    lastNominatimRequestAt = Date.now();
    return fetch(url, { headers:{ 'User-Agent':'IndianDiversityTravelGuide/1.0 (public travel guide)', 'Accept-Language':'en-IN,en;q=0.8' }, signal:AbortSignal.timeout(10000) });
  });
  nominatimQueue = lookup.then(() => undefined, () => undefined);
  return lookup;
}

travelRouter.get('/geocode', async (req, res) => {
  const query = String(req.query.q || '').trim();
  if (query.length < 3 || query.length > 120) return res.status(400).json({ success:false, error:'Enter a location between 3 and 120 characters.' });
  try {
    const url = new URL('https://nominatim.openstreetmap.org/search');
    url.search = new URLSearchParams({ q:query, format:'jsonv2', addressdetails:'1', limit:'6', countrycodes:'in' }).toString();
    const response = await nominatimFetch(url);
    if (!response.ok) return res.status(502).json({ success:false, error:'The location search provider is temporarily unavailable.' });
    const rows = await response.json();
    res.json({ success:true, results:rows.map((item)=>({ place_id:item.place_id, name:item.name || item.display_name.split(',')[0], display_name:item.display_name, lat:Number(item.lat), lon:Number(item.lon), type:item.type })).filter((item)=>Number.isFinite(item.lat)&&Number.isFinite(item.lon)) });
  } catch { res.status(503).json({ success:false, error:'Could not reach the location search service. Please try again.' }); }
});

travelRouter.get('/route', async (req, res) => {
  const fromLat=numberParam(req.query.fromLat), fromLon=numberParam(req.query.fromLon), toLat=numberParam(req.query.toLat), toLon=numberParam(req.query.toLon);
  if (![validCoordinate(fromLat,-90,90),validCoordinate(toLat,-90,90),validCoordinate(fromLon,-180,180),validCoordinate(toLon,-180,180)].every(Boolean)) return res.status(400).json({ success:false, error:'Valid start and destination coordinates are required.' });
  if (req.query.mode !== 'car') return res.status(400).json({ success:false, error:'The connected road provider supports car routing only.' });
  let stops=[];
  try { stops=req.query.stops?JSON.parse(String(req.query.stops)):[]; } catch { return res.status(400).json({success:false,error:'Road-trip stops must be valid JSON.'}); }
  if(!Array.isArray(stops)||stops.length>5||stops.some((stop)=>!validCoordinate(numberParam(stop?.lat),-90,90)||!validCoordinate(numberParam(stop?.lon),-180,180))) return res.status(400).json({success:false,error:'Add no more than five valid road-trip stops.'});
  try {
    const coordinates=[[fromLon,fromLat],...stops.map((stop)=>[Number(stop.lon),Number(stop.lat)]),[toLon,toLat]].map(([lon,lat])=>`${lon},${lat}`).join(';');
    const url=`https://router.project-osrm.org/route/v1/driving/${coordinates}`;
    const response=await fetch(`${url}?${new URLSearchParams({ alternatives:'true', steps:'true', overview:'full', geometries:'geojson' })}`,{headers:{'User-Agent':'IndianDiversityTravelGuide/1.0'},signal:AbortSignal.timeout(20000)});
    if(!response.ok) return res.status(502).json({success:false,error:'The road-routing provider is temporarily unavailable.'});
    const payload=await response.json();
    if(payload.code!=='Ok'||!Array.isArray(payload.routes)) return res.status(404).json({success:false,error:'No road route was found between these locations.'});
    const routes=payload.routes.map((route)=>({distance:route.distance,duration:route.duration,summary:route.legs?.map((leg)=>leg.summary).filter(Boolean).join(' · ')||'Road route',geometry:route.geometry,legs:(route.legs||[]).map((leg)=>({distance:leg.distance,duration:leg.duration,steps:(leg.steps||[]).map((step)=>({distance:step.distance,instruction:[step.maneuver?.type,step.maneuver?.modifier,step.name].filter(Boolean).join(' ')||'Continue',name:step.name||''}))}))}));
    res.json({success:true,provider:'OpenStreetMap / OSRM',profile:'driving',routes});
  } catch { res.status(503).json({success:false,error:'Could not reach the road-routing service. Please try again.'}); }
});


const weatherCodes = {0:'Clear sky',1:'Mainly clear',2:'Partly cloudy',3:'Overcast',45:'Fog',48:'Depositing rime fog',51:'Light drizzle',53:'Drizzle',55:'Dense drizzle',61:'Slight rain',63:'Rain',65:'Heavy rain',71:'Slight snow',73:'Snow',75:'Heavy snow',80:'Rain showers',81:'Rain showers',82:'Violent rain showers',95:'Thunderstorm',96:'Thunderstorm with hail',99:'Thunderstorm with hail'};

travelRouter.get('/weather', async (req,res) => {
  const lat=numberParam(req.query.lat), lon=numberParam(req.query.lon);
  if(!validCoordinate(lat,-90,90)||!validCoordinate(lon,-180,180)) return res.status(400).json({success:false,error:'Valid coordinates are required.'});
  try {
    const url='https://api.open-meteo.com/v1/forecast?'+new URLSearchParams({latitude:String(lat),longitude:String(lon),current:'temperature_2m,apparent_temperature,weather_code,wind_speed_10m',daily:'temperature_2m_max,temperature_2m_min,weather_code',forecast_days:'3',timezone:'auto'});
    const response=await fetch(url,{signal:AbortSignal.timeout(12000)});
    if(!response.ok) return res.status(502).json({success:false,error:'Weather provider is temporarily unavailable.'});
    const data=await response.json();
    res.json({success:true,provider:'Open-Meteo',current:{temperature:data.current.temperature_2m,apparent_temperature:data.current.apparent_temperature,wind_speed:data.current.wind_speed_10m,description:weatherCodes[data.current.weather_code]||'Weather conditions'},daily:(data.daily.time||[]).map((date,index)=>({date,max:data.daily.temperature_2m_max[index],min:data.daily.temperature_2m_min[index],description:weatherCodes[data.daily.weather_code[index]]||'Weather'}))});
  } catch {res.status(503).json({success:false,error:'Could not reach the weather service. Please try again.'});}
});

// Wikimedia search can return a 200 with an error payload when its search
// cluster is busy. For mapped landmarks, use an exact article lookup and a
// verified Commons file as an independent fallback with attribution.
const commonsApi = 'https://commons.wikimedia.org/w/api.php';
async function photoProvider(endpoint,params,timeout=9000){
  const url=new URL(endpoint);
  url.search=new URLSearchParams({action:'query',format:'json',...params}).toString();
  const response=await fetch(url,{headers:{'User-Agent':'IndianDiversityTravelGuide/1.0 (destination photo gallery)','Accept':'application/json'},signal:AbortSignal.timeout(timeout)});
  if(!response.ok)throw new Error('Photo provider unavailable');
  const data=await response.json();
  if(data.error)throw new Error('Photo provider unavailable');
  return data;
}
function commonsPhotos(payload){
  return Object.values(payload.query?.pages||{}).sort((a,b)=>(a.index??0)-(b.index??0)).map(page=>{
    const info=page.imageinfo?.[0];if(!info?.url)return null;
    const metadata=info.extmetadata||{};
    const artist=String(metadata.Artist?.value||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim().slice(0,180);
    const license=String(metadata.LicenseShortName?.value||metadata.License?.value||'See source').replace(/<[^>]*>/g,' ').trim().slice(0,100);
    const imageUrl=info.thumburl||info.url;
    if(!/^https:\/\/(?:upload|thumb)\.wikimedia\.org\//i.test(imageUrl))return null;
    return{title:String(page.title||'Destination photo'),url:info.url,thumbUrl:imageUrl,sourceUrl:info.descriptionurl||info.url,artist,license};
  }).filter(Boolean);
}
const commonsImageParams={prop:'imageinfo',iiprop:'url|extmetadata',iiurlwidth:'1200'};
async function exactPlacePhoto(req){
  const name=String(req.query.name||'').trim().slice(0,120);
  const lat=numberParam(req.query.lat),lon=numberParam(req.query.lon);
  let title=name,language='en',mapped=false;
  try{
    const url=new URL(String(req.query.article||''));
    if(url.protocol==='https:'&&/^[a-z-]{2,12}\.wikipedia\.org$/.test(url.hostname)&&url.pathname.startsWith('/wiki/')){
      language=url.hostname.split('.')[0];title=decodeURIComponent(url.pathname.slice(6)).slice(0,150);mapped=true;
    }
  }catch{}
  if(!title||(!mapped&&(!validCoordinate(lat,-90,90)||!validCoordinate(lon,-180,180))))return [];
  const article=await photoProvider(`https://${language}.wikipedia.org/w/api.php`,{titles:title,redirects:'1',prop:'pageimages|coordinates',piprop:'name',pilicense:'free'},7000);
  const page=Object.values(article.query?.pages||{}).find(row=>row.pageimage&&!row.missing);
  if(!page)return [];
  // When no OSM article link exists, match the article to the actual POI,
  // rather than accidentally showing a similarly named place elsewhere.
  if(!mapped){const point=page.coordinates?.[0];if(!point||Math.abs(point.lat-lat)>.05||Math.abs(point.lon-lon)>.05)return [];}
  const data=await photoProvider(commonsApi,{titles:'File:'+page.pageimage,...commonsImageParams},7000);
  return commonsPhotos(data);
}

travelRouter.get('/place-photos', async (req,res) => {
  const query=String(req.query.q||'').trim().replace(/[<>]/g,'').slice(0,140);
  if(query.length<3) return res.status(400).json({success:false,error:'A destination name is required to search for photos.'});
  let providerFailed=false;
  const send=results=>res.json({success:true,provider:'Wikimedia Commons',results});
  // An OSM-provided Wikipedia link is a more specific match than text search.
  if(req.query.article){
    try{const exact=await exactPlacePhoto(req);if(exact.length)return send(exact);}catch{providerFailed=true;}
  }
  try{
    const data=await photoProvider(commonsApi,{generator:'search',gsrsearch:`filetype:bitmap ${query}`,gsrnamespace:'6',gsrlimit:'8',...commonsImageParams});
    const results=commonsPhotos(data);if(results.length)return send(results);
  }catch{providerFailed=true;}
  if(!req.query.article){
    try{const exact=await exactPlacePhoto(req);if(exact.length)return send(exact);}catch{providerFailed=true;}
  }
  if(providerFailed)return res.status(503).json({success:false,error:'The photo search service is temporarily unavailable. Please try again.'});
  return send([]);
});

travelRouter.get('/places', async (req,res) => {
  const lat=numberParam(req.query.lat), lon=numberParam(req.query.lon), radius=Math.min(50000,Math.max(1000,numberParam(req.query.radius)||20000));
  if(!validCoordinate(lat,-90,90)||!validCoordinate(lon,-180,180)) return res.status(400).json({success:false,error:'Valid coordinates are required.'});
  try {
    // Filter for named POIs before limiting results; reserve capacity for each
    // category so restaurants cannot displace all attractions or hotels.
    const around=`(around:${radius},${lat},${lon})`;
    const query=`[out:json][timeout:20];
      nwr["tourism"~"^(attraction|museum|viewpoint)$"]["name"]${around};out center tags 24;
      nwr["tourism"="hotel"]["name"]${around};out center tags 12;
      nwr["amenity"~"^(restaurant|cafe)$"]["name"]${around};out center tags 20;`;
    const response=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded','User-Agent':'IndianDiversityTravelGuide/1.0'},body:new URLSearchParams({data:query}),signal:AbortSignal.timeout(25000)});
    if(!response.ok) return res.status(502).json({success:false,error:'Nearby places provider is temporarily unavailable.'});
    const data=await response.json();
    if(data.remark&&!data.elements?.length)return res.status(503).json({success:false,error:'The nearby places service is busy. Please refresh in a moment.'});
    const uniqueElements=Array.from(new Map((data.elements||[]).map(item=>[`${item.type}-${item.id}`,item])).values());
    const results=uniqueElements.map((item)=>{const tags=item.tags||{};const category=tags.tourism||tags.amenity||'place';const rawWebsite=tags.website||tags['contact:website']||'';const website=/^https?:\/\//i.test(rawWebsite)?rawWebsite:'';const rawImage=tags.image||'';const image=/^https?:\/\//i.test(rawImage)?rawImage:'';const rawWikipedia=tags.wikipedia||'';const wikipedia=rawWikipedia.includes(':')?`https://${rawWikipedia.split(':')[0]}.wikipedia.org/wiki/${encodeURIComponent(rawWikipedia.split(':').slice(1).join(':').replaceAll(' ','_'))}`:'';return{id:`${item.type}-${item.id}`,name:tags['name:en']||tags.name||'',category:category.replaceAll('_',' '),address:[tags['addr:housenumber'],tags['addr:street'],tags['addr:city'],tags['addr:state']].filter(Boolean).join(', '),cuisine:tags.cuisine||'',opening_hours:tags.opening_hours||'',phone:tags.phone||tags['contact:phone']||'',description:tags.description||tags['description:en']||'',website,image,wikipedia,lat:item.lat??item.center?.lat,lon:item.lon??item.center?.lon};}).filter((item)=>item.name&&Number.isFinite(item.lat)&&Number.isFinite(item.lon));
    res.json({success:true,provider:'OpenStreetMap / Overpass API',results:results.slice(0,56)});
  } catch {res.status(503).json({success:false,error:'Could not reach the nearby places service. Please try again.'});}
});

