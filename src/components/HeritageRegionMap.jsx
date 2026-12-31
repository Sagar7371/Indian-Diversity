import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, MapPin } from 'lucide-react';
import indiaMap from '@svg-maps/india';

// The project's existing map predates India's 2019 reorganisation. Keep its
// geometry intact and expose both destinations where it uses a shared outline.
export function mapRegionChoices(location) {
  if (location.id === 'jk') return ['Jammu and Kashmir', 'Ladakh'];
  if (location.id === 'dn' || location.id === 'dd') return ['Dadra and Nagar Haveli and Daman and Diu'];
  return [location.name];
}

export function HeritageRegionMap({ onExplore }) {
  const panelRef = useRef(null);
  const [hovered, setHovered] = useState(null);
  function show(event, names, centered = false) {
    const panel = panelRef.current?.getBoundingClientRect();
    if (!panel) return;
    const target = event.currentTarget.getBoundingClientRect();
    const x = centered ? target.left + target.width / 2 : event.clientX;
    const y = centered ? target.top + target.height / 2 : event.clientY;
    setHovered({
      names,
      left: Math.max(0, Math.min(x - panel.left, panel.width)),
      top: Math.max(12, y - panel.top)
    });
  }
  const clear = () => setHovered(null);
  const activate = (event, names) => {
    clear();
    onExplore(names, event.currentTarget);
  };
  return (
    <div ref={panelRef} className="heritageMapPanel">
      <svg className="voicesIndiaMap" viewBox={indiaMap.viewBox} role="group" aria-label="Interactive heritage map of India">
        <g className="voicesMapStates">
          {indiaMap.locations.map((location, index) => {
            const names = mapRegionChoices(location);
            const label = names.join(' / ');
            return (
              <path key={location.id} d={location.path} style={{ '--map-index': index }}
                className={hovered?.names.join(' / ') === label ? 'heritageRegion isHovered' : 'heritageRegion'}
                role="button" tabIndex={0} aria-label={`Explore ${label}`}
                onMouseEnter={(event) => show(event, names)}
                onMouseMove={(event) => show(event, names)}
                onMouseLeave={clear}
                onFocus={(event) => show(event, names, true)}
                onBlur={clear}
                onClick={(event) => activate(event, names)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    activate(event, names);
                  }
                }}
              />
            );
          })}
        </g>
      </svg>
      {hovered && <span className="heritageMapTooltip" role="status"
        style={{
          left: `clamp(min(110px, 50%), ${hovered.left}px, max(calc(100% - 110px), 50%))`,
          top: hovered.top
        }}>{hovered.names.join(' / ')}</span>}
    </div>
  );
}

export function RegionExploreDialog({ names, onCancel, onConfirm, hasProfile }) {
  const ref = useRef(null);
  const noRef = useRef(null);
  const [selected, setSelected] = useState(names[0]);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else dialog.setAttribute('open', '');
    noRef.current?.focus();
    return () => { if (dialog.open && typeof dialog.close === 'function') dialog.close(); };
  }, []);
  return (
    <dialog className="regionExploreDialog" ref={ref} aria-labelledby="region-explore-title"
      aria-describedby="region-explore-description" aria-modal="true"
      onCancel={(event) => { event.preventDefault(); onCancel(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onCancel(); }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') { event.preventDefault(); onCancel(); }
      }}>
      <div className="regionExploreDialogContent">
        <span className="regionExploreIcon"><MapPin size={25} aria-hidden="true" /></span>
        <h2 id="region-explore-title">Explore {selected}?</h2>
        <p id="region-explore-description">
          {hasProfile(selected) ? 'Would you like to discover its culture, food, traditions and famous places?' : 'Would you like to explore this destination in the Travel Guide?'}
        </p>
        {names.length > 1 && <label className="regionExploreChoice">
          Choose a region on this shared map outline
          <select value={selected} onChange={(event) => setSelected(event.target.value)}>
            {names.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </label>}
        <div className="regionExploreActions">
          <button type="button" ref={noRef} onClick={onCancel}>No, stay here</button>
          <button type="button" onClick={() => onConfirm(selected)}>Yes, explore <ArrowRight size={17} aria-hidden="true" /></button>
        </div>
      </div>
    </dialog>
  );
}
