// Perfil financeiro da empresa (Fase 2 do PLANO-PRODUTO.md; dados e validações em DADOS-COLETA.md).
import { aliquotaSimples, LIMITE_MEI, LIMITE_SIMPLES, FATOR_R_MINIMO } from './simples.js';

export const ENCARGOS_CLT = 29; // % sobre salários (13º, férias + 1/3, FGTS) nos Anexos I, II, III e V
export const CPP_ANEXO_IV = 20; // no Anexo IV o INSS patronal (20% da folha e do pró-labore) é pago fora do DAS
/** Encargos da empresa sobre salários, em %, conforme o anexo. */
export const encargosDe = (anexo) => ENCARGOS_CLT + (anexo === 'IV' ? CPP_ANEXO_IV : 0);

// Tipo de serviço → anexo do Simples. 'R' = sujeito ao Fator R (III ou V conforme a folha).
// shortcut: mapeamento por tipo, não por CNAE; o contador confirma. Usar o CNAE (A20) quando ele for coletado.
export const TIPOS_SERVICO = {
  design: { nome: 'Design, publicidade e marketing', anexo: 'R' },
  ti: { nome: 'TI, software e programação', anexo: 'R' },
  consultoria: { nome: 'Consultoria, contabilidade e gestão', anexo: 'R' },
  engenharia: { nome: 'Engenharia e arquitetura', anexo: 'R' },
  obra: { nome: 'Obra, reforma e construção', anexo: 'IV' },
  beleza: { nome: 'Beleza e estética', anexo: 'III' },
  manutencao: { nome: 'Manutenção e instalação', anexo: 'III' },
  comercio: { nome: 'Comércio (revenda)', anexo: 'I' },
  industria: { nome: 'Fabricação (indústria)', anexo: 'II' },
  outro: { nome: 'Outro serviço', anexo: 'R' }, // na dúvida, Fator R: sem folha cai no V (lado seguro)
};

// Valores padrão quando o usuário não souber (DADOS-COLETA.md, seção 4).
export const PADRAO = {
  regime: 'ME',
  tipoServico: 'outro',
  rbt12: 0,
  custoFixoMensal: 0,
  proLabore: 0,
  salarios: 0,
  diasSemana: 5,
  horasDia: 8,
  pessoas: 1, // quem faz o serviço cobrado (sócios + funcionários): multiplica as horas
  precoHoraAtual: 0,
  pctFaturavel: 70,
  taxasPct: 0,
  comissaoPct: 0,
  inadimplenciaPct: 2,
  reservaPct: 5,
  margemPct: 20,
  caixa: 0,
  dividas: 0, // saldo devedor total (cartão, cheque especial, empréstimos)
  jurosDividaMes: 0, // % ao mês, média das dívidas
  caixaEm: null, // AAAA-MM-DD em que o dinheiro em caixa foi informado (o servidor preenche)
};

const num = (v, min, max) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(Math.max(n, min), max) : null;
};

/** Limpa o que veio do formulário/API: só campos conhecidos, números dentro de limites físicos. */
export function normalizarPerfil(entrada) {
  entrada ??= {};
  const p = { ...PADRAO };
  if (entrada.regime === 'MEI' || entrada.regime === 'ME') p.regime = entrada.regime;
  if (TIPOS_SERVICO[entrada.tipoServico]) p.tipoServico = entrada.tipoServico;
  if (/^\d{4}-\d{2}-\d{2}$/.test(entrada.caixaEm ?? '')) p.caixaEm = entrada.caixaEm;
  const limites = {
    rbt12: [0, 1e9], custoFixoMensal: [0, 1e8], proLabore: [0, 1e8], salarios: [0, 1e8],
    diasSemana: [1, 7], horasDia: [1, 24], pessoas: [1, 500], precoHoraAtual: [0, 1e6], pctFaturavel: [10, 100],
    taxasPct: [0, 50], comissaoPct: [0, 50], inadimplenciaPct: [0, 50], reservaPct: [0, 50],
    margemPct: [0, 90], caixa: [-1e9, 1e9], dividas: [0, 1e9], jurosDividaMes: [0, 30],
  };
  for (const [campo, [min, max]] of Object.entries(limites)) {
    if (entrada[campo] !== undefined && entrada[campo] !== '') {
      const v = num(entrada[campo], min, max);
      if (v !== null) p[campo] = v;
    }
  }
  return p;
}

