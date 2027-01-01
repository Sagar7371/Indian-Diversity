import { useSyncExternalStore } from 'react';

// A single live theme preference for the explorer and every mounted assistant.
export const THEME_KEY = 'indian-diversity-theme';
const normalizeTheme = (value) => value === 'dark' ? 'dark' : 'light';
function readTheme() {
  try { return normalizeTheme(window.localStorage.getItem(THEME_KEY)); }
  catch { return 'light'; }
}
let theme = readTheme();
const listeners = new Set();
export const getCultureTheme = () => theme;
function notifyTheme(next) {
  if (next === theme) return;
  theme = next;
  listeners.forEach((listener) => listener());
}
function onStorage(event) {
  if (event.key === THEME_KEY || event.key === null) notifyTheme(readTheme());
}
export function subscribeCultureTheme(listener) {
  if (!listeners.size && typeof window !== 'undefined') window.addEventListener('storage', onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (!listeners.size && typeof window !== 'undefined') window.removeEventListener('storage', onStorage);
  };
}
export function setCultureTheme(value) {
  const next = normalizeTheme(typeof value === 'function' ? value(theme) : value);
  try { window.localStorage.setItem(THEME_KEY, next); }
  catch { /* A blocked store must not prevent live switching. */ }
  notifyTheme(next);
}
export function useCultureTheme() {
  return [useSyncExternalStore(subscribeCultureTheme, getCultureTheme, () => 'light'), setCultureTheme];
}
