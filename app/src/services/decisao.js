// Fase 5: decidir o futuro. Simulador "E se...?" (P2.3), semáforo de saúde (P3.1), sazonalidade (P3.2)
// e diagnóstico do mês (P3.3), conforme o PLANO-PRODUTO.md. Tudo usa o que as Fases 2 a 4 já calculam.
import { serieMensal } from './analise.js';
import { ENCARGOS_CLT } from './perfil.js';
import { FATOR_R_MINIMO } from './simples.js';

const mesLocal = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
const vendido = (o) => o.status === 'aprovado' || o.status === 'pago';

/**
 * Aumentar o preço em X%: quanto das vendas dá para perder e ainda ganhar o mesmo = X' ÷ (MC + X').
 * X' = X × (1 − t): imposto e taxas (t, fração da venda) também sobem com o preço e comem parte do aumento.
 */
export function simularPreco({ mc, aumentoPct, tributosPct = 0 }) {
  const x = (aumentoPct / 100) * (1 - tributosPct / 100);
  if (!(mc > 0) || x <= -mc) return null;
  return { quedaMaxima: x / (mc + x) }; // negativa quando é desconto: precisa vender mais
}

/**
 * Contratar alguém: custo do mês com encargos, quanto vender a mais para pagar, e o Fator R depois.
 * contribuicaoHora: o que sobra de cada hora vendida (preço − variáveis − impostos e taxas).
 */
export function simularContratacao({ salario, mc, contribuicaoHora = 0, folha12 = 0, rbt12 = 0, encargosPct = ENCARGOS_CLT }) {
  const custoMensal = salario * (1 + encargosPct / 100);
  const fatorRDepois = rbt12 > 0 ? (folha12 + salario * 12) / rbt12 : null;
  return {
    custoMensal,
    vendaExtra: mc > 0 ? custoMensal / mc : null,
    horasExtra: contribuicaoHora > 0 ? custoMensal / contribuicaoHora : null,
    fatorRDepois,
    passaParaAnexoIII: fatorRDepois !== null && folha12 / rbt12 < FATOR_R_MINIMO && fatorRDepois >= FATOR_R_MINIMO,
  };
}

/** Novo custo fixo: o custo da hora e o ponto de equilíbrio antes e depois. */
export function simularCustoFixo({ valor, custoMensal, horasFaturaveisMes, mc }) {
  const hora = (c) => (horasFaturaveisMes > 0 ? c / horasFaturaveisMes : null);
  const equilibrio = (c) => (mc > 0 ? c / mc : null);
  return {
    custoHoraAntes: hora(custoMensal),
    custoHoraDepois: hora(custoMensal + valor),
    equilibrioAntes: equilibrio(custoMensal),
    equilibrioDepois: equilibrio(custoMensal + valor),
  };
}

/** Receita do maior cliente ÷ receita total nas vendas dos últimos 12 meses. */
export function concentracao(orcamentos, { hoje = new Date() } = {}) {
  const desde = mesLocal(new Date(hoje.getFullYear(), hoje.getMonth() - 11, 1));
  const porCliente = new Map();
  for (const o of orcamentos.filter((o) => vendido(o) && (o.data_status || o.data || o.created_at || '').slice(0, 7) >= desde)) {
    porCliente.set(o.cliente, (porCliente.get(o.cliente) ?? 0) + o.total);
  }
  const total = [...porCliente.values()].reduce((s, v) => s + v, 0);
  if (!total) return null;
  const [cliente, valor] = [...porCliente].sort((a, b) => b[1] - a[1])[0];
  return { cliente, fracao: valor / total };
}

// Faixas do P3.1 (referências gerais para serviços). 'maior' = quanto maior, melhor.
const FAIXAS = {
  margemLiquida: { nome: 'Margem líquida', verde: 0.15, vermelho: 0.05, sentido: 'maior', formato: 'pct' },
  mesesReserva: { nome: 'Meses de reserva', verde: 3, vermelho: 1, sentido: 'maior', formato: 'meses' },
  conversao: { nome: 'Conversão', verde: 0.3, vermelho: 0.15, sentido: 'maior', formato: 'pct' },
  concentracao: { nome: 'Maior cliente', verde: 0.25, vermelho: 0.4, sentido: 'menor', formato: 'pct' },
  inadimplencia: { nome: 'Inadimplência', verde: 0.03, vermelho: 0.1, sentido: 'menor', formato: 'pct' },
};

