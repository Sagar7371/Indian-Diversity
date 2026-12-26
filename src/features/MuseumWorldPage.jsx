import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Heart, Maximize2, Pause, Search, Share2, Volume2, X, ZoomIn, ZoomOut } from 'lucide-react';
import { museumCollections, museumExhibits, museumTimeline } from './museumData.js';
import './museumWorld.css';

function readStored(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch { return fallback; }
}

export default function MuseumWorldPage() {
  const [query, setQuery] = useState('');
  const [era, setEra] = useState('All');
  const [category, setCategory] = useState('All');
  const [region, setRegion] = useState('All');
  const [sort, setSort] = useState('featured');
  const [selected, setSelected] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [speaking, setSpeaking] = useState(false);
  const [language, setLanguage] = useState('English');
  const [favorites, setFavorites] = useState(() => readStored('museum-favorites', []));
  const [recent, setRecent] = useState(() => readStored('museum-recent', []));
  const viewerRef = useRef(null);

  useEffect(() => { localStorage.setItem('museum-favorites', JSON.stringify(favorites)); }, [favorites]);
  useEffect(() => { localStorage.setItem('museum-recent', JSON.stringify(recent)); }, [recent]);
  useEffect(() => {
    const hashId = window.location.hash.slice(1);
    if (hashId) {
      const match = museumExhibits.find((item) => item.id === hashId);
      if (match) setSelected(match);
    }
  }, []);

  const filtered = useMemo(() => {
    const list = museumExhibits.filter((item) => {
      const haystack = `${item.title} ${item.hindi} ${item.period} ${item.date} ${item.region} ${item.category} ${item.material} ${item.origin}`.toLowerCase();
      return (!query.trim() || haystack.includes(query.trim().toLowerCase()))
        && (era === 'All' || item.period === era)
        && (category === 'All' || item.category === category)
        && (region === 'All' || item.region === region);
    });
    if (sort === 'title') return [...list].sort((a, b) => a.title.localeCompare(b.title));
    if (sort === 'period') return [...list].sort((a, b) => a.date.localeCompare(b.date));
    return list;
  }, [query, era, category, region, sort]);

  const clearFilters = () => { setQuery(''); setEra('All'); setCategory('All'); setRegion('All'); setSort('featured'); };
  const openArtifact = (item) => {
    setSelected(item);
    setZoom(1);
    setRecent((current) => [item.id, ...current.filter((id) => id !== item.id)].slice(0, 6));
  };
  const toggleFavorite = (id) => setFavorites((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  const moveArtifact = (step) => {
    if (!selected) return;
    const list = filtered.length ? filtered : museumExhibits;
    const index = list.findIndex((item) => item.id === selected.id);
    openArtifact(list[(index + step + list.length) % list.length]);
  };
  const toggleAudio = () => {
    if (!selected || !('speechSynthesis' in window)) return;
    if (speaking) { window.speechSynthesis.cancel(); setSpeaking(false); return; }
    const text = `${selected.title}. ${selected.description} Period: ${selected.date}. Origin: ${selected.origin}. Material: ${selected.material}. ${selected.significance}`;
    const voice = new SpeechSynthesisUtterance(text);
    voice.lang = language === 'Hindi' ? 'hi-IN' : 'en-IN';
    voice.rate = 0.92;
    voice.onend = () => setSpeaking(false);
    window.speechSynthesis.speak(voice);
    setSpeaking(true);
  };
  const shareArtifact = async () => {
    if (!selected) return;
    const data = { title:selected.title, text:selected.description, url:`${window.location.origin}/museum#${selected.id}` };
    if (navigator.share) await navigator.share(data).catch(() => {});
    else if (navigator.clipboard) await navigator.clipboard.writeText(data.url);
  };
  const enterFullScreen = () => {
    if (!viewerRef.current) return;
    if (!document.fullscreenElement) viewerRef.current.requestFullscreen?.();
    else document.exitFullscreen?.();
  };
  const progress = Math.min(100, 8 + recent.length * 12);

  return (
    <main className="worldMuseum">
      <header className="worldMuseumNav">
        <Link className="worldMuseumBrand" to="/"><span>✦</span><b>Indian Diversity</b></Link>
        <nav><a href="#collections">Collections</a><a href="#featured">Exhibits</a><a href="#timeline">Timeline</a></nav>
        <Link className="worldMuseumBack" to="/"><ArrowLeft size={16} /> Back</Link>
      </header>

      <section className="worldMuseumHero">
        <div className="worldMuseumDust" aria-hidden="true" />
        <div className="worldMuseumHeroInner">
          <span>INDIAN DIVERSITY · DIGITAL MUSEUM</span>
          <h1>Discover India’s<br /><strong>Timeless Treasures</strong></h1>
          <p className="worldMuseumGold">Where History Comes Alive.</p>
          <p className="worldMuseumIntro">Journey through thousands of years of Indian civilisation, discover extraordinary artefacts and experience the artistic legacy of a nation.</p>
          <div><a className="worldMuseumPrimary" href="#collections">Explore the Museum <ArrowRight size={17} /></a><a className="worldMuseumSecondary" href="#featured">Discover Exhibitions</a></div>
        </div>
      </section>

      <section className="worldMuseumProgress" aria-label="Museum visitor progress">
        <div><span>YOUR MUSEUM JOURNEY</span><b>{progress}%</b></div>
        <div><span style={{ width:`${progress}%` }} /></div>
        <small>{recent.length ? `${recent.length} exhibit${recent.length > 1 ? 's' : ''} recently viewed` : 'Open an exhibit to begin'}</small>
      </section>

      <section className="worldMuseumSection" id="collections">
        <div className="worldMuseumHeading"><div><span>EXPLORE COLLECTIONS</span><h2>Curated galleries of<br /><strong>Indian heritage</strong></h2></div><p>Discover civilisations, royal courts, sacred architecture and living craft traditions.</p></div>
        <div className="worldMuseumCollectionGrid">
          {museumCollections.map((item, index) => (
            <article key={item.id}>
              <img src={item.image} alt="" loading="lazy" />
              <div className="worldMuseumCollectionShade" />
              <span>{String(index + 1).padStart(2,'0')}</span>
              <div><small>{item.period} · {item.region} India</small><h3>{item.title}</h3><p>{item.description}</p><button type="button" onClick={() => { setCategory(item.category); setEra('All'); setRegion('All'); document.getElementById('featured')?.scrollIntoView({ behavior:'smooth' }); }}>Explore Collection <ArrowRight size={14} /></button></div>
            </article>
          ))}
        </div>
      </section>

      <section className="worldMuseumToolbar" aria-label="Museum search and filters">
        <label><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search artefact, period, region or material…" /></label>
        <select value={era} onChange={(event) => setEra(event.target.value)}><option value="All">All eras</option><option>Ancient</option><option>Medieval</option><option>Modern</option></select>
        <select value={category} onChange={(event) => setCategory(event.target.value)}><option value="All">All categories</option><option>Sculpture</option><option>Painting</option><option>Architecture</option><option>Coins</option><option>Manuscript</option><option>Textile</option></select>
        <select value={region} onChange={(event) => setRegion(event.target.value)}><option value="All">All regions</option><option>North</option><option>South</option><option>East</option><option>West</option><option>Central</option><option>Northeast</option></select>
        <select value={sort} onChange={(event) => setSort(event.target.value)}><option value="featured">Featured</option><option value="title">Name A–Z</option><option value="period">Period</option></select>
        <button type="button" onClick={clearFilters}>Clear</button>
      </section>

      <section className="worldMuseumSection" id="featured">
        <div className="worldMuseumHeading"><div><span>FEATURED EXHIBITS</span><h2>Objects that carry<br /><strong>centuries of memory</strong></h2></div><p>{filtered.length} curated exhibit{filtered.length === 1 ? '' : 's'}.</p></div>
        {filtered.length ? <div className="worldMuseumExhibitGrid">{filtered.map((item, index) => (
          <article className={index === 0 ? 'featured' : ''} key={item.id}>
            <button className="worldMuseumExhibitImage" type="button" onClick={() => openArtifact(item)}><img src={item.image} alt={item.title} loading="lazy" /><span>{item.period}</span><i className={favorites.includes(item.id) ? 'active' : ''} onClick={(event) => { event.preventDefault(); event.stopPropagation(); toggleFavorite(item.id); }}><Heart size={16} fill={favorites.includes(item.id) ? 'currentColor' : 'none'} /></i></button>
            <div className="worldMuseumExhibitCopy"><span>{item.category} · {item.region} India</span><h3>{item.title}</h3><p>{item.description}</p><dl><div><dt>Period</dt><dd>{item.date}</dd></div><div><dt>Origin</dt><dd>{item.origin}</dd></div><div><dt>Material</dt><dd>{item.material}</dd></div></dl><button type="button" onClick={() => openArtifact(item)}>View Artefact <ArrowRight size={14} /></button></div>
          </article>
        ))}</div> : <div className="worldMuseumEmpty"><Search size={28} /><h3>No exhibits match</h3><p>Try another name, era, region or category.</p><button type="button" onClick={clearFilters}>Clear filters</button></div>}
      </section>

      <section className="worldMuseumSection worldMuseumTimeline" id="timeline">
        <div className="worldMuseumHeading"><div><span>HISTORICAL TIMELINE</span><h2>India across<br /><strong>the ages</strong></h2></div><p>Approximate ranges are marked where exact dates are not confirmed.</p></div>
        <div className="worldMuseumTimelineRail">{museumTimeline.map((item, index) => <button type="button" key={item.id} onClick={() => openArtifact(museumExhibits[index % museumExhibits.length])}><small>{String(index + 1).padStart(2,'0')}</small><span>{item.period}</span><h3>{item.title}</h3><b>{item.range}</b><p>{item.text}</p></button>)}</div>
      </section>

      {recent.length > 0 && <section className="worldMuseumSection"><div className="worldMuseumHeading"><div><span>CONTINUE EXPLORING</span><h2>Recently viewed</h2></div></div><div className="worldMuseumMiniGrid">{recent.map((id) => museumExhibits.find((item) => item.id === id)).filter(Boolean).map((item) => <button key={item.id} type="button" onClick={() => openArtifact(item)}><img src={item.image} alt="" loading="lazy" /><span><b>{item.title}</b><small>{item.date}</small></span></button>)}</div></section>}

      {favorites.length > 0 && <section className="worldMuseumSection"><div className="worldMuseumHeading"><div><span>YOUR COLLECTION</span><h2>Favourite discoveries</h2></div></div><div className="worldMuseumMiniGrid">{favorites.map((id) => museumExhibits.find((item) => item.id === id)).filter(Boolean).map((item) => <button key={item.id} type="button" onClick={() => openArtifact(item)}><img src={item.image} alt="" loading="lazy" /><span><b>{item.title}</b><small>{item.origin}</small></span></button>)}</div></section>}

      {selected && (
        <div className="worldMuseumModal" role="dialog" aria-modal="true" aria-label={selected.title}>
          <section>
            <header><button type="button" onClick={() => setSelected(null)} aria-label="Close detail"><X size={20} /></button><div><span>ARTEFACT DETAIL</span><b>{Math.max(1, museumExhibits.findIndex((item) => item.id === selected.id) + 1)} / {museumExhibits.length}</b></div><div><button type="button" onClick={() => setLanguage(language === 'English' ? 'Hindi' : 'English')}>{language}</button><button type="button" onClick={toggleAudio}>{speaking ? <Pause size={16} /> : <Volume2 size={16} />}</button><button type="button" onClick={shareArtifact}><Share2 size={16} /></button><button type="button" onClick={() => toggleFavorite(selected.id)}><Heart size={16} fill={favorites.includes(selected.id) ? 'currentColor' : 'none'} /></button></div></header>
            <div className="worldMuseumDetail">
              <div ref={viewerRef}><div><button type="button" onClick={() => setZoom((value) => Math.min(2.5, value + .25))}><ZoomIn size={16} /></button><button type="button" onClick={() => setZoom((value) => Math.max(1, value - .25))}><ZoomOut size={16} /></button><button type="button" onClick={enterFullScreen}><Maximize2 size={16} /></button></div><img src={selected.image} alt={selected.title} style={{ transform:`scale(${zoom})` }} /><button type="button" onClick={() => moveArtifact(-1)}>‹</button><button type="button" onClick={() => moveArtifact(1)}>›</button></div>
              <article><span>{selected.category} · {selected.period}</span><h2>{language === 'Hindi' ? selected.hindi : selected.title}</h2><p className="lead">{selected.description}</p><dl><div><dt>PERIOD</dt><dd>{selected.date}</dd></div><div><dt>ORIGIN</dt><dd>{selected.origin}</dd></div><div><dt>MATERIAL</dt><dd>{selected.material}</dd></div></dl><h3>Historical and cultural significance</h3><p>{selected.significance}</p><div className="worldMuseumSource"><span>SOURCE & IMAGE CREDIT</span><p>{selected.credit}</p><a href={selected.sourceUrl} target="_blank" rel="noreferrer">{selected.sourceName} <ArrowRight size={13} /></a></div></article>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
