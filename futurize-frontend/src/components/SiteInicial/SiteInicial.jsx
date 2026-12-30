import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './SiteInicial.css';
import logo from '/assets/img/logoProjeto.png';
import secao1 from '/assets/img/secao1.svg';
import secao4 from '/assets/img/secao4.svg';
import {
  Dashboard as KanbanIcon,
  DragIndicator as DragIcon,
  Group as GroupIcon,
  Flag as FlagIcon,
  CalendarMonth as CalendarIcon,
  Devices as DevicesIcon,
  Menu as MenuIcon,
  Close as CloseIcon,
  ArrowForward as ArrowIcon,
  CheckCircle as CheckIcon,
} from '@mui/icons-material';

/* ---------- Reveal on scroll ---------- */
function Reveal({ children, delay = 0, className = '' }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`reveal ${visible ? 'is-visible' : ''} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

/* ---------- Contador animado ---------- */
function Counter({ to, suffix = '' }) {
  const ref = useRef(null);
  const [value, setValue] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        obs.disconnect();
        const start = performance.now();
        const tick = (now) => {
          const p = Math.min((now - start) / 1200, 1);
          setValue(Math.round(to * (1 - Math.pow(1 - p, 3))));
          if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.4 }
    );
    obs.observe(el);
    return () => {
      obs.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [to]);

  return (
    <span ref={ref}>
      {value}
      {suffix}
    </span>
  );
}

/* ---------- Mini Kanban interativo do hero ---------- */
const INITIAL_CARDS = [
  { id: 1, title: 'Revisar referências do TCC', tag: 'Leitura', color: '#3b5bfd' },
  { id: 2, title: 'Protótipo da interface', tag: 'Design', color: '#7c3aed' },
  { id: 3, title: 'Modelar o banco de dados', tag: 'Backend', color: '#0891b2' },
  { id: 4, title: 'Testar fluxo de login', tag: 'Qualidade', color: '#d97706' },
  { id: 5, title: 'Deploy da primeira versão', tag: 'Entrega', color: '#059669' },
];
const COLUMNS = [
  { id: 'backlog', title: 'Backlog' },
  { id: 'doing', title: 'Em andamento' },
  { id: 'done', title: 'Concluído' },
];

function MiniKanban() {
  const [cards, setCards] = useState(() =>
    INITIAL_CARDS.map((c, i) => ({ ...c, col: i < 2 ? 'backlog' : i < 4 ? 'doing' : 'done' }))
  );
  const [dragId, setDragId] = useState(null);

  const move = (id, col) =>
    setCards((prev) => prev.map((c) => (c.id === id ? { ...c, col } : c)));

  const cycle = (card) => {
    const order = COLUMNS.map((c) => c.id);
    const next = order[(order.indexOf(card.col) + 1) % order.length];
    move(card.id, next);
  };

  return (
    <div className="mock-window">
      <div className="mock-bar">
        <span className="dot dot-r" />
        <span className="dot dot-y" />
        <span className="dot dot-g" />
        <span className="mock-url">futurize.app/kanban</span>
        <span className="mock-live">
          <span className="live-dot" /> ao vivo
        </span>
      </div>
      <div className="mock-board">
        {COLUMNS.map((col) => (
          <div
            key={col.id}
            className="mock-col"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (dragId != null) move(dragId, col.id);
              setDragId(null);
            }}
          >
            <div className="mock-col-head">
              <span>{col.title}</span>
              <span className="mock-count">{cards.filter((c) => c.col === col.id).length}</span>
            </div>
            {cards
              .filter((c) => c.col === col.id)
              .map((card) => (
                <div
                  key={card.id}
                  className={`mock-card ${dragId === card.id ? 'dragging' : ''}`}
                  draggable
                  onDragStart={() => setDragId(card.id)}
                  onDragEnd={() => setDragId(null)}
                  onClick={() => cycle(card)}
                  title="Arraste ou clique para mover"
                >
                  <span className="mock-card-tag" style={{ background: `${card.color}1f`, color: card.color }}>
                    {card.tag}
                  </span>
                  <p>{card.title}</p>
                  <span className="mock-card-bar">
                    <span style={{ background: card.color, width: card.col === 'done' ? '100%' : card.col === 'doing' ? '60%' : '25%' }} />
                  </span>
                </div>
              ))}
          </div>
        ))}
      </div>
      <p className="mock-hint">✦ Experimente: arraste um card (ou clique nele)</p>
    </div>
  );
}

/* ---------- Dados ---------- */
const STAGES = [
  ['BACKLOG', 'Demandas que ainda vão entrar'],
  ['SPRINT BACKLOG', 'Selecionadas para a sprint'],
  ['DEVELOPMENT', 'Em desenvolvimento'],
  ['DONE DEVELOPMENT', 'Pronto no desenvolvimento'],
  ['TEST', 'Em testes'],
  ['DONE TEST', 'Testado e aprovado'],
  ['REWORK', 'Retorno para ajustes'],
  ['DONE', 'Finalizado'],
];

const FEATURES = [
  { Icon: KanbanIcon, title: 'Quadro Kanban completo', text: '8 etapas do fluxo de desenvolvimento, da ideia à entrega, em um único quadro visual.' },
  { Icon: DragIcon, title: 'Arrastar e soltar', text: 'Mova tarefas entre colunas com um gesto — no mouse ou na tela do celular.' },
  { Icon: GroupIcon, title: 'Equipe no mesmo projeto', text: 'Aloque membros, atribua responsáveis e veja quem está cuidando de cada tarefa.' },
  { Icon: FlagIcon, title: 'Prioridades e dificuldades', text: 'Classifique cada atividade por prioridade e complexidade para planejar melhor.' },
  { Icon: CalendarIcon, title: 'Prazos à vista', text: 'Datas de início e encerramento claras em todas as tarefas do projeto.' },
  { Icon: DevicesIcon, title: 'Responsivo de verdade', text: 'Do monitor ao celular: a mesma experiência, sem cortes nem rolagem lateral.' },
];

const STEPS = [
  { n: '01', title: 'Crie sua conta', text: 'Cadastro em menos de um minuto, sem burocracia.' },
  { n: '02', title: 'Monte seu projeto', text: 'Defina título e prazo — e convide sua equipe.' },
  { n: '03', title: 'Mova as tarefas', text: 'Crie atividades, atribua responsáveis e arraste pelo fluxo.' },
];

function SiteInicial() {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const go = (id) => {
    setMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="SiteInicial">
      <div className="bg-blobs" aria-hidden="true">
        <span className="blob blob-1" />
        <span className="blob blob-2" />
        <span className="blob blob-3" />
      </div>

      <nav className={`lp-nav ${scrolled ? 'scrolled' : ''}`}>
        <div className="LogoFuturize">
          <img src={logo} alt="Futurize" />
        </div>
        <ul className={`MenuItens ${menuOpen ? 'open' : ''}`}>
          <li><a href="#fluxo" onClick={(e) => { e.preventDefault(); go('fluxo'); }}>Fluxo Kanban</a></li>
          <li><a href="#recursos" onClick={(e) => { e.preventDefault(); go('recursos'); }}>Recursos</a></li>
          <li><a href="#como-funciona" onClick={(e) => { e.preventDefault(); go('como-funciona'); }}>Como funciona</a></li>
        </ul>
        <div className="nav-actions">
          <button className="btn-ghost" onClick={() => navigate('/login')}>Entrar</button>
          <button className="btn-primary" onClick={() => navigate('/cadastro')}>
            Criar conta <ArrowIcon fontSize="small" />
          </button>
          <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Abrir menu">
            {menuOpen ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </nav>

      {/* HERO */}
      <header className="hero">
        <Reveal>
          <span className="hero-badge">
            <span className="live-dot" /> Gestão de projetos acadêmicos
          </span>
        </Reveal>
        <Reveal delay={120}>
          <h1 className="Titulo">
            Seus projetos, <span className="grad-text">organizados</span> em um só lugar
          </h1>
        </Reveal>
        <Reveal delay={240}>
          <p className="Subtitulo">
            Crie projetos, monte seu quadro Kanban e colabore com a equipe —
            com prazos, prioridades e progresso visíveis em tempo real.
          </p>
        </Reveal>
        <Reveal delay={360}>
          <div className="hero-ctas">
            <button className="btn-primary btn-lg" onClick={() => navigate('/cadastro')}>
              Começar agora <ArrowIcon fontSize="small" />
            </button>
            <button className="btn-ghost btn-lg" onClick={() => go('kanban-demo')}>
              Ver o quadro em ação
            </button>
          </div>
        </Reveal>

        <Reveal delay={480} className="hero-mock-wrap">
          <div id="kanban-demo" className="mock-float">
            <MiniKanban />
          </div>
        </Reveal>

        <Reveal delay={200}>
          <div className="stats">
            <div className="stat"><strong><Counter to={8} /></strong><span>etapas no fluxo</span></div>
            <div className="stat-sep" />
            <div className="stat"><strong><Counter to={100} suffix="%" /></strong><span>responsivo</span></div>
            <div className="stat-sep" />
            <div className="stat"><strong><Counter to={24} suffix="/7" /></strong><span>acesso online</span></div>
          </div>
        </Reveal>
      </header>

      {/* FLUXO KANBAN */}
      <section id="fluxo" className="section">
        <Reveal>
          <p className="eyebrow">Fluxo Kanban</p>
          <h2>Oito etapas, do backlog à entrega</h2>
          <p className="section-sub">
            O Futurize segue o fluxo real de desenvolvimento: cada tarefa avança
            coluna por coluna até virar entrega concluída.
          </p>
        </Reveal>
        <div className="stages">
          {STAGES.map(([title, desc], i) => (
            <Reveal key={title} delay={i * 90}>
              <div className="stage-card">
                <span className="stage-num">{String(i + 1).padStart(2, '0')}</span>
                <span className="stage-title">{title}</span>
                <span className="stage-desc">{desc}</span>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* RECURSOS */}
      <section id="recursos" className="section">
        <Reveal>
          <p className="eyebrow">Recursos</p>
          <h2>Tudo para tirar o projeto do papel</h2>
        </Reveal>
        <div className="features">
          {FEATURES.map(({ Icon, title, text }, i) => (
            <Reveal key={title} delay={(i % 3) * 120}>
              <article className="feature-card">
                <span className="feature-icon"><Icon /></span>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      {/* SHOWCASE */}
      <section className="section showcase">
        <Reveal>
          <div className="showcase-row">
            <div className="showcase-text">
              <p className="eyebrow">Arraste e solte</p>
              <h2>A simplicidade do arrastar e soltar</h2>
              <p>
                Tarefas são peças de um quebra-cabeça: você cria, atribui um
                responsável, define o prazo — e desliza cada card até a
                conclusão. Quem, o quê e até quando, sempre visíveis.
              </p>
              <ul className="check-list">
                <li><CheckIcon fontSize="small" /> Responsável direto no card</li>
                <li><CheckIcon fontSize="small" /> Prioridade e dificuldade claras</li>
                <li><CheckIcon fontSize="small" /> Progresso visível da equipe</li>
              </ul>
            </div>
            <img src={secao4} alt="Tarefas arrastáveis no quadro Kanban" loading="lazy" />
          </div>
        </Reveal>
        <Reveal>
          <div className="showcase-row reverse">
            <div className="showcase-text">
              <p className="eyebrow">Colaboração</p>
              <h2>Sua equipe em sincronia</h2>
              <p>
                Projetos pessoais ou em grupo: defina metas, distribua tarefas
                e acompanhe gargalos em tempo real, em qualquer dispositivo.
              </p>
              <ul className="check-list">
                <li><CheckIcon fontSize="small" /> Membros alocados por projeto</li>
                <li><CheckIcon fontSize="small" /> Visão de “projetos que participo”</li>
                <li><CheckIcon fontSize="small" /> Do navegador ao celular</li>
              </ul>
            </div>
            <img src={secao1} alt="Colaboração em equipe no Futurize" loading="lazy" />
          </div>
        </Reveal>
      </section>

      {/* COMO FUNCIONA */}
      <section id="como-funciona" className="section">
        <Reveal>
          <p className="eyebrow">Como funciona</p>
          <h2>Três passos e você já está produzindo</h2>
        </Reveal>
        <div className="steps">
          {STEPS.map((s, i) => (
            <Reveal key={s.n} delay={i * 150}>
              <div className="step-card">
                <span className="step-n">{s.n}</span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* CTA FINAL */}
      <section className="section">
        <Reveal>
          <div className="cta-panel">
            <h2>Pronto para organizar seu próximo projeto?</h2>
            <p>Crie sua conta gratuita e monte seu primeiro quadro Kanban agora.</p>
            <button className="btn-light" onClick={() => navigate('/cadastro')}>
              Criar conta grátis <ArrowIcon fontSize="small" />
            </button>
          </div>
        </Reveal>
      </section>

      <footer className="lp-footer">
        <img src={logo} alt="Futurize" />
        <p>Gestão de projetos acadêmicos com Kanban — feito para equipes que entregam.</p>
        <p className="lp-footer-links">
          <a href="/privacidade">Política de Privacidade</a>
          <span>·</span>
          <a href="/termos">Termos de Uso</a>
          <span>·</span>
          <button
            type="button"
            className="lp-cookie-link"
            onClick={() => window.dispatchEvent(new CustomEvent('fz:open-cookies'))}
          >
            Cookies
          </button>
        </p>
        <small>© {new Date().getFullYear()} Futurize</small>
      </footer>
    </div>
  );
}

export default SiteInicial;
