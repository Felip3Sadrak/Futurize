import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header/Header';
import SideBar from '../components/SideBar/SideBar';
import Input from '../components/Input/input';
import useAuth from '../hooks/useAuth';
import { ToastSuccess, ToastError } from '../components/Alert/Toast';
import './extras.css';

/* ---------- helpers ---------- */
function dateKey(v) {
  if (!v) return null;
  const s = String(v);
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = s.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  const d = new Date(s);
  if (isNaN(d)) return null;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const todayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const fmtDate = (key) => {
  if (!key) return '—';
  const [y, m, d] = key.split('-');
  return `${d}/${m}/${y}`;
};

function Page({ children }) {
  return (
    <>
      <Header />
      <SideBar>{children}</SideBar>
    </>
  );
}

/* Busca projetos do usuário (gestor + alocado) e todas as atividades deles. */
function useUserData() {
  const { getLoginUser } = useAuth();
  const usuarioLogado = getLoginUser();
  const [state, setState] = useState({ loading: true, projects: [], activities: [] });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [mineRes, allocatedRes] = await Promise.all([
          axios.get(`/api/Projeto/porUsuario/${usuarioLogado}`).catch(() => ({ data: [] })),
          axios.get(`/api/Alocacao_projeto/porUser/${usuarioLogado}`).catch(() => ({ data: [] })),
        ]);
        const byId = new Map();
        (mineRes.data || []).forEach((p) => byId.set(p.id, p));
        (allocatedRes.data || []).forEach((al) => {
          if (al.projeto) byId.set(al.projeto.id, al.projeto);
        });
        const projects = [...byId.values()];
        const actResults = await Promise.all(
          projects.map((p) =>
            axios
              .get(`/api/Atividade/${p.id}`)
              .then((r) =>
                (r.data || []).map((a) => ({
                  ...a,
                  projetoId: p.id,
                  projetoTitulo: p.titulo,
                  inicioKey: dateKey(a.inicio),
                  encerramentoKey: dateKey(a.encerramento),
                }))
              )
              .catch(() => [])
          )
        );
        if (!cancelled) setState({ loading: false, projects, activities: actResults.flat() });
      } catch {
        if (!cancelled) setState({ loading: false, projects: [], activities: [] });
      }
    })();
    return () => { cancelled = true; };
  }, [usuarioLogado]);

  return state;
}

