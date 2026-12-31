import React, { useState } from 'react';
import { ArrowRight, ChevronRight, Waypoints } from 'lucide-react';
import './heritageNavigator.css';

// The supplied categories refer to the same collections and navigation
// handlers as the rest of the cultural explorer.
export default function HeritageNavigator({ categories, onExplore, onOpenTopic }) {
  const [selectedTarget, setSelectedTarget] = useState(categories[0].target);
  const selected = categories.find(({ target }) => target === selectedTarget) || categories[0];
  const SelectedIcon = selected.Icon;

  return (
    <section id="unity" className="heritageNavigator" aria-labelledby="unity-heading">
      <div className="heritageNavigatorIntroBlock">
        <p className="heritageNavigatorKicker">Unity in diversity</p>
        <h2 id="unity-heading">Different paths.<br />One shared heritage.</h2>
        <p className="heritageNavigatorIntro">
          Discover the languages, food, art and traditions that connect India's many communities. Explore a theme or find the cultural identity of a state.
        </p>
      </div>
      <div className="heritageNavigatorDiagram">
        <div className="heritageNavigatorDiagramHead">
          <h3>India's cultural connections</h3>
          <p>Choose a theme to discover more.</p>
        </div>
        <div className="heritageNavigatorWheel" role="group" aria-label="Choose a cultural theme">
          <div className="heritageNavigatorRings" aria-hidden="true" />
          <div className="heritageNavigatorHub">
            <Waypoints size={30} strokeWidth={1.5} aria-hidden="true" />
            <strong>Shared<br />heritage</strong>
            <span>One India</span>
          </div>
          {categories.map(({ target, shortLabel, title, Icon, items }, index) => (
            <button
              key={target}
              type="button"
              className="heritageNavigatorNode"
              data-position={index}
              aria-label={title}
              aria-pressed={selected.target === target}
              aria-controls="heritage-theme-preview"
              onClick={() => setSelectedTarget(target)}
            >
              <Icon size={23} strokeWidth={1.7} aria-hidden="true" />
              <strong>{shortLabel || title}</strong>
              <span>{items.length} topics</span>
            </button>
          ))}
        </div>
      </div>

      <div className="heritageNavigatorContent">
        <div id="heritage-theme-preview" className="heritageNavigatorPreview" aria-live="polite">
          <div className="heritageNavigatorPreviewHeading">
            <div className="heritageNavigatorPreviewIcon"><SelectedIcon size={25} strokeWidth={1.8} aria-hidden="true" /></div>
            <div>
              <h3>{selected.title}</h3>
              <p>{selected.label}</p>
            </div>
          </div>
          <p className="heritageNavigatorDescription">{selected.description}</p>
          <p className="heritageNavigatorTopicsLabel">Featured topics</p>
          <div className="heritageNavigatorTopics">
            {selected.items.slice(0, 3).map(item => (
              <button type="button" key={item.name || item.title} onClick={() => onOpenTopic(selected.target, item)}>
                <span>{item.name || item.title}</span><ChevronRight size={14} aria-hidden="true" />
              </button>
            ))}
          </div>
          <button className="heritageNavigatorExplore" type="button" onClick={() => onExplore(selected.target)}>
            Explore {selected.title} <ArrowRight size={18} aria-hidden="true" />
          </button>
        </div>
        <button className="heritageNavigatorStates" type="button" onClick={() => onExplore('states')}>
          Explore culture by state <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
