// Fase 4: fluxo de caixa, contas a pagar, DRE do mês, margem por cliente e inadimplência.
// Caixa = dinheiro que entrou e saiu de verdade (data de pagamento). DRE = resultado do mês (competência).
// Entradas de vendas vêm dos orçamentos pagos (data_pagamento); os lançamentos são as outras entradas e as saídas.
// No DRE, material, imposto e taxas das vendas vêm do resumo dos orçamentos; por isso lançamentos das
// categorias 'variavel' e 'imposto' só contam no caixa (senão a mesma despesa entraria duas vezes), exceto o DAS do MEI,
// cujas vendas não têm imposto no resumo (parâmetro regime do dre).

export const CATEGORIAS = {
  fixo: 'Custo fixo (aluguel, contas, sistemas)',
  pessoal: 'Pessoal (pró-labore, salários)',
  variavel: 'Material e fornecedores',
  imposto: 'Impostos (DAS, guias)',
  outro: 'Outros',
};
const NO_DRE = ['fixo', 'pessoal', 'outro'];

const mesLocal = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
const dia = (d) => `${mesLocal(d)}-${String(d.getDate()).padStart(2, '0')}`;
const vendido = (o) => o.status === 'aprovado' || o.status === 'pago';
const soma = (xs, f) => xs.reduce((s, x) => s + f(x), 0);
const diasEntre = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

/**
 * Saldo de hoje: o dinheiro em caixa informado no Perfil (na data em que foi salvo) mais o que entrou e menos o que saiu
 * depois dessa data. Sem isso, o "dinheiro em caixa" digitado uma vez fica velho e os meses de reserva mentem.
 */
export function saldoAtual({ caixaInformado = 0, desde, lancamentos, orcamentos }) {
  const depois = (d) => !!d && (!desde || d.slice(0, 10) > desde.slice(0, 10));
  const entradas =
    soma(orcamentos.filter((o) => o.status === 'pago' && depois(o.data_pagamento ?? o.data_status)), (o) => o.total) +
    soma(lancamentos.filter((l) => l.tipo === 'entrada' && depois(l.data_pagamento)), (l) => l.valor);
  const saidas = soma(lancamentos.filter((l) => l.tipo === 'saida' && depois(l.data_pagamento)), (l) => l.valor);
  return caixaInformado + entradas - saidas;
}

/**
 * Entradas e saídas pagas por mês. Com saldoHoje, o saldo de cada mês é o saldo real no fim do mês;
 * sem ele, é só o acumulado desde o primeiro mês da série.
 * @param {{ lancamentos: any[], orcamentos: any[], hoje?: Date, meses?: number, saldoHoje?: number | null }} p
 */
export function fluxoMensal({ lancamentos, orcamentos, hoje = new Date(), meses = 6, saldoHoje = null }) {
  const serie = [];
  let saldo = 0;
  for (let i = meses - 1; i >= 0; i--) {
    const m = mesLocal(new Date(hoje.getFullYear(), hoje.getMonth() - i, 1));
    const pagosNoMes = (l) => l.data_pagamento?.startsWith(m);
    const entradas =
      soma(orcamentos.filter((o) => o.status === 'pago' && (o.data_pagamento ?? o.data_status)?.startsWith(m)), (o) => o.total) +
      soma(lancamentos.filter((l) => l.tipo === 'entrada' && pagosNoMes(l)), (l) => l.valor);
    const saidas = soma(lancamentos.filter((l) => l.tipo === 'saida' && pagosNoMes(l)), (l) => l.valor);
    saldo += entradas - saidas;
    serie.push({ mes: m, entradas, saidas, resultado: entradas - saidas, saldo });
  }
  // O último mês da série é o atual: o saldo dele é o de hoje, e os anteriores se acertam pela mesma diferença.
  const ajuste = saldoHoje === null ? 0 : saldoHoje - saldo;
  return serie.map((m) => ({ ...m, saldo: m.saldo + ajuste }));
}

/**
 * Contas a pagar e a receber em aberto, e a previsão de caixa dos próximos `dias` dias.
 * @param {{ lancamentos: any[], orcamentos: any[], hoje?: Date, dias?: number, saldoHoje?: number | null, custosMensais?: number }} p
 */