function cor(chave, valor) {
  if (chave === 'ocupacao') return valor >= 0.6 && valor <= 0.85 ? 'verde' : valor < 0.4 || valor > 0.95 ? 'vermelho' : 'amarelo';
  const f = FAIXAS[chave];
  if (f.sentido === 'maior') return valor >= f.verde ? 'verde' : valor < f.vermelho ? 'vermelho' : 'amarelo';
  return valor <= f.verde ? 'verde' : valor > f.vermelho ? 'vermelho' : 'amarelo';
}

/** Semáforo de saúde: cada indicador com valor, cor e o que fazer quando não está verde. Indicador sem dado fica de fora. */
export function semaforo(valores) {
  const nomes = { ...Object.fromEntries(Object.entries(FAIXAS).map(([k, f]) => [k, f.nome])), ocupacao: 'Ocupação' };
  const acao = {
    margemLiquida: 'Reveja o preço ou corte custos fixos: está sobrando pouco de cada venda.',
    mesesReserva: 'Guarde parte do lucro até ter 3 meses de custos no caixa.',
    ocupacao: valores.ocupacao > 0.85 ? 'Agenda cheia: suba o preço ou contrate.' : 'Agenda vazia: venda mais horas antes de cortar preço.',
    conversao: 'Poucos orçamentos viram venda: veja os motivos de recusa em Relatórios.',
    concentracao: 'Muita receita num cliente só: se ele sair, o caixa sente. Busque outros clientes.',
    inadimplencia: 'Peça entrada ou cobre antes: muito dinheiro vendido não entrou.',
  };
  return Object.keys(nomes)
    .filter((k) => valores[k] !== null && valores[k] !== undefined && Number.isFinite(valores[k]))
    .map((k) => {
      const c = cor(k, valores[k]);
      return { chave: k, nome: nomes[k], valor: valores[k], formato: k === 'mesesReserva' ? 'meses' : 'pct', cor: c, acao: c === 'verde' ? null : acao[k] };
    });
}

/**
 * Sazonalidade: vendido mês a mês nos últimos 12 meses, a média, os meses abaixo do equilíbrio
 * e a reserva sazonal = Σ (equilíbrio − vendido) nesses meses (quanto guardar nos meses bons).
 * Meses antes da primeira venda ficam de fora (empresa nova não tem "mês fraco" ainda).
 * O mês corrente aparece na série, mas fica fora da média e dos fracos: ainda está pela metade.
 */
export function sazonalidade(orcamentos, { hoje = new Date(), pontoEquilibrio = null } = {}) {
  const serie = serieMensal(orcamentos, { hoje, meses: 12 });
  const inicio = serie.findIndex((m) => m.vendido > 0);
  const meses = inicio < 0 ? [] : serie.slice(inicio);
  const fechados = meses.slice(0, -1);
  const media = fechados.length ? fechados.reduce((s, m) => s + m.vendido, 0) / fechados.length : 0;
  const fracos = pontoEquilibrio ? fechados.filter((m) => m.vendido < pontoEquilibrio) : [];
  return {
    serie: meses.map(({ mes, vendido }) => ({ mes, vendido })),
    media,
    fracos: fracos.map((m) => m.mes),
    reservaSazonal: fracos.reduce((s, m) => s + (pontoEquilibrio - m.vendido), 0),
    poucoHistorico: fechados.length < 12,
  };
}

/** Diagnóstico do mês fechado: uma frase de resultado, os alertas (indicadores vermelhos) e uma ação. */
export function diagnostico({ dreMes, pontoEquilibrio, indicadores, totalIndicadores = 6 }) {
  const vermelhos = indicadores.filter((i) => i.cor === 'vermelho');
  const amarelos = indicadores.filter((i) => i.cor === 'amarelo');
  return {
    vendido: dreMes.receita,
    pctEquilibrio: pontoEquilibrio ? dreMes.receita / pontoEquilibrio : null,
    lucro: dreMes.lucro,
    margemLiquida: dreMes.margemLiquida,
    alertas: vermelhos.map((i) => i.nome),
    semDados: totalIndicadores - indicadores.length, // indicador sem dado não aparece: não é sinal de saúde
    acao: (vermelhos[0] ?? amarelos[0])?.acao ??
      (indicadores.length < totalIndicadores
        ? 'Os indicadores que dá para medir estão no verde, mas faltam dados para os outros: complete o Perfil Financeiro e marque os orçamentos em Projetos.'
        : 'Tudo no verde: mantenha o ritmo e guarde parte do lucro.'),
  };
}
