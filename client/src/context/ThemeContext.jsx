import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState } from 'react';
import { flushSync } from 'react-dom';
import { useMediaQuery } from '../hooks/useMediaQuery';

const ThemeContext = createContext(null);
const ORDER = ['system', 'light', 'dark'];

export function ThemeProvider({ children }) {
  const [pref, setPref] = useState(() => localStorage.getItem('theme') || 'system');
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)');
  const resolved = pref === 'system' ? (systemDark ? 'dark' : 'light') : pref;

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = resolved;
  }, [resolved]);

  const choose = useCallback((next) => {
    localStorage.setItem('theme', next);
    const apply = () => flushSync(() => setPref(next));
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Cross-fade the whole page where the View Transitions API exists.
    if (document.startViewTransition && !reduce) document.startViewTransition(apply);
    else apply();
  }, []);

  const cycle = useCallback(() => choose(ORDER[(ORDER.indexOf(pref) + 1) % ORDER.length]), [pref, choose]);
  const value = useMemo(() => ({ pref, resolved, choose, cycle }), [pref, resolved, choose, cycle]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
