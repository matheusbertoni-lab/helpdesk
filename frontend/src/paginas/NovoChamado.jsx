import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';

export default function NovoChamado() {
  const navegar = useNavigate();
  const [categorias, setCategorias] = useState([]);
  const [titulo, setTitulo] = useState('');
  const [descricao, setDescricao] = useState('');
  const [categoriaId, setCategoriaId] = useState('');
  const [prioridade, setPrioridade] = useState('media');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    api('/categorias')
      .then(setCategorias)
      .catch((e) => setErro(e.message));
  }, []);

  async function aoEnviar(evento) {
    evento.preventDefault();
    setErro('');
    setEnviando(true);
    try {
      await api('/chamados', {
        metodo: 'POST',
        corpo: {
          titulo,
          descricao,
          categoria_id: Number(categoriaId),
          prioridade,
        },
      });
      navegar('/');
    } catch (e) {
      setErro(e.message);
      setEnviando(false);
    }
  }

  return (
    <main>
      <h1>Abrir chamado</h1>
      <form onSubmit={aoEnviar}>
        <p>
          <label>
            Título
            <br />
            <input
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              maxLength={150}
              size={50}
              required
            />
          </label>
        </p>
        <p>
          <label>
            Descrição
            <br />
            <textarea
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              maxLength={5000}
              rows={6}
              cols={50}
              required
            />
          </label>
        </p>
        <p>
          <label>
            Categoria
            <br />
            <select value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)} required>
              <option value="">Selecione...</option>
              {categorias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
          </label>
        </p>
        <p>
          <label>
            Prioridade
            <br />
            <select value={prioridade} onChange={(e) => setPrioridade(e.target.value)}>
              <option value="alta">Alta (prazo de 1 dia)</option>
              <option value="media">Média (prazo de 3 dias)</option>
              <option value="baixa">Baixa (prazo de 1 semana)</option>
            </select>
          </label>
        </p>
        {erro && <p role="alert">{erro}</p>}
        <button type="submit" disabled={enviando}>
          {enviando ? 'Enviando...' : 'Abrir chamado'}
        </button>
      </form>
    </main>
  );
}