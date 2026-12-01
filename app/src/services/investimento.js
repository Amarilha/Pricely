// Divisão do caixa: cada dinheiro que entra é separado em potes (dono, operação, reserva, lucro/dívidas).
// Base da evidência (resumo em docs/investimento-evidencias.md):
// - Regras simples e fixas funcionam melhor que contabilidade completa para microempresas (Drexler, Fischer & Schoar, 2014,
//   AEJ: Applied 6(2)); separar o dinheiro em potes com rótulo aumenta a poupança (Soman & Cheema, 2011, JMR 48).
// - A pequena empresa mediana guarda 27 dias de despesas em caixa e metade tem menos de 15 (JPMorgan Chase Institute, 2016/2019):
//   1 mês de reserva já é uma meta forte; o alvo é 3 meses.
// - Dívida de cartão/cheque especial custa muito mais do que qualquer aplicação rende: quitar antes de investir, mas sem zerar
//   o caixa (manter liquidez é racional mesmo com dívida: Telyukova, 2013, REStud 80(3)).
// - Os percentuais vêm do "Profit First" adaptado pelo consultor: método prático, SEM validação científica. São ponto de partida.

export const RESERVA_MINIMA_MESES = 1;
export const RESERVA_ALVO_MESES = 3;
export const RESERVA_FOLGADA_MESES = 6;
// Acima disso a dívida rende juros maiores que qualquer aplicação de baixo risco (a Selic fica perto de 1% ao mês).
export const JUROS_DIVIDA_CARA_MES = 2;

// Percentuais sobre a receita real (o que sobra depois de imposto, taxas e material). Somam 100.
const BASE = {
  MEI: { dono: 50, operacao: 30, reserva: 10, lucro: 10 },
  ME: { dono: 40, operacao: 40, reserva: 10, lucro: 10 },
};

export const POTES = {
  dono: { nome: 'Seu salário', guardar: 'Transfira para a sua conta pessoal: é o seu pró-labore.' },
  operacao: { nome: 'Operação', guardar: 'Fica na conta da empresa para pagar aluguel, sistemas, contador e salários.' },
  reserva: {
    nome: 'Reserva',
    guardar: 'Aplicação de liquidez diária coberta pelo FGC (até R$ 250 mil por instituição) ou título público pós-fixado. Precisa poder sacar no mesmo dia.',
  },
  dividas: { nome: 'Quitar dívidas', guardar: 'Pague primeiro a dívida de juros mais altos (cartão e cheque especial), depois as outras.' },
  lucro: {
    nome: 'Lucro e investimento',
    guardar: 'Para um gasto com data (equipamento, 13º): aplicação com vencimento perto da data. Sobra de longo prazo: retire como lucro e invista como pessoa física.',
  },
};

/**
 * @param {{ valor: number, pctImpostos?: number, pctMaterial?: number, regime?: 'MEI' | 'ME', saldo?: number | null,
 *   custoMensal?: number, dividas?: number, jurosDividaMes?: number, mc?: number | null, proLabore?: number, entrouNoMes?: number | null }} p
 *   valor: quanto entrou; pctImpostos/pctMaterial: fração do valor que é imposto (0 no MEI) e taxas + material
 *   saldo: dinheiro no banco hoje (null = desconhecido); custoMensal: custos fixos + salários do mês
 *   proLabore: retirada do dono pelo perfil (reparte dono × operação pelo custo real); entrouNoMes: total do mês, para avisar se não cobre os custos
 */
