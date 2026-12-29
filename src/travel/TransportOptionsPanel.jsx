import React from 'react';
import { ArrowUpRight, Bike, BusFront, CarFront, Footprints, Plane, TrainFront } from 'lucide-react';

const modes = [
  { id:'car', label:'Car', detail:'Driving directions and road alternatives', icon:CarFront, provider:'Google Maps', build:(a,b)=>`https://www.google.com/maps/dir/?api=1&origin=${a}&destination=${b}&travelmode=driving` },
  { id:'bike', label:'Bike', detail:'Cycling directions where supported', icon:Bike, provider:'Google Maps', build:(a,b)=>`https://www.google.com/maps/dir/?api=1&origin=${a}&destination=${b}&travelmode=bicycling` },
  { id:'walking', label:'Walking', detail:'Pedestrian directions where supported', icon:Footprints, provider:'Google Maps', build:(a,b)=>`https://www.google.com/maps/dir/?api=1&origin=${a}&destination=${b}&travelmode=walking` },
  { id:'bus', label:'Bus', detail:'Search intercity bus operators and services', icon:BusFront, provider:'redBus', build:()=> 'https://www.redbus.in/' },
  { id:'train', label:'Train', detail:'Check trains and ticket availability', icon:TrainFront, provider:'IRCTC', build:()=> 'https://www.irctc.co.in/nget/train-search' },
  { id:'flight', label:'Flight', detail:'Compare flight options and dates', icon:Plane, provider:'Google Flights', build:(a,b)=>`https://www.google.com/travel/flights?q=${encodeURIComponent('Flights from '+decodeURIComponent(a)+' to '+decodeURIComponent(b))}` }
];

export default function TransportOptionsPanel({ from, to }) {
  const ready = Boolean(from && to);
  const origin = ready ? encodeURIComponent(from.display_name || from.name || '') : '';
  const destination = ready ? encodeURIComponent(to.display_name || to.name || '') : '';
  return <section className="travelTransportPanel" aria-labelledby="travel-transport-heading">
    <div className="travelTransportHeading"><div><div className="eyebrow">COMPARE HOW TO TRAVEL</div><h3 id="travel-transport-heading">Transport options</h3><p>Choose a mode to continue with its dedicated provider.</p></div><span>6 travel modes</span></div>
    <div className="travelTransportGrid">{modes.map((mode)=>{
      const Icon=mode.icon;
      const url=ready?mode.build(origin,destination):'';
      return <article className="travelTransportCard" key={mode.id}>
        <div className="travelTransportCardTop"><span className="travelTransportIcon"><Icon size={19}/></span><span>{mode.label}</span></div>
        <p>{mode.detail}</p>
        <small>Provider: {mode.provider}</small>
        <a href={url || undefined} aria-disabled={!ready} onClick={(event)=>{if(!ready)event.preventDefault();}} target="_blank" rel="noreferrer"> {mode.id==='car'||mode.id==='bike'||mode.id==='walking'?'Open directions':'Check options'} <ArrowUpRight size={14}/></a>
      </article>;
    })}</div>
    {!ready&&<p className="travelTransportHint">Select both verified locations in the route finder to enable location-specific directions and flight searches. Bus and train links open the provider search pages.</p>}
    <p className="travelTransportDisclaimer">Provider links open external websites. Schedules, fares, seat availability and journey times are supplied by those providers and are not confirmed inside Indian Diversity.</p>
  </section>;
}