export function contasEmAberto({ lancamentos, orcamentos, hoje = new Date(), dias = 30, saldoHoje = null, custosMensais = 0 }) {
  const hojeIso = dia(hoje);
  const limite = dia(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + dias));
  const aPagar = lancamentos.filter((l) => l.tipo === 'saida' && !l.data_pagamento).sort((a, b) => (a.vencimento ?? '').localeCompare(b.vencimento ?? ''));
  const aReceberLanc = lancamentos.filter((l) => l.tipo === 'entrada' && !l.data_pagamento);
  const aReceberOrc = orcamentos.filter((o) => o.status === 'aprovado');
  const ate = (data) => !data || data <= limite; // sem data prevista: conta como próximo
  const entra = soma(aReceberOrc.filter((o) => ate(o.data_prevista_pagamento)), (o) => o.total) + soma(aReceberLanc.filter((l) => ate(l.vencimento)), (l) => l.valor);
  // Parte do que entra já está atrasada: a previsão conta com ela, mas a tela avisa que não é garantida.
  const entraAtrasado = soma(aReceberOrc.filter((o) => o.data_prevista_pagamento && o.data_prevista_pagamento < hojeIso), (o) => o.total)
    + soma(aReceberLanc.filter((l) => l.vencimento && l.vencimento < hojeIso), (l) => l.valor);
  // Custos do cadastro que ainda não foram lançados também vão sair: sem eles a previsão fica otimista.
  const lancadoNoPeriodo = soma(aPagar.filter((l) => ate(l.vencimento)), (l) => l.valor);
  const sai = Math.max(lancadoNoPeriodo, custosMensais * dias / 30);
  return {
    aPagar,
    totalAPagar: soma(aPagar, (l) => l.valor),
    pagarAtrasadas: aPagar.filter((l) => l.vencimento < hojeIso),
    totalAReceber: soma(aReceberOrc, (o) => o.total) + soma(aReceberLanc, (l) => l.valor),
    // saldoFinal: quanto sobra no banco no fim do período (null sem o saldo de hoje). É ele que diz se o caixa fica no vermelho.
    previsao: { dias, entra, entraAtrasado, sai, resultado: entra - sai, saldoFinal: saldoHoje === null ? null : saldoHoje + entra - sai },
  };
}

/**
 * DRE simples de um mês (AAAA-MM): receita − impostos − taxas − variáveis = margem de contribuição; − despesas = lucro.
 * Sem despesas lançadas no mês, usa os custos do cadastro (custosMensais) e marca despesasEstimadas.
 */
