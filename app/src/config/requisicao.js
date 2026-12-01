// Validação comum das rotas da API: corpo limitado, JSON malformado vira 400 (não 500), números e datas de verdade.

const LIMITE_CORPO = 100 * 1024; // bytes
export const LIMITE_TEXTO = 500; // caracteres

/** Devolve { dados } (objeto JSON) ou { resposta } (413/400) para a rota retornar direto. */
export async function lerJson(request) {
  const texto = await request.text();
  if (Buffer.byteLength(texto) > LIMITE_CORPO) {
    return { resposta: Response.json({ error: 'Requisição grande demais' }, { status: 413 }) };
  }
  let dados;
  try {
    dados = JSON.parse(texto);
  } catch {
    dados = null;
  }
  // "null", número ou array quebrariam a desestruturação nas rotas (500).
  if (typeof dados !== 'object' || dados === null || Array.isArray(dados)) {
    return { resposta: Response.json({ error: 'JSON inválido' }, { status: 400 }) };
  }
  return { dados };
}

/** Número ou texto numérico; null, '' e booleanos viram NaN (Number() os trataria como 0/1). "1e999" vira Infinity: barre com Number.isFinite. */
export function numero(v) {
  return typeof v === 'number' || (typeof v === 'string' && v.trim() !== '') ? Number(v) : NaN;
}

/** AAAA-MM-DD que existe no calendário (2025-02-30 não passa). */
export function dataValida(d) {
  if (typeof d !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
  const t = new Date(d + 'T00:00:00Z');
  return !Number.isNaN(t.getTime()) && t.toISOString().slice(0, 10) === d;
}

/** Algum campo de texto do objeto passa do limite? (para corpos repassados inteiros ao banco) */
export function textoLongo(obj) {
  return Object.values(obj).some((v) => typeof v === 'string' && v.length > LIMITE_TEXTO);
}
