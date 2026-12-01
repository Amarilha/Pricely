import { NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import pool from '@/app/src/config/db.js';
import { getUserId } from '@/app/src/config/firebaseAdmin.js';
import { STATUS, MOTIVOS_RECUSA } from '@/app/src/services/analise.js';
import { lerJson, numero, dataValida, LIMITE_TEXTO } from '@/app/src/config/requisicao.js';

// Lista os orçamentos do usuário (alimenta Home, Projetos e Relatórios).
export async function GET(req: Request) {
  try {
    const userId = await getUserId(req);
    if (!userId) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    const [orcamentos] = await pool.query(
      `SELECT o.id_orcamento, o.id_company, o.numeroOrdem, o.total, o.created_at,
              o.status, o.motivo_recusa, o.data_status, o.data_prevista_pagamento, o.data_pagamento,
              json_extract(o.dados, '$.data') AS data,
              json_extract(o.dados, '$.dataEntrega') AS dataEntrega,
              json_extract(o.dados, '$.descricaoServico') AS descricaoServico,
              json_extract(o.dados, '$.resumo') AS resumo,
              c.nome AS cliente, e.nome AS empresa
         FROM Orcamento o
         JOIN Client c ON c.id_client = o.id_client
         JOIN Company e ON e.id_company = o.id_company
        WHERE o.id_user = ?
        ORDER BY o.created_at DESC`,
      [userId]
    );
    // json_extract devolve o objeto como texto; orçamentos antigos não têm resumo (null).
    return NextResponse.json(orcamentos.map((o: any) => ({ ...o, resumo: o.resumo ? JSON.parse(o.resumo) : null })));
  } catch (error) {
    console.error('Erro ao listar orçamentos:', (error as Error)?.message);
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 });
  }
}

// Muda o status (funil de vendas). Só aceita valores conhecidos; a data da mudança é a do servidor.
export async function PATCH(req: Request) {
  try {
    const userId = await getUserId(req);
    if (!userId) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    const id = new URL(req.url).searchParams.get('id');
    const { dados, resposta } = await lerJson(req);
    if (resposta) return resposta;
    const { status, motivo_recusa, data_prevista_pagamento } = dados;
    if (!STATUS.includes(status)) {
      return NextResponse.json({ error: 'Status inválido' }, { status: 400 });
    }
    if (status === 'recusado' && motivo_recusa && !(typeof motivo_recusa === 'string' && Object.hasOwn(MOTIVOS_RECUSA, motivo_recusa))) {
      return NextResponse.json({ error: 'Motivo de recusa inválido' }, { status: 400 });
    }
    if (data_prevista_pagamento && !dataValida(data_prevista_pagamento)) {
      return NextResponse.json({ error: 'Data prevista de pagamento inválida' }, { status: 400 });
    }

    const [r] = await pool.query(
      `UPDATE Orcamento
          SET motivo_recusa = ?, data_prevista_pagamento = COALESCE(?, data_prevista_pagamento),
              -- aprovado ↔ pago: a venda continua no mês da aprovação (desfazer o "pago" não muda o mês)
              data_status = CASE WHEN status = ? OR (? = 'pago' AND status = 'aprovado') OR (? = 'aprovado' AND status = 'pago')
                                 THEN data_status ELSE date('now', 'localtime') END,
              data_pagamento = CASE WHEN ? = 'pago' THEN COALESCE(data_pagamento, date('now', 'localtime')) ELSE NULL END,
              status = ?
        WHERE id_orcamento = ? AND id_user = ?`,
      [status === 'recusado' ? motivo_recusa || 'outro' : null, data_prevista_pagamento || null, status, status, status, status, status, id, userId]
    );
    if (!r.affectedRows) {
      return NextResponse.json({ error: 'Orçamento não encontrado' }, { status: 404 });
    }
    return NextResponse.json({ message: 'Status atualizado' });
  } catch (error) {
    console.error('Erro ao mudar status:', (error as Error)?.message);
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const userId = await getUserId(req);
    if (!userId) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    const id = new URL(req.url).searchParams.get('id');
    const [r] = await pool.query('DELETE FROM Orcamento WHERE id_orcamento = ? AND id_user = ?', [id, userId]);
    if (!r.affectedRows) {
      return NextResponse.json({ error: 'Orçamento não encontrado' }, { status: 404 });
    }
    return NextResponse.json({ message: 'Orçamento excluído' });
  } catch (error) {
    console.error('Erro ao excluir orçamento:', (error as Error)?.message);
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const userId = await getUserId(req);

    if (!userId) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
    }

    const { dados: body, resposta } = await lerJson(req);
    if (resposta) return resposta;
    const { empresa, cliente, numeroOrdem } = body;
    const totalFinal = numero(body.totalFinal);

    // Validação básica
    if (!empresa || !cliente || !numeroOrdem || !Number.isFinite(totalFinal) || totalFinal <= 0) {
      return NextResponse.json({ error: 'Campos obrigatórios faltando' }, { status: 400 });
    }
    if (String(numeroOrdem).length > LIMITE_TEXTO) {
      return NextResponse.json({ error: 'Número do orçamento longo demais' }, { status: 400 });
    }

    // Empresa e cliente precisam ser do próprio usuário.
    const [[empresaDoUsuario], [clienteDoUsuario]] = await Promise.all([
      pool.query('SELECT id_company FROM Company WHERE id_company = ? AND id_user = ?', [empresa.id_company, userId]),
      pool.query('SELECT id_client FROM Client WHERE id_client = ? AND id_user = ?', [cliente.id_client, userId]),
    ]);
    if (!empresaDoUsuario.length || !clienteDoUsuario.length) {
      return NextResponse.json({ error: 'Empresa ou cliente não encontrado' }, { status: 404 });
    }

    const [repetido] = await pool.query(
      'SELECT 1 FROM Orcamento WHERE id_user = ? AND numeroOrdem = ?',
      [userId, numeroOrdem]
    );
    if (repetido.length) {
      return NextResponse.json({ error: `Já existe um orçamento com o número ${numeroOrdem}.` }, { status: 409 });
    }

    // O orçamento completo (itens, custos, condições) fica em JSON: hoje nada consulta esses campos separados.
    const id_orcamento = uuidv4();
    await pool.query(
      `INSERT INTO Orcamento (id_orcamento, id_user, id_company, id_client, numeroOrdem, total, dados)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id_orcamento, userId, empresa.id_company, cliente.id_client, numeroOrdem, totalFinal, JSON.stringify(body)]
    );

    return NextResponse.json({ id_orcamento, ...body }, { status: 201 });
  } catch (error) {
    console.error('Erro ao criar orçamento:', (error as Error)?.message);
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 });
  }
}
