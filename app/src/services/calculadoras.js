// Contas das calculadoras públicas (sem login). Reaproveitam a tabela do Simples do app.
import { aliquotaSimples, FATOR_R_MINIMO } from './simples.js';

/**
 * Fator R: folha (salários + pró-labore) ÷ faturamento, ambos dos últimos 12 meses.
 * Com 28% ou mais a atividade paga pelo Anexo III; abaixo, pelo V (bem mais caro).
 * @param {{ rbt12: number, folha12: number }} p
 */
export function calcularFatorR({ rbt12, folha12 }) {
  const fat = Math.max(Number(rbt12) || 0, 0);
  const folha = Math.max(Number(folha12) || 0, 0);
  const noIII = aliquotaSimples({ anexo: 'III', rbt12: fat }).aliquota;
  const noV = aliquotaSimples({ anexo: 'V', rbt12: fat }).aliquota;
  const fatorR = fat > 0 ? folha / fat : null;
  const anexo = fatorR !== null && fatorR >= FATOR_R_MINIMO ? 'III' : 'V';
  const faltaFolhaMes = fat > 0 ? Math.max((FATOR_R_MINIMO * fat - folha) / 12, 0) : 0;
  const economiaAno = anexo === 'V' ? (fat * (noV - noIII)) / 100 : 0;
  return {
    fatorR,
    anexo,
    aliquota: anexo === 'III' ? noIII : noV,
    aliquotaIII: noIII,
    aliquotaV: noV,
    impostoAno: (fat * (anexo === 'III' ? noIII : noV)) / 100,
    faltaFolhaMes,
    economiaAno,
    // O pró-labore a mais paga 11% de INSS do sócio: a economia de verdade é menor (o IRPF depende de cada um).
    economiaLiquidaAno: Math.max(economiaAno - faltaFolhaMes * 12 * 0.11, 0),
  };
}
