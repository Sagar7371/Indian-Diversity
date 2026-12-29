import React,{useEffect,useRef,useState} from 'react';
import {Camera,CameraOff,Headphones,Play,Pause,Square,RotateCcw,Volume2,MapPin,ExternalLink,Navigation,AlertTriangle,ShieldCheck,Phone,Check,ArrowRight} from 'lucide-react';
import { premiumRequest,mapLink,directionsLink } from './api.js';

export function SourceLink({url,label='Source & official visitor information'}){
  return url?<a className="px-source" href={url} target="_blank" rel="noreferrer">{label}<ExternalLink size={14}/></a>:null;
}
export function MapPreview({item,title='Location map'}){
  if(!Number.isFinite(item?.lat)||!Number.isFinite(item?.lon))return <div className="px-map-empty"><MapPin size={24}/><p>Open the region in a map to explore exact locations.</p><SourceLink url={mapLink(item)} label="Open map"/></div>;
  const {lat,lon}=item,delta=.018;
  const src='https://www.openstreetmap.org/export/embed.html?bbox='+encodeURIComponent([lon-delta,lat-delta,lon+delta,lat+delta].join(','))+'&layer=mapnik&marker='+encodeURIComponent(lat+','+lon);
  return <div className="px-map"><iframe title={title} src={src} loading="lazy" referrerPolicy="no-referrer"/><div><small>Map data © OpenStreetMap contributors · approximate location</small><SourceLink url={mapLink(item)} label="Open full map"/></div></div>;
}

function Schematic({type,rotation,zoom}){
  return <div className="px-model-scene" aria-label="Simplified architectural model" role="img">
    <div className={'px-model px-model-'+type} style={{transform:`rotateX(-13deg) rotateY(${rotation}deg) scale(${zoom})`}}>
      {type==='dome'&&<><div className="px-model-base"/><div className="px-model-wall"><i/><i/><i/></div><div className="px-model-dome"/>{[0,1,2,3].map(i=><div className={'px-minaret px-minaret-'+i} key={i}><b/></div>)}</>}
      {type==='tower'&&<><div className="px-model-base"/>{[0,1,2,3,4].map(i=><div key={i} className={'px-tower-stage px-tower-stage-'+i}/>)}</>}
      {type==='stupa'&&<><div className="px-model-base"/><div className="px-stupa-dome"/><div className="px-stupa-top"/><div className="px-stupa-gate"><i/><i/></div></>}
      {type==='steps'&&<>{[0,1,2,3,4].map(i=><div key={i} className="px-step-layer" style={{width:220-i*27,height:34,top:55+i*24,left:12+i*13}}/>)}<div className="px-step-water"/></>}
    </div>
  </div>;
}
export function HeritageExplorer({item}){
  const [part,setPart]=useState(0),[rotation,setRotation]=useState(-20),[zoom,setZoom]=useState(1),[showCamera,setShowCamera]=useState(false),[cameraStatus,setCameraStatus]=useState(''),[cameraBusy,setCameraBusy]=useState(false);
  const video=useRef(null),stream=useRef(null),mounted=useRef(true),pointer=useRef(null);
  const available=typeof navigator!=='undefined'&&Boolean(navigator.mediaDevices?.getUserMedia)&&window.isSecureContext;
  const stopCamera=()=>{stream.current?.getTracks().forEach(track=>track.stop());stream.current=null;setShowCamera(false);};
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;stream.current?.getTracks().forEach(track=>track.stop());};},[]);
  useEffect(()=>{if(showCamera&&video.current&&stream.current)video.current.srcObject=stream.current;},[showCamera]);
  const startCamera=async()=>{
    setCameraStatus('');setCameraBusy(true);
    try{const next=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});if(!mounted.current){next.getTracks().forEach(t=>t.stop());return;}stream.current=next;setShowCamera(true);}
    catch{if(mounted.current)setCameraStatus('Camera access was not granted or is unavailable. Continue with the interactive model.');}
    finally{if(mounted.current)setCameraBusy(false);}
  };
  return <section className="px-interactive-panel">
    <div className="px-section-heading"><div><span className="px-kicker">INTERACTIVE ARCHITECTURE</span><h2>Explore the monument</h2></div>{available&&(showCamera?<button className="px-secondary" onClick={stopCamera}><CameraOff size={17}/> Close camera</button>:<button className="px-secondary" disabled={cameraBusy} onClick={startCamera}><Camera size={17}/> {cameraBusy?'Opening camera…':'Camera overlay'}</button>)}</div>
    <p className="px-muted">Original simplified schematic, not a measured reconstruction. Rotate, zoom or choose an architectural feature. Camera mode is a screen-space preview, not world-tracked AR. Your video stays on this device.</p>
    {cameraStatus&&<p role="alert" className="px-error">{cameraStatus}</p>}{!available&&<p className="px-note">Camera mode requires a supported browser and HTTPS or localhost. The interactive model works without camera access.</p>}
    <div className={'px-model-viewport'+(showCamera?' camera-open':'')} onPointerDown={e=>{pointer.current=e.clientX;e.currentTarget.setPointerCapture(e.pointerId);}} onPointerMove={e=>{if(pointer.current!==null){setRotation(v=>Math.max(-180,Math.min(180,v+e.clientX-pointer.current)));pointer.current=e.clientX;}}} onPointerUp={()=>{pointer.current=null;}} onPointerCancel={()=>{pointer.current=null;}}>
      {showCamera&&<video autoPlay muted playsInline ref={video}/>}<Schematic type={item.model} rotation={rotation} zoom={zoom}/><div className="px-model-label">{item.title} · schematic</div>
    </div>
    <div className="px-model-controls"><label>Rotation<input type="range" min="-180" max="180" value={rotation} onChange={e=>setRotation(+e.target.value)}/></label><label>Zoom<input type="range" min=".6" max="1.5" step=".05" value={zoom} onChange={e=>setZoom(+e.target.value)}/></label><button className="px-secondary" onClick={()=>{setRotation(-20);setZoom(1);}}><RotateCcw size={16}/> Reset</button></div>
    <div className="px-parts">{item.parts.map((p,i)=><button key={p.title} className={part===i?'selected':''} onClick={()=>setPart(i)} aria-pressed={part===i}>{p.title}</button>)}</div><div className="px-info-callout"><h3>{item.parts[part].title}</h3><p>{item.parts[part].text}</p></div>
  </section>;
}

