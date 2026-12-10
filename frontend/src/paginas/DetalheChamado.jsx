import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';

const ROTULO_STATUS = {
  aberto: 'Aberto',
  em_atendimento: 'Em atendimento',
  resolvido: 'Resolvido',
};
const ROTULO_PRIORIDADE = { alta: 'Alta', media: 'Média', baixa: 'Baixa' };

function formatarData(texto) {
  return new Date(texto).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

export default function DetalheChamado() {
  const { id } = useParams();
  const [chamado, setChamado] = useState(null);
  const [comentarios, setComentarios] = useState([]);
  const [erro, setErro] = useState('');
  const [versao, setVersao] = useState(0);
  const [texto, setTexto] = useState('');
  const [erroComentario, setErroComentario] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    let ativo = true;
    Promise.all([api(`/chamados/${id}`), api(`/chamados/${id}/comentarios`)])
      .then(([dados, conversa]) => {
        if (!ativo) return;
        setChamado(dados);
        setComentarios(conversa);
        setErro('');
      })
      .catch((e) => {
        if (ativo) setErro(e.message);
      });
    return () => {
      ativo = false;
    };
  }, [id, versao]);

  async function comentar(evento) {
    evento.preventDefault();
    setErroComentario('');
    setEnviando(true);
    try {
      await api(`/chamados/${id}/comentarios`, { metodo: 'POST', corpo: { texto } });
      setTexto('');
      setVersao((v) => v + 1);
    } catch (e) {
      setErroComentario(e.message);
    } finally {
      setEnviando(false);
    }
  }

  if (erro && !chamado) {
    return (
      <main>
        <p role="alert">{erro}</p>
        <Link to="/">Voltar para a lista</Link>
      </main>
    );
  }
  if (!chamado) return <main>Carregando...</main>;

  return (
    <main>
      <p>
        <Link to="/">← Voltar para a lista</Link>
      </p>
      <h1>
        #{chamado.id} {chamado.titulo}
      </h1>
      <p>
        <strong>Status:</strong> {ROTULO_STATUS[chamado.status]} |{' '}
        <strong>Prioridade:</strong> {ROTULO_PRIORIDADE[chamado.prioridade]} |{' '}
        <strong>Categoria:</strong> {chamado.categoria}
      </p>
      <p>
        <strong>Solicitante:</strong> {chamado.solicitante} ({chamado.setor}) |{' '}
        <strong>Técnico:</strong> {chamado.tecnico || '—'}
      </p>
      <p>
        <strong>Aberto em:</strong> {formatarData(chamado.criado_em)} | <strong>Prazo:</strong>{' '}
        {formatarData(chamado.prazo_limite)}
        {chamado.atrasado && ' (atrasado)'}
        {chamado.resolvido_em && (
          <>
            {' '}
            | <strong>Resolvido em:</strong> {formatarData(chamado.resolvido_em)}
          </>
        )}
      </p>

      <h2>Descrição</h2>
      <p style={{ whiteSpace: 'pre-wrap' }}>{chamado.descricao}</p>

      {chamado.avaliacao && (
        <>
          <h2>Avaliação do atendimento</h2>
          <p>
            Nota {chamado.avaliacao.nota} de 5
            {chamado.avaliacao.comentario && `: ${chamado.avaliacao.comentario}`}
          </p>
        </>
      )}

      <h2>Conversa</h2>
      {comentarios.length === 0 && <p>Nenhum comentário ainda.</p>}
      {comentarios.map((c) => (
        <div key={c.id} style={{ marginBottom: '1rem' }}>
          <strong>{c.autor}</strong> ({c.perfil_autor}) em {formatarData(c.criado_em)}
          <div style={{ whiteSpace: 'pre-wrap' }}>{c.texto}</div>
        </div>
      ))}

      {chamado.status === 'resolvido' ? (
        <p>Este chamado está resolvido. Para comentar, ele precisa ser reaberto.</p>
      ) : (
        <form onSubmit={comentar}>
          <p>
            <label>
              Novo comentário
              <br />
              <textarea
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                rows={4}
                cols={50}
                maxLength={2000}
                required
              />
            </label>
          </p>
          {erroComentario && <p role="alert">{erroComentario}</p>}
          <button type="submit" disabled={enviando}>
            {enviando ? 'Enviando...' : 'Comentar'}
          </button>
        </form>
      )}

      <h2>Histórico</h2>
      <ul>
        {chamado.historico.map((h, i) => (
          <li key={i}>
            {formatarData(h.criado_em)}: {h.acao} ({h.autor})
          </li>
        ))}
      </ul>
    </main>
  );
}