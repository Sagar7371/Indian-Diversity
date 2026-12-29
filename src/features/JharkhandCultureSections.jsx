import React, { useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, ExternalLink, Landmark, MapPinned } from 'lucide-react';
import { jharkhandProfile } from '../jharkhandData.js';
import './jharkhandCulture.css';

export default function JharkhandCultureSections() {
  const [expanded, setExpanded] = useState({});
  const toggle = (key) => setExpanded((current) => ({ ...current, [key]: !current[key] }));

  return (
    <section className="jhCulture" aria-labelledby="jh-culture-title">
      <header className="jhCultureHeader">
        <span className="jhCultureEyebrow">THE LAND OF FORESTS · JHARKHAND</span>
        <h2 id="jh-culture-title">History, heritage &amp; natural wonders</h2>
        <p>Discover the stories, sacred places and landscapes that shape Jharkhand.</p>
        <div className="jhCultureFacts">
          <span><b>Capital</b> {jharkhandProfile.capital}</span>
          <span><b>Statehood</b> {jharkhandProfile.formation}</span>
        </div>
      </header>

      {jharkhandProfile.sections.map((section, sectionIndex) => (
        <section className="jhCultureSection" key={section.name} aria-labelledby={`jh-section-${sectionIndex}`}>
          <div className="jhCultureSectionHead">
            <div className="jhCultureSectionIcon">{section.name === 'Tourism' ? <MapPinned size={21} /> : <Landmark size={21} />}</div>
            <div>
              <span>0{sectionIndex + 1} / JHARKHAND</span>
              <h3 id={`jh-section-${sectionIndex}`}>{section.name}</h3>
              <p>{section.description}</p>
            </div>
          </div>

          <div className="jhCultureGrid">
            {section.cards.map((card, cardIndex) => {
              const key = `${section.name}-${cardIndex}`;
              const isOpen = Boolean(expanded[key]);
              const commonsUrl = `https://commons.wikimedia.org/w/index.php?search=${encodeURIComponent(card.image.searchKeyword)}&title=Special:MediaSearch&type=image`;
              return (
                <article className={`jhCultureCard${isOpen ? ' isExpanded' : ''}`} key={card.title}>
                  <div className="jhCultureCardTop">
                    <span className="jhCultureCardNumber">{String(cardIndex + 1).padStart(2, '0')}</span>
                    <span className="jhCultureTag">{section.name}</span>
                  </div>
                  <h4>{card.title}</h4>
                  <p className="jhCultureShort">{card.shortInfo}</p>
                  {isOpen && (
                    <div className="jhCultureMore">
                      <p>{card.fullInfo}</p>
                      <div className="jhCultureHighlights">
                        <strong>Key highlights</strong>
                        <ul>{card.highlights.map((item) => <li key={item}>{item}</li>)}</ul>
                      </div>
                      <a className="jhCultureImageSearch" href={commonsUrl} target="_blank" rel="noreferrer">
                        <BookOpen size={15} />
                        <span><b>Find an image on Wikimedia Commons</b><small>{card.image.searchKeyword}</small></span>
                        <ExternalLink size={15} />
                      </a>
                      <span className="jhCultureImageAlt">Image description: {card.image.alt}</span>
                    </div>
                  )}
                  <button className="jhCultureToggle" type="button" onClick={() => toggle(key)} aria-expanded={isOpen}>
                    {isOpen ? 'Show less' : 'View more'}
                    {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </section>
  );
}