export function AudioGuide({item}){
  const supported=typeof window!=='undefined'&&'speechSynthesis' in window&&'SpeechSynthesisUtterance' in window;
  const [voices,setVoices]=useState([]),[lang,setLang]=useState('en'),[mode,setMode]=useState('short'),[voiceUri,setVoiceUri]=useState(''),[status,setStatus]=useState('idle'),[progress,setProgress]=useState(0),[error,setError]=useState('');
  const utterance=useRef(null),started=useRef(0),elapsed=useRef(0),activeRun=useRef(0);
  const transcript=item.audio[lang][mode],estimated=Math.max(1,Math.round(transcript.trim().split(/\s+/).length/130*60));
  const available=voices.filter(v=>v.lang.toLowerCase().startsWith(lang));
  const selected=available.find(v=>v.voiceURI===voiceUri)||available[0];
  useEffect(()=>{if(!supported)return;const update=()=>setVoices(window.speechSynthesis.getVoices());update();window.speechSynthesis.addEventListener('voiceschanged',update);return()=>{activeRun.current++;window.speechSynthesis.cancel();window.speechSynthesis.removeEventListener('voiceschanged',update);};},[supported]);
  useEffect(()=>{if(status!=='playing')return;const tick=setInterval(()=>{const time=elapsed.current+(Date.now()-started.current)/1000;setProgress(v=>Math.max(v,Math.min(98,time/estimated*100)));},300);return()=>clearInterval(tick);},[status,estimated]);
  const stop=()=>{activeRun.current++;if(supported)window.speechSynthesis.cancel();utterance.current=null;setStatus('idle');setProgress(0);elapsed.current=0;};
  const play=()=>{
    if(!supported||!selected)return;
    setError('');stop();const run=++activeRun.current;
    const u=new SpeechSynthesisUtterance(transcript);u.lang=selected.lang;u.voice=selected;u.rate=.95;
    u.onstart=()=>{if(run===activeRun.current){started.current=Date.now();setStatus('playing');}};
    u.onboundary=e=>{if(run===activeRun.current)setProgress(v=>Math.max(v,Math.min(98,e.charIndex/transcript.length*100)));};
    u.onend=()=>{if(run===activeRun.current){setProgress(100);setStatus('ended');}};
    u.onerror=e=>{if(run===activeRun.current){setStatus('idle');setError('Narration could not play: '+(e.error||'device speech error'));}};
    utterance.current=u;setStatus('starting');window.speechSynthesis.speak(u);
  };
  const pause=()=>{window.speechSynthesis.pause();elapsed.current+=(Date.now()-started.current)/1000;setStatus('paused');};
  const resume=()=>{window.speechSynthesis.resume();started.current=Date.now();setStatus('playing');};
  const change=(setter,value)=>{stop();setError('');setter(value);};
  return <section className="px-interactive-panel"><div className="px-section-heading"><div><span className="px-kicker">LISTENING ROOM</span><h2>Heritage narration</h2></div><Headphones size={30}/></div>
    <div className="px-audio-options"><label>Language<select value={lang} onChange={e=>{change(setLang,e.target.value);setVoiceUri('');}}><option value="en">English</option><option value="hi">हिन्दी (Hindi)</option></select></label><label>Narration<select value={mode} onChange={e=>change(setMode,e.target.value)}><option value="short">Short introduction</option><option value="long">Detailed narration</option></select></label>{available.length>0&&<label>Device voice<select value={selected?.voiceURI||''} onChange={e=>change(setVoiceUri,e.target.value)}>{available.map(v=><option key={v.voiceURI} value={v.voiceURI}>{v.name}</option>)}</select></label>}</div>
    {supported&&selected?<div className="px-audio-player"><Volume2 size={28}/><div className="px-audio-controls">{status==='playing'?<button className="px-primary" onClick={pause}><Pause size={17}/> Pause</button>:status==='paused'?<button className="px-primary" onClick={resume}><Play size={17}/> Resume</button>:<button className="px-primary" onClick={play} disabled={status==='starting'}><Play size={17}/> {status==='starting'?'Starting…':status==='ended'?'Replay':'Play'}</button>}<button className="px-secondary" disabled={status==='idle'} onClick={stop}><Square size={16}/> Stop</button></div><progress max="100" value={progress} aria-label="Approximate narration progress"/><small>{Math.round(estimated*progress/100)}s / ~{estimated}s · estimated duration</small></div>:<p className="px-note">{supported?'No matching speech voice is installed for this language. Choose another language or install a device voice; the transcript is available below.':'This browser does not support speech synthesis. Read the transcript below.'}</p>}
    {error&&<p className="px-error" role="alert">{error}</p>}<div className="px-transcript"><h3>Transcript</h3><p lang={lang}>{transcript}</p></div><p className="px-muted">Narration uses your browser’s speech synthesis, not a pre-recorded guide. Available voices vary by device.</p>
  </section>;
}

