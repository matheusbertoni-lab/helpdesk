import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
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

export default function Chamados() {
  const { usuario } = useAuth();
  const ehEquipe = usuario.perfil !== 'solicitante';
  const [filtro, setFiltro] = useState('');
  const [chamados, setChamados] = useState(null);
  const [erro, setErro] = useState('');

  useEffect(() => {
    let ativo = true;
    const consulta = filtro ? `?status=${filtro}` : '';
    api(`/chamados${consulta}`)
      .then((dados) => {
        if (ativo) {
          setChamados(dados);
          setErro('');
        }
      })
      .catch((e) => {
        if (ativo) setErro(e.message);
      });
    return () => {
      ativo = false;
    };
  }, [filtro]);

  return (
    <main>
      <h1>{ehEquipe ? 'Chamados' : 'Meus chamados'}</h1>
      <p>
        Olá, {usuario.nome} ({usuario.perfil}).
      </p>

      {ehEquipe && (
        <p>
          <label>
            Status:{' '}
            <select value={filtro} onChange={(e) => setFiltro(e.target.value)}>
              <option value="">Todos</option>
              <option value="aberto">Abertos</option>
              <option value="em_atendimento">Em atendimento</option>
              <option value="resolvido">Resolvidos</option>
            </select>
          </label>
        </p>
      )}

      {erro && <p role="alert">{erro}</p>}
      {!erro && chamados === null && <p>Carregando...</p>}
      {chamados && chamados.length === 0 && <p>Nenhum chamado por aqui.</p>}

      {chamados && chamados.length > 0 && (
        <table border="1" cellPadding="6">
          <thead>
            <tr>
              <th>#</th>
              <th>Título</th>
              <th>Categoria</th>
              <th>Prioridade</th>
              <th>Status</th>
              <th>Prazo</th>
              {ehEquipe && <th>Solicitante</th>}
              {ehEquipe && <th>Técnico</th>}
            </tr>
          </thead>
          <tbody>
            {chamados.map((c) => (
              <tr key={c.id}>
                <td>{c.id}</td>
                <td>
                  <Link to={`/chamados/${c.id}`}>{c.titulo}</Link>
                </td>
                <td>{c.categoria}</td>
                <td>{ROTULO_PRIORIDADE[c.prioridade]}</td>
                <td>{ROTULO_STATUS[c.status]}</td>
                <td>
                  {formatarData(c.prazo_limite)}
                  {c.atrasado && ' (atrasado)'}
                </td>
                {ehEquipe && <td>{c.solicitante}</td>}
                {ehEquipe && <td>{c.tecnico || '—'}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}