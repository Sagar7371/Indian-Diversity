import React,{lazy,Suspense,useState} from 'react';
import {Users,CloudSun,Sprout,ChevronRight,ArrowLeft} from 'lucide-react';
import './newlyAdded.css';

const explorers=[
 {id:'population',title:'Population & Religious Diversity',description:'Discover the people, communities and demographic landscape of India.',icon:Users,color:'gold',detail:'Census 2011',Component:lazy(()=>import('./explorers/PopulationExplorer.jsx'))},
 {id:'weather',title:'Weather & Climate Explorer',description:'Explore atmospheric conditions, seven-day forecasts and climate history.',icon:CloudSun,color:'blue',detail:'Live model data',Component:lazy(()=>import('./explorers/WeatherExplorer.jsx'))},
 {id:'agriculture',title:'Agriculture & Farming Explorer',description:'Discover crop diversity, land resources, agricultural data and seasonal cycles.',icon:Sprout,color:'green',detail:'Official crop statistics',Component:lazy(()=>import('./explorers/AgricultureExplorer.jsx'))},
];
export default function NewlyAddedSection({initialExplorer}){
 const [active,setActive]=useState(()=>explorers.some(i=>i.id===initialExplorer)?initialExplorer:'');
 const item=explorers.find(i=>i.id===active);const Explorer=item?.Component;
 const navigate=id=>{setActive(id);requestAnimationFrame(()=>document.getElementById('newly-added')?.scrollIntoView({behavior:'auto',block:'start'}));};
 return <section id="newly-added" className="newlyAddedSection" aria-label="Newly Added">
  <div className="newlyAddedInner">
   {active?<><button className="nx-back" onClick={()=>navigate('')}><ArrowLeft size={17}/> Back to Newly Added</button><nav className="nx-tabs" aria-label="New explorers">{explorers.map(({id,title,icon:Icon,color})=><button className={'nx-tab '+color} key={id} aria-current={active===id?'page':undefined} onClick={()=>navigate(id)}><Icon size={18}/><span>{title}</span></button>)}</nav><Suspense fallback={<div className="nx-panel" role="status"><div className="nx-skeleton"/><p>Loading explorer…</p></div>}><Explorer key={active}/></Suspense></>:<>
   <header className="nx-hub-heading"><div><span className="nx-kicker">Indian Diversity · Explore India</span><h1>Newly Added</h1><p>Discover three immersive ways to understand India — its people, climate and agricultural heritage.</p></div></header>
   <div className="nx-hub-grid">{explorers.map(({id,title,description,icon:Icon,color,detail})=><button className={'nx-hub-card '+color} key={id} onClick={()=>navigate(id)}><div className="nx-hub-card-top"><div className="nx-hub-icon"><Icon size={36} strokeWidth={1.4}/></div><span>{detail}</span></div><h2>{title}</h2><p>{description}</p><div className="nx-hub-open">Open explorer <ChevronRight size={20}/></div></button>)}</div></>}
  </div>
 </section>;
}
