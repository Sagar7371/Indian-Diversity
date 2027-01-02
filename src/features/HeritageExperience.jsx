import React,{useState,useEffect,useRef} from 'react';
import './heritageExperience.css';
const commons = name => 'https://commons.wikimedia.org/wiki/Special:FilePath/'+encodeURIComponent(name)+'?width=960';
const sites=[
['Taj Mahal','Agra, Uttar Pradesh','1632–1653','Taj Mahal, Agra, India edit3.jpg','https://whc.unesco.org/en/list/252/','Commissioned by Shah Jahan in memory of Mumtaz Mahal. White marble, pietra dura inlay and a symmetrical garden define the complex.','शाहजहाँ ने मुमताज महल की स्मृति में ताजमहल बनवाया। इसकी संगमरमर की नक्काशी और उद्यान प्रसिद्ध हैं।'],
['Qutb Minar','Delhi','12th–13th centuries','Qutb Minar@Delhi.JPG','https://whc.unesco.org/en/list/233/','The sandstone tower and surrounding monuments document early Sultanate architecture and successive building campaigns.','कुतुब मीनार दिल्ली सल्तनत की प्रारंभिक स्थापत्य परंपरा का उदाहरण है।'],
['Hampi','Karnataka','14th–16th centuries','Virupaksha Temple, Hampi.jpg','https://whc.unesco.org/en/list/241/','The Vijayanagara capital preserves temple complexes, bazaars and royal enclosures amid a dramatic rocky landscape.','हम्पी विजयनगर साम्राज्य की राजधानी थी। यहाँ मंदिर और प्राचीन बाजार हैं।'],
['Sanchi','Madhya Pradesh','3rd century BCE onward','Sanchi Stupa from Eastern gate, Madhya Pradesh.jpg','https://whc.unesco.org/en/list/524/','Buddhist stupas and carved gateways preserve narratives and evidence of centuries of patronage.','साँची के बौद्ध स्तूप और तोरण प्राचीन कला के महत्वपूर्ण उदाहरण हैं।'],
['Ajanta Caves','Maharashtra','2nd century BCE–6th century CE','Ajanta Caves as seen from the view-point.JPG','https://whc.unesco.org/en/list/242/','Rock-cut monasteries and worship halls preserve Buddhist murals and sculpture.','अजंता की गुफाओं में बौद्ध चित्रकला और मूर्तिकला संरक्षित है।'],
['Konark Sun Temple','Odisha','13th century','Konark Sun Temple.jpg','https://whc.unesco.org/en/list/246/','The temple is conceived as the monumental chariot of Surya, with sculpted wheels and horses.','कोणार्क सूर्य मंदिर सूर्य देव के विशाल रथ के रूप में निर्मित है।']
];
const eras=[
['Ancient India','c. 3300 BCE–550 CE','Indus cities, Vedic traditions, Mauryan and Gupta states','Chandragupta Maurya, Ashoka, Samudragupta','Urban drainage, stupas, rock-cut caves','Trade, Buddhism, Jainism, Sanskrit and regional traditions','Mature Harappan urbanism (c. 2600 BCE); Mauryan empire (c. 322 BCE); Ashokan edicts (3rd century BCE)','Sanchi Stupa from Eastern gate, Madhya Pradesh.jpg','https://whc.unesco.org/en/list/524/'],
['Medieval India','c. 550–1526','Regional kingdoms, Cholas, Vijayanagara and Delhi Sultanate','Rajaraja I, Krishnadevaraya (early 16th century), Iltutmish','Temple complexes, forts, mosques and stepwells','Bhakti and Sufi traditions, maritime trade, regional literature','Chola expansion; Delhi Sultanate (1206); Vijayanagara founded (1336)','Virupaksha Temple, Hampi.jpg','https://whc.unesco.org/en/list/241/'],
['Mughal period','1526–1857','Mughal courts alongside Rajput, Maratha, Sikh and Deccan powers','Babur, Akbar, Shah Jahan, Aurangzeb','Gardens, forts, marble mausoleums','Miniature painting, Persian and regional literary traditions','First Battle of Panipat (1526); Akbar’s reign (1556–1605); Taj Mahal construction','Taj Mahal, Agra, India edit3.jpg','https://whc.unesco.org/en/list/252/'],
['British India','1757–1947','Company expansion followed by Crown rule; princely states retained varying autonomy','East India Company, British Crown, regional rulers','Railways, civic buildings, colonial urban planning','Social reform, print culture, economic transformation and resistance','Plassey (1757); uprising (1857); Crown rule (1858)','Victoria Memorial, kolkata.jpg','https://www.nationalarchives.nic.in/'],
['Independence movement','c. 1885–1947','Mass movements, revolutionary groups and constitutional negotiations','Mahatma Gandhi, B. R. Ambedkar, Jawaharlal Nehru, Subhas Chandra Bose and many others','Public meeting grounds, memorials and historic institutions','Swadeshi, civil disobedience, labour and social justice movements','Congress founded (1885); Salt March (1930); Quit India (1942); independence and Partition (1947)','Gandhi Salt March.jpg','https://www.nationalarchives.nic.in/'],
['Modern India','1947–present','Independent republic and diverse democratic society','Elected governments and constitutional institutions','Modernist civic buildings, infrastructure and heritage conservation','Linguistic diversity, cinema, science and contemporary arts','Independence (1947); Constitution in force (1950); linguistic reorganisation (1956)','SansadBhavan.jpg','https://www.india.gov.in/']
];

