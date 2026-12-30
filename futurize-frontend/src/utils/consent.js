// Consentimento de cookies/armazenamento local (LGPD — transparência).
// Categorias: essenciais (sessão/segurança, sempre ativas) e
// preferências (tema e sidebar salvos no navegador).

export const CONSENT_KEY = 'fz-cookie-consent';
export const CONSENT_VERSION = 1;

export function getConsent() {
  try {
    return JSON.parse(localStorage.getItem(CONSENT_KEY) || 'null');
  } catch {
    return null;
  }
}

/** Sem decisão registrada, mantém o comportamento atual (legado). */
export function preferencesAllowed() {
  const c = getConsent();
  if (!c) return true;
  return c.preferences === true;
}

export function saveConsent(preferences) {
  const consent = {
    v: CONSENT_VERSION,
    essential: true,
    preferences: Boolean(preferences),
    ts: new Date().toISOString(),
  };
  localStorage.setItem(CONSENT_KEY, JSON.stringify(consent));
  if (!consent.preferences) clearPreferenceStorage();
  return consent;
}

export function clearPreferenceStorage() {
  localStorage.removeItem('fz-theme-mode');
  localStorage.removeItem('fz-sidebar-expanded');
}

export function openCookieSettings() {
  window.dispatchEvent(new CustomEvent('fz:open-cookies'));
}
