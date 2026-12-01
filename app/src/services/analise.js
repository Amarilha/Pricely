// Ponto de equilíbrio, funil de vendas, capacidade e alertas (Fases 1 e 3 do PLANO-PRODUTO.md).
// Margem de contribuição (MC) = o que sobra de cada venda depois dos custos variáveis, impostos e taxas,
// e que paga os custos fixos. Ponto de equilíbrio = custos do mês ÷ MC%.
// A mão de obra é paga todo mês (salário do dono ou de funcionário), então entra nos custos do mês, não na MC.
// Venda de verdade = orçamento aprovado ou pago; o mês da venda é o da aprovação (data_status).

export const STATUS = ['rascunho', 'enviado', 'aprovado', 'recusado', 'pago'];
export const MOTIVOS_RECUSA = { preco: 'Preço', prazo: 'Prazo', escopo: 'Escopo', concorrente: 'Fechou com outro', outro: 'Outro' };

const mesLocal = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
const dia = (d) => `${mesLocal(d)}-${String(d.getDate()).padStart(2, '0')}`;
const vendido = (o) => o.status === 'aprovado' || o.status === 'pago';
const statusDe = (o) => o.status ?? 'enviado'; // orçamentos antigos, de antes do status existir
/** Mês em que o orçamento conta: venda → mês da aprovação; resto → data do orçamento. */
export const mesDe = (o) => ((vendido(o) && o.data_status) || o.data || o.created_at || '').slice(0, 7);

/**
 * @param {{
 *   custosFixosMensais: number,
 *   orcamentos: Array<{ total: number, created_at: string, data?: string | null, status?: string, data_status?: string | null,
 *     motivo_recusa?: string | null, data_prevista_pagamento?: string | null, resumo: any }>,
 *   hoje?: Date, maoDeObraPerfil?: number, horasDisponiveisMes?: number, reservaPct?: number
 * }} p
 *   maoDeObraPerfil: pró-labore + salários com encargos do Perfil Financeiro (vale mais que a estimativa pelos orçamentos)
 *   horasDisponiveisMes: horas faturáveis do mês pelo perfil (senão, a do orçamento mais recente)
 *   reservaPct: reserva do perfil; a calculadora a soma às taxas, mas ela é sobra guardada, não custo
 */
