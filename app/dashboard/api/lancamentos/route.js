import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import pool from '@/app/src/config/db.js';
import { getUserId } from '@/app/src/config/firebaseAdmin.js';
import { CATEGORIAS } from '@/app/src/services/caixa.js';
import { lerJson, numero, dataValida, LIMITE_TEXTO } from '@/app/src/config/requisicao.js';

// Lançamentos do fluxo de caixa: contas a pagar (saídas) e entradas que não são orçamentos.
const erro = (mensagem, status = 400) => NextResponse.json({ error: mensagem }, { status });

export async function GET(request) {
  try {
    const userId = await getUserId(request);
    if (!userId) return erro('Não autorizado', 401);
    const [lancamentos] = await pool.query(
      'SELECT * FROM Lancamento WHERE id_user = ? ORDER BY vencimento DESC, created_at DESC',
      [userId]
    );
    return NextResponse.json(lancamentos);
  } catch (error) {
    console.error('Erro ao listar lançamentos:', error?.message);
    return erro('Erro interno do servidor', 500);
  }
}

export async function POST(request) {
  try {
    const userId = await getUserId(request);
    if (!userId) return erro('Não autorizado', 401);
    const { dados, resposta } = await lerJson(request);
    if (resposta) return resposta;
    const { id_company, tipo, categoria, descricao, vencimento, pago } = dados;
    const valor = numero(dados.valor);
    if (!['entrada', 'saida'].includes(tipo)) return erro('Tipo inválido');
    // hasOwn: "toString" in CATEGORIAS seria true (vem do protótipo).
    if (typeof categoria !== 'string' || !Object.hasOwn(CATEGORIAS, categoria)) return erro('Categoria inválida');
    if (typeof descricao !== 'string' || !descricao.trim()) return erro('Descreva o lançamento');
    if (descricao.length > LIMITE_TEXTO) return erro(`Descrição com no máximo ${LIMITE_TEXTO} caracteres`);
    if (!Number.isFinite(valor) || valor <= 0) return erro('O valor precisa ser maior que zero');
    if (!dataValida(vencimento)) return erro('Data de vencimento inválida');

    const [empresa] = await pool.query('SELECT 1 FROM Company WHERE id_company = ? AND id_user = ?', [id_company, userId]);
    if (!empresa.length) return erro('Empresa não encontrada', 404);

    const id = randomUUID();
    await pool.query(
      `INSERT INTO Lancamento (id_lancamento, id_user, id_company, tipo, categoria, descricao, valor, vencimento, data_pagamento)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, userId, id_company, tipo, categoria, descricao.trim(), valor, vencimento, pago ? vencimento : null]
    );
    return NextResponse.json({ id }, { status: 201 });
  } catch (error) {
    console.error('Erro ao criar lançamento:', error?.message);
    return erro('Erro interno do servidor', 500);
  }
}

// Marca como pago (data_pagamento = data) ou reabre (data_pagamento = null).
export async function PATCH(request) {
  try {
    const userId = await getUserId(request);
    if (!userId) return erro('Não autorizado', 401);
    const id = new URL(request.url).searchParams.get('id');
    const { dados, resposta } = await lerJson(request);
    if (resposta) return resposta;
    const { data_pagamento } = dados;
    if (data_pagamento !== null && !dataValida(data_pagamento)) return erro('Data de pagamento inválida');
    const [r] = await pool.query(
      'UPDATE Lancamento SET data_pagamento = ? WHERE id_lancamento = ? AND id_user = ?',
      [data_pagamento, id, userId]
    );
    if (!r.affectedRows) return erro('Lançamento não encontrado', 404);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Erro ao atualizar lançamento:', error?.message);
    return erro('Erro interno do servidor', 500);
  }
}

export async function DELETE(request) {
  try {
    const userId = await getUserId(request);
    if (!userId) return erro('Não autorizado', 401);
    const id = new URL(request.url).searchParams.get('id');
    const [r] = await pool.query('DELETE FROM Lancamento WHERE id_lancamento = ? AND id_user = ?', [id, userId]);
    if (!r.affectedRows) return erro('Lançamento não encontrado', 404);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Erro ao excluir lançamento:', error?.message);
    return erro('Erro interno do servidor', 500);
  }
}
