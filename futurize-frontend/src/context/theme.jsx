import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { preferencesAllowed } from '../utils/consent';

const ThemeModeContext = createContext({
  mode: 'system',
  resolved: 'light',
  setMode: () => {},
  toggle: () => {},
});

const STORAGE_KEY = 'fz-theme-mode';

function getSystemMode() {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function ThemeModeProvider({ children }) {
  const readStoredMode = () =>
    preferencesAllowed() ? localStorage.getItem(STORAGE_KEY) || 'system' : 'system';
  const [mode, setModeState] = useState(readStoredMode);
  const [resolved, setResolved] = useState(() => {
    const m = readStoredMode();
    return m === 'system' ? getSystemMode() : m;
  });

  useEffect(() => {
    const apply = () => {
      const r = mode === 'system' ? getSystemMode() : mode;
      setResolved(r);
      document.documentElement.dataset.theme = r;
    };
    apply();
    if (preferencesAllowed()) localStorage.setItem(STORAGE_KEY, mode);
    if (mode !== 'system') return undefined;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener?.('change', apply);
    return () => mq.removeEventListener?.('change', apply);
  }, [mode]);

  const setMode = useCallback((m) => setModeState(m), []);
  const toggle = useCallback(() => {
    setModeState((cur) => {
      const current = cur === 'system' ? getSystemMode() : cur;
      return current === 'dark' ? 'light' : 'dark';
    });
  }, []);

  return (
    <ThemeModeContext.Provider value={{ mode, resolved, setMode, toggle }}>
      {children}
    </ThemeModeContext.Provider>
  );
}

export function useThemeMode() {
  return useContext(ThemeModeContext);
}
