import { createContext, useEffect, useState } from 'react';
import api from '../service/api';
import { ToastError } from '../components/Alert/Toast';
import { useNavigate } from 'react-router-dom';

export const AuthContext = createContext({});

function readSession() {
  try {
    return JSON.parse(localStorage.getItem('@user') || 'null');
  } catch {
    return null;
  }
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const session = readSession();
    // Sessões antigas (apenas o ID, sem token) são invalidadas por segurança.
    if (session?.token) {
      setUser(session);
    } else {
      if (localStorage.getItem('@user')) localStorage.removeItem('@user');
      const privatePaths = ['/projeto', '/kanban', '/dashboard', '/calendario', '/configuracoes'];
      if (privatePaths.some((p) => window.location.pathname.startsWith(p))) {
        navigate('/login');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signIn = async (email, senha) => {
    try {
      const { data } = await api.post('Usuario/login', { email, senha });
      const session = { id: data.user?.id ?? data.id, token: data.token };
      localStorage.setItem('@user', JSON.stringify(session));
      setUser(session);
      navigate('/projeto');
    } catch (error) {
      const d = error?.response?.data;
      const text = (typeof d === 'string' ? d : d?.message) || 'Algo deu errado. Verifique e-mail e senha.';
      ToastError({ text, title: 'Erro!' });
    }
  };

  const signout = () => {
    setUser(null);
    localStorage.removeItem('@user');
  };

  const getLoginUser = () => {
    const session = readSession();
    if (session && typeof session === 'object' && session.id != null) return String(session.id);
    return '';
  };

  const getToken = () => readSession()?.token || '';

  const getLoginUserObject = () => readSession();

  return (
    <AuthContext.Provider value={{ user, signed: !!user, signIn, signout, getLoginUser, getLoginUserObject, getToken }}>
      {children}
    </AuthContext.Provider>
  );
};
