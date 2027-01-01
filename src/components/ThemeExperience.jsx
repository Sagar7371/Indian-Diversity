import React from 'react';
import { Moon, Sun, X, ArrowRight } from 'lucide-react';

export function ThemeToggle({ theme, setTheme }) {
  const dark = theme === 'dark';
  const label = dark ? 'Switch Bharat AI to light mode' : 'Switch Bharat AI to dark mode';
  return <button className="bharatThemeToggle" type="button"
    title={label} aria-label={label} aria-pressed={dark}
    onClick={() => setTheme(current => current === 'dark' ? 'light' : 'dark')}>
    <span className="bharatThemeSelected" aria-hidden="true" />
    <Sun size={16} aria-hidden="true" />
    <Moon size={15} aria-hidden="true" />
  </button>;
}

export function ThemeSuggestion({ theme, onSwitch, onClose }) {
  const dark = theme === 'dark';
  const label = dark ? 'Day mode' : 'Night mode';
  const Icon = dark ? Sun : Moon;
  return <aside className="themeSuggestion" role="region" aria-label="Theme suggestion">
    <div className="themeSuggestionIcon" aria-hidden="true"><Icon size={21} /></div>
    <div className="themeSuggestionBody">
      <h2>Try {label}</h2>
      <p>Discover India in a different light. Switch anytime with the sun &amp; moon toggle.</p>
      <button className="themeSuggestionAction" type="button" onClick={onSwitch}>Switch to {label} <ArrowRight size={15}/></button>
    </div>
    <button className="themeSuggestionClose" type="button" aria-label="Dismiss theme suggestion" onClick={onClose}><X size={16}/></button>
  </aside>;
}
