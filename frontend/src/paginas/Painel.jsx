import { useEffect, useState } from 'react';
import { api } from '../api';

export default function Painel() {
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState('');

  useEffect(() => {
    api('/admin/painel')
      .then(setDados)
      .catch((e) => setErro(e.message));
  }, []);

  if (erro) {
    return (
      <main>
        <p role="alert">{erro}</p>
      </main>
    );
  }
  if (!dados) return <main>Carregando...</main>;

  const horas = dados.tempoMedioResolucaoHoras;

  return (
    <main>
      <h1>Painel</h1>
      <p>
        <strong>Total de chamados:</strong> {dados.total} | <strong>Atrasados:</strong>{' '}
        {dados.atrasados}
      </p>

      <h2>Por status</h2>
      <ul>
        <li>Abertos: {dados.porStatus.aberto}</li>
        <li>Em atendimento: {dados.porStatus.em_atendimento}</li>
        <li>Resolvidos: {dados.porStatus.resolvido}</li>
      </ul>

      <h2>Por prioridade</h2>
      <ul>
        <li>Alta: {dados.porPrioridade.alta}</li>
        <li>Média: {dados.porPrioridade.media}</li>
        <li>Baixa: {dados.porPrioridade.baixa}</li>
      </ul>

      <h2>Por categoria</h2>
      {dados.porCategoria.length === 0 ? (
        <p>Nenhum chamado ainda.</p>
      ) : (
        <ul>
          {dados.porCategoria.map((c) => (
            <li key={c.categoria}>
              {c.categoria}: {c.total}
            </li>
          ))}
        </ul>
      )}

      <h2>Atendimento</h2>
      <p>Tempo médio de resolução: {horas === null ? 'sem dados' : `${horas} h`}</p>
      <p>
        Avaliações recebidas: {dados.avaliacoes.total}
        {dados.avaliacoes.notaMedia !== null && ` | Nota média: ${dados.avaliacoes.notaMedia}`}
      </p>
    </main>
  );
}