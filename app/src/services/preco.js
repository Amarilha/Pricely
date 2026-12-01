// Formação de preço do orçamento.
// O imposto do Simples (e as taxas sobre a venda) incidem sobre o VALOR COBRADO, então entram no divisor:
//   preço = (custo + acréscimos) / (1 − margem − imposto − taxas)
// margem = % de lucro sobre o preço de venda.
export const MARGEM_MAXIMA = 95;

const pct = (v) => Math.max(Number(v) || 0, 0) / 100;

/**
 * @param {{ custo: number, margem?: number, impostoPct?: number, taxasPct?: number, desconto?: number, acrescimos?: number }} p
 *   impostoPct: alíquota efetiva sobre a venda (0 no MEI: o DAS é custo fixo mensal)
 *   taxasPct: cartão, comissão e outras taxas cobradas sobre o valor da venda
 */
export function calcularPreco({ custo, margem = 0, impostoPct = 0, taxasPct = 0, desconto = 0, acrescimos = 0 }) {
  const custoTotal = (Number(custo) || 0) + (Number(acrescimos) || 0);
  const sobreVenda = pct(impostoPct) + pct(taxasPct);
  // Margem + imposto + taxas não podem passar de 95% do preço (senão o divisor zera ou fica negativo).
  const m = Math.min(pct(margem), Math.max(MARGEM_MAXIMA / 100 - sobreVenda, 0));
  const divisor = Math.max(1 - m - sobreVenda, 1 - MARGEM_MAXIMA / 100);

  const precoCheio = custoTotal / divisor;
  const total = Math.max(precoCheio - (desconto || 0), 0);
  const impostos = total * pct(impostoPct);
  const taxas = total * pct(taxasPct);
  const lucro = total - custoTotal - impostos - taxas;

  // Abaixo deste valor o orçamento dá prejuízo (cobre só custo, imposto e taxas).
  const precoMinimo = custoTotal / Math.max(1 - sobreVenda, 1 - MARGEM_MAXIMA / 100);

  return {
    total,
    precoSemImposto: total - impostos, // o que sobra depois do imposto (custo + taxas + lucro)
    impostos,
    taxas,
    lucro,
    margemReal: total > 0 ? lucro / total * 100 : 0,
    precoMinimo,
    prejuizo: lucro < 0,
  };
}
