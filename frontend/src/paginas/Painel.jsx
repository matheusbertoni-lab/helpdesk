import { useEffect, useState } from 'react';
import { api } from '../api';

function Cartao({ titulo, valor, destaque }) {
  return (
    <div className={`cartao-numero${destaque ? ' destaque' : ''}`}>
      <span className="valor">{valor}</span>
      <span className="rotulo">{titulo}</span>
    </div>
  );
}

function Barras({ itens }) {
  const maior = Math.max(1, ...itens.map((i) => i.total));
  return (
    <div className="barras">
      {itens.map((i) => (
        <div key={i.nome} className="barra-linha">
          <span>{i.nome}</span>
          <div className="barra-trilho">
            <div className="barra-preenchimento" style={{ width: `${(i.total / maior) * 100}%` }} />
          </div>
          <span className="barra-valor">{i.total}</span>
        </div>
      ))}
    </div>
  );
}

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

  return (
    <main>
      <h1>Painel</h1>

      <div className="grade-numeros">
        <Cartao titulo="Total de chamados" valor={dados.total} />
        <Cartao titulo="Abertos" valor={dados.porStatus.aberto} />
        <Cartao titulo="Em atendimento" valor={dados.porStatus.em_atendimento} />
        <Cartao titulo="Resolvidos" valor={dados.porStatus.resolvido} />
        <Cartao titulo="Atrasados" valor={dados.atrasados} destaque={dados.atrasados > 0} />
        <Cartao titulo="Tempo médio (horas)" valor={dados.tempoMedioResolucaoHoras ?? '—'} />
        <Cartao titulo="Nota média" valor={dados.avaliacoes.notaMedia ?? '—'} />
        <Cartao titulo="Avaliações" valor={dados.avaliacoes.total} />
      </div>

      <h2>Por prioridade</h2>
      <Barras
        itens={[
          { nome: 'Alta', total: dados.porPrioridade.alta },
          { nome: 'Média', total: dados.porPrioridade.media },
          { nome: 'Baixa', total: dados.porPrioridade.baixa },
        ]}
      />

      <h2>Por categoria</h2>
      {dados.porCategoria.length === 0 ? (
        <p>Nenhum chamado ainda.</p>
      ) : (
        <Barras itens={dados.porCategoria.map((c) => ({ nome: c.categoria, total: c.total }))} />
      )}
    </main>
  );
}