/* ---------- Dashboard ---------- */
export function Dashboard() {
  const { loading, projects, activities } = useUserData();
  const today = todayKey();
  const stats = useMemo(
    () => [
      { label: 'Projetos', value: projects.length },
      { label: 'Em andamento', value: projects.filter((p) => p.estado === 'ANDAMENTO').length },
      { label: 'Concluídos', value: projects.filter((p) => p.estado === 'CONCLUIDO').length },
      { label: 'Atividades', value: activities.length },
      { label: 'Concluídas', value: activities.filter((a) => a.estado === 'DONE').length },
      {
        label: 'Atrasadas',
        value: activities.filter((a) => a.encerramentoKey && a.encerramentoKey < today && a.estado !== 'DONE').length,
        danger: true,
      },
    ],
    [projects, activities, today]
  );
  const navigate = useNavigate();
  const upcoming = activities
    .filter((a) => a.encerramentoKey && a.encerramentoKey >= today && a.estado !== 'DONE')
    .sort((a, b) => a.encerramentoKey.localeCompare(b.encerramentoKey))
    .slice(0, 6);

  return (
    <Page>
      <div className="extra-wrap">
        <h1 className="extra-title">Dashboard</h1>
        <p className="extra-sub">Um panorama rápido dos seus projetos e tarefas.</p>
        {loading ? (
          <div className="extra-center"><CircularProgress /></div>
        ) : (
          <>
            <div className="stat-grid">
              {stats.map((s) => (
                <div key={s.label} className={`stat-card ${s.danger && s.value > 0 ? 'danger' : ''}`}>
                  <strong>{s.value}</strong>
                  <span>{s.label}</span>
                </div>
              ))}
            </div>

            <div className="extra-card">
              <h2>Próximas entregas</h2>
              {upcoming.length === 0 ? (
                <p className="extra-empty">Nenhuma entrega próxima. 🎉</p>
              ) : (
                <ul className="extra-list">
                  {upcoming.map((a) => (
                    <li key={a.id}>
                      <button
                        className="extra-link"
                        onClick={() => navigate(`/kanban/${a.projetoId}`, { state: { projectData: projects.find((p) => p.id === a.projetoId) } })}
                      >
                        <span className="extra-item-title">{a.titulo}</span>
                        <span className="extra-item-meta">{a.projetoTitulo} · até {fmtDate(a.encerramentoKey)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}
      </div>
    </Page>
  );
}

/* ---------- Calendário ---------- */
export function Calendario() {
  const { loading, activities } = useUserData();
  const now = new Date();
  const [cursor, setCursor] = useState(new Date(now.getFullYear(), now.getMonth(), 1));
  const [selected, setSelected] = useState(todayKey());

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthLabel = cursor.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

  const byDay = useMemo(() => {
    const map = new Map();
    activities.forEach((a) => {
      [a.inicioKey, a.encerramentoKey].forEach((k) => {
        if (!k) return;
        if (!map.has(k)) map.set(k, []);
        map.get(k).push(a);
      });
    });
    return map;
  }, [activities]);

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const dayActivities = byDay.get(selected) || [];
  const moveMonth = (delta) => setCursor(new Date(year, month + delta, 1));

  return (
    <Page>
      <div className="extra-wrap">
        <h1 className="extra-title">Calendário</h1>
        <p className="extra-sub">Inícios e encerramentos das suas atividades.</p>
        {loading ? (
          <div className="extra-center"><CircularProgress /></div>
        ) : (
          <>
            <div className="extra-card cal-card">
              <div className="cal-head">
                <button className="cal-nav" onClick={() => moveMonth(-1)} aria-label="Mês anterior">‹</button>
                <strong>{monthLabel}</strong>
                <button className="cal-nav" onClick={() => moveMonth(1)} aria-label="Próximo mês">›</button>
              </div>
              <div className="cal-weekdays">
                {['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'].map((d) => <span key={d}>{d}</span>)}
              </div>
              <div className="cal-grid">
                {cells.map((day, i) => {
                  if (!day) return <span key={`e-${i}`} className="cal-cell empty" />;
                  const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                  const has = byDay.has(key);
                  const isToday = key === todayKey();
                  return (
                    <button
                      key={key}
                      className={`cal-cell ${isToday ? 'today' : ''} ${selected === key ? 'selected' : ''}`}
                      onClick={() => setSelected(key)}
                    >
                      {day}
                      {has && <span className="cal-dot" />}
                    </button>
                  );
                })}
              </div>
              <div className="cal-legend">
                <span><i className="cal-dot inline" /> tem atividade</span>
                <span><i className="cal-today-sample" /> hoje</span>
              </div>
            </div>

            <div className="extra-card">
              <h2>Dia {fmtDate(selected)}</h2>
              {dayActivities.length === 0 ? (
                <p className="extra-empty">Nada por aqui neste dia.</p>
              ) : (
                <ul className="extra-list">
                  {dayActivities.map((a) => (
                    <li key={`${a.id}-${a.inicioKey === selected ? 'i' : 'e'}`}>
                      <span className="extra-item-title">{a.titulo}</span>
                      <span className="extra-item-meta">
                        {a.projetoTitulo} · {a.inicioKey === selected ? 'começa' : 'termina'} em {fmtDate(selected)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}
      </div>
    </Page>
  );
}

/* ---------- Configurações ---------- */
export function Configuracoes() {
  const { getLoginUser } = useAuth();
  const userId = getLoginUser();
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const senhaAtualRef = React.useRef('');

  useEffect(() => {
    (async () => {
      try {
        const { data } = await axios.get('/api/Usuario');
        const me = (data || []).find((u) => String(u.id) === String(userId));
        if (me) {
          setNome(me.nome || '');
          setEmail(me.email || '');
          senhaAtualRef.current = me.senha || '';
        }
      } catch {
        /* mantém formulário vazio */
      } finally {
        setLoading(false);
      }
    })();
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
        senha: novaSenha || senhaAtualRef.current,
      });
      ToastSuccess({ text: 'Perfil atualizado com sucesso!', title: 'Sucesso!' });
      setNovaSenha('');
    } catch {
      ToastError({ text: 'Não foi possível salvar. Tente novamente.', title: 'Erro' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Page>
      <div className="extra-wrap narrow">
        <h1 className="extra-title">Configurações</h1>
        <p className="extra-sub">Atualize seus dados de perfil.</p>
        {loading ? (
          <div className="extra-center"><CircularProgress /></div>
        ) : (
          <form className="extra-card config-form" onSubmit={handleSave}>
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
      </div>
    </Page>
  );
}
