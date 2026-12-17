import { useEffect, useState } from 'react';
import { api } from '../api';

function ListaDeNomes({ titulo, listar, caminho }) {
  const [itens, setItens] = useState([]);
  const [novo, setNovo] = useState('');
  const [editando, setEditando] = useState(null);
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    let ativo = true;
    api(listar)
      .then((dados) => {
        if (ativo) setItens(dados);
      })
      .catch((e) => {
        if (ativo) setErro(e.message);
      });
    return () => {
      ativo = false;
    };
  }, [listar, versao]);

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
      await api(caminho, { metodo: 'POST', corpo: { nome: novo } });
      setNovo('');
    });
  }

  function salvar(evento) {
    evento.preventDefault();
    executar(async () => {
      await api(`${caminho}/${editando.id}`, { metodo: 'PATCH', corpo: { nome: editando.nome } });
      setEditando(null);
    });
  }

  return (
    <section>
      <h2>{titulo}</h2>
      {erro && <p role="alert">{erro}</p>}
      <ul>
        {itens.map((item) => (
          <li key={item.id}>
            {editando?.id === item.id ? (
              <form onSubmit={salvar} style={{ display: 'inline' }}>
                <input
                  value={editando.nome}
                  onChange={(e) => setEditando({ ...editando, nome: e.target.value })}
                  maxLength={100}
                  required
                />{' '}
                <button type="submit" disabled={ocupado}>
                  Salvar
                </button>{' '}
                <button type="button" onClick={() => setEditando(null)}>
                  Cancelar
                </button>
              </form>
            ) : (
              <>
                {item.nome}{' '}
                <button onClick={() => setEditando({ id: item.id, nome: item.nome })}>
                  Renomear
                </button>
              </>
            )}
          </li>
        ))}
      </ul>
      <form onSubmit={criar}>
        <label>
          Novo:{' '}
          <input value={novo} onChange={(e) => setNovo(e.target.value)} maxLength={100} required />
        </label>{' '}
        <button type="submit" disabled={ocupado}>
          Adicionar
        </button>
      </form>
    </section>
  );
}

export default function Cadastros() {
  return (
    <main>
      <h1>Setores e categorias</h1>
      <ListaDeNomes titulo="Setores" listar="/setores" caminho="/admin/setores" />
      <ListaDeNomes titulo="Categorias" listar="/categorias" caminho="/admin/categorias" />
    </main>
  );
}