export function dre({ lancamentos, orcamentos, mes, custosMensais = 0, hoje = new Date(), regime = 'ME', reservaPct = 0 }) {
  const vendas = orcamentos.filter((o) => vendido(o) && (o.data_status || o.data || o.created_at || '').startsWith(mes));
  const comResumo = vendas.filter((o) => o.resumo);
  const receita = soma(vendas, (o) => o.total);
  const impostosVendas = soma(comResumo, (o) => o.resumo.impostos || 0);
  // A calculadora soma a reserva às taxas; ela é sobra guardada, não despesa (igual à Home, em analise.js).
  const taxas = soma(comResumo, (o) => (o.resumo.taxas || 0) - Math.min(o.resumo.taxas || 0, o.total * reservaPct / 100));
  const variaveis = soma(comResumo, (o) => o.resumo.custoVariavel || 0);
  // MEI: a venda não tem imposto no resumo; o imposto do mês é o DAS fixo lançado. Senão, o lucro sai inflado.
  // Na ME, o DAS pago no mês é o imposto das vendas do mês anterior, que já está no resumo delas.
  const impostos = regime !== 'MEI' ? impostosVendas
    : soma(lancamentos.filter((l) => l.tipo === 'saida' && l.categoria === 'imposto' && l.vencimento.startsWith(mes)), (l) => l.valor);
  const margemContribuicao = receita - impostos - taxas - variaveis;
  const despesasDoMes = lancamentos.filter((l) => l.tipo === 'saida' && NO_DRE.includes(l.categoria) && l.vencimento.startsWith(mes));
  // Mês em andamento: uma conta lançada não pode apagar as que faltam lançar, então vale o maior entre o lançado e o cadastro.
  // Mês fechado com lançamentos: vale o que foi lançado.
  const lancadas = soma(despesasDoMes, (l) => l.valor);
  const fechado = mes < mesLocal(hoje);
  const despesasEstimadas = despesasDoMes.length === 0 || (!fechado && lancadas < (regime === 'MEI' ? Math.max(custosMensais - impostos, 0) : custosMensais));
  // MEI: o DAS lançado já está em impostos; se ele também está nos custos do cadastro, não conta duas vezes.
  const estimativa = regime === 'MEI' ? Math.max(custosMensais - impostos, 0) : custosMensais;
  const despesas = despesasEstimadas ? Math.max(lancadas, estimativa) : lancadas;
  const outrasReceitas = soma(lancamentos.filter((l) => l.tipo === 'entrada' && l.vencimento.startsWith(mes)), (l) => l.valor);
  const lucro = margemContribuicao - despesas + outrasReceitas;
  return {
    mes, receita, impostos, taxas, variaveis, margemContribuicao, despesas, despesasEstimadas, outrasReceitas, lucro,
    margemLiquida: receita > 0 ? lucro / receita : null,
    semResumo: vendas.length - comResumo.length, // vendas antigas sem os custos: o DRE fica otimista
  };
}

/** Vendido, lucro e margem por cliente (lucro do orçamento, já com o rateio dos custos fixos). */
export function margemPorCliente(orcamentos) {
  const porCliente = new Map();
  for (const o of orcamentos.filter((o) => vendido(o) && o.resumo)) {
    const c = porCliente.get(o.cliente) ?? { cliente: o.cliente, vendas: 0, vendido: 0, lucro: 0, horas: 0 };
    c.vendas += 1;
    c.vendido += o.total;
    c.lucro += o.resumo.lucro;
    c.horas += o.resumo.horas || 0;
    porCliente.set(o.cliente, c);
  }
  return [...porCliente.values()]
    .map((c) => ({ ...c, margem: c.vendido > 0 ? c.lucro / c.vendido : null, lucroPorHora: c.horas > 0 ? c.lucro / c.horas : null }))
    .sort((a, b) => b.lucro - a.lucro);
}

/**
 * Inadimplência medida pelo histórico: quanto do que foi vendido com data prevista está atrasado,
 * e quantos dos pagos pagaram depois do combinado.
 */
export function inadimplencia(orcamentos, { hoje = new Date() } = {}) {
  const hojeIso = dia(hoje);
  const comPrazo = orcamentos.filter((o) => vendido(o) && o.data_prevista_pagamento);
  const emAtraso = comPrazo.filter((o) => o.status === 'aprovado' && o.data_prevista_pagamento < hojeIso);
  // Atraso de poucos dias é comum; não receber há mais de 90 dias é calote provável.
  const limiteCalote = dia(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - 90));
  const calote = emAtraso.filter((o) => o.data_prevista_pagamento < limiteCalote);
  const pagos = comPrazo.filter((o) => o.status === 'pago' && o.data_pagamento);
  const pagosAtrasados = pagos.filter((o) => o.data_pagamento.slice(0, 10) > o.data_prevista_pagamento);
  const vendidoComPrazo = soma(comPrazo, (o) => o.total);
  return {
    valorEmAtraso: soma(emAtraso, (o) => o.total),
    valorCalote: soma(calote, (o) => o.total), // parte do atraso com mais de 90 dias
    taxa: vendidoComPrazo > 0 ? soma(emAtraso, (o) => o.total) / vendidoComPrazo : null, // fração do valor
    pagosComAtraso: pagos.length ? pagosAtrasados.length / pagos.length : null,
    atrasoMedioDias: pagosAtrasados.length
      ? soma(pagosAtrasados, (o) => diasEntre(o.data_prevista_pagamento, o.data_pagamento.slice(0, 10))) / pagosAtrasados.length
      : null,
  };
}
