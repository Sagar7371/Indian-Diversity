import { useEffect, useState } from 'react';

// All public explorer views read and save the same theme preference.
export function useCultureTheme() {
  const [theme, setTheme] = useState(() => {
    try { return window.localStorage.getItem('indian-diversity-theme') === 'dark' ? 'dark' : 'light'; }
    catch { return 'light'; }
  });
  useEffect(() => {
    try { window.localStorage.setItem('indian-diversity-theme', theme); }
    catch { /* Theme switching still works without browser storage. */ }
  }, [theme]);
  return [theme, setTheme];
}