export function ThenNow({item}){
  const [split,setSplit]=useState(50),[failed,setFailed]=useState({});
  const credit=(image)=><div><strong>{image.date}</strong><p>{image.author} · <a href={image.licenseUrl} target="_blank" rel="noreferrer">{image.license}</a></p><SourceLink url={image.source} label="Original photograph"/></div>;
  const image=(photo,key)=><>{failed[key]?<div className="px-photo-missing"><p>Original photograph unavailable in this browser.</p><SourceLink url={photo.source} label="Open verified photograph"/></div>:<img src={photo.url} alt={item.title+', '+photo.date} onError={()=>setFailed(v=>({...v,[key]:true}))}/>}</>;
  return <section className="px-interactive-panel"><div className="px-section-heading"><div><span className="px-kicker">ARCHIVAL COMPARISON</span><h2>Two moments, one place</h2></div></div>
    <div className="px-compare"><div className="px-compare-layer">{image(item.now,'now')}</div><div className="px-compare-layer px-compare-old" style={{clipPath:`inset(0 ${100-split}% 0 0)`}}>{image(item.then,'then')}</div><div className="px-compare-line" style={{left:split+'%'}}><span>↔</span></div><span className="px-compare-year then">{item.then.date}</span><span className="px-compare-year now">{item.now.date}</span></div>
    <label className="px-slider-label">Reveal historical image <input type="range" min="0" max="100" value={split} onChange={e=>setSplit(+e.target.value)} aria-label="Reveal historical photograph"/></label>
    <div className="px-credits">{credit(item.then)}{credit(item.now)}</div><h3>What changed?</h3><p>{item.change}</p><p className="px-muted">Authentic dated photographs; the camera angles and framing may differ. Images are fitted to the comparison area, not altered historical evidence.</p>
  </section>;
}

