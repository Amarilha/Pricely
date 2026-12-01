import { NextResponse } from 'next/server';
import pool from '@/app/src/config/db.js';
import { getUserId } from '@/app/src/config/firebaseAdmin.js';
import { lerJson, numero, LIMITE_TEXTO } from '@/app/src/config/requisicao.js';

export async function PUT(request, { params }) {
  try {
    // ✅ CORREÇÃO: Await dos params
    const { id_company, id_custo_fixo } = await params;
    const userId = await getUserId(request);
    
    if (!userId) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    const { dados, resposta } = await lerJson(request);
    if (resposta) return resposta;
    const { descricao } = dados;
    const valor = numero(dados.valor);

    if (typeof descricao !== 'string' || !descricao.trim() || !Number.isFinite(valor) || valor <= 0) {
      return NextResponse.json(
        { error: 'Descrição e valor (maior que zero) são obrigatórios' },
        { status: 400 }
      );
    }
    if (descricao.length > LIMITE_TEXTO) {
      return NextResponse.json({ error: `Descrição com no máximo ${LIMITE_TEXTO} caracteres` }, { status: 400 });
    }

    const [custo] = await pool.execute(
      `SELECT * FROM CustoFixo 
       WHERE id_custo_fixo = ? AND id_company = ? AND id_user = ?`,
      [id_custo_fixo, id_company, userId]
    );

    if (custo.length === 0) {
      return NextResponse.json({ error: 'Custo não encontrado' }, { status: 404 });
    }

    await pool.execute(
      `UPDATE CustoFixo 
       SET descricao = ?, valor = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id_custo_fixo = ? AND id_company = ? AND id_user = ?`,
      [descricao, valor, id_custo_fixo, id_company, userId]
    );

    return NextResponse.json({ message: 'Custo atualizado com sucesso' });
  } catch (error) {
    console.error('Erro ao atualizar custo:', error?.message);
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    // ✅ CORREÇÃO: Await dos params
    const { id_company, id_custo_fixo } = await params;
    const userId = await getUserId(request);
    
    if (!userId) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    const [custo] = await pool.execute(
      `SELECT * FROM CustoFixo 
       WHERE id_custo_fixo = ? AND id_company = ? AND id_user = ?`,
      [id_custo_fixo, id_company, userId]
    );

    if (custo.length === 0) {
      return NextResponse.json({ error: 'Custo não encontrado' }, { status: 404 });
    }

    await pool.execute(
      `DELETE FROM CustoFixo 
       WHERE id_custo_fixo = ? AND id_company = ? AND id_user = ?`,
      [id_custo_fixo, id_company, userId]
    );

    return NextResponse.json({ message: 'Custo deletado com sucesso' });
  } catch (error) {
    console.error('Erro ao deletar custo:', error?.message);
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    );
  }
}