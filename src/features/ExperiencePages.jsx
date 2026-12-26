import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Box, CalendarDays, ChevronLeft, ChevronRight, LogIn, LogOut, Rotate3D, ShieldCheck, User, UserPlus } from 'lucide-react';
import './experiencePages.css';

const apiBase = (import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? 'http://localhost:5000' : '')).replace(/\/$/, '');

const museumExhibits = [
  {
    title: 'Taj Mahal',
    location: 'Agra, Uttar Pradesh',
    era: 'Mughal Era',
    image: 'https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&w=1800&q=88',
    description: 'Move across this panoramic gallery to explore the symmetry, marble inlay and Mughal garden setting of the Taj Mahal.'
  },
  {
    title: 'Konark Sun Temple',
    location: 'Odisha',
    era: '13th Century',
    image: 'https://images.unsplash.com/photo-1626621331169-5f34be280ed9?auto=format&fit=crop&w=1800&q=88',
    description: 'Explore the monumental chariot architecture and intricate stone narratives of the Sun Temple at Konark.'
  },
  {
    title: 'Meenakshi Temple',
    location: 'Madurai, Tamil Nadu',
    era: 'Dravidian Heritage',
    image: 'https://images.unsplash.com/photo-1606293926249-edc3d7c2f2b4?auto=format&fit=crop&w=1800&q=88',
    description: 'Look across the colourful gopurams and layered courtyards of one of South India’s great temple complexes.'
  },
  {
    title: 'Hawa Mahal',
    location: 'Jaipur, Rajasthan',
    era: 'Rajput Era',
    image: 'https://images.unsplash.com/photo-1599661046827-dacff0c0f09a?auto=format&fit=crop&w=1800&q=88',
    description: 'Discover the pink sandstone screen facade, windows and royal observatory of Jaipur’s Palace of Winds.'
  }
];

