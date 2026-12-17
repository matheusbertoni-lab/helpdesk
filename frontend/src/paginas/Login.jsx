import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom'; 
import { useAuth } from '../auth/contexto';
export default function Login() {
  const { usuario, entrar } = useAuth();
  const local = useLocation();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (usuario) return <Navigate to={local.state?.de || '/'} replace />;

  async function aoEnviar(evento) {
    evento.preventDefault();
    setErro('');
    setEnviando(true);
    try {
      await entrar(email, senha);
    } catch (e) {
      setErro(e.message);
      setEnviando(false);
    }
  }

  return (
    <main className="auth">
      <h1>Entrar</h1>
      <form onSubmit={aoEnviar}>
        <p>
          <label>
            E-mail
            <br />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              required
            />
          </label>
        </p>
        <p>
          <label>
            Senha
            <br />
            <input
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              autoComplete="current-password"
              required
            />
          </label>
        </p>
        {erro && <p role="alert">{erro}</p>}
        <button type="submit" disabled={enviando}>
          {enviando ? 'Entrando...' : 'Entrar'}
        </button>
      </form>
            <p>
        Não tem conta? <Link to="/cadastrar">Cadastre-se</Link>
      </p>
    </main>
  );
}