export function dividirCaixa({ valor, pctImpostos = 0, pctMaterial = 0, regime = 'ME', saldo = null, custoMensal = 0, dividas = 0, jurosDividaMes = 0, mc = null, proLabore = 0, entrouNoMes = null }) {
  const entrou = Math.max(Number(valor) || 0, 0);
  const impostos = entrou * Math.min(Math.max(pctImpostos, 0), 1);
  const material = entrou * Math.min(Math.max(pctMaterial, 0), 1);
  const receitaReal = Math.max(entrou - impostos - material, 0);

  const mesesReserva = saldo !== null && custoMensal > 0 ? Math.max(saldo, 0) / custoMensal : null;
  const pct = { ...(BASE[regime] ?? BASE.ME), dividas: 0 };
  // Com o perfil, dono × operação seguem o custo real: com funcionários, a operação precisa de mais que 40%.
  if (proLabore > 0 && custoMensal > 0) {
    const donoOperacao = pct.dono + pct.operacao;
    pct.dono = donoOperacao * Math.min(proLabore / custoMensal, 1);
    pct.operacao = donoOperacao - pct.dono;
  }

  // Reserva: abaixo de 1 mês, todo o lucro vira reserva; até 3 meses, quase todo; com 6 meses ou mais, a reserva libera lucro.
  if (mesesReserva !== null && mesesReserva < RESERVA_MINIMA_MESES) Object.assign(pct, { reserva: pct.reserva + pct.lucro, lucro: 0 });
  else if (mesesReserva !== null && mesesReserva < RESERVA_ALVO_MESES) Object.assign(pct, { reserva: pct.reserva + 5, lucro: pct.lucro - 5 });
  else if (mesesReserva !== null && mesesReserva >= RESERVA_FOLGADA_MESES) Object.assign(pct, { reserva: 5, lucro: pct.lucro + pct.reserva - 5 });

  // Dívida cara: o lucro vai todo para ela. Com 1 mês de reserva garantido, a reserva também (mantendo 5%);
  // sem esse mês, a reserva divide com a dívida.
  const dividaCara = dividas > 0 && jurosDividaMes >= JUROS_DIVIDA_CARA_MES;
  if (dividaCara) {
    const daReserva = mesesReserva !== null && mesesReserva >= RESERVA_MINIMA_MESES ? pct.reserva - 5 : pct.reserva / 2;
    pct.dividas = pct.lucro + daReserva;
    pct.reserva -= daReserva;
    pct.lucro = 0;
  }

  const valores = Object.fromEntries(Object.entries(pct).map(([k, v]) => [k, (receitaReal * v) / 100]));
  // Não separa mais do que a dívida: o que passar volta para a reserva.
  if (valores.dividas > dividas) {
    valores.reserva += valores.dividas - dividas;
    valores.dividas = dividas;
  }

  const potes = ['dono', 'operacao', 'reserva', 'dividas', 'lucro']
    .filter((k) => pct[k] > 0)
    .map((k) => ({ chave: k, ...POTES[k], pct: receitaReal > 0 ? (valores[k] / receitaReal) * 100 : pct[k], valor: valores[k] }));

  const avisos = [];
  if (mc !== null && mc < 0.3)
    avisos.push('Sobra menos de 30% de cada venda depois de material, imposto e taxas: o problema é o preço, não a divisão. Reveja os preços na Calculadora.');
  if (entrouNoMes !== null && custoMensal > 0 && entrouNoMes * (1 - pctImpostos - pctMaterial) < custoMensal)
    avisos.push('O que entrou no mês não paga os custos do mês: a divisão não resolve isso. Venda mais ou reduza custos, e use a reserva só para cobrir a diferença.');
  if (dividas > 0 && !dividaCara && jurosDividaMes === 0)
    avisos.push('Informe os juros das dívidas no Perfil Financeiro para saber se vale quitar antes de guardar.');

  return {
    entrou, impostos, material, receitaReal, potes, mesesReserva, dividaCara,
    reserva: custoMensal > 0
      ? { minima: custoMensal * RESERVA_MINIMA_MESES, alvo: custoMensal * RESERVA_ALVO_MESES, falta: saldo === null ? null : Math.max(custoMensal * RESERVA_ALVO_MESES - Math.max(saldo, 0), 0) }
      : null,
    // Ordem do que fazer com a sobra; feito = já cumprido.
    passos: [
      { texto: `Reserva mínima de ${RESERVA_MINIMA_MESES} mês de custos`, feito: mesesReserva !== null && mesesReserva >= RESERVA_MINIMA_MESES },
      { texto: 'Quitar dívidas de juros altos (cartão, cheque especial)', feito: !dividaCara },
      { texto: `Reserva de ${RESERVA_ALVO_MESES} meses de custos`, feito: mesesReserva !== null && mesesReserva >= RESERVA_ALVO_MESES },
      { texto: 'Investir a sobra e retirar lucro', feito: false },
    ],
    avisos,
  };
}
