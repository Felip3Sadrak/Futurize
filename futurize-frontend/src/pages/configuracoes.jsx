import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import LightModeIcon from '@mui/icons-material/LightMode';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import SettingsBrightnessIcon from '@mui/icons-material/SettingsBrightness';
import DownloadIcon from '@mui/icons-material/Download';
import LogoutIcon from '@mui/icons-material/Logout';
import DeleteForeverIcon from '@mui/icons-material/DeleteForever';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header/Header';
import SideBar from '../components/SideBar/SideBar';
import Input from '../components/Input/input';
import useAuth from '../hooks/useAuth';
import { useThemeMode } from '../context/theme.jsx';
import { ToastSuccess, ToastError } from '../components/Alert/Toast';
import { openCookieSettings } from '../utils/consent';
import './configuracoes.css';

const THEME_OPTIONS = [
  { value: 'light', label: 'Claro', Icon: LightModeIcon },
  { value: 'dark', label: 'Escuro', Icon: DarkModeIcon },
  { value: 'system', label: 'Sistema', Icon: SettingsBrightnessIcon },
];

function downloadJSON(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function Configuracoes() {
  const { signout, getLoginUser } = useAuth();
  const { mode, setMode, resolved } = useThemeMode();
  const navigate = useNavigate();
  const userId = getLoginUser();

  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const senhaAtualRef = useRef('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await axios.get('/api/Usuario');
        const me = (data || []).find((u) => String(u.id) === String(userId));
        if (!cancelled && me) {
          setNome(me.nome || '');
          setEmail(me.email || '');
          senhaAtualRef.current = me.senha || '';
        }
      } catch {
        /* formulário vazio */
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [userId]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!nome.trim() || !email.trim()) {
      ToastError({ text: 'Preencha nome e e-mail', title: 'Atenção' });
      return;
    }
    setSaving(true);
    try {
      await axios.put('/api/Usuario', {
        id: Number(userId),
        nome: nome.trim(),
        email: email.trim(),
        ...(novaSenha ? { senha: novaSenha } : {}),
      });
      ToastSuccess({ text: 'Perfil atualizado com sucesso!', title: 'Sucesso!' });
      setNovaSenha('');
    } catch {
      ToastError({ text: 'Não foi possível salvar. Tente novamente.', title: 'Erro' });
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const [mine, allocated] = await Promise.all([
        axios.get(`/api/Projeto/porUsuario/${userId}`).catch(() => ({ data: [] })),
        axios.get(`/api/Alocacao_projeto/porUser/${userId}`).catch(() => ({ data: [] })),
      ]);
      const byId = new Map();
      (mine.data || []).forEach((p) => byId.set(p.id, p));
      (allocated.data || []).forEach((al) => al.projeto && byId.set(al.projeto.id, al.projeto));
      const projects = [...byId.values()];
      const activities = (
        await Promise.all(
          projects.map((p) => axios.get(`/api/Atividade/${p.id}`).then((r) => r.data || []).catch(() => []))
        )
      ).flat();
      downloadJSON('futurize-meus-dados.json', {
        exportadoEm: new Date().toISOString(),
        usuario: { id: Number(userId), nome, email },
        projetos,
        atividades: activities,
        alocacoes: allocated.data || [],
      });
      ToastSuccess({ text: 'Backup dos seus dados baixado!', title: 'Sucesso!' });
    } catch {
      ToastError({ text: 'Não foi possível exportar agora.', title: 'Erro' });
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      await axios.delete(`/api/Usuario/${userId}`);
      signout();
      navigate('/');
    } catch {
      ToastError({ text: 'Não foi possível excluir a conta agora.', title: 'Erro' });
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  const handleLogout = () => {
    signout();
    navigate('/');
  };

  return (
    <>
      <Header />
      <SideBar>
        <div className="extra-wrap narrow cfg-wrap">
          <h1 className="extra-title">Configurações</h1>
          <p className="extra-sub">Aparência, perfil e seus dados.</p>

          {/* Aparência */}
          <section className="extra-card">
            <h2>Aparência</h2>
            <p className="cfg-hint">
              Tema atual: <strong>{resolved === 'dark' ? 'Escuro' : 'Claro'}</strong>
              {mode === 'system' ? ' (seguindo o sistema)' : ''}. Sua escolha fica salva neste navegador.
            </p>
            <div className="theme-options" role="radiogroup" aria-label="Tema">
              {THEME_OPTIONS.map(({ value, label, Icon }) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={mode === value}
                  className={`theme-option ${mode === value ? 'active' : ''}`}
                  onClick={() => setMode(value)}
                >
                  <Icon fontSize="small" />
                  {label}
                </button>
              ))}
            </div>
          </section>

          {/* Perfil */}
          <section className="extra-card">
            <h2>Meu perfil</h2>
            {loading ? (
              <div className="extra-center"><CircularProgress /></div>
            ) : (
              <form className="config-form" onSubmit={handleSave}>
                <Input id="cfg-nome" type="text" label="Nome" value={nome} autoComplete="name" onChange={(e) => setNome(e.target.value)} />
                <Input id="cfg-email" type="text" label="E-mail" value={email} autoComplete="email" inputMode="email" onChange={(e) => setEmail(e.target.value)} />
                <Input id="cfg-senha" type="password" inputVariant="outlined" label="Nova senha (opcional)" value={novaSenha} autoComplete="new-password" onChange={(e) => setNovaSenha(e.target.value)} />
                <Button
                  type="submit"
                  variant="contained"
                  className="btn-save"
                  disabled={saving}
                  startIcon={saving ? <CircularProgress size={18} color="inherit" /> : null}
                >
                  {saving ? 'Salvando…' : 'Salvar alterações'}
                </Button>
              </form>
            )}
          </section>

          {/* Dados e sessão */}
          <section className="extra-card">
            <h2>Dados e sessão</h2>
            <div className="cfg-actions">
              <Button
                variant="outlined"
                className="cfg-btn"
                startIcon={exporting ? <CircularProgress size={18} /> : <DownloadIcon />}
                onClick={handleExport}
                disabled={exporting}
              >
                {exporting ? 'Exportando…' : 'Baixar meus dados (JSON)'}
              </Button>
              <Button variant="outlined" className="cfg-btn" startIcon={<LogoutIcon />} onClick={handleLogout}>
                Sair da conta
              </Button>
            </div>
            <p className="cfg-hint">
              O backup inclui seu perfil, projetos, alocações e atividades em formato JSON.
            </p>
          </section>

          {/* Privacidade e cookies */}
          <section className="extra-card">
            <h2>Privacidade e cookies</h2>
            <p className="cfg-hint">
              Não usamos cookies de rastreamento ou publicidade. Apenas mantemos sua
              sessão (essencial) e, com sua permissão, preferências como tema e menu
              neste navegador. Leia a{' '}
              <a href="/privacidade" target="_blank" rel="noreferrer">Política de Privacidade</a>{' '}
              e revise suas escolhas quando quiser.
            </p>
            <div className="cfg-actions">
              <Button variant="outlined" className="cfg-btn" onClick={openCookieSettings}>
                Gerenciar cookies
              </Button>
              <Button
                variant="outlined"
                className="cfg-btn"
                onClick={() => window.open('/privacidade', '_blank', 'noreferrer')}
              >
                Política de Privacidade
              </Button>
              <Button
                variant="outlined"
                className="cfg-btn"
                onClick={() => window.open('/termos', '_blank', 'noreferrer')}
              >
                Termos de Uso
              </Button>
            </div>
          </section>

          {/* Zona de perigo */}
          <section className="extra-card danger-zone">
            <h2>Zona de perigo</h2>
            <p className="cfg-hint">
              Excluir a conta remove seu usuário e suas alocações. Projetos e tarefas serão desvinculados.
              Essa ação não pode ser desfeita.
            </p>
            <Button
              variant="contained"
              color="error"
              className="cfg-btn"
              startIcon={<DeleteForeverIcon />}
              onClick={() => setConfirmDelete(true)}
            >
              Excluir minha conta
            </Button>
          </section>
        </div>
      </SideBar>

      <Dialog open={confirmDelete} onClose={() => !deleting && setConfirmDelete(false)}>
        <DialogTitle>Excluir conta?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Tem certeza? Sua conta e suas alocações serão removidas permanentemente e você será desconectado.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmDelete(false)} disabled={deleting}>Cancelar</Button>
          <Button
            color="error"
            variant="contained"
            onClick={handleDeleteAccount}
            disabled={deleting}
            startIcon={deleting ? <CircularProgress size={18} color="inherit" /> : null}
          >
            {deleting ? 'Excluindo…' : 'Excluir conta'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
