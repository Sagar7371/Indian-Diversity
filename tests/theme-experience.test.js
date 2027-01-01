import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { getCultureTheme, setCultureTheme, subscribeCultureTheme, THEME_KEY } from '../src/components/useCultureTheme.js';

test('shared theme preference notifies both the website and assistant immediately', () => {
  const values = new Map();
  const storageHandlers = new Set();
  globalThis.window = {
    localStorage: { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) },
    addEventListener: (type, handler) => { if (type === 'storage') storageHandlers.add(handler); },
    removeEventListener: (type, handler) => { if (type === 'storage') storageHandlers.delete(handler); }
  };
  try {
    setCultureTheme('light');
    const changes = [];
    const unsubA = subscribeCultureTheme(() => changes.push(['site', getCultureTheme()]));
    const unsubB = subscribeCultureTheme(() => changes.push(['ai', getCultureTheme()]));
    setCultureTheme(current => current === 'dark' ? 'light' : 'dark');
    assert.equal(getCultureTheme(), 'dark');
    assert.equal(values.get(THEME_KEY), 'dark');
    assert.deepEqual(changes, [['site', 'dark'], ['ai', 'dark']]);
    values.set(THEME_KEY, 'light');
    storageHandlers.forEach(handler => handler({ key: THEME_KEY }));
    assert.equal(getCultureTheme(), 'light');
    assert.deepEqual(changes.slice(2), [['site', 'light'], ['ai', 'light']]);
    unsubA(); unsubB();
    assert.equal(storageHandlers.size, 0);
    window.localStorage.setItem = () => { throw new Error('storage blocked'); };
    setCultureTheme('dark');
    assert.equal(getCultureTheme(), 'dark');
  } finally {
    delete globalThis.window;
    setCultureTheme('light');
  }
});
test('the theme recommendation appears only after premium dismissal, and both AI headers have a toggle', () => {
  const main = fs.readFileSync(new URL('../src/main.jsx', import.meta.url), 'utf8');
  const ai = fs.readFileSync(new URL('../src/bharat-ai/BharatAIPage.jsx', import.meta.url), 'utf8');
  const suggestion = fs.readFileSync(new URL('../src/components/ThemeExperience.jsx', import.meta.url), 'utf8');
  assert.match(main, /setTimeout\(\(\) => setShowThemeSuggestion\(true\), 450\)/);
  assert.match(main, /showThemeSuggestion && !showPremiumPromo/);
  assert.match(main, /dismissPremiumPromo\(false\); navigate\('\/membership'\)/);
  assert.match(suggestion, /dark \? 'Day mode' : 'Night mode'/);
  assert.match(main, /<ThemeToggle theme=\{theme\} setTheme=\{setTheme\} \/>/);
  assert.match(ai, /<ThemeToggle theme=\{theme\} setTheme=\{setTheme\} \/>/);
});