/** Contas do perfil. custoFixoMensal pode vir da lista de custos da empresa (fonte única) em vez do total digitado. */
export function calcularPerfil(perfil, { custosFixosLista = null } = {}) {
  const p = normalizarPerfil(perfil);
  const custoFixo = custosFixosLista ?? p.custoFixoMensal;
  const folhaMensal = p.proLabore + p.salarios;
  const folha12 = folhaMensal * 12;
  const anexo = TIPOS_SERVICO[p.tipoServico].anexo;
  const simples = p.regime === 'MEI' ? null : aliquotaSimples({ anexo, rbt12: p.rbt12, folha12 });
  const aliquota = simples ? simples.aliquota : 0;

  // Horas que viram cobrança no mês: dias/semana × 52 semanas ÷ 12 × horas/dia × pessoas × % faturável.
  const horasFaturaveisMes = (p.diasSemana * 52 / 12) * p.horasDia * p.pessoas * p.pctFaturavel / 100;
  // Custo do mês para manter a empresa e pagar as pessoas (salário CLT com encargos).
  const cpp = p.regime === 'ME' && anexo === 'IV' ? (CPP_ANEXO_IV / 100) * p.proLabore : 0;
  const custoMensal = custoFixo + p.proLabore + cpp + p.salarios * (1 + encargosDe(p.regime === 'ME' ? anexo : null) / 100);
  const custoHora = horasFaturaveisMes > 0 ? custoMensal / horasFaturaveisMes : 0;

  // Deduções sobre a venda (D): imposto + taxas + comissão + calote + reserva.
  const deducoes = (aliquota + p.taxasPct + p.comissaoPct + p.inadimplenciaPct + p.reservaPct) / 100;
  const divisorIdeal = Math.max(1 - deducoes - p.margemPct / 100, 0.05);
  const divisorMinimo = Math.max(1 - deducoes, 0.05);
  const precoHoraMinimo = custoHora / divisorMinimo;
  const precoHoraIdeal = custoHora / divisorIdeal;

  // Sem custos variáveis no perfil: a margem de contribuição estimada é o que sobra depois das deduções.
  // A reserva fica de fora: ela é uma sobra que se guarda, não um custo (com ela o equilíbrio ficava acima do real).
  const pontoEquilibrio = custoMensal / Math.max(1 - deducoes + p.reservaPct / 100, 0.05);

  const diferencaPreco = p.precoHoraAtual > 0 && precoHoraIdeal > 0 ? (p.precoHoraAtual / precoHoraIdeal - 1) * 100 : null;

  // Fator R: quanto de folha a mais por mês leva do Anexo V para o III, e quanto isso economiza de imposto no ano.
  let fatorR = null;
  if (p.regime === 'ME' && anexo === 'R' && p.rbt12 > 0) {
    const atual = folha12 / p.rbt12;
    const faltaPorMes = Math.max((FATOR_R_MINIMO * p.rbt12 - folha12) / 12, 0);
    const noV = aliquotaSimples({ anexo: 'V', rbt12: p.rbt12 }).aliquota;
    const noIII = aliquotaSimples({ anexo: 'III', rbt12: p.rbt12 }).aliquota;
    fatorR = {
      atual,
      anexoAplicado: simples.anexoAplicado,
      faltaPorMes,
      economiaAno: faltaPorMes > 0 ? p.rbt12 * (noV - noIII) / 100 : 0,
      // Se a folha subir pelo pró-labore, o sócio paga 11% de INSS sobre o aumento (o IRPF depende de cada um e fica de fora).
      economiaLiquidaAno: faltaPorMes > 0 ? p.rbt12 * (noV - noIII) / 100 - faltaPorMes * 12 * 0.11 : 0,
    };
  }

  return {
    perfil: p,
    custoFixo,
    folhaMensal,
    anexo,
    simples,
    aliquota,
    horasFaturaveisMes,
    custoMensal,
    custoHora,
    deducoes,
    precoHoraMinimo,
    precoHoraIdeal,
    pontoEquilibrio,
    diferencaPreco,
    fatorR,
    limiteMei: p.regime === 'MEI' ? { usado: p.rbt12 / LIMITE_MEI, limite: LIMITE_MEI } : null,
  };
}

