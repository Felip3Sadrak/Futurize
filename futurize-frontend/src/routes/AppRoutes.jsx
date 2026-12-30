import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import React from 'react';
import SiteInicial from '../pages/site-inicial';
import Login from '../pages/login';
import Cadastro from '../pages/cadastro';
import Projeto from '../pages/projeto';
import Kanban from '../pages/kanban';
import useAuth from '../hooks/useAuth';
import App from '../Teste';
import { AuthProvider } from '../context/auth';
import { Dashboard, Calendario } from '../pages/extras';
import Configuracoes from '../pages/configuracoes';
import { Privacidade, Termos } from '../pages/legal';

const PrivateRoute = ({ children }) => {
  const { signed } = useAuth();

  return signed ? children : <Login />;
};
// Crie o componente de rota
export default function AppRoutes() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<SiteInicial />} />
          <Route path="/cadastro" element={<Cadastro />} />
          <Route path="/login" element={<Login />} />
          <Route path="/privacidade" element={<Privacidade />} />
          <Route path="/termos" element={<Termos />} />
          <Route path="/app" element={<App />} />
          <Route
            path="/projeto"
            element={
              <PrivateRoute>
                <Projeto />
              </PrivateRoute>
            }
          />
          <Route
          path="/kanban/:projectId" 
          element={
            <PrivateRoute>
              <Kanban />
            </PrivateRoute>}
          />
          <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
          <Route path="/calendario" element={<PrivateRoute><Calendario /></PrivateRoute>} />
          <Route path="/configuracoes" element={<PrivateRoute><Configuracoes /></PrivateRoute>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}
