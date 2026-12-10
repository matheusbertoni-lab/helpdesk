import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, baixarArquivo, enviarArquivo } from '../api';
import { useAuth } from '../auth/contexto';

const ROTULO_STATUS = {
  aberto: 'Aberto',
  em_atendimento: 'Em atendimento',
  resolvido: 'Resolvido',
};
const ROTULO_PRIORIDADE = { alta: 'Alta', media: 'Média', baixa: 'Baixa' };

function formatarData(texto) {
  return new Date(texto).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

function formatarTamanho(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default function DetalheChamado() {
  const { id } = useParams();
  const { usuario } = useAuth();
  const [chamado, setChamado] = useState(null);
  const [comentarios, setComentarios] = useState([]);
  const [anexos, setAnexos] = useState([]);
  const [erro, setErro] = useState('');
  const [erroAcao, setErroAcao] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [versao, setVersao] = useState(0);
  const [texto, setTexto] = useState('');
  const [solucao, setSolucao] = useState('');
  const [nota, setNota] = useState('5');
  const [comentarioAvaliacao, setComentarioAvaliacao] = useState('');
  const [motivo, setMotivo] = useState('');

  useEffect(() => {
    let ativo = true;
    Promise.all([
      api(`/chamados/${id}`),
      api(`/chamados/${id}/comentarios`),
      api(`/chamados/${id}/anexos`),
    ])
      .then(([dados, conversa, arquivos]) => {
        if (!ativo) return;
        setChamado(dados);
        setComentarios(conversa);
        setAnexos(arquivos);
        setErro('');
      })
      .catch((e) => {
        if (ativo) setErro(e.message);
      });
    return () => {
      ativo = false;
    };
  }, [id, versao]);

  async function executar(acao) {
    setErroAcao('');
    setOcupado(true);
    try {
      await acao();
      setVersao((v) => v + 1);
    } catch (e) {
      setErroAcao(e.message);
    } finally {
      setOcupado(false);
    }
  }

  function aoEnviar(acao) {
    return (evento) => {
      evento.preventDefault();
      executar(acao);
    };
  }

  function aoEscolherArquivo(evento) {
    const arquivo = evento.target.files[0];
    evento.target.value = '';
    if (arquivo) executar(() => enviarArquivo(`/chamados/${id}/anexos`, arquivo));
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

  const ehEquipe = usuario.perfil !== 'solicitante';
  const ehDono = chamado.solicitante_id === usuario.id;
  const podeAssumir = chamado.status === 'aberto' && ehEquipe;
  const podeResolver =
    chamado.status === 'em_atendimento' &&
    (usuario.perfil === 'administrador' || chamado.tecnico_id === usuario.id);
  const podeAvaliarOuReabrir =
    chamado.status === 'resolvido' &&
    usuario.perfil === 'solicitante' &&
    ehDono &&
    !chamado.avaliacao;
  const temAcao = podeAssumir || podeResolver || podeAvaliarOuReabrir;

  return (
    <main>
      <p>
        <Link to="/">← Voltar para a lista</Link>
      </p>
      <h1>
        #{chamado.id} {chamado.titulo}
      </h1>
      <p>
        <strong>Status:</strong> {ROTULO_STATUS[chamado.status]} | <strong>Prioridade:</strong>{' '}
        {ROTULO_PRIORIDADE[chamado.prioridade]} | <strong>Categoria:</strong> {chamado.categoria}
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

      {erroAcao && <p role="alert">{erroAcao}</p>}

      <h2>Descrição</h2>
      <p style={{ whiteSpace: 'pre-wrap' }}>{chamado.descricao}</p>

      {temAcao && <h2>Ações</h2>}

      {podeAssumir && (
        <p>
          <button
            disabled={ocupado}
            onClick={() => executar(() => api(`/chamados/${id}/assumir`, { metodo: 'PATCH' }))}
          >
            Assumir este chamado
          </button>
        </p>
      )}

      {podeResolver && (
        <form
          onSubmit={aoEnviar(async () => {
            await api(`/chamados/${id}/resolver`, { metodo: 'PATCH', corpo: { solucao } });
            setSolucao('');
          })}
        >
          <p>
            <label>
              Solução aplicada
              <br />
              <textarea
                value={solucao}
                onChange={(e) => setSolucao(e.target.value)}
                rows={4}
                cols={50}
                maxLength={2000}
                required
              />
            </label>
          </p>
          <button type="submit" disabled={ocupado}>
            Marcar como resolvido
          </button>
        </form>
      )}

      {podeAvaliarOuReabrir && (
        <>
          <form
            onSubmit={aoEnviar(() =>
              api(`/chamados/${id}/avaliar`, {
                metodo: 'POST',
                corpo: { nota: Number(nota), comentario: comentarioAvaliacao },
              })
            )}
          >
            <h3>Avaliar o atendimento</h3>
            <p>
              <label>
                Nota{' '}
                <select value={nota} onChange={(e) => setNota(e.target.value)}>
                  <option value="5">5 - Excelente</option>
                  <option value="4">4 - Bom</option>
                  <option value="3">3 - Regular</option>
                  <option value="2">2 - Ruim</option>
                  <option value="1">1 - Péssimo</option>
                </select>
              </label>
            </p>
            <p>
              <label>
                Comentário (opcional)
                <br />
                <textarea
                  value={comentarioAvaliacao}
                  onChange={(e) => setComentarioAvaliacao(e.target.value)}
                  rows={3}
                  cols={50}
                  maxLength={1000}
                />
              </label>
            </p>
            <button type="submit" disabled={ocupado}>
              Enviar avaliação
            </button>
          </form>

          <form
            onSubmit={aoEnviar(async () => {
              await api(`/chamados/${id}/reabrir`, { metodo: 'PATCH', corpo: { motivo } });
              setMotivo('');
            })}
          >
            <h3>Não resolveu? Reabrir o chamado</h3>
            <p>
              <label>
                Motivo
                <br />
                <textarea
                  value={motivo}
                  onChange={(e) => setMotivo(e.target.value)}
                  rows={3}
                  cols={50}
                  maxLength={2000}
                  required
                />
              </label>
            </p>
            <button type="submit" disabled={ocupado}>
              Reabrir chamado
            </button>
          </form>
        </>
      )}

      <h2>Anexos</h2>
      {anexos.length === 0 && <p>Nenhum anexo.</p>}
      <ul>
        {anexos.map((a) => (
          <li key={a.id}>
            {a.nome_original} ({formatarTamanho(a.tamanho)}){' '}
            <button
              disabled={ocupado}
              onClick={() =>
                executar(() => baixarArquivo(`/chamados/${id}/anexos/${a.id}`, a.nome_original))
              }
            >
              Baixar
            </button>
          </li>
        ))}
      </ul>
      <p>
        <label>
          Anexar arquivo (PNG, JPG, WEBP ou PDF, até 5 MB){' '}
          <input
            type="file"
            accept=".png,.jpg,.jpeg,.webp,.pdf"
            onChange={aoEscolherArquivo}
            disabled={ocupado}
          />
        </label>
      </p>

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
        <form
          onSubmit={aoEnviar(async () => {
            await api(`/chamados/${id}/comentarios`, { metodo: 'POST', corpo: { texto } });
            setTexto('');
          })}
        >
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
          <button type="submit" disabled={ocupado}>
            Comentar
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