import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, enviarArquivo } from '../api';

const TAMANHO_MAXIMO = 5 * 1024 * 1024;
const MAXIMO_ANEXOS = 10;

export default function NovoChamado() {
  const navegar = useNavigate();
  const [categorias, setCategorias] = useState([]);
  const [titulo, setTitulo] = useState('');
  const [descricao, setDescricao] = useState('');
  const [categoriaId, setCategoriaId] = useState('');
  const [prioridade, setPrioridade] = useState('media');
  const [arquivos, setArquivos] = useState([]);
  const [erro, setErro] = useState('');
  const [criado, setCriado] = useState(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    api('/categorias')
      .then(setCategorias)
      .catch((e) => setErro(e.message));
  }, []);

  async function aoEnviar(evento) {
    evento.preventDefault();
    setErro('');

    if (arquivos.length > MAXIMO_ANEXOS) {
      setErro(`Selecione no máximo ${MAXIMO_ANEXOS} arquivos.`);
      return;
    }
    const grande = arquivos.find((a) => a.size > TAMANHO_MAXIMO);
    if (grande) {
      setErro(`O arquivo "${grande.name}" passa de 5 MB.`);
      return;
    }

    setEnviando(true);
    try {
      const novo = await api('/chamados', {
        metodo: 'POST',
        corpo: { titulo, descricao, categoria_id: Number(categoriaId), prioridade },
      });

      const falhas = [];
      for (const arquivo of arquivos) {
        try {
          await enviarArquivo(`/chamados/${novo.id}/anexos`, arquivo);
        } catch (e) {
          falhas.push(`${arquivo.name} (${e.message})`);
        }
      }

      if (falhas.length === 0) {
        navegar(`/chamados/${novo.id}`);
        return;
      }
      setCriado(novo.id);
      setErro(`O chamado foi criado, mas estes anexos não foram enviados: ${falhas.join('; ')}`);
      setEnviando(false);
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
        <p>
          <label>
            Anexos (opcional: PNG, JPG, WEBP ou PDF, até 5 MB cada, no máximo 10)
            <br />
            <input
              type="file"
              multiple
              accept=".png,.jpg,.jpeg,.webp,.pdf"
              onChange={(e) => setArquivos(Array.from(e.target.files))}
            />
          </label>
        </p>
        {erro && <p role="alert">{erro}</p>}
        {criado && (
          <p>
            <Link to={`/chamados/${criado}`}>Abrir o chamado criado</Link> para tentar anexar de
            novo.
          </p>
        )}
        <button type="submit" disabled={enviando || criado !== null}>
          {enviando ? 'Enviando...' : 'Abrir chamado'}
        </button>
      </form>
    </main>
  );
}