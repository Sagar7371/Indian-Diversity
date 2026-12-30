import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { indiaSplashOutline, indiaSplashPoints, indiaSplashViewBox } from './indiaSplashMap.js';
import { indiaSplashMesh, indiaSplashMeshDots } from './indiaSplashMesh.js';
import './indiaSplash.css';

const HOME_ARTWORK = '/india-in-many-voices.png';
const HERITAGE_IMAGES = ['/splash-one-india.webp', '/splash-indian-diversity.webp'];
const EXIT_DURATION = 400;
// Cinematic timing is independent of the actual loading milestones.
const MAP_STAGE_DURATION = 3200;
const BRAND_STAGE_DURATION = 2800;
// Animate the displayed meter toward measured readiness at a steady speed.
// This is presentation only: it can never overtake actual loading progress.
const PROGRESS_MS_PER_PERCENT = 18;
const PROGRESS_COMPLETE_HOLD = 220;
const STAGE_FALLBACK_GRACE = 150;
const MAP_SEQUENCE_FALLBACK = MAP_STAGE_DURATION + STAGE_FALLBACK_GRACE;
const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

// Fixed, deterministic positions: no render-time randomness, animation loops,
// or React state updates for particles. The smaller viewport uses fewer motes.
const rand = (i, salt) => {
  // Seeded distribution, independent of re-renders.
  const value = Math.sin((i + 1) * 127.1 + salt * 311.7) * 43758.5453;
  return value - Math.floor(value);
};
const particles = Array.from({ length: 88 }, (_, i) => {
  const bokeh = i % 9 === 0;
  return {
    x: rand(i, 1) * 100,
    y: rand(i, 2) * 100,
    size: bokeh ? 10 + rand(i, 3) * 14 : 1.2 + rand(i, 3) * 3.7,
    drift: (i % 2 ? 1 : -1) * (13 + rand(i, 4) * 34),
    duration: 5 + rand(i, 5) * 6,
    delay: -rand(i, 6) * 12,
    opacity: bokeh ? .18 + rand(i, 7) * .16 : .2 + rand(i, 7) * .55,
  };
});

// A static fine-dust layer in two compound paths gives the scene depth
// without animating hundreds of individual DOM elements.
const backgroundDust = [0, 1].map((layer) => Array.from({ length: layer === 0 ? 210 : 84 }, (_, index) => {
  const x = (rand(index, 10 + layer * 4) * 1440).toFixed(1);
  const y = (rand(index, 11 + layer * 4) * 900).toFixed(1);
  return `M${x} ${y}h.01`;
}).join(''));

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

const mapRays = [
  ['jk', 66, -150], ['rj', -160, 115], ['gj', -220, 365],
  ['mh', -180, 540], ['kl', 63, 835], ['tn', 268, 850],
  ['or', 665, 560], ['ar', 820, 118], ['as', 800, 320],
  ['up', 352, -105], ['wb', 740, 435],
];
const keyRegions = new Set(['jk', 'dl', 'rj', 'mh', 'or', 'ar', 'tn']);

