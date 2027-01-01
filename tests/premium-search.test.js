import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createTypingGradientController, TYPING_IDLE_MS } from '../src/components/useTypingGradient.js';

function setup() {
  let now = 0;
  let nextId = 0;
  let running = false;
  let mounted = true;
  const pending = new Map();
  const scheduler = {
    setTimeout(fn, ms) { const id = ++nextId; pending.set(id, { fn, at: now + ms }); return id; },
    clearTimeout(id) { pending.delete(id); },
  };
  const element = {
    setAttribute(name, value) { assert.equal(name, 'data-gradient-running'); running = value === 'true'; },
    removeAttribute(name) { assert.equal(name, 'data-gradient-running'); running = false; },
  };
  const controller = createTypingGradientController(() => mounted ? element : null, scheduler);
  const tick = (ms) => {
    const end = now + ms;
    for (const [id, job] of [...pending].sort((a,b) => a[1].at-b[1].at)) {
      if (job.at <= end && pending.has(id)) { now = job.at; pending.delete(id); job.fn(); }
    }
    now = end;
  };
  return { ...controller, tick, isRunning: () => running, count: () => pending.size, unmount: () => { mounted = false; } };
}

test('typing activates immediately, extends a single timer, and pauses at exactly 700ms', () => {
  const c = setup();
  assert.equal(TYPING_IDLE_MS, 700);
  assert.equal(c.isRunning(), false);
  c.activity();
  assert.equal(c.isRunning(), true);
  c.tick(500);
  c.activity();
  assert.equal(c.count(), 1);
  c.tick(699);
  assert.equal(c.isRunning(), true);
  c.tick(1);
  assert.equal(c.isRunning(), false);
  assert.equal(c.count(), 0);
  c.activity();
  assert.equal(c.isRunning(), true);
  c.tick(700);
  assert.equal(c.isRunning(), false);
});

test('deleting text uses the same inactivity delay; blur and unmount cancel immediately', () => {
  const c = setup();
  c.activity();
  c.tick(200);
  c.activity(); // clearing the controlled input is also an input change
  c.tick(699);
  assert.equal(c.isRunning(), true);
  c.tick(1);
  assert.equal(c.isRunning(), false);
  c.activity();
  c.pause(); // blur
  assert.equal(c.isRunning(), false);
  assert.equal(c.count(), 0);
  c.activity();
  c.unmount();
  c.pause(); // effect cleanup even if the DOM ref is already null
  assert.equal(c.count(), 0);
});

test('the persistent CSS orbit pauses/resumes via play-state rather than resetting keyframes', () => {
  const css = readFileSync(new URL('../src/components/premiumSearch.css', import.meta.url), 'utf8');
  assert.match(css, /@property --premium-search-angle/);
  assert.match(css, /from \{ --premium-search-angle: 0deg; \}/);
  assert.match(css, /to \{ --premium-search-angle: 360deg; \}/);
  assert.match(css, /animation: premiumSearchOrbit 1\.8s linear infinite paused/);
  assert.match(css, /\[data-gradient-running="true"\] \{ animation-play-state: running; \}/);
  assert.match(css, /conic-gradient\(from var\(--premium-search-angle\)/);
});

test('click/focus lights up the border before typing; a second click resumes the same activity window', () => {
  const c = setup();
  c.activity(); // open or click the empty input
  assert.equal(c.isRunning(), true);
  c.tick(699);
  assert.equal(c.isRunning(), true);
  c.tick(1);
  assert.equal(c.isRunning(), false);
  c.activity(); // clicking an already-focused input
  c.tick(500);
  c.activity(); // typing continues the same orbit and restarts the idle timer
  c.tick(699);
  assert.equal(c.isRunning(), true);
  c.tick(1);
  assert.equal(c.isRunning(), false);
});

test('existing search fields wire click/focus to the same animation controller', () => {
  const src = readFileSync(new URL('../src/main.jsx', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../src/components/premiumSearch.css', import.meta.url), 'utf8');
  assert.match(src, /const engageDesktopSearch = \(\) => \{\s*desktopGradient\.activity\(\)/);
  assert.match(src, /onFocus=\{desktopGradient\.activity\} onClick=\{desktopGradient\.activity\} onBlur=\{pauseDesktopGradient\}/);
  assert.match(src, /onFocus=\{mobileGradient\.activity\} onClick=\{mobileGradient\.activity\} onBlur=\{pauseMobileGradient\}/);
  assert.match(src, /onClick=\{gradient\.activity\}/);
  assert.match(css, /\[data-gradient-running="true"\] \.premiumSearchAura \{ opacity: \.85; \}/);
});


test('gold border orbit is scoped to requested navigation and sidebar controls and only plays on interaction', () => {
  const css = readFileSync(new URL('../src/components/premiumSearch.css', import.meta.url), 'utf8');
  assert.match(css, /@property --nav-gold-angle/);
  assert.match(css, /conic-gradient\(from var\(--nav-gold-angle\)/);
  assert.match(css, /animation: premiumNavGoldOrbit 1\.8s linear infinite paused/);
  assert.match(css, /\.cultureNavbarPremium, \.cultureNavbarTheme, \.cultureNavbarMenu,/);
  assert.match(css, /\.cultureNavbarDrawerHeader > button, \.cultureNavbarDrawerLinks > button\):hover::after\s*\{\s*opacity: 1;\s*animation-play-state: running;/);
  assert.match(css, /mask-composite: exclude/);
  assert.match(css, /pointer-events: none/);
});
