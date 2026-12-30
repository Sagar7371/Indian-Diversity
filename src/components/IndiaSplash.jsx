import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { indiaSplashOutline, indiaSplashPoints, indiaSplashViewBox } from './indiaSplashMap.js';
import './indiaSplash.css';

const HOME_ARTWORK = '/india-in-many-voices.png';
const HERITAGE_IMAGES = ['/splash-one-india.webp', '/splash-indian-diversity.webp'];
const EXIT_DURATION = 400;

// Fixed, deterministic positions: no render-time randomness, animation loops,
// or React state updates for particles. The smaller viewport uses fewer motes.
const particles = Array.from({ length: 32 }, (_, i) => ({
  x: (i * 37.31 + 7) % 100,
  y: (i * 23.73 + 11) % 100,
  size: i % 9 === 0 ? 3 : i % 3 === 0 ? 2 : 1,
  drift: (i % 2 ? 1 : -1) * (12 + i % 7 * 5),
  duration: 6 + i % 7,
  delay: -(i * 1.37 % 11),
  opacity: .2 + i % 5 * .12,
}));

const mapConnections = [
  ['jk', 'dl'], ['dl', 'rj'], ['dl', 'up'], ['rj', 'mp'],
  ['gj', 'mh'], ['mp', 'mh'], ['mp', 'or'], ['mh', 'ka'],
  ['ka', 'kl'], ['ka', 'tn'], ['up', 'br'], ['br', 'wb'],
  ['as', 'ar'],
];

function connectionPath(from, to) {
  const [x1, y1] = indiaSplashPoints[from];
  const [x2, y2] = indiaSplashPoints[to];
  return `M${x1} ${y1} Q${(x1 + x2) / 2 + 14} ${(y1 + y2) / 2 - 13} ${x2} ${y2}`;
}