export function analisarNegocio({ custosFixosMensais, orcamentos, hoje = new Date(), maoDeObraPerfil = 0, horasDisponiveisMes = 0, reservaPct = 0 }) {
  const lista = orcamentos.map((o) => ({ ...o, status: statusDe(o) }));
  const vendas = lista.filter(vendido);
  const comResumo = (xs) => xs.filter((o) => o.resumo && o.total > 0);
  // Resumo com campo faltando não pode virar NaN na tela.
  // shortcut: supõe que as taxas do orçamento incluem a reserva do perfil (a calculadora aplica assim); guardar a reserva no resumo se isso mudar.
  const reservaDe = (o) => Math.min(o.resumo.taxas || 0, o.total * reservaPct / 100);
  const contribuicaoDe = (o) => o.total - (o.resumo.custoVariavel || 0) - (o.resumo.impostos || 0) - (o.resumo.taxas || 0) + reservaDe(o);

  // MC pelas vendas reais; sem nenhuma venda ainda, estima por todos os orçamentos.
  const baseMc = comResumo(vendas).length ? comResumo(vendas) : comResumo(lista);
  const mcEstimada = !comResumo(vendas).length;
  const receita = baseMc.reduce((s, o) => s + o.total, 0);
  const contribuicao = baseMc.reduce((s, o) => s + contribuicaoDe(o), 0);
  const mc = receita > 0 ? contribuicao / receita : null;

  const recente = comResumo(lista).find((o) => o.resumo.maoDeObraHora > 0 && o.resumo.horasMes > 0);
  const maoDeObraMensal = maoDeObraPerfil > 0 ? maoDeObraPerfil : recente ? recente.resumo.maoDeObraHora * recente.resumo.horasMes : 0;
  const custoMensal = custosFixosMensais + maoDeObraMensal;
  const pontoEquilibrio = mc && mc > 0 ? custoMensal / mc : null;

  // Horas: só orçamentos que têm horas, senão orçamento só de itens infla a contribuição por hora.
  const comHoras = baseMc.filter((o) => o.resumo.horas > 0);
  const horas = comHoras.reduce((s, o) => s + o.resumo.horas, 0);
  const contribuicaoPorHora = horas > 0 ? comHoras.reduce((s, o) => s + contribuicaoDe(o), 0) / horas : null;
  const horasEquilibrio = contribuicaoPorHora && contribuicaoPorHora > 0 ? custoMensal / contribuicaoPorHora : null;

  // Mês atual: orçado (o que foi proposto) × vendido (o que foi aprovado).
  const mes = mesLocal(hoje);
  const doMes = lista.filter((o) => mesDe(o) === mes);
  const orcadoMes = lista.filter((o) => (o.data || o.created_at || '').startsWith(mes)).reduce((s, o) => s + o.total, 0);
  const vendasMes = doMes.filter(vendido);
  const vendidoMes = vendasMes.reduce((s, o) => s + o.total, 0);

  // Funil: só conta o que já teve resposta do cliente.
  const recusados = lista.filter((o) => o.status === 'recusado');
  const decididos = vendas.length + recusados.length;
  const valorRecusado = recusados.reduce((s, o) => s + o.total, 0);
  const valorVendido = vendas.reduce((s, o) => s + o.total, 0);
  const funil = {
    rascunho: lista.filter((o) => o.status === 'rascunho').length,
    enviado: lista.filter((o) => o.status === 'enviado').length,
    aprovado: lista.filter((o) => o.status === 'aprovado').length,
    pago: lista.filter((o) => o.status === 'pago').length,
    recusado: recusados.length,
    conversao: decididos ? vendas.length / decididos : null,
    conversaoValor: valorVendido + valorRecusado > 0 ? valorVendido / (valorVendido + valorRecusado) : null,
    perdaPorPreco: recusados.length ? recusados.filter((o) => o.motivo_recusa === 'preco').length / recusados.length : null,
    motivos: Object.fromEntries(Object.keys(MOTIVOS_RECUSA).map((m) => [m, recusados.filter((o) => o.motivo_recusa === m).length])),
  };

  // Capacidade do mês: horas já vendidas × horas que dá para vender.
  const horasDisponiveis = horasDisponiveisMes > 0 ? horasDisponiveisMes : recente?.resumo.horasMes ?? 0;
  const horasVendidasMes = vendasMes.reduce((s, o) => s + (o.resumo?.horas || 0), 0);
  const capacidade = horasDisponiveis > 0
    ? { horasDisponiveis, horasVendidas: horasVendidasMes, ocupacao: horasVendidasMes / horasDisponiveis, horasLivres: Math.max(horasDisponiveis - horasVendidasMes, 0) }
    : null;

  // A receber: aprovado e ainda não pago; atrasado se a data prevista já passou.
  const hojeIso = dia(hoje);
  const aprovadosNaoPagos = lista.filter((o) => o.status === 'aprovado');
  const atrasados = aprovadosNaoPagos.filter((o) => o.data_prevista_pagamento && o.data_prevista_pagamento < hojeIso);

  return {
    mc, // fração (0,35 = 35%) ou null sem dados
    mcNegativa: mc !== null && mc <= 0, // cada venda dá prejuízo antes de pagar os custos fixos: não há equilíbrio possível
    mcEstimada, // true = ainda sem vendas, MC estimada pelos orçamentos
    maoDeObraMensal,
    custoMensal, // custos fixos + mão de obra do mês
    pontoEquilibrio, // R$/mês ou null
    horasEquilibrio, // horas vendidas/mês ou null
    orcadoMes,
    vendidoMes,
    faltaVenderMes: pontoEquilibrio !== null ? Math.max(pontoEquilibrio - vendidoMes, 0) : null,
    funil,
    capacidade,
    aReceber: aprovadosNaoPagos.reduce((s, o) => s + o.total, 0),
    atrasados,
    comPrejuizo: comResumo(lista).filter((o) => o.resumo.lucro < 0 && o.status !== 'recusado'),
    semResumo: lista.length - comResumo(lista).length, // orçamentos antigos, salvos antes do resumo existir
  };
}

/** Orçado × vendido por mês, dos últimos `meses` meses (gráfico da Home). */
export function serieMensal(orcamentos, { hoje = new Date(), meses = 6 } = {}) {
  const serie = [];
  for (let i = meses - 1; i >= 0; i--) {
    const d = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1);
    const m = mesLocal(d);
    const lista = orcamentos.map((o) => ({ ...o, status: statusDe(o) }));
    serie.push({
      mes: m,
      orcado: lista.filter((o) => (o.data || o.created_at || '').startsWith(m)).reduce((s, o) => s + o.total, 0),
      vendido: lista.filter((o) => vendido(o) && mesDe(o) === m).reduce((s, o) => s + o.total, 0),
    });
  }
  return serie;
}