export function MuseumPage() {
  const [active, setActive] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState(0);
  const [selected, setSelected] = useState(null);
  const viewportRef = useRef(null);
  const exhibit = museumExhibits[active];

  const move = (direction) => setActive((current) => (current + direction + museumExhibits.length) % museumExhibits.length);

  const startPan = (event) => {
    setDragging(true);
    setDragStart(event.clientX);
  };
  const pan = (event) => {
    if (!dragging || !viewportRef.current) return;
    const distance = event.clientX - dragStart;
    viewportRef.current.style.setProperty('--pan-x', `${Math.max(-12, Math.min(12, distance / 12))}%`);
  };
  const endPan = (event) => {
    if (!dragging) return;
    setDragging(false);
    const distance = event.clientX - dragStart;
    if (Math.abs(distance) > 70) move(distance < 0 ? 1 : -1);
    if (viewportRef.current) viewportRef.current.style.setProperty('--pan-x', '0%');
  };

  return (
    <main className="experiencePage museumPage">
      <header className="experienceNav">
        <Link to="/" className="experienceBrand"><span>✦</span><b>Indian Diversity</b></Link>
        <Link to="/" className="experienceBack"><ArrowLeft size={17} /> Back to explorer</Link>
      </header>
      <section className="museumHero">
        <div className="museumHeading">
          <div><span className="experienceEyebrow"><Box size={14} /> IMMERSIVE HERITAGE</span><h1>Virtual Museum</h1></div>
          <p>360°-style panoramic journeys through India’s remarkable heritage spaces.</p>
        </div>
        <div
          className={`museumViewer ${dragging ? 'isDragging' : ''}`}
          ref={viewportRef}
          onPointerDown={(event) => { viewportRef.current?.setPointerCapture?.(event.pointerId); startPan(event); }}
          onPointerMove={pan}
          onPointerUp={endPan}
          onPointerCancel={() => setDragging(false)}
        >
          <div className="museumPanorama" style={{ backgroundImage: `url("${exhibit.image}")` }} />
          <div className="museumVignette" />
          <div className="museumViewerTop">
            <span><Rotate3D size={15} /> Drag to explore</span>
            <button type="button" onClick={() => setSelected(exhibit)}>View details <ArrowRight size={15} /></button>
          </div>
          <button className="museumArrow museumArrowLeft" type="button" onClick={() => move(-1)} aria-label="Previous exhibit"><ChevronLeft /></button>
          <button className="museumArrow museumArrowRight" type="button" onClick={() => move(1)} aria-label="Next exhibit"><ChevronRight /></button>
          <div className="museumCaption"><span>{String(active + 1).padStart(2, '0')} / {String(museumExhibits.length).padStart(2, '0')}</span><h2>{exhibit.title}</h2><p>{exhibit.location} · {exhibit.era}</p></div>
        </div>
        <div className="museumSelector">
          {museumExhibits.map((item, index) => (
            <button key={item.title} className={index === active ? 'active' : ''} type="button" onClick={() => setActive(index)}>
              <img src={item.image} alt="" /><span><b>{item.title}</b><small>{item.location}</small></span>
            </button>
          ))}
        </div>
        <div className="museumStoryGrid">
          <article className="museumStoryMain">
            <span className="experienceEyebrow">CURRENT EXHIBIT</span>
            <h2>{exhibit.title}</h2>
            <p>{exhibit.description}</p>
            <div className="museumStoryFacts">
              <div><small>LOCATION</small><strong>{exhibit.location}</strong></div>
              <div><small>PERIOD</small><strong>{exhibit.era}</strong></div>
              <div><small>EXPLORE MODE</small><strong>360° Pan</strong></div>
            </div>
          </article>
          <article className="museumStoryVisual">
            <div className="museumMiniMap"><span className="mapPulse pulseOne" /><span className="mapPulse pulseTwo" /><div>INDIA</div></div>
            <div><small>EXHIBITION COVERAGE</small><strong>{active + 1} of {museumExhibits.length} landmarks</strong></div>
          </article>
        </div>
        <div className="museumDetailsSection">
          <div className="museumDetailsHeading"><span>DEEPER DISCOVERY</span><h2>What makes this heritage remarkable?</h2></div>
          <div className="museumDetailCards">
            <article><span>01</span><h3>Architecture</h3><p>Observe the layout, symmetry, materials, scale and regional construction traditions that define the monument.</p></article>
            <article><span>02</span><h3>History</h3><p>Place the exhibit in its historical period and understand the rulers, communities and beliefs connected with it.</p></article>
            <article><span>03</span><h3>Living Culture</h3><p>Discover how each site continues to influence art, rituals, tourism, conservation and local identity today.</p></article>
          </div>
        </div>
      </section>
      {selected && (
        <div className="experienceModalBackdrop" onMouseDown={(event) => event.target === event.currentTarget && setSelected(null)}>
          <section className="experienceModal museumModal">
            <button className="experienceModalClose" type="button" onClick={() => setSelected(null)}>×</button>
            <img src={selected.image} alt={selected.title} />
            <div><span className="experienceEyebrow">{selected.era}</span><h2>{selected.title}</h2><b>{selected.location}</b><p>{selected.description}</p><button type="button" onClick={() => setSelected(null)}>Continue exploring</button></div>
          </section>
        </div>
      )}
    </main>
  );
}

