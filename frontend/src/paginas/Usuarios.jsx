import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../auth/contexto';

const ROTULO_PERFIL = {
  solicitante: 'Solicitante',
  tecnico: 'Técnico',
  administrador: 'Administrador',
};

export default function Usuarios() {
  const { usuario } = useAuth();
  const [lista, setLista] = useState([]);
  const [setores, setSetores] = useState([]);
  const [versao, setVersao] = useState(0);
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [perfil, setPerfil] = useState('tecnico');
  const [setorId, setSetorId] = useState('');

  useEffect(() => {
    let ativo = true;
    Promise.all([api('/admin/usuarios'), api('/setores')])
      .then(([usuarios, listaSetores]) => {
        if (!ativo) return;
        setLista(usuarios);
        setSetores(listaSetores);
      })
      .catch((e) => {
        if (ativo) setErro(e.message);
      });
    return () => {
      ativo = false;
    };
  }, [versao]);

  async function executar(acao) {
    setErro('');
    setOcupado(true);
    try {
      await acao();
      setVersao((v) => v + 1);
    } catch (e) {
      setErro(e.message);
    } finally {
      setOcupado(false);
    }
  }

  function criar(evento) {
    evento.preventDefault();
    executar(async () => {
      await api('/admin/usuarios', {
        metodo: 'POST',
        corpo: { nome, email, senha, perfil, setor_id: Number(setorId) },
      });
      setNome('');
      setEmail('');
      setSenha('');
    });
  }

  return (
    <main>
      <h1>Usuários</h1>
      {erro && <p role="alert">{erro}</p>}

      <table border="1" cellPadding="6">
        <thead>
          <tr>
            <th>Nome</th>
            <th>E-mail</th>
            <th>Perfil</th>
            <th>Setor</th>
            <th>Situação</th>
            <th>Ação</th>
          </tr>
        </thead>
        <tbody>
          {lista.map((u) => (
            <tr key={u.id}>
              <td>{u.nome}</td>
              <td>{u.email}</td>
              <td>{ROTULO_PERFIL[u.perfil]}</td>
              <td>{u.setor}</td>
              <td>{u.ativo ? 'Ativo' : 'Inativo'}</td>
              <td>
                <button
                  disabled={ocupado || u.id === usuario.id}
                  onClick={() =>
                    executar(() =>
                      api(`/admin/usuarios/${u.id}/ativo`, {
                        metodo: 'PATCH',
                        corpo: { ativo: !u.ativo },
                      })
                    )
                  }
                >
                  {u.ativo ? 'Desativar' : 'Reativar'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>Novo usuário</h2>
      <form onSubmit={criar}>
        <p>
          <label>
            Nome
            <br />
            <input
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              maxLength={120}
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
              required
            />
          </label>
        </p>
        <p>
          <label>
            Senha inicial (8 a 72 caracteres)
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
            Perfil
            <br />
            <select value={perfil} onChange={(e) => setPerfil(e.target.value)}>
              <option value="solicitante">Solicitante</option>
              <option value="tecnico">Técnico</option>
              <option value="administrador">Administrador</option>
            </select>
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
        <button type="submit" disabled={ocupado}>
          Criar usuário
        </button>
      </form>
    </main>
  );
}