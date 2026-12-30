import { CheckCircle as CheckIcon } from '@mui/icons-material';
import logo from '/assets/img/logoProjeto.png';

/**
 * Layout compartilhado de login/cadastro:
 * painel visual (desktop) + área do formulário.
 */
export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="auth-page">
      <div className="auth-shell">
        <aside className="auth-panel">
          <img src={logo} alt="Futurize" className="auth-logo" />
          <div className="auth-panel-content">
            <h2>
              Organize. Colabore.
              <br />
              Entregue.
            </h2>
            <p>Seus projetos acadêmicos em um quadro Kanban claro, rápido e em qualquer tela.</p>
            <ul className="auth-panel-list">
              <li><CheckIcon fontSize="small" /> 8 etapas do fluxo de tarefas</li>
              <li><CheckIcon fontSize="small" /> Equipe alocada por projeto</li>
              <li><CheckIcon fontSize="small" /> Prazos e prioridades visíveis</li>
            </ul>
          </div>
          <span className="auth-panel-circle c1" aria-hidden="true" />
          <span className="auth-panel-circle c2" aria-hidden="true" />
        </aside>

        <main className="auth-form-area">
          <img src={logo} alt="Futurize" className="auth-logo-mobile" />
          <h1 className="auth-title">{title}</h1>
          <p className="auth-subtitle">{subtitle}</p>
          {children}
          {footer && <div className="auth-footer">{footer}</div>}
        </main>
      </div>
    </div>
  );
}