const timelineEvents = [
  { era: 'Ancient India', years: 'Before 300 CE', period: 'Ancient', title: 'Indus Valley & Early Civilisation', text: 'Planned cities, drainage systems, crafts and trade networks developed across the Indus region and beyond.', image: 'https://images.unsplash.com/photo-1600095963337-5ff3e7a6ee60?auto=format&fit=crop&w=1000&q=82' },
  { era: 'Ancient India', years: '6th century BCE onward', period: 'Ancient', title: 'Buddhist and Jain Traditions', text: 'Urban culture, philosophy, monastic communities and artistic traditions spread across the subcontinent.', image: 'https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=1000&q=82' },
  { era: 'Early Medieval', years: '300–1200 CE', period: 'Medieval', title: 'Regional Kingdoms & Temples', text: 'Distinct regional cultures flourished through temple building, literature, languages and trade.', image: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=1000&q=82' },
  { era: 'Medieval India', years: '1206–1857', period: 'Medieval', title: 'Court Cultures & Composite Traditions', text: 'Sultanates, Mughal courts and regional kingdoms shaped architecture, music, cuisine and new cultural synthesis.', image: 'https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&w=1000&q=82' },
  { era: 'Colonial Era', years: '1857–1947', period: 'Colonial', title: 'Reform, Resistance & National Movement', text: 'Social reform, literature, regional movements and the freedom struggle reshaped India’s political identity.', image: 'https://images.unsplash.com/photo-1597933534024-debb610b0d4a?auto=format&fit=crop&w=1000&q=82' },
  { era: 'Modern India', years: '1947–Present', period: 'Modern', title: 'Republic, Technology & Global India', text: 'Constitutional democracy, scientific growth, regional languages, digital culture and renewed heritage preservation define modern India.', image: 'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=1000&q=82' }
];

export function TimelinePage() {
  const [period, setPeriod] = useState('All');
  const [selected, setSelected] = useState(0);
  const visible = period === 'All' ? timelineEvents : timelineEvents.filter((item) => item.period === period);

  useEffect(() => setSelected(0), [period]);

  return (
    <main className="experiencePage timelinePage">
      <header className="experienceNav"><Link to="/" className="experienceBrand"><span>✦</span><b>Indian Diversity</b></Link><Link to="/" className="experienceBack"><ArrowLeft size={17} /> Back to explorer</Link></header>
      <section className="timelineShell">
        <div className="timelineHeading"><span className="experienceEyebrow"><CalendarDays size={14} /> HISTORY OF CIVILISATION</span><h1>India Through Time</h1><p>Journey from ancient civilisations to a modern, diverse republic.</p></div>
        <div className="timelineFilters">{['All', 'Ancient', 'Medieval', 'Colonial', 'Modern'].map((item) => <button key={item} type="button" className={period === item ? 'active' : ''} onClick={() => setPeriod(item)}>{item}</button>)}</div>
        <div className="timelineLayout">
          <div className="timelineRail">
            {visible.map((item, index) => (
              <button key={item.title} type="button" className={selected === index ? 'active' : ''} onClick={() => setSelected(index)}>
                <span>{String(index + 1).padStart(2, '0')}</span><div><small>{item.years}</small><b>{item.title}</b></div>
              </button>
            ))}
          </div>
          {visible[selected] && (
            <article className="timelineFeature" key={visible[selected].title}>
              <img src={visible[selected].image} alt={visible[selected].title} />
              <div className="timelineFeatureBody"><span>{visible[selected].era}</span><small>{visible[selected].years}</small><h2>{visible[selected].title}</h2><p>{visible[selected].text}</p></div>
            </article>
          )}
        </div>
        <section className="timelineDeepDive">
          <div className="timelineDeepHeading"><span>CHRONOLOGICAL OVERVIEW</span><h2>Explore every major era</h2><p>Scroll through history to see how people, ideas and cultures shaped India across centuries.</p></div>
          <div className="timelinePeriodGrid">
            {timelineEvents.map((item, index) => (
              <article key={`detail-${item.title}`} className="timelinePeriodCard">
                <div className="timelinePeriodIndex">{String(index + 1).padStart(2, '0')}</div>
                <img src={item.image} alt={item.title} />
                <div className="timelinePeriodBody"><span>{item.years}</span><h3>{item.title}</h3><p>{item.text}</p><small>{item.era}</small></div>
              </article>
            ))}
          </div>
        </section>
      </section>
    </main>
  );
}

export function AccountPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [session, setSession] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('indian-diversity-account') || 'null');
      return saved?.token ? saved : null;
    } catch { return null; }
  });

  useEffect(() => {
    if (!session?.token) return;
    fetch(`${apiBase}/api/ai/auth/me`, { headers: { Authorization: `Bearer ${session.token}` } })
      .then(async (response) => { const data = await response.json(); if (response.ok) setSession({ ...session, user: data.user }); else throw new Error(data.error || 'Session expired'); })
      .catch(() => logout());
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const logout = () => {
    localStorage.removeItem('indian-diversity-account');
    localStorage.removeItem('bharat-ai-token');
    setSession(null);
  };

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`${apiBase}/api/ai/auth/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to complete account request.');
      if (mode === 'register') {
        setMode('login');
        setForm((current) => ({ ...current, password: '' }));
        setError('Account created successfully. Sign in to open your profile.');
        return;
      }
      const next = { token: data.token, user: data.user };
      localStorage.setItem('indian-diversity-account', JSON.stringify(next));
      localStorage.setItem('bharat-ai-token', data.token);
      setSession(next);
    } catch (requestError) { setError(requestError.message); }
    finally { setBusy(false); }
  };

  return (
    <main className="experiencePage accountPage">
      <header className="experienceNav"><Link to="/" className="experienceBrand"><span>✦</span><b>Indian Diversity</b></Link><Link to="/" className="experienceBack"><ArrowLeft size={17} /> Back to explorer</Link></header>
      <section className="accountShell">
        {!session ? (
          <>
            <div className="accountVisual"><div className="accountVisualMark"><ShieldCheck size={34} /></div><span>YOUR INDIA JOURNEY</span><h1>Save what inspires you.</h1><p>Sign in to keep your cultural discoveries, Bharat AI conversations and personalised journey together.</p><div className="accountVisualDots" /></div>
            <div className="accountCard">
              <div className="accountCardIcon">{mode === 'login' ? <LogIn size={20} /> : <UserPlus size={20} />}</div>
              <p>INDIAN DIVERSITY ACCOUNT</p><h2>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
              <form onSubmit={submit}>
                {mode === 'register' && <label>Full name<input required minLength="2" maxLength="80" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Your name" /></label>}
                <label>Email address<input required type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="you@example.com" /></label>
                <label>Password<input required type="password" minLength={mode === 'register' ? 10 : 1} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="Enter password" /></label>
                {error && <div className={error.includes('successfully') ? 'accountSuccess' : 'accountError'}>{error}</div>}
                <button type="submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
              </form>
              <button className="accountSwitch" type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>{mode === 'login' ? 'New here? Create an account' : 'Already registered? Sign in'}</button>
            </div>
          </>
        ) : (
          <section className="profileCard">
            <div className="profileAvatar">{session.user?.name?.slice(0, 1)?.toUpperCase() || <User />}</div>
            <span>YOUR PROFILE</span><h1>{session.user?.name || 'Indian Diversity Member'}</h1><p>{session.user?.email}</p>
            <div className="profileStats"><div><b>Journey</b><span>Active explorer</span></div><div><b>Account</b><span>{session.user?.role || 'Member'}</span></div></div>
            <div className="profileActions"><button type="button" onClick={() => navigate('/museum')}><Box size={17} /> Open museum</button><button type="button" onClick={() => navigate('/timeline')}><CalendarDays size={17} /> View timeline</button><button type="button" onClick={logout}><LogOut size={17} /> Sign out</button></div>
            <div className="profileJourney">
              <div className="profileJourneyHead"><div><span>PERSONAL JOURNEY</span><h2>Your cultural activity</h2></div><strong>{session.user?.role === 'admin' ? 'Administrator' : 'Explorer'}</strong></div>
              <div className="profileJourneyGrid">
                <article><span>01</span><h3>Virtual Museum</h3><p>Explore heritage landmarks and revisit the architecture of each major exhibit.</p><button type="button" onClick={() => navigate('/museum')}>Continue exploring <ArrowRight size={14} /></button></article>
                <article><span>02</span><h3>Cultural Timeline</h3><p>Move across ancient, medieval, colonial and modern periods of Indian history.</p><button type="button" onClick={() => navigate('/timeline')}>Open timeline <ArrowRight size={14} /></button></article>
                <article><span>03</span><h3>Bharat AI</h3><p>Ask follow-up questions and build a personalised trail through Indian culture.</p><button type="button" onClick={() => navigate('/bharat-ai')}>Start a conversation <ArrowRight size={14} /></button></article>
              </div>
            </div>
          </section>
        )}
      </section>
    </main>
  );
}
