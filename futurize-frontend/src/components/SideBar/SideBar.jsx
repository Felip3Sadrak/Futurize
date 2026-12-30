import './SideBar.css';
import FolderIcon from '@mui/icons-material/Folder';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import DashboardIcon from '@mui/icons-material/Dashboard';
import SettingsIcon from '@mui/icons-material/Settings';
import MenuIcon from '@mui/icons-material/Menu';
import CloseIcon from '@mui/icons-material/Close';
import LogoutIcon from '@mui/icons-material/Logout';
import Avatar from '@mui/material/Avatar';
import useAuth from '../../hooks/useAuth';
import { useNavigate, NavLink, useLocation } from 'react-router-dom';
import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { preferencesAllowed } from '../../utils/consent';

const EXPANDED_KEY = 'fz-sidebar-expanded';

const Sidebar = ({ children }) => {
  const { signout, getLoginUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [expanded, setExpanded] = useState(
    () => !preferencesAllowed() || localStorage.getItem(EXPANDED_KEY) !== '0'
  );
  const [mobileOpen, setMobileOpen] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    if (preferencesAllowed()) localStorage.setItem(EXPANDED_KEY, expanded ? '1' : '0');
  }, [expanded]);

  useEffect(() => {
    const onToggle = () => setMobileOpen((v) => !v);
    window.addEventListener('fz:sidebar', onToggle);
    return () => window.removeEventListener('fz:sidebar', onToggle);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const id = getLoginUser();
        const { data } = await axios.get('/api/Usuario');
        const me = (data || []).find((u) => String(u.id) === String(id));
        if (!cancelled && me) setUser(me);
      } catch {
        /* usuário permanece genérico */
      }
    })();
    return () => { cancelled = true; };
  }, [getLoginUser]);

  const handleLogout = () => {
    signout();
    navigate('/');
  };

  const menuItem = [
    { path: '/projeto', name: 'Projetos', icon: <FolderIcon /> },
    { path: '/dashboard', name: 'Dashboard', icon: <DashboardIcon /> },
    { path: '/calendario', name: 'Calendário', icon: <CalendarMonthIcon /> },
    { path: '/configuracoes', name: 'Configurações', icon: <SettingsIcon /> },
  ];

  const initials = user?.nome
    ? user.nome.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('')
    : 'F';

  return (
    <div className="menu-lateral">
      {mobileOpen && (
        <button
          type="button"
          className="sidebar-backdrop"
          aria-label="Fechar menu"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <div
        className={`sidebar-menu ${expanded ? 'open' : 'collapsed'} ${mobileOpen ? 'mobile-open' : ''}`}
      >
        <div className="top_section-menu">
          <button
            type="button"
            className="bars-menu"
            aria-label={mobileOpen ? 'Fechar menu' : 'Expandir ou recolher menu'}
            onClick={() => (window.innerWidth <= 900 ? setMobileOpen(false) : setExpanded(!expanded))}
          >
            {mobileOpen ? <CloseIcon /> : <MenuIcon />}
          </button>
          <span className="sidebar-word">Futurize</span>
        </div>

        <nav className="sidebar-nav">
          {menuItem.map((item) => (
            <NavLink
              to={item.path}
              key={item.path}
              className={({ isActive }) => `link-menu${isActive ? ' active-menu' : ''}`}
              title={item.name}
            >
              <div className="icon-menu">{item.icon}</div>
              <div className="link_text-menu">{item.name}</div>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <NavLink
            to="/configuracoes"
            className={({ isActive }) => `user-chip${isActive ? ' active-menu' : ''}`}
            title="Minha conta"
          >
            <Avatar sx={{ bgcolor: '#3b5bfd', width: 34, height: 34, fontSize: '0.85rem', fontWeight: 700 }}>
              {initials}
            </Avatar>
            <span className="user-chip-text">
              <strong>{user?.nome || 'Minha conta'}</strong>
              <small>{user?.email || 'Configurações'}</small>
            </span>
          </NavLink>
          <NavLink to="/" className="link-menu logout" onClick={handleLogout}>
            <div className="icon-menu logout"><LogoutIcon /></div>
            <div className="link_text-menu logout">Sair</div>
          </NavLink>
        </div>
      </div>
      <main>{children}</main>
    </div>
  );
};

export default Sidebar;
