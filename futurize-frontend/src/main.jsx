import React, { useMemo } from 'react';
import { render } from 'react-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import './index.css';
import AppRoutes from './routes/AppRoutes.jsx';
import { ThemeModeProvider, useThemeMode } from './context/theme.jsx';
import CookieBanner from './components/CookieBanner/CookieBanner.jsx';

function ThemedApp() {
  const { resolved } = useThemeMode();
  const dark = resolved === 'dark';
  const theme = useMemo(
    () =>
      createTheme({
        palette: {
          mode: resolved,
          primary: { main: '#3b5bfd', dark: '#2b3fd6', light: '#6ac2ff' },
          secondary: { main: '#7c3aed' },
          background: dark
            ? { default: '#0b1220', paper: '#131c30' }
            : { default: '#eef2ff', paper: '#ffffff' },
          text: dark
            ? { primary: '#e2e8f0', secondary: '#94a3b8' }
            : { primary: '#0f172a', secondary: '#64748b' },
          divider: dark ? '#26334d' : '#e2e8f0',
        },
        shape: { borderRadius: 12 },
        typography: {
          fontFamily: "'Poppins', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
        },
        components: {
          MuiButton: {
            styleOverrides: {
              root: { textTransform: 'none', fontWeight: 600, borderRadius: 999 },
            },
          },
          MuiPaper: { styleOverrides: { root: { borderRadius: 16 } } },
          MuiDialog: {
            styleOverrides: {
              paper: { borderRadius: 20, margin: 16, width: 'min(560px, calc(100vw - 32px))' },
            },
          },
          MuiTextField: { styleOverrides: { root: { marginTop: 8, marginBottom: 8 } } },
        },
      }),
    [resolved, dark]
  );

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AppRoutes />
      <CookieBanner />
    </ThemeProvider>
  );
}

render(
  <React.StrictMode>
    <ThemeModeProvider>
      <ThemedApp />
    </ThemeModeProvider>
  </React.StrictMode>,
  document.getElementById('root')
);
