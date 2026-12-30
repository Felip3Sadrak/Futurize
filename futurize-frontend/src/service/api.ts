import axios from 'axios';

// Em produção (Vercel) a API é same-origin em /api (Serverless Functions).
// VITE_API_URL só é necessário para apontar para outro backend em dev.
const baseURL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

function readSession(): { id?: number; token?: string } | null {
  try {
    return JSON.parse(localStorage.getItem('@user') || 'null');
  } catch {
    return null;
  }
}

// Anexa o token de sessão em TODAS as requisições feitas com o axios
// padrão (a maioria dos componentes usa `axios` diretamente).
axios.interceptors.request.use((config) => {
  const session = readSession();
  if (session?.token) {
    config.headers = config.headers || ({} as any);
    (config.headers as any).Authorization = `Bearer ${session.token}`;
  }
  return config;
});

// Sessão expirada/inválida: limpa e volta ao login (exceto na própria rota de login).
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = String(error?.config?.url || '');
    if (error?.response?.status === 401 && !url.includes('Usuario/login')) {
      localStorage.removeItem('@user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default axios.create({ baseURL });
