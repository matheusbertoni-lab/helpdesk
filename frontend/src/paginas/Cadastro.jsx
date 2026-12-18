import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth/contexto';

export default function Cadastro() {
  const { usuario, entrar } = useAuth();
  const [setores, setSetores] = useState([]);
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [setorId, setSetorId] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    api('/setores')
      .then(setSetores)
      .catch((e) => setErro(e.message));
  }, []);

  if (usuario) return <Navigate to="/" replace />;

  async function aoEnviar(evento) {
    evento.preventDefault();
    setErro('');
    if (senha !== confirmacao) {
      setErro('As senhas não conferem.');
      return;
    }
    setEnviando(true);
    try {
      await api('/auth/registro', {
        metodo: 'POST',
        corpo: { nome, email, senha, setor_id: Number(setorId) },
      });
      await entrar(email, senha);
    } catch (e) {
      setErro(e.message);
      setEnviando(false);
    }
  }

  return (
    <main className="auth">
      <h1>Criar conta</h1>
      <form onSubmit={aoEnviar}>
        <p>
          <label>
            Nome
            <br />
            <input
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              maxLength={120}
              autoComplete="name"
              required
            />
          </label>
        </p>
        <p>
          <label>
            E-mail
            <br />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              maxLength={150}
              autoComplete="username"
              required
            />
          </label>
        </p>
        <p>
          <label>
            Setor
            <br />
            <select value={setorId} onChange={(e) => setSetorId(e.target.value)} required>
              <option value="">Selecione...</option>
              {setores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nome}
                </option>
              ))}
            </select>
          </label>
        </p>
        <p>
          <label>
            Senha (mínimo de 8 caracteres)
            <br />
            <input
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              minLength={8}
              maxLength={72}
              autoComplete="new-password"
              required
            />
          </label>
        </p>
        <p>
          <label>
            Repita a senha
            <br />
            <input
              type="password"
              value={confirmacao}
              onChange={(e) => setConfirmacao(e.target.value)}
              autoComplete="new-password"
              required
            />
          </label>
        </p>
        {erro && <p role="alert">{erro}</p>}
        <button type="submit" disabled={enviando}>
          {enviando ? 'Criando...' : 'Criar conta'}
        </button>
      </form>
      <p>
        Já tem conta? <Link to="/entrar">Entrar</Link>
      </p>
    </main>
  );
}