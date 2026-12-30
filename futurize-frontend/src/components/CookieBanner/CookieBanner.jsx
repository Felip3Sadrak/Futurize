import React, { useEffect, useState } from 'react';
import Button from '@mui/material/Button';
import Switch from '@mui/material/Switch';
import CookieIcon from '@mui/icons-material/Cookie';
import { getConsent, saveConsent } from '../../utils/consent';
import './CookieBanner.css';

export default function CookieBanner() {
  const [open, setOpen] = useState(false);
  const [customizing, setCustomizing] = useState(false);
  const [prefs, setPrefs] = useState(true);

  useEffect(() => {
    const existing = getConsent();
    if (!existing) {
      const t = setTimeout(() => setOpen(true), 700);
      return () => clearTimeout(t);
    }
    setPrefs(existing.preferences === true);
    return undefined;
  }, []);

  useEffect(() => {
    const reopen = () => {
      const existing = getConsent();
      setPrefs(existing ? existing.preferences === true : true);
      setCustomizing(true);
      setOpen(true);
    };
    window.addEventListener('fz:open-cookies', reopen);
    return () => window.removeEventListener('fz:open-cookies', reopen);
  }, []);

  if (!open) return null;

  const choose = (preferences) => {
    saveConsent(preferences);
    setOpen(false);
  };

  return (
    <section className="cookie-banner" role="region" aria-label="Aviso de cookies">
      <div className="cookie-head">
        <span className="cookie-icon"><CookieIcon /></span>
        <h2>Sua privacidade importa</h2>
      </div>
      <p>
        Usamos apenas armazenamento essencial para manter sua sessão e, com a sua
        permissão, salvar preferências (tema e menu) neste navegador. Não usamos
        cookies de rastreamento ou publicidade. Detalhes na nossa{' '}
        <a href="/privacidade" target="_blank" rel="noreferrer">Política de Privacidade</a>.
      </p>

      {customizing && (
        <div className="cookie-categories">
          <label className="cookie-cat">
            <span>
              <strong>Essenciais</strong>
              <small>Sessão de login e segurança. Sempre ativos.</small>
            </span>
            <Switch checked disabled size="small" />
          </label>
          <label className="cookie-cat">
            <span>
              <strong>Preferências</strong>
              <small>Tema e estado do menu salvos neste navegador.</small>
            </span>
            <Switch
              checked={prefs}
              onChange={(e) => setPrefs(e.target.checked)}
              size="small"
              inputProps={{ 'aria-label': 'Permitir preferências' }}
            />
          </label>
        </div>
      )}

      <div className="cookie-actions">
        <Button variant="text" className="cookie-btn" onClick={() => choose(false)}>
          Somente essenciais
        </Button>
        {customizing ? (
          <Button variant="contained" className="cookie-btn primary" onClick={() => choose(prefs)}>
            Salvar escolhas
          </Button>
        ) : (
          <>
            <Button variant="outlined" className="cookie-btn" onClick={() => setCustomizing(true)}>
              Personalizar
            </Button>
            <Button variant="contained" className="cookie-btn primary" onClick={() => choose(true)}>
              Aceitar tudo
            </Button>
          </>
        )}
      </div>
    </section>
  );
}
