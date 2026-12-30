import styles from './Header.module.css';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import MenuIcon from '@mui/icons-material/Menu';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import IconButton from '@mui/material/IconButton';
import Avatar from '@mui/material/Avatar';
import { useThemeMode } from '../../context/theme.jsx';

function Header() {
  const { resolved, toggle } = useThemeMode();
  const dark = resolved === 'dark';

  const toggleSidebar = () => window.dispatchEvent(new CustomEvent('fz:sidebar'));

  return (
    <div className={styles.Header}>
      <button type="button" className={styles.MenuBtn} onClick={toggleSidebar} aria-label="Abrir ou fechar o menu">
        <MenuIcon />
      </button>
      <div className={styles.Logo}>FUTURIZE</div>

      <div className={styles.Spacer} />
      <IconButton
        onClick={toggle}
        aria-label={dark ? 'Ativar tema claro' : 'Ativar tema escuro'}
        title={dark ? 'Tema claro' : 'Tema escuro'}
        sx={{ color: dark ? '#fbbf24' : '#64748b' }}
      >
        {dark ? <LightModeIcon /> : <DarkModeIcon />}
      </IconButton>
      <Avatar className={styles.ImgPessoa} sx={{ bgcolor: '#3b5bfd', color: '#fff', fontWeight: 700, fontSize: '0.95rem' }}>
        F
      </Avatar>
      <div className={styles.OpcoesIcon}>
        <div className={styles.op}>
          <MoreVertIcon />
        </div>
      </div>
    </div>
  );
}

export default Header;
