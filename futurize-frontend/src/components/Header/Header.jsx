import styles from './Header.module.css';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import Avatar from '@mui/material/Avatar';

function Header() {
  return (
    <div className={styles.Header}>
      <div className={styles.Logo}>FUTURIZE</div>
      <Avatar className={styles.ImgPessoa} sx={{ bgcolor: '#fff', color: '#3767d4', fontWeight: 700 }}>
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
