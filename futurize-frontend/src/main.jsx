import React from 'react';
import { render } from 'react-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import './index.css';
import AppRoutes from './routes/AppRoutes.jsx';

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#3b5bfd', dark: '#2b3fd6', light: '#6ac2ff' },
    secondary: { main: '#7c3aed' },
    background: { default: '#eef2ff', paper: '#ffffff' },
    text: { primary: '#0f172a', secondary: '#64748b' },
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
});

render(
  <React.StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AppRoutes />
    </ThemeProvider>
  </React.StrictMode>,
  document.getElementById('root')
);
