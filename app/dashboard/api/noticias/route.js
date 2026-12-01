import { NextResponse } from 'next/server';
import pool from '@/app/src/config/db.js';
import { getUserId } from '@/app/src/config/firebaseAdmin.js';
import { lerFeed, montarSecao, SECOES } from '@/app/src/services/noticias.js';
import { TIPOS_SERVICO } from '@/app/src/services/perfil.js';

// Notícias do setor da empresa + impostos + economia. Busca no servidor e guarda por 1 hora por setor.
const UMA_HORA = 60 * 60 * 1000;
const MAX_FEED = 2_000_000; // um feed maior que isso não é notícia: ignora
const cache = new Map(); // tipoServico → { em, secoes }

async function buscar(url) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(8000), headers: { 'user-agent': 'Mozilla/5.0 (Pricely)' } });
    if (!r.ok) return [];
    const xml = await r.text();
    return xml.length > MAX_FEED ? [] : lerFeed(xml, new URL(url).hostname.replace(/^www\./, ''));
  } catch {
    return []; // fonte fora do ar não derruba a página
  }
}

export async function GET(request) {
  try {
    const userId = await getUserId(request);
    if (!userId) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    const idEmpresa = new URL(request.url).searchParams.get('empresa');

    const [rows] = await pool.query(
      `SELECT p.dados FROM Company c LEFT JOIN PerfilFinanceiro p ON p.id_company = c.id_company
       WHERE c.id_company = ? AND c.id_user = ?`,
      [idEmpresa, userId]
    );
    if (!rows.length) return NextResponse.json({ error: 'Empresa não encontrada' }, { status: 404 });
    let tipo = 'outro';
    try {
      tipo = JSON.parse(rows[0].dados ?? '{}').tipoServico ?? 'outro';
    } catch {}
    if (!TIPOS_SERVICO[tipo]) tipo = 'outro';

    const guardado = cache.get(tipo);
    if (guardado && Date.now() - guardado.em < UMA_HORA) return NextResponse.json({ setor: TIPOS_SERVICO[tipo].nome, secoes: guardado.secoes });

    const secoes = await Promise.all(
      Object.entries(SECOES).map(async ([chave, s]) => ({
        chave,
        nome: s.nome,
        porque: s.porque,
        noticias: montarSecao(await Promise.all(s.fontes(tipo).map(buscar)), { filtro: s.filtro(tipo) }),
      }))
    );
    // Só guarda se veio alguma coisa: sem internet, tenta de novo na próxima visita.
    if (secoes.some((s) => s.noticias.length)) cache.set(tipo, { em: Date.now(), secoes });
    return NextResponse.json({ setor: TIPOS_SERVICO[tipo].nome, secoes });
  } catch (error) {
    console.error('Erro ao buscar notícias:', error?.message);
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 });
  }
}
