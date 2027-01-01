import React, { useMemo, useState } from 'react';
import { Sparkles, MapPin, CalendarDays, RefreshCw } from 'lucide-react';
import { festivalRecords } from './festivalData.js';
import { festivalStates, indiaToday, matchesState } from './festivalUtils.js';
import './regionalFestivalAI.css';

const apiBase = (import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? 'http://localhost:5000' : '')).replace(/\/$/, '');
const states = [...festivalStates].sort((a,b)=>a==='Bihar'?-1:b==='Bihar'?1:a.localeCompare(b));

export default function RegionalFestivalAI() {
  const [state, setState] = useState('Bihar');
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fallback, setFallback] = useState(false);

  const localFestivals = useMemo(() => {
    const today = indiaToday();
    return festivalRecords
      .filter((festival) => matchesState(festival,state,false))
      .flatMap((festival) => festival.dates.filter((date) => date.endDate >= today).map((date) => ({ name: festival.name, date: date.startDate, description: festival.shortDescription })))
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 8);
  }, [state]);

  const seasonal = useMemo(()=>festivalRecords.filter(f=>matchesState(f,state,false)&&!f.dates.some(d=>d.year===Number(indiaToday().slice(0,4)))).slice(0,6).map(f=>({name:f.name,season:f.seasonLabel,description:f.shortDescription})),[state]);

  const getRecommendations = async () => {
    setLoading(true);
    setFallback(false);
    setError('');
    setAnswer('');
    const context = `Recommend culturally significant upcoming festivals and experiences for ${state}, India. Today is ${new Date().toLocaleDateString('en-IN')}. Project calendar records: ${JSON.stringify(localFestivals.slice(0,5))}. Seasonal profiles without confirmed dates: ${JSON.stringify(seasonal.slice(0,4))}. Prioritize dates supported by these records; do not invent exact dates. Include festival name, known date or say date varies, cultural significance, local food/traditions, and practical celebration highlights. Reply in concise, readable Hinglish.`;
    try {
      const response = await fetch(`${apiBase}/api/ai/journey/next`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ context })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'AI recommendations could not be loaded.');
      if (!data.reply?.trim()) throw new Error('No recommendations returned');
      setAnswer(data.reply);
    } catch (err) {
      setFallback(true);
      const items = [...localFestivals.slice(0,5), ...seasonal.slice(0,3)];
      setAnswer(items.length ? items.map(item => item.name + ' — ' + (item.date || item.season || 'Date varies') + '\n' + (item.description || '')).join('\n\n') : 'No regional profiles are available yet. Explore the full festival calendar.');
      setError('Live AI is temporarily unavailable. Showing recommendations from the festival calendar instead.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="regionalFestivalAI" aria-labelledby="regionalFestivalAITitle">
      <div className="regionalFestivalAIHeader">
        <div className="regionalFestivalAIIcon"><Sparkles size={20} /></div>
        <div>
          <span className="regionalFestivalAIEyebrow">BHARAT AI · SMART DISCOVERY</span>
          <h2 id="regionalFestivalAITitle">Discover festivals by state</h2>
          <p>Get regional festival ideas, traditions and cultural highlights.</p>
        </div>
      </div>
      <div className="regionalFestivalAIControls">
        <label><MapPin size={16} /><span className="sr-only">Choose state</span>
          <select disabled={loading} value={state} onChange={(event) => { setState(event.target.value); setAnswer(''); setError(''); setFallback(false); }}>
            {states.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <button type="button" onClick={getRecommendations} disabled={loading}>
          {loading ? <><RefreshCw size={16} className="regionalFestivalAISpin" /> Finding festivals...</> : <><Sparkles size={16} /> Get AI recommendations</>}
        </button>
      </div>
      {(localFestivals.length > 0 || seasonal.length > 0) && (
        <div className="regionalFestivalLocalDates">
          <strong><CalendarDays size={15} /> From your festival calendar</strong>
          <div>{localFestivals.slice(0, 4).map((item) => <span key={item.name + item.date}>{item.name} · {new Date(item.date + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>)}{seasonal.slice(0,Math.max(0,4-localFestivals.length)).map(item=><span key={item.name}>{item.name} · {item.season} (date varies)</span>)}</div>
        </div>
      )}
      {loading && <p className="regionalFestivalAIStatus">Bharat AI is preparing regional recommendations...</p>}
      {error && <p className="regionalFestivalAIError" role="status">{error}</p>}
      {answer && <div className="regionalFestivalAIAnswer"><strong><Sparkles size={15} /> {fallback ? 'Calendar recommendations' : 'AI recommendations'} for {state}</strong><p>{answer}</p></div>}
    </section>
  );
}