const credits = {
  'Taj Mahal, Agra, India edit3.jpg':['Yann Forget / Wikimedia Commons; edits King of Hearts and Jbarta','CC BY-SA 3.0','https://creativecommons.org/licenses/by-sa/3.0/'],
  'Qutb Minar@Delhi.JPG':['Vahini','CC BY-SA 3.0','https://creativecommons.org/licenses/by-sa/3.0/'],
  'Virupaksha Temple, Hampi.jpg':['Arun Varadarajan','CC BY-SA 3.0','https://creativecommons.org/licenses/by-sa/3.0/'],
  'Sanchi Stupa from Eastern gate, Madhya Pradesh.jpg':['Raveesh Vyas','CC BY-SA 2.0','https://creativecommons.org/licenses/by-sa/2.0/'],
  'Ajanta Caves as seen from the view-point.JPG':['Jayesh Paranjape','CC BY-SA 3.0','https://creativecommons.org/licenses/by-sa/3.0/'],
  'Konark Sun Temple.jpg':['Raveesh Vyas','CC BY-SA 2.0','https://creativecommons.org/licenses/by-sa/2.0/'],
  'Victoria Memorial, kolkata.jpg':['Wanderer1611','CC BY-SA 4.0','https://creativecommons.org/licenses/by-sa/4.0/'],
  'Gandhi Salt March.jpg':['Unknown photographer, 1930','Public domain (India; see file for details)',null],
  'SansadBhavan.jpg':['Bill Strong','CC BY-SA 2.0','https://creativecommons.org/licenses/by-sa/2.0/'],
  'The Taj from Fountain dli A136 cor.jpg':['Samuel Bourne, National Gallery of Art Library','Public domain',null],
  'Taj Mahal, Iconic view, Agra, India.jpg':['Vyacheslav Argenberg','CC BY 4.0','https://creativecommons.org/licenses/by/4.0/'],
  'Ruins near the Kootub Delhi - 1858.jpg':['Robert and Harriet Tytler','Public domain (see source)',null],
  'Taj Mahal 360° View.jpg':['Arul Prakasam T, 2017','CC BY-SA 4.0','https://creativecommons.org/licenses/by-sa/4.0/']
};
const tours=[
 'https://artsandculture.google.com/streetview/taj-mahal/UwGKcX7FFM5U4g',
 'https://artsandculture.google.com/streetview/qutub-minar-view-from-the-2nd-storey/0wFC31XFXCf-xA',
 'https://artsandculture.google.com/streetview/vitthala-temple-hampi/GQEAM9sN0P19tw',
 'https://artsandculture.google.com/story/MQXh8gzRvUtxSw',
 'https://artsandculture.google.com/streetview/ajanta-caves/pQH62KxODVTBaw',
 'https://artsandculture.google.com/story/MQXh8gzRvUtxSw'
];
const filePage=name=>'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(name.replaceAll(' ','_'));
function External({href,children}){return <a href={href} target="_blank" rel="noreferrer">{children}</a>}
function Credit({name}){const c=credits[name];return <figcaption className="hxCredit">{c?.[0]} · {c?.[2]?<External href={c[2]}>{c[1]}</External>:c?.[1]} · <External href={filePage(name)}>Wikimedia Commons source</External></figcaption>}
function Photo({name,alt,contain=false}){
 const [failed,setFailed]=useState(false);
 return failed?<div className="hxMissing">Photograph unavailable. <External href={filePage(name)}>View original photograph</External></div>:<img src={commons(name)} alt={alt} loading="lazy" style={contain?{objectFit:'contain'}:undefined} onError={()=>setFailed(true)}/>;
}
const panoramaName='Taj Mahal 360° View.jpg';
const panoramaUrl='https://upload.wikimedia.org/wikipedia/commons/f/fb/Taj_Mahal_360%C2%B0_View.jpg';
const vertexSource='attribute vec2 point; varying vec2 xy; void main(){xy=point;gl_Position=vec4(point,0.,1.);}';
const fragmentSource='precision mediump float; varying vec2 xy; uniform sampler2D photo; uniform float aspect,yaw,pitch,zoom; void main(){vec3 d=normalize(vec3(xy.x*aspect*zoom,xy.y*zoom,1.)); float cp=cos(pitch),sp=sin(pitch),cy=cos(yaw),sy=sin(yaw); d=vec3(d.x,d.y*cp+d.z*sp,d.z*cp-d.y*sp); d=vec3(d.x*cy+d.z*sy,d.y,d.z*cy-d.x*sy); vec2 uv=vec2(fract(atan(d.x,d.z)/6.2831853+0.5),0.5-asin(clamp(d.y,-1.,1.))/3.14159265); gl_FragColor=texture2D(photo,uv);}';
function Panorama(){
 const canvas=useRef(null),wrap=useRef(null),drag=useRef(null),render=useRef(()=>{}),view=useRef({yaw:0,pitch:0,zoom:.65});
 const [status,setStatus]=useState('loading'),[angle,setAngle]=useState(0);
 function move(dx,dy,dz=0){
  const v=view.current;v.yaw=(v.yaw+dx+Math.PI*2)%(Math.PI*2);v.pitch=Math.max(-1.5,Math.min(1.5,v.pitch+dy));v.zoom=Math.max(.22,Math.min(1.35,v.zoom+dz));setAngle(Math.round(v.yaw*180/Math.PI)%360);render.current();
 }
 function reset(){view.current={yaw:0,pitch:0,zoom:.65};setAngle(0);render.current()}
 useEffect(()=>{
  const el=canvas.current;let gl,program,buffer,texture,vs,fs,observer,alive=true,loaded=false;const image=new Image();
  function shader(kind,source){const sh=gl.createShader(kind);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)){gl.deleteShader(sh);throw new Error('Shader unavailable')}return sh}
  function fail(){if(alive)setStatus('error')}
  function cleanup(){alive=false;render.current=()=>{};observer?.disconnect();image.onload=image.onerror=null;el.removeEventListener('webglcontextlost',fail);if(gl){gl.deleteTexture(texture);gl.deleteBuffer(buffer);gl.deleteProgram(program);gl.deleteShader(vs);gl.deleteShader(fs)}}
  try{
   gl=el.getContext('webgl',{alpha:false,antialias:false});if(!gl)throw new Error('WebGL unavailable');
   vs=shader(gl.VERTEX_SHADER,vertexSource);fs=shader(gl.FRAGMENT_SHADER,fragmentSource);program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('Program unavailable');gl.useProgram(program);
   buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
   const point=gl.getAttribLocation(program,'point');gl.enableVertexAttribArray(point);gl.vertexAttribPointer(point,2,gl.FLOAT,false,0,0);
   const uniforms=Object.fromEntries(['aspect','yaw','pitch','zoom'].map(k=>[k,gl.getUniformLocation(program,k)]));
   texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   function draw(){if(!loaded||!alive)return;const dpr=Math.min(window.devicePixelRatio||1,2);const w=Math.max(1,Math.round(el.clientWidth*dpr)),h=Math.max(1,Math.round(el.clientHeight*dpr));if(el.width!==w||el.height!==h){el.width=w;el.height=h}gl.viewport(0,0,w,h);gl.uniform1f(uniforms.aspect,w/h);for(const k of ['yaw','pitch','zoom'])gl.uniform1f(uniforms[k],view.current[k]);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
   render.current=draw;image.crossOrigin='anonymous';image.onload=()=>{if(!alive)return;try{if(Math.abs(image.naturalWidth/image.naturalHeight-2)>.05)throw new Error('Not spherical');gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);if(gl.getError()!==gl.NO_ERROR)throw new Error('Texture unavailable');loaded=true;draw();setStatus('ready')}catch{fail()}};image.onerror=fail;image.src=panoramaUrl;
   if(window.ResizeObserver){observer=new ResizeObserver(draw);observer.observe(el)}el.addEventListener('webglcontextlost',fail);
  }catch{fail()}
  return cleanup;
 },[]);
 const keys={ArrowLeft:[-.13,0],ArrowRight:[.13,0],ArrowUp:[0,.13],ArrowDown:[0,-.13],'+':[0,0,-.1],'-':[0,0,.1]};
 return <div className="hxPano" ref={wrap}>
  <canvas ref={canvas} aria-label="Interactive Taj Mahal 360 degree photograph. Arrow keys to look, plus and minus to zoom." tabIndex={0}
   onKeyDown={e=>{if(keys[e.key]){e.preventDefault();move(...keys[e.key])}}}
   onPointerDown={e=>{drag.current={id:e.pointerId,x:e.clientX,y:e.clientY};e.currentTarget.setPointerCapture(e.pointerId)}}
   onPointerMove={e=>{const d=drag.current;if(d?.id===e.pointerId){move((d.x-e.clientX)*.006,(e.clientY-d.y)*.006);drag.current={id:d.id,x:e.clientX,y:e.clientY}}}}
   onPointerUp={()=>{drag.current=null}} onPointerCancel={()=>{drag.current=null}} onLostPointerCapture={()=>{drag.current=null}}/>
  {status!=='ready'&&<div className="hxPanoMessage" role="status">{status==='loading'?'Loading 360° photograph…':'360° viewer could not load on this device.'}<External href={tours[0]}>Open verified ASI virtual tour</External><External href={filePage(panoramaName)}>Open original photosphere</External></div>}
  {status==='ready'&&<><div className="hxPanoBadge">360° photograph · {angle}°</div><div className="hxPanoControls"><button onClick={()=>move(0,0,-.12)} aria-label="Zoom in">+</button><button onClick={()=>move(0,0,.12)} aria-label="Zoom out">−</button><button onClick={reset}>Reset</button>{document.fullscreenEnabled&&<button onClick={()=>{const p=document.fullscreenElement===wrap.current?document.exitFullscreen():wrap.current.requestFullscreen();p?.catch(()=>{})}}>Fullscreen</button>}</div></>}
 </div>
}
const comparisons=[
 {name:'Taj Mahal',past:'The Taj from Fountain dli A136 cor.jpg',present:'Taj Mahal, Iconic view, Agra, India.jpg',then:'1863–1869',now:'2007'},
 {name:'Qutb Minar',past:'Ruins near the Kootub Delhi - 1858.jpg',present:'Qutb Minar@Delhi.JPG',then:'1858',now:'2012'}
];
function ThenNow(){
 const [pair,setPair]=useState(0),[split,setSplit]=useState(50),[mode,setMode]=useState('slider');const item=comparisons[pair];
 return <div className="hxCompare"><h3>Then &amp; now</h3><p>Compare dated historical and later photographs. Camera positions and framing differ; these are not exact image registrations.</p>
 <div className="hxChoices">{comparisons.map((v,i)=><button key={v.name} aria-pressed={pair===i} onClick={()=>{setPair(i);setSplit(50)}}>{v.name}</button>)}<button aria-pressed={mode==='side'} onClick={()=>setMode(mode==='side'?'slider':'side')}>{mode==='side'?'Show slider':'Side by side'}</button></div>
 <div className={mode==='side'?'hxCompareSide':'hxCompareSlider'} key={item.name}>
 <div className="hxCompareLayer"><Photo key={item.present} name={item.present} alt={item.name+' photographed in '+item.now} contain/><span className="hxDate">{item.now}</span></div>
 <div className="hxCompareLayer hxComparePast" style={mode==='slider'?{clipPath:'inset(0 '+(100-split)+'% 0 0)'}:undefined}><Photo key={item.past} name={item.past} alt={item.name+' photographed in '+item.then} contain/><span className="hxDate">{item.then}</span></div>
 {mode==='slider'&&<div aria-hidden="true" className="hxCompareLine" style={{left:split+'%'}}/>}
 </div>
 {mode==='slider'&&<label className="hxRange">Historical photograph reveal: {split}%<input type="range" min="0" max="100" value={split} onChange={e=>setSplit(Number(e.target.value))}/></label>}
 <div className="hxCompareSources"><Credit name={item.past}/><Credit name={item.present}/></div></div>
}
export default function HeritageExperience(){
 const [site,setSite]=useState(0),[era,setEra]=useState(0),[lang,setLang]=useState('en'),[view,setView]=useState('photo'),[speaking,setSpeaking]=useState(false),[audioError,setAudioError]=useState('');
 const s=sites[site],e=eras[era],speechRef=useRef(null);
 function stop(){speechRef.current=null;window.speechSynthesis?.cancel();setSpeaking(false)}
 useEffect(()=>()=>{speechRef.current=null;window.speechSynthesis?.cancel()},[]);
 function audio(){if(speaking){stop();return}setAudioError('');if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){setAudioError('Audio guide is not supported on this device. Read the guide text instead.');return}const u=new SpeechSynthesisUtterance(lang==='hi'?s[6]:s[5]);u.lang=lang==='hi'?'hi-IN':'en-IN';const voices=window.speechSynthesis.getVoices();const voice=voices.find(v=>v.lang===u.lang)||voices.find(v=>v.lang.startsWith(lang));if(voice)u.voice=voice;u.rate=.9;speechRef.current=u;u.onend=()=>{if(speechRef.current===u){speechRef.current=null;setSpeaking(false)}};u.onerror=()=>{if(speechRef.current===u){speechRef.current=null;setSpeaking(false);setAudioError('Audio unavailable. Check installed speech voices or read the guide.')}};setSpeaking(true);window.speechSynthesis.speak(u)}
 return <div className="hx">
 <style>{'.hx figure{margin:0;min-width:0}.hxCredit{font-size:12px;line-height:1.6;color:#d4dbe5;margin:8px 0}.hxCredit a,.hxCompare a,.hxPanoMessage a,.hxMissing a{color:#f0c785;text-decoration:underline;text-underline-offset:3px}.hxPano{position:relative;height:100%;background:#111a26;overflow:hidden}.hxPano canvas{width:100%;height:100%;display:block;touch-action:none;cursor:grab}.hxPano canvas:active{cursor:grabbing}.hxPanoBadge,.hxDate{position:absolute;top:12px;left:12px;background:#141a27db;color:white;padding:6px 10px;border-radius:8px;font-size:12px}.hxPanoControls{position:absolute;bottom:12px;right:12px;left:12px;display:flex;justify-content:center;gap:6px;flex-wrap:wrap}.hxPanoControls button{background:#182333e8;border:1px solid #d4b58099;color:#fff;padding:8px 12px;border-radius:8px;cursor:pointer}.hxPanoMessage{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center;padding:20px}.hxCompare{border-top:1px solid #bfa06b55;margin-top:30px;padding-top:24px}.hxCompare h3{font:700 26px Georgia,serif;color:#fff2df}.hxCompareSlider,.hxCompareSide{position:relative;overflow:hidden;border-radius:16px;background:#111a26}.hxCompareSlider{aspect-ratio:16/10}.hxCompareSlider .hxCompareLayer{position:absolute;inset:0}.hxCompareLayer{position:relative;min-width:0;overflow:hidden;background:#111a26}.hxCompareLayer img{width:100%;height:100%;display:block}.hxCompareSide{display:grid;grid-template-columns:1fr 1fr;gap:2px;aspect-ratio:2/1}.hxCompareSlider .hxCompareLayer:first-child .hxDate{left:auto;right:12px}.hxCompareLine{position:absolute;inset-block:0;width:3px;background:#fff;pointer-events:none}.hxRange{display:block;margin:14px 0;font-size:13px}.hxRange input{display:block;width:100%;accent-color:#eac184}.hxCompareSources{display:grid;grid-template-columns:1fr 1fr;gap:14px}.hxMissing{display:flex;flex-direction:column;justify-content:center;align-items:center;gap:12px}.hxPano:fullscreen{width:100vw;height:100vh}.hxNote[role=status]{color:#f4c78a}@media(max-width:560px){.hxCompareSources{grid-template-columns:1fr}.hxCompareSide{aspect-ratio:1.4}.hxPanoControls button{padding:6px 9px}}'}</style>
 <section id="virtual-india"><header><small>IMMERSIVE HERITAGE</small><h2>Virtual India Experience</h2><p>Explore monuments, architecture and cultural stories across India.</p></header>
 <div className="hxChoices">{sites.map((v,i)=><button key={v[0]} aria-pressed={site===i} onClick={()=>{stop();setAudioError('');setSite(i);setView('photo')}}>{v[0]}</button>)}</div>
 <div className="hxFeature">
 <figure><div className="hxVisual">{view==='pano'&&site===0?<Panorama/>:view==='map'?<iframe title={'Map of '+s[0]} src={'https://maps.google.com/maps?q='+encodeURIComponent(s[0]+' '+s[1])+'&output=embed'} loading="lazy" allowFullScreen/>:<Photo key={s[3]} name={s[3]} alt={s[0]}/>}</div>{view==='pano'&&site===0?<Credit name={panoramaName}/>:view==='photo'?<Credit name={s[3]}/>:null}</figure>
 <article><small>{s[1]} · {s[2]}</small><h3>{s[0]}</h3><p lang={lang}>{lang==='hi'?s[6]:s[5]}</p>
 <div className="hxChoices"><button aria-pressed={view==='photo'} onClick={()=>setView('photo')}>Photograph</button>{site===0&&<button aria-pressed={view==='pano'} onClick={()=>setView('pano')}>360° viewer</button>}<button aria-pressed={view==='map'} onClick={()=>setView('map')}>Map</button></div>
 {view==='pano'&&<p className="hxNote">Drag or use arrow keys to look around; use + and − to zoom. A real spherical photograph, not a reconstruction.</p>}
 <div className="hxChoices"><button aria-pressed={lang==='en'} onClick={()=>{stop();setAudioError('');setLang('en')}}>English</button><button aria-pressed={lang==='hi'} onClick={()=>{stop();setAudioError('');setLang('hi')}}>हिन्दी</button><button onClick={audio}>{speaking?'Stop audio':'Play audio guide'}</button></div>{audioError&&<p role="status" className="hxNote">{audioError}</p>}
 <External href={tours[site]}>{site===3||site===5?'Open curated interactive heritage tour':'Open ASI / Google Arts & Culture Street View'}</External>
 <External href={s[4]}>UNESCO history and gallery</External>
 <External href={'https://commons.wikimedia.org/w/index.php?search='+encodeURIComponent(s[0]+' historical photograph')+'&title=Special:MediaSearch&type=image'}>Explore archival photographs</External>
 </article></div><ThenNow/></section>
 <section id="timeline"><header><small>JOURNEY THROUGH CENTURIES</small><h2>Historical Time Machine</h2><p>Choose an era to explore its people, architecture, culture and milestones. Periods overlap across regions.</p></header>
 <div className="hxChoices hxTimeline">{eras.map((v,i)=><button key={v[0]} aria-pressed={era===i} onClick={()=>setEra(i)}>{v[0]}<small>{v[1]}</small></button>)}</div>
 <div className="hxFeature"><figure><div className="hxVisual"><Photo key={e[7]} name={e[7]} alt={e[0]+' representative heritage photograph'}/></div><Credit name={e[7]}/></figure><article><small>{e[1]}</small><h3>{e[0]}</h3><p>{e[2]}</p><div className="hxFacts">{[['People & rulers',e[3]],['Architecture',e[4]],['Culture & society',e[5]],['Major events',e[6]]].map(v=><div key={v[0]}><h4>{v[0]}</h4><p>{v[1]}</p></div>)}</div><External href={e[8]}>Explore institutional source</External></article></div>
 </section></div>
}
