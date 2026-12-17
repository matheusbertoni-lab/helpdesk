const ROTULO_STATUS = {
  aberto: 'Aberto',
  em_atendimento: 'Em atendimento',
  resolvido: 'Resolvido',
};
const ROTULO_PRIORIDADE = { alta: 'Alta', media: 'Média', baixa: 'Baixa' };

export function EtiquetaStatus({ status }) {
  return <span className={`etiqueta status-${status}`}>{ROTULO_STATUS[status]}</span>;
}

export function EtiquetaPrioridade({ prioridade }) {
  return (
    <span className={`etiqueta prioridade-${prioridade}`}>{ROTULO_PRIORIDADE[prioridade]}</span>
  );
}