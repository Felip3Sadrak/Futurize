import { createContext, useCallback, useContext, useEffect, useState } from 'react';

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
  const [mode, setModeState] = useState(() => localStorage.getItem(STORAGE_KEY) || 'system');
  const [resolved, setResolved] = useState(() =>
    (localStorage.getItem(STORAGE_KEY) || 'system') === 'system' ? getSystemMode() : localStorage.getItem(STORAGE_KEY)
  );

  useEffect(() => {
    const apply = () => {
      const r = mode === 'system' ? getSystemMode() : mode;
      setResolved(r);
      document.documentElement.dataset.theme = r;
    };
    apply();
    localStorage.setItem(STORAGE_KEY, mode);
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
