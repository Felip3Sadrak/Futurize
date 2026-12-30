import React, { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import CircularProgress from '@mui/material/CircularProgress';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import axios from 'axios';
import Input from '../components/Input/input';
import AuthShell from '../components/AuthShell/AuthShell';
import '../../public/assets/css/cadastro-login.css';
import { AlertSuccess } from '../components/Alert/Modal';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const PASSWORD_RULES = [
  { label: 'Pelo menos 8 caracteres', test: (s) => s.length >= 8 },
  { label: 'Uma letra maiúscula', test: (s) => /[A-Z]/.test(s) },
  { label: 'Uma letra minúscula', test: (s) => /[a-z]/.test(s) },
  { label: 'Um número ou símbolo', test: (s) => /[\d@#$%^&+=!_]/.test(s) },
];

export default function Cadastro() {
  const navigate = useNavigate();
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [senhaConf, setSenhaConf] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [capsOn, setCapsOn] = useState(false);
  const [aceite, setAceite] = useState(false);
  const [loading, setLoading] = useState(false);
  const mounted = useRef(true);

  React.useEffect(() => () => { mounted.current = false; }, []);

  const strength = useMemo(() => {
    const ok = PASSWORD_RULES.filter((r) => r.test(senha)).length;
    const label = !senha ? '' : ok <= 1 ? 'Fraca' : ok === 2 ? 'Média' : ok === 3 ? 'Boa' : 'Forte';
    const color = ok <= 1 ? '#dc2626' : ok === 2 ? '#d97706' : ok === 3 ? '#2563eb' : '#16a34a';
    return { ok, label, color, pct: (ok / PASSWORD_RULES.length) * 100 };
  }, [senha]);

  const validate = () => {
    const e = {};
    if (!nome.trim()) e.nome = 'Informe seu nome';
    if (!email.trim()) e.email = 'Informe seu e-mail';
    else if (!EMAIL_RE.test(email)) e.email = 'Digite um e-mail válido';
    if (!senha) e.senha = 'Crie uma senha';
    else {
      const failed = PASSWORD_RULES.find((r) => !r.test(senha));
      if (failed) e.senha = `A senha precisa ter: ${failed.label.toLowerCase()}`;
    }
    if (!senhaConf) e.senhaConf = 'Confirme sua senha';
    else if (senhaConf !== senha) e.senhaConf = 'As senhas não são iguais';
    if (!aceite) e.aceite = 'É necessário aceitar a Política de Privacidade e os Termos de Uso';
    return e;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    setFormError('');
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return;

    setLoading(true);
    try {
      await axios.post('/api/Usuario', { nome: nome.trim(), email: email.trim(), senha, aceite: true });
      await AlertSuccess({
        title: 'Sucesso!',
        text: 'Usuário cadastrado com sucesso! Faça login para continuar.',
      });
      navigate('/login');
    } catch (err) {
      if (!mounted.current) return;
      if (err?.response?.status === 409) {
        setErrors((prev) => ({ ...prev, email: 'Este e-mail já está cadastrado' }));
      } else if (err?.response?.data?.message) {
        setFormError(err.response.data.message);
      } else {
        setFormError('Não foi possível concluir o cadastro. Tente novamente.');
      }
    } finally {
      if (mounted.current) setLoading(false);
    }
  };

  const clear = (field) => setErrors((prev) => ({ ...prev, [field]: '' }));

  return (
    <AuthShell
      title="Crie sua conta 🚀"
      subtitle="Leva menos de um minuto para começar."
      footer={
        <>
          Já tem uma conta? <Link className="link" to="/login">Entre aqui!</Link>
        </>
      }
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <Input
          id="nome"
          type="text"
          label="Nome completo"
          value={nome}
          autoFocus
          autoComplete="name"
          onChange={(e) => { setNome(e.target.value); clear('nome'); }}
          onBlur={() => !nome.trim() && setErrors((p) => ({ ...p, nome: 'Informe seu nome' }))}
          error={Boolean(errors.nome)}
          helperText={errors.nome}
        />
        <Input
          id="email"
          type="text"
          label="E-mail"
          value={email}
          autoComplete="email"
          inputMode="email"
          onChange={(e) => { setEmail(e.target.value); clear('email'); }}
          onBlur={() => email && !EMAIL_RE.test(email) && setErrors((p) => ({ ...p, email: 'Digite um e-mail válido' }))}
          error={Boolean(errors.email)}
          helperText={errors.email}
        />
        <Input
          id="senha"
          type="password"
          inputVariant="outlined"
          label="Senha"
          value={senha}
          autoComplete="new-password"
          onChange={(e) => { setSenha(e.target.value); clear('senha'); }}
          onKeyUp={(e) => setCapsOn(e.getModifierState?.('CapsLock') ?? false)}
          error={Boolean(errors.senha)}
          helperText={errors.senha}
        />

        {senha && (
          <div className="strength-box" aria-live="polite">
            <div className="strength-track">
              <span style={{ width: `${strength.pct}%`, background: strength.color }} />
            </div>
            <small style={{ color: strength.color }}>Força da senha: {strength.label}</small>
            <ul className="rules-list">
              {PASSWORD_RULES.map((r) => {
                const ok = r.test(senha);
                return (
                  <li key={r.label} className={ok ? 'ok' : ''}>
                    {ok ? <CheckCircleIcon fontSize="small" /> : <RadioButtonUncheckedIcon fontSize="small" />}
                    {r.label}
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <Input
          id="senhaConf"
          type="password"
          inputVariant="outlined"
          label="Confirmar senha"
          value={senhaConf}
          autoComplete="new-password"
          onChange={(e) => { setSenhaConf(e.target.value); clear('senhaConf'); }}
          onBlur={() => senhaConf && senhaConf !== senha && setErrors((p) => ({ ...p, senhaConf: 'As senhas não são iguais' }))}
          error={Boolean(errors.senhaConf)}
          helperText={errors.senhaConf}
        />
        {capsOn && <p className="auth-hint warning">⚠ Caps Lock ativado</p>}
        <FormControlLabel
          className="auth-aceite"
          control={
            <Checkbox
              checked={aceite}
              onChange={(e) => { setAceite(e.target.checked); clear('aceite'); }}
              color="primary"
            />
          }
          label={
            <span>
              Li e aceito a{' '}
              <a href="/privacidade" target="_blank" rel="noreferrer">Política de Privacidade</a>{' '}
              e os{' '}
              <a href="/termos" target="_blank" rel="noreferrer">Termos de Uso</a>
            </span>
          }
        />
        {errors.aceite && <p className="auth-field-error" role="alert">{errors.aceite}</p>}
        {formError && <div className="auth-alert" role="alert">{formError}</div>}

        <Button
          type="submit"
          variant="contained"
          className="btn-auth"
          disabled={loading}
          startIcon={loading ? <CircularProgress size={18} color="inherit" /> : null}
        >
          {loading ? 'Cadastrando…' : 'Criar conta'}
        </Button>
        <p className="auth-terms">
          Ao cadastrar, você concorda com o uso dos seus dados apenas para acesso à plataforma.
        </p>
      </form>
    </AuthShell>
  );
}