function IndiaMapLight({ onMapComplete }) {
  return (
    <div className="indiaSplashMap" aria-hidden="true" onAnimationEnd={(event) => {
      if (event.target === event.currentTarget && event.animationName === 'introMapStage') onMapComplete();
    }}>
      <svg viewBox={indiaSplashViewBox} preserveAspectRatio="xMidYMid meet" focusable="false">
        <desc>Outline derived from @svg-maps/india, CC BY 4.0; state borders dissolved.</desc>
        <defs>
          <linearGradient id="introMapGold" x1="0%" y1="0%" x2="100%" y2="95%">
            <stop offset="0%" stopColor="#fff0c2" />
            <stop offset="42%" stopColor="#ffd27c" />
            <stop offset="75%" stopColor="#ffaf44" />
            <stop offset="100%" stopColor="#ffe8b0" />
          </linearGradient>
          <radialGradient id="introMapFill" cx="43%" cy="42%" r="75%">
            <stop offset="0%" stopColor="#f5b34c" stopOpacity=".24" />
            <stop offset="67%" stopColor="#d4862c" stopOpacity=".13" />
            <stop offset="100%" stopColor="#95622a" stopOpacity=".06" />
          </radialGradient>
          <radialGradient id="introNodeGlow">
            <stop offset="0%" stopColor="#fff5c3" stopOpacity=".88" />
            <stop offset="25%" stopColor="#ffc266" stopOpacity=".44" />
            <stop offset="100%" stopColor="#ffab43" stopOpacity="0" />
          </radialGradient>
          <path id="introMapShape" d={indiaSplashOutline} />
          <clipPath id="introMapClip"><use href="#introMapShape" /></clipPath>
        </defs>
        <use className="indiaSplashMapDepth" href="#introMapShape" transform="translate(3 5)" />
        <use className="indiaSplashMapFill" href="#introMapShape" fill="url(#introMapFill)" />
        <use className="indiaSplashMapGhost" href="#introMapShape" fill="none" stroke="url(#introMapGold)" vectorEffect="non-scaling-stroke" />
        <path className="indiaSplashMapOutline" d={indiaSplashOutline} pathLength="1" stroke="url(#introMapGold)" vectorEffect="non-scaling-stroke" />
        <g className="indiaSplashMapMesh" clipPath="url(#introMapClip)">
          {indiaSplashMesh.map((path, index) => <path key={index} className={`indiaSplashMeshLine meshLayer${index}`} d={path} />)}
          <path className="indiaSplashMeshDots" d={indiaSplashMeshDots} />
        </g>
        <g className="indiaSplashMapRays">
          {mapRays.map(([id, x, y]) => {
            const [cx, cy] = indiaSplashPoints[id];
            return <path key={id} d={`M${cx} ${cy} L${x} ${y}`} pathLength="1" />;
          })}
        </g>
        <g className="indiaSplashMapConnections" clipPath="url(#introMapClip)">
          {mapConnections.map(([from, to], index) => (
            <path key={`${from}-${to}`} d={connectionPath(from, to)} pathLength="1" style={{ '--trail-delay': `${index * 35}ms` }} />
          ))}
        </g>
        <g className="indiaSplashMapPoints">
          {Object.entries(indiaSplashPoints).map(([id, [cx, cy]], index) => (
            <g key={id} style={{ '--point-delay': `${index * 45}ms` }}>
              <circle className="indiaSplashPointGlow" cx={cx} cy={cy} r={keyRegions.has(id) ? 17 : 12} fill="url(#introNodeGlow)" />
              <circle className="indiaSplashPointHalo" cx={cx} cy={cy} r="5.5" />
              {keyRegions.has(id) && <path className="indiaSplashPointFlare" d={`M${cx - 9} ${cy}h18M${cx} ${cy - 9}v18`} />}
              <circle className="indiaSplashPointCore" cx={cx} cy={cy} r={keyRegions.has(id) ? 2.7 : 2.1} />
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
          <img src={src} alt="" fetchpriority="high" draggable="false" />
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
  const [stage, setStage] = useState(() => prefersReducedMotion() ? 'done' : 'map');
  const completed = useRef(false);
  const pendingImage = useRef(null);

  const complete = useCallback(() => {
    if (completed.current) return;
    completed.current = true;
    setProgress(100);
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

  // The requested cinematic order is independent of real loading. Even on
  // cached loads, 100% means ready; the map and wordmark finish their short
  // presentation, or the user can skip it immediately. Never fake progress.
  const advanceMap = useCallback(() => setStage((current) => current === 'map' ? 'brand' : current), []);
  const advanceBrand = useCallback(() => setStage((current) => current === 'brand' ? 'progress' : current), []);
  const finishSequence = useCallback(() => setStage('done'), []);
  useEffect(() => {
    if (stage !== 'map' && stage !== 'brand') return undefined;
    const timer = window.setTimeout(stage === 'map' ? advanceMap : advanceBrand,
      stage === 'map' ? MAP_SEQUENCE_FALLBACK : BRAND_STAGE_DURATION);
    return () => window.clearTimeout(timer);
  }, [stage, advanceMap, advanceBrand]);
  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const onChange = (event) => { if (event.matches) finishSequence(); };
    media?.addEventListener?.('change', onChange);
    return () => media?.removeEventListener?.('change', onChange);
  }, [finishSequence]);
  useEffect(() => {
    if (progress === 100 && stage === 'done') setLeaving(true);
  }, [progress, stage]);

  const finishExit = useCallback(() => setVisible(false), []);
  useEffect(() => {
    if (!leaving) return undefined;
    // This timeout is only a transition cleanup fallback, never readiness.
    // Reduced-motion users leave on the next task, without decorative delay.
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(finishExit, reducedMotion ? 0 : EXIT_DURATION + 60);
    return () => window.clearTimeout(timer);
  }, [leaving, finishExit]);

  return { progress, visible, leaving, stage, advanceMap, finishSequence, routeCommitted, finishExit };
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

// Keep the visually animated percentage local to the meter: the map,
// particles and underlying application do not rerender on each animation frame.
function SplashProgress({ progress, stage, phase, onComplete }) {
  const [presented, setPresented] = useState(0);
  const displayed = useRef(0);

  useEffect(() => {
    if (stage !== 'progress' || progress <= displayed.current) return undefined;
    const startValue = displayed.current;
    const duration = (progress - startValue) * PROGRESS_MS_PER_PERCENT;
    let startedAt;
    let frame;
    const tick = (timestamp) => {
      if (startedAt === undefined) startedAt = timestamp;
      const fraction = Math.min(1, (timestamp - startedAt) / duration);
      const nextValue = Math.min(progress, Math.floor(startValue + (progress - startValue) * fraction));
      if (nextValue !== displayed.current) {
        displayed.current = nextValue;
        setPresented(nextValue);
      }
      if (fraction < 1) frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [stage, progress]);

  useEffect(() => {
    if (stage !== 'progress' || progress !== 100 || presented !== 100) return undefined;
    const timer = window.setTimeout(onComplete, PROGRESS_COMPLETE_HOLD);
    return () => window.clearTimeout(timer);
  }, [stage, progress, presented, onComplete]);

  const value = stage === 'done' ? progress : presented;
  return (
    <div className="indiaSplashProgress">
      <span className="indiaSplashPercent" aria-hidden="true">{value}%</span>
      <div className="indiaSplashTrack" role="progressbar" aria-label="Loading Indian Diversity" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-valuetext={phase}>
        <span className="indiaSplashFill" style={{ '--progress': value / 100 }} />
      </div>
      <span className="indiaSplashProgressLabel" aria-hidden="true">{progress === 100 ? 'READY TO EXPLORE' : 'DISCOVERING INDIA'}</span>
    </div>
  );
}

export default function IndiaSplash({ progress, leaving, stage, onMapComplete, onSequenceComplete, onExited }) {
  const phase = progress === 100 ? 'Ready to explore' : progress === 67 ? 'Preparing the opening view' : 'Opening the explorer';
  return (
    <div
      className={`indiaSplash${stage !== 'map' ? ' isBrandStage' : ''}${stage === 'progress' || stage === 'done' ? ' isProgressStage' : ''}${leaving ? ' isLeaving' : ''}`}
      aria-label="Loading Indian Diversity"
      style={{ '--map-stage-duration': `${MAP_STAGE_DURATION}ms` }}
      onTransitionEnd={(event) => {
        if (leaving && event.target === event.currentTarget && event.propertyName === 'opacity') onExited();
      }}
    >
      <div className="indiaSplashAtmosphere" aria-hidden="true" />
      <div className="indiaSplashLightRays" aria-hidden="true" />
      <svg className="indiaSplashDust" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
        {backgroundDust.map((d, index) => <path key={index} className={`indiaSplashDustLayer dustLayer${index}`} d={d} />)}
      </svg>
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
      <IndiaMapLight onMapComplete={onMapComplete} />
      <HeritageCard side="frameOne" src={HERITAGE_IMAGES[0]} />
      <HeritageCard side="frameTwo" src={HERITAGE_IMAGES[1]} />
      <div className="indiaSplashBrand" aria-hidden={stage === 'map' || undefined}>
        <span className="indiaSplashMark" aria-hidden="true">✦</span>
        <p className="indiaSplashWelcome">WELCOME TO</p>
        <h1 aria-label="Indian Diversity">
          <span className="indiaSplashIndian" aria-hidden="true">
            {Array.from('INDIAN', (letter, index) => <span className="indiaSplashLetter" key={index} style={{ '--letter-index': index }}>{letter}</span>)}
          </span>
          <span className="indiaSplashDiversity">Diversity</span>
        </h1>
        <div className="indiaSplashTagline"><i aria-hidden="true" /> MANY VOICES · ONE INDIA <i aria-hidden="true" /></div>
      </div>
      <SplashProgress progress={progress} stage={stage} phase={phase} onComplete={onSequenceComplete} />
      <span className="indiaSplashSrOnly" role="status" aria-live="polite">{phase}</span>
      {progress === 100 && stage !== 'done' && <button type="button" className="indiaSplashSkip" onClick={onSequenceComplete}>Skip intro <span aria-hidden="true">›</span></button>}
    </div>
  );
}
