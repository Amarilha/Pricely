import { NextResponse } from 'next/server';
import pool from '@/app/src/config/db.js';
import { getUserId } from '@/app/src/config/firebaseAdmin.js';
import { lerJson } from '@/app/src/config/requisicao.js';
import { normalizarPerfil, calcularPerfil, validarPerfil } from '@/app/src/services/perfil.js';

// Perfil financeiro da empresa: GET devolve perfil + contas + avisos; PUT grava (sempre normalizado).
async function empresaDoUsuario(id_company, userId) {
  const [rows] = await pool.query('SELECT id_company FROM Company WHERE id_company = ? AND id_user = ?', [id_company, userId]);
  return rows.length > 0;
}

async function totalCustosFixos(id_company, userId) {
  const [[r]] = await pool.query(
    'SELECT COUNT(*) AS n, COALESCE(SUM(valor), 0) AS total FROM CustoFixo WHERE id_company = ? AND id_user = ?',
    [id_company, userId]
  );
  return r.n > 0 ? r.total : null; // null = sem lista: usa o total digitado no perfil
}

function resposta(perfil, custosFixosLista) {
  return {
    perfil,
    calculo: calcularPerfil(perfil, { custosFixosLista }),
    avisos: validarPerfil(perfil, { custosFixosLista }),
  };
}

export async function GET(request, { params }) {
  try {
    const { id_company } = await params;
    const userId = await getUserId(request);
    if (!userId) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    if (!(await empresaDoUsuario(id_company, userId))) {
      return NextResponse.json({ error: 'Empresa não encontrada' }, { status: 404 });
    }

    const [rows] = await pool.query('SELECT dados, updated_at FROM PerfilFinanceiro WHERE id_company = ?', [id_company]);
    if (!rows.length) return NextResponse.json({ existe: false });

    const perfil = normalizarPerfil(JSON.parse(rows[0].dados));
    const lista = await totalCustosFixos(id_company, userId);
    return NextResponse.json({ existe: true, atualizadoEm: rows[0].updated_at, ...resposta(perfil, lista) });
  } catch (error) {
    console.error('Erro ao buscar perfil:', error?.message);
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  try {
    const { id_company } = await params;
    const userId = await getUserId(request);
    if (!userId) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    if (!(await empresaDoUsuario(id_company, userId))) {
      return NextResponse.json({ error: 'Empresa não encontrada' }, { status: 404 });
    }

    const { dados, resposta: recusa } = await lerJson(request);
    if (recusa) return recusa;
    const perfil = normalizarPerfil(dados);
    // A data do caixa só muda quando o valor muda: salvar o perfil por outro motivo não pode "rejuvenescer" um saldo antigo.
    const [anterior] = await pool.query('SELECT dados FROM PerfilFinanceiro WHERE id_company = ?', [id_company]);
    const antes = anterior.length ? normalizarPerfil(JSON.parse(anterior[0].dados)) : null;
    perfil.caixaEm = antes && antes.caixa === perfil.caixa && antes.caixaEm ? antes.caixaEm : new Date().toLocaleDateString('sv-SE');
    await pool.query(
      `INSERT INTO PerfilFinanceiro (id_company, id_user, dados) VALUES (?, ?, ?)
       ON CONFLICT(id_company) DO UPDATE SET dados = excluded.dados, updated_at = CURRENT_TIMESTAMP`,
      [id_company, userId, JSON.stringify(perfil)]
    );

    // Sem lista de custos fixos, o total do cadastro vira um item: calculadora e Home leem a mesma fonte.
    let lista = await totalCustosFixos(id_company, userId);
    if (lista === null && perfil.custoFixoMensal > 0) {
      const { v4: uuidv4 } = await import('uuid');
      await pool.query(
        'INSERT INTO CustoFixo (id_custo_fixo, id_company, id_user, descricao, valor) VALUES (?, ?, ?, ?, ?)',
        [uuidv4(), id_company, userId, 'Custos fixos (total do cadastro)', perfil.custoFixoMensal]
      );
      lista = perfil.custoFixoMensal;
    }

    return NextResponse.json({ existe: true, ...resposta(perfil, lista) });
  } catch (error) {
    console.error('Erro ao salvar perfil:', error?.message);
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 });
  }
}