/** Avisos que pedem confirmação, sem bloquear (DADOS-COLETA.md, seção 4). */
export function validarPerfil(perfil, { custosFixosLista = null } = {}) {
  const p = normalizarPerfil(perfil);
  const custoFixo = custosFixosLista ?? p.custoFixoMensal;
  const avisos = [];
  const add = (campo, texto) => avisos.push({ campo, texto });

  if (p.rbt12 > 0 && custoFixo > 0 && p.rbt12 < custoFixo * 3)
    add('rbt12', 'Esse faturamento é do ano todo? Parece o faturamento de um mês.');
  if (p.rbt12 > 0 && custoFixo > (p.rbt12 / 12) * 1.5)
    add('custoFixoMensal', 'Seus custos fixos são maiores do que você fatura por mês. Confira se não entraram gastos pessoais ou itens repetidos.');
  if (p.regime === 'MEI' && p.rbt12 > LIMITE_MEI)
    add('rbt12', 'Acima do limite do MEI. Até 20% a mais você paga a diferença; acima disso o desenquadramento é retroativo. Fale com o contador.');
  if (p.regime === 'MEI' && p.rbt12 > LIMITE_MEI * 0.8 && p.rbt12 <= LIMITE_MEI)
    add('rbt12', 'Você já usou mais de 80% do limite do MEI. Planeje a mudança para ME com o contador.');
  if (p.rbt12 > 0 && p.salarios * 12 + p.proLabore * 12 > p.rbt12)
    add('salarios', 'A folha do ano é maior que o faturamento. Confira se os campos não foram trocados.');
  if (p.horasDia > 12 || p.diasSemana === 7)
    add('horasDia', 'Trabalhar assim todo mês é sustentável? Use a rotina normal, não a de pico.');
  if (p.pctFaturavel > 90 || p.pctFaturavel < 30)
    add('pctFaturavel', 'O normal é de 60% a 75% das horas virarem cobrança. Tem certeza?');
  if (p.margemPct > 60 || (p.margemPct < 5 && p.margemPct > 0))
    add('margemPct', 'Margem fora do comum para serviços. Margem é o lucro sobre o preço de venda (não é markup).');
  if (p.taxasPct > 15)
    add('taxasPct', 'Taxa alta. Confira se não é o total de todas as parcelas.');
  if (p.regime === 'ME' && p.rbt12 > LIMITE_SIMPLES)
    add('rbt12', 'Acima de R$ 4,8 milhões por ano a empresa sai do Simples Nacional: o imposto calculado aqui não vale. Fale com o contador.');
  if (p.margemPct + p.taxasPct + p.comissaoPct + p.inadimplenciaPct + p.reservaPct >= 90)
    add('margemPct', 'Margem, taxas, calote e reserva somam 90% ou mais do preço: o preço sai muitas vezes maior que o custo. Reveja esses percentuais.');
  if (p.dividas > 0 && p.jurosDividaMes === 0)
    add('jurosDividaMes', 'Informe os juros das dívidas: é por eles que sabemos se vale quitar antes de guardar dinheiro.');
  if (p.regime === 'ME' && p.proLabore === 0)
    add('proLabore', 'Sem pró-labore, o preço não paga o seu trabalho. Informe quanto você precisa tirar por mês.');
  return avisos;
}
