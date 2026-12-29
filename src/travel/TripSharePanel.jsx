import React, { useMemo, useState } from 'react';
import { ExternalLink, Copy, Check, MapPinned } from 'lucide-react';

export default function TripSharePanel({ from, to, stops = [] }) {
  const [copied, setCopied] = useState(false);
  const routeUrl = useMemo(() => {
    if (!from || !to) return '';
    const point = (item) => `${item.lat},${item.lon}`;
    const params = new URLSearchParams({
      api: '1',
      origin: point(from),
      destination: point(to),
      travelmode: 'driving'
    });
    if (stops.length) params.set('waypoints', stops.map(point).join('|'));
    return `https://www.google.com/maps/dir/?${params.toString()}`;
  }, [from, to, stops]);

  const copyRoute = async () => {
    if (!routeUrl) return;
    try {
      await navigator.clipboard.writeText(routeUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt('Copy your road-trip link:', routeUrl);
    }
  };

  return <section className="travelSharePanel" aria-label="Share road trip">
    <div className="travelShareIcon"><MapPinned size={20}/></div>
    <div className="travelShareCopy">
      <strong>Take this road trip with you</strong>
      <p>Open your start, destination and selected stops in Google Maps. The route is recalculated by Google Maps when it opens.</p>
      {stops.length > 0 && <small>{stops.length} intermediate {stops.length === 1 ? 'stop' : 'stops'} included</small>}
    </div>
    <div className="travelShareActions">
      <a href={routeUrl || undefined} target="_blank" rel="noreferrer" aria-disabled={!routeUrl} onClick={(event) => { if (!routeUrl) event.preventDefault(); }}>
        Open in Maps <ExternalLink size={14}/>
      </a>
      <button type="button" disabled={!routeUrl} onClick={copyRoute}>
        {copied ? <Check size={14}/> : <Copy size={14}/>} {copied ? 'Copied' : 'Copy link'}
      </button>
    </div>
    {!routeUrl && <small className="travelShareHint">Choose a verified start and destination to enable trip sharing.</small>}
  </section>;
}
