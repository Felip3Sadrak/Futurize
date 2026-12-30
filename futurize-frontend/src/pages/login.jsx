import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import useAuth from '../hooks/useAuth';
import Input from '../components/Input/input';
import AuthShell from '../components/AuthShell/AuthShell';
import '../../public/assets/css/cadastro-login.css';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Login() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [emailError, setEmailError] = useState('');
  const [senhaError, setSenhaError] = useState('');
  const [formError, setFormError] = useState('');
  const [capsOn, setCapsOn] = useState(false);
  const [loading, setLoading] = useState(false);
  const mounted = useRef(true);

  const validateEmail = (v) => {
    if (!v.trim()) return 'Informe seu e-mail';
    if (!EMAIL_RE.test(v)) return 'Digite um e-mail válido';
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const eErr = validateEmail(email);
    const sErr = senha ? '' : 'Informe sua senha';
    setEmailError(eErr);
    setSenhaError(sErr);
    setFormError('');
    if (eErr || sErr) return;

    setLoading(true);
    try {
      await signIn(email.trim(), senha);
    } finally {
      if (mounted.current) setLoading(false);
    }
  };

  React.useEffect(() => () => { mounted.current = false; }, []);

  return (
    <AuthShell
      title="Que bom te ver de volta 👋"
      subtitle="Entre na sua conta para continuar seus projetos."
      footer={
        <>
          Não possui uma conta? <Link className="link" to="/cadastro">Cadastre-se</Link>
        </>
      }
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <Input
          id="email"
          type="text"
          label="E-mail"
          value={email}
          autoFocus
          autoComplete="email"
          inputMode="email"
          onChange={(e) => { setEmail(e.target.value); setEmailError(''); }}
          onBlur={() => setEmailError(validateEmail(email))}
          error={Boolean(emailError)}
          helperText={emailError}
        />
        <Input
          id="senha"
          type="password"
          inputVariant="outlined"
          label="Senha"
          value={senha}
          autoComplete="current-password"
          onChange={(e) => { setSenha(e.target.value); setSenhaError(''); }}
          onBlur={() => !senha && setSenhaError('Informe sua senha')}
          onKeyUp={(e) => setCapsOn(e.getModifierState?.('CapsLock') ?? false)}
          error={Boolean(senhaError)}
          helperText={senhaError}
        />
        {capsOn && <p className="auth-hint warning">⚠ Caps Lock ativado</p>}
        {formError && (
          <div className="auth-alert" role="alert">{formError}</div>
        )}
        <Button
          type="submit"
          variant="contained"
          className="btn-auth"
          disabled={loading}
          startIcon={loading ? <CircularProgress size={18} color="inherit" /> : null}
        >
          {loading ? 'Entrando…' : 'Entrar'}
        </Button>
      </form>
    </AuthShell>
  );
}
