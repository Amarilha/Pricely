// Alíquota efetiva do Simples Nacional (LC 123/2006, tabelas da LC 155/2016).
// efetiva = (RBT12 × alíquota nominal − parcela a deduzir) / RBT12
// shortcut: tabelas fixas no código; revisar se a lei mudar os anexos ou o teto de R$ 4,8 milhões.

// [teto da faixa (RBT12), alíquota nominal %, parcela a deduzir R$]
const ANEXOS = {
  I: [[180000, 4, 0], [360000, 7.3, 5940], [720000, 9.5, 13860], [1800000, 10.7, 22500], [3600000, 14.3, 87300], [4800000, 19, 378000]],
  II: [[180000, 4.5, 0], [360000, 7.8, 5940], [720000, 10, 13860], [1800000, 11.2, 22500], [3600000, 14.7, 85500], [4800000, 30, 720000]],
  III: [[180000, 6, 0], [360000, 11.2, 9360], [720000, 13.5, 17640], [1800000, 16, 35640], [3600000, 21, 125640], [4800000, 33, 648000]],
  IV: [[180000, 4.5, 0], [360000, 9, 8100], [720000, 10.2, 12420], [1800000, 14, 39780], [3600000, 22, 183780], [4800000, 33, 828000]],
  V: [[180000, 15.5, 0], [360000, 18, 4500], [720000, 19.5, 9900], [1800000, 20.5, 17100], [3600000, 23, 62100], [4800000, 30.5, 540000]],
};

export const LIMITE_MEI = 81000;
export const LIMITE_SIMPLES = 4800000;
export const FATOR_R_MINIMO = 0.28;

/**
 * @param {{ anexo?: string, rbt12?: number, folha12?: number }} p
 *   anexo: I a V, ou 'R' para atividade sujeita ao Fator R (LC 123, art. 18, §5º-J e §5º-M)
 *   rbt12: faturamento dos últimos 12 meses; folha12: folha + pró-labore dos últimos 12 meses
 * @returns {{ aliquota: number, anexoAplicado: string, fatorR: number | null, faixa: number }} aliquota em %
 */
export function aliquotaSimples({ anexo = 'III', rbt12 = 0, folha12 = 0 } = {}) {
  const fatorR = rbt12 > 0 ? folha12 / rbt12 : null;
  // Atividade sujeita ao Fator R: folha ≥ 28% do faturamento → Anexo III; abaixo (ou sem folha informada) → Anexo V.
  const anexoAplicado = anexo === 'R' ? (fatorR !== null && fatorR >= FATOR_R_MINIMO ? 'III' : 'V') : anexo;
  const tabela = ANEXOS[anexoAplicado] ?? ANEXOS.III;

  // Sem faturamento ainda (empresa nova), vale a alíquota da 1ª faixa.
  if (!(rbt12 > 0)) return { aliquota: tabela[0][1], anexoAplicado, fatorR, faixa: 1 };

  const indice = tabela.findIndex(([teto]) => rbt12 <= teto);
  const i = indice === -1 ? tabela.length - 1 : indice;
  const [, nominal, deduzir] = tabela[i];
  const aliquota = ((rbt12 * nominal) / 100 - deduzir) / rbt12 * 100;
  return { aliquota: Math.round(aliquota * 100) / 100, anexoAplicado, fatorR, faixa: i + 1 };
}
