import styles from './Header.module.css';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import Avatar from '@mui/material/Avatar';

function Header() {
  return (
    <div className={styles.Header}>
      <div className={styles.Logo}>FUTURIZE</div>
      <Avatar className={styles.ImgPessoa} sx={{ bgcolor: '#3b5bfd', color: '#fff', fontWeight: 700, fontSize: '0.95rem' }}>
        F
      </Avatar>
      <div className={styles.OpcoesIcon}>
        <div className={styles.op}>
          <MoreVertIcon></MoreVertIcon>
        </div>
      </div>
    </div>
  );
}

export default Header;