export function SafetyCenter({safety,state,onStateChange}){
  const [kind,setKind]=useState('hospital'),[coords,setCoords]=useState(null),[results,setResults]=useState(null),[status,setStatus]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[selected,setSelected]=useState(null),[checkBusy,setCheckBusy]=useState(false);
  const lookup=async(position,type)=>{setBusy(true);setError('');setResults(null);setSelected(null);try{const data=await premiumRequest('/nearby-emergency?'+new URLSearchParams({lat:position.lat,lon:position.lon,kind:type}));setResults(data.results);setSelected(data.results[0]||null);setStatus('Retrieved '+new Date(data.retrievedAt).toLocaleTimeString()+' from '+data.provider+'.');}catch(e){setError(e.message);setStatus('');}finally{setBusy(false);}};
  const locate=()=>{if(!navigator.geolocation){setError('Location is unavailable in this browser. Use the map links below.');return;}setBusy(true);setError('');setStatus('Waiting for your location permission…');navigator.geolocation.getCurrentPosition(p=>{const value={lat:p.coords.latitude,lon:p.coords.longitude};setCoords(value);lookup(value,kind);},()=>{setBusy(false);setStatus('');setError('Location access was not granted or is unavailable. You can use the map search links instead.');},{enableHighAccuracy:false,timeout:12000,maximumAge:0});};
  const checked=state?.checklist||[];
  const toggle=async(id)=>{setCheckBusy(true);setError('');try{const items=checked.includes(id)?checked.filter(x=>x!==id):[...checked,id];await premiumRequest('/checklist',{method:'PUT',body:{items}});await onStateChange();}catch(e){setError(e.message);}finally{setCheckBusy(false);}};
  return <div className="px-safety">
    <section className="px-emergency"><div><ShieldCheck size={32}/><h2>Emergency assistance</h2><p>{safety.emergency.label}</p><small>Official information checked {safety.reviewed}.</small></div><a href={'tel:'+safety.emergency.number}><Phone size={23}/><strong>{safety.emergency.number}</strong><span>Call emergency services</span></a><SourceLink url={safety.emergency.source} label="Official emergency contacts"/></section>
    <div className="px-two-col"><section className="px-interactive-panel"><h2>Nearby emergency services</h2><p>Only use your location if you choose. Coordinates are sent to the backend and OpenStreetMap provider for this search, not saved to your profile.</p><label>Find<select value={kind} onChange={e=>{setKind(e.target.value);setResults(null);setSelected(null);setStatus('');}} disabled={busy}><option value="hospital">Hospitals</option><option value="police">Police stations</option></select></label><div className="px-actions"><button className="px-primary" onClick={locate} disabled={busy}><Navigation size={17}/>{busy?'Searching…':'Use my location'}</button>{coords&&<button className="px-secondary" disabled={busy} onClick={()=>lookup(coords,kind)}>Search again</button>}</div>
    {status&&<p className="px-muted" role="status">{status}</p>}{error&&<p className="px-error" role="alert">{error}</p>}
    {results&&<><p className="px-note">Map-listed places, not verified operating status or emergency availability. Call 112 for immediate assistance.</p>{results.length===0?<p>No named results were returned in this area.</p>:<div className="px-nearby-list">{results.map(x=><div key={x.id}><button className="px-text-button" onClick={()=>setSelected(x)}>{x.name}<small>~{x.approxKm} km straight-line</small></button><SourceLink url={directionsLink(x)} label="Directions"/></div>)}</div>}</>}
    {selected&&<MapPreview item={selected} title={'Map of '+selected.name}/>}
    <SourceLink url={'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(kind==='hospital'?'hospital near me':'police station near me')} label="Search in your map app"/></section>
    <section className="px-interactive-panel"><h2>Official alerts</h2><p className="px-note"><AlertTriangle size={18}/> This dashboard does not show live weather, road closures or disaster alerts. Open the official services for up-to-date information.</p>{safety.alertLinks.map(x=><SourceLink key={x.url} url={x.url} label={x.title}/>)}<h3>Travel guidelines</h3><ul className="px-list"><li>Follow official warnings and local access instructions.</li><li>Confirm difficult treks, coastal access and weather before departure.</li><li>Use trusted transport and accommodation providers.</li><li>For a medical or police emergency, call 112 rather than relying on map results.</li></ul></section></div>
    <section className="px-interactive-panel"><div className="px-section-heading"><h2>Preparedness checklist</h2><strong>{checked.length}/{safety.checklist.length}</strong></div><progress max={safety.checklist.length} value={checked.length}/>{safety.checklist.map(x=><label className="px-check" key={x.id}><input type="checkbox" checked={checked.includes(x.id)} disabled={checkBusy} onChange={()=>toggle(x.id)}/>{x.label}</label>)}<p className="px-muted">Your checklist is saved to your member account.</p></section>
  </div>;
}
