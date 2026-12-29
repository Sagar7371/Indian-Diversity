import React from 'react';
import {LockKeyhole,Check} from 'lucide-react';
// Original line-art: each region has its own silhouette and composition, never a government crest.
import {drawings} from './stampPaths.js';
export function StampGraphic({region,compact=false}){
 const d=drawings[region.id]||drawings.up,color=region.color||'#9f7a39',i=region.id.charCodeAt(0);
 return <svg viewBox="0 0 160 107" className="pp-stamp-graphic" role="img" aria-label={region.name+' stamp: '+region.motif}>
  <rect x="2" y="2" width="156" height="103" rx={i%2?14:3} fill="#f6e9cb" stroke={color} strokeWidth="2.2" strokeDasharray="3 3"/>
  <rect x="7" y="7" width="146" height="93" rx={i%2?10:1} fill="none" stroke={color} opacity=".8"/>
  <circle cx={i%2?125:36} cy="24" r="11" fill={color} opacity=".13"/>
  <g transform="translate(20 13)" stroke={color} fill="none" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round"><path d={d}/></g>
  <path d="M16 91H144" stroke={color} strokeWidth=".6" />
  <text x="80" y="98" fontSize={Math.min(7,240/region.name.length)} fill={color} fontWeight="700" textAnchor="middle" letterSpacing=".4">{region.name.toUpperCase()}</text>
 </svg>;
}
export function Stamp({region,record,children}){
 return <article className={'pp-stamp '+(record?'unlocked':'locked')}><div className="pp-stamp-art"><StampGraphic region={region}/>{!record&&<span className="pp-stamp-lock"><LockKeyhole size={16}/></span>}</div><h3>{region.name}</h3><p>{region.motif}</p><div className="pp-stamp-status">{record?<><Check size={15}/> Collected · {record.first}</>:<><LockKeyhole size={14}/> Not yet explored</>}</div>{children}</article>;
}
export function BadgeArt({index=0,unlocked}){
 const symbols=['✦','✧','✶','✹','✺','♜','♛','◆','◈','▲','❖','✿','⌑','≈','☼','✵','♢','⚑','◉','✷'];
 return <div className={'pp-badge-art '+(unlocked?'earned':'')} aria-hidden="true"><span>{symbols[index%symbols.length]}</span></div>;
}