function IndiaMapLight() {
  return (
    <div className="indiaSplashMap" aria-hidden="true">
      <svg viewBox={indiaSplashViewBox} preserveAspectRatio="xMidYMid meet" focusable="false">
        <desc>Outline derived from @svg-maps/india, CC BY 4.0; state borders dissolved.</desc>
        <defs>
          <linearGradient id="introMapGold" x1="0%" y1="0%" x2="100%" y2="95%">
            <stop offset="0%" stopColor="#fff0c2" />
            <stop offset="42%" stopColor="#d7a75c" />
            <stop offset="77%" stopColor="#b98740" />
            <stop offset="100%" stopColor="#80d5d2" />
          </linearGradient>
          <radialGradient id="introMapFill" cx="43%" cy="42%" r="75%">
            <stop offset="0%" stopColor="#f8d48c" stopOpacity=".22" />
            <stop offset="62%" stopColor="#b87f37" stopOpacity=".10" />
            <stop offset="100%" stopColor="#5bafbb" stopOpacity=".06" />
          </radialGradient>
          <path id="introMapShape" d={indiaSplashOutline} />
          <clipPath id="introMapClip"><use href="#introMapShape" /></clipPath>
        </defs>
        <use className="indiaSplashMapDepth" href="#introMapShape" transform="translate(3 5)" />
        <use className="indiaSplashMapFill" href="#introMapShape" fill="url(#introMapFill)" />
        <use className="indiaSplashMapGhost" href="#introMapShape" fill="none" stroke="url(#introMapGold)" vectorEffect="non-scaling-stroke" />
        <path className="indiaSplashMapOutline" d={indiaSplashOutline} pathLength="1" stroke="url(#introMapGold)" vectorEffect="non-scaling-stroke" />
        <g className="indiaSplashMapConnections" clipPath="url(#introMapClip)">
          {mapConnections.map(([from, to], index) => (
            <path key={`${from}-${to}`} d={connectionPath(from, to)} pathLength="1" style={{ '--trail-delay': `${index * 24}ms` }} />
          ))}
        </g>
        <g className="indiaSplashMapPoints">
          {Object.entries(indiaSplashPoints).map(([id, [cx, cy]], index) => (
            <g key={id} style={{ '--point-delay': `${index * 25}ms` }}>
              <circle className="indiaSplashPointHalo" cx={cx} cy={cy} r="7" />
              <circle className="indiaSplashPointCore" cx={cx} cy={cy} r="2.5" />
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}

function HeritageCard({ src, side }) {
  return (
    <div className={`indiaSplashFrame ${side}`} aria-hidden="true">
      <div className="indiaSplashFrameFloat">
        <div className="indiaSplashFrameGlass">
          <img src={src} alt="" decoding="async" fetchpriority="low" draggable="false" />
        </div>
      </div>
    </div>
  );
}

/**
 * A milestone progress indicator, not a simulated network-byte counter.
 * 33%: React bundle evaluated and splash committed.
 * 67%: the initial matched route has actually committed (including its lazy chunk).
 * 100%: critical home artwork was loaded/decoded, or the route is usable with
 * its existing fallback. Decorative art and optional APIs never block startup.
 */
export function useInitialSplash() {
  const [progress, setProgress] = useState(33);
  const [visible, setVisible] = useState(true);
  const [leaving, setLeaving] = useState(false);
  const completed = useRef(false);
  const pendingImage = useRef(null);

  const complete = useCallback(() => {
    if (completed.current) return;
    completed.current = true;
    setProgress(100);
    setLeaving(true);
  }, []);

  const routeCommitted = useCallback(() => {
    if (completed.current) return;
    pendingImage.current?.();
    setProgress(67);
    // The home hero uses a CSS background rather than an <img>, so listen
    // for the same resource explicitly. All other routes have their own
    // existing loading/error UI for noncritical content.
    if (!document.querySelector('#home.hero')) {
      complete();
      return;
    }
    const image = new window.Image();
    let cancelled = false;
    let settled = false;
    const settle = () => {
      if (cancelled || settled) return;
      settled = true;
      complete();
    };
    const loaded = () => {
      if (typeof image.decode === 'function') image.decode().then(settle, settle);
      else settle();
    };
    image.onload = loaded;
    image.onerror = settle;
    image.fetchPriority = 'high';
    image.src = HOME_ARTWORK;
    if (image.complete && image.naturalWidth > 0) loaded();
    pendingImage.current = () => {
      cancelled = true;
      image.onload = null;
      image.onerror = null;
    };
  }, [complete]);

  useEffect(() => () => pendingImage.current?.(), []);

  const finishExit = useCallback(() => setVisible(false), []);
  useEffect(() => {
    if (!leaving) return undefined;
    // This timeout is only a transition cleanup fallback, never readiness.
    // Reduced-motion users leave on the next task, without decorative delay.
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(finishExit, reducedMotion ? 0 : EXIT_DURATION + 60);
    return () => window.clearTimeout(timer);
  }, [leaving, finishExit]);

  return { progress, visible, leaving, routeCommitted, finishExit };
}

// Mounted inside each route's existing Suspense boundary: a pending lazy
// route cannot acknowledge readiness before React commits its content.
export function InitialRouteCommit({ onCommit, children }) {
  const { key } = useLocation();
  useEffect(() => {
    const frame = window.requestAnimationFrame(onCommit);
    return () => window.cancelAnimationFrame(frame);
  }, [key, onCommit]);
  return children;
}

export default function IndiaSplash({ progress, leaving, onExited }) {
  const phase = progress === 100 ? 'Ready to explore' : progress === 67 ? 'Preparing the opening view' : 'Opening the explorer';
  return (
    <div
      className={`indiaSplash${leaving ? ' isLeaving' : ''}`}
      aria-label="Loading Indian Diversity"
      onTransitionEnd={(event) => {
        if (leaving && event.target === event.currentTarget && event.propertyName === 'opacity') onExited();
      }}
    >
      <div className="indiaSplashAtmosphere" aria-hidden="true" />
      <div className="indiaSplashLightRays" aria-hidden="true" />
      <div className="indiaSplashParticles" aria-hidden="true">
        {particles.map((particle, index) => (
          <span key={index} style={{
            '--x': `${particle.x}%`, '--y': `${particle.y}%`,
            '--size': `${particle.size}px`, '--drift': `${particle.drift}px`,
            '--duration': `${particle.duration}s`, '--delay': `${particle.delay}s`,
            '--spark-opacity': particle.opacity,
          }} />
        ))}
      </div>
      <IndiaMapLight />
      <HeritageCard side="frameOne" src={HERITAGE_IMAGES[0]} />
      <HeritageCard side="frameTwo" src={HERITAGE_IMAGES[1]} />
      <div className="indiaSplashBrand">
        <span className="indiaSplashMark" aria-hidden="true">✦</span>
        <p className="indiaSplashWelcome">WELCOME TO</p>
        <h1 aria-label="Indian Diversity">
          <span className="indiaSplashIndian">INDIAN</span>
          <span className="indiaSplashDiversity">Diversity</span>
        </h1>
        <div className="indiaSplashTagline"><i aria-hidden="true" /> MANY VOICES · ONE INDIA <i aria-hidden="true" /></div>
      </div>
      <div className="indiaSplashProgress">
        <div className="indiaSplashProgressMeta">
          <span>DISCOVERING INDIA</span>
          <span className="indiaSplashPercent" aria-hidden="true">{progress}%</span>
        </div>
        <div className="indiaSplashTrack" role="progressbar" aria-label="Loading Indian Diversity" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-valuetext={phase}>
          <span className="indiaSplashFill" style={{ '--progress': progress / 100 }} />
        </div>
        <span className="indiaSplashSrOnly" role="status" aria-live="polite">{phase}</span>
      </div>
    </div>
  );
}
