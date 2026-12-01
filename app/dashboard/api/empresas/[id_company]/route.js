// Editar e excluir uma empresa do próprio usuário.
import pool from '@/app/src/config/db.js';
import { getUserId } from '@/app/src/config/firebaseAdmin.js';
import { lerJson, textoLongo, LIMITE_TEXTO } from '@/app/src/config/requisicao.js';

const CAMPOS = ['nome', 'cnpj', 'endereco_rua', 'endereco_numero', 'endereco_bairro', 'endereco_cidade', 'endereco_estado', 'endereco_cep', 'telefone', 'email'];

export async function PUT(request, { params }) {
  try {
    const userId = await getUserId(request);
    if (!userId) return Response.json({ error: 'Usuário não autenticado' }, { status: 401 });
    const { id_company } = await params;

    const { dados, resposta } = await lerJson(request);
    if (resposta) return resposta;
    if (!dados.nome || !dados.cnpj || !dados.email) {
      return Response.json({ error: 'Nome, CNPJ e email são obrigatórios' }, { status: 400 });
    }
    if (textoLongo(dados)) return Response.json({ error: `Textos com no máximo ${LIMITE_TEXTO} caracteres` }, { status: 400 });

    // Só os campos conhecidos; o dono vem do token e nunca muda.
    const [r] = await pool.query(
      `UPDATE Company SET ${CAMPOS.map((c) => `${c} = ?`).join(', ')} WHERE id_company = ? AND id_user = ?`,
      [...CAMPOS.map((c) => (typeof dados[c] === 'string' && dados[c].trim() ? dados[c].trim() : null)), id_company, userId]
    );
    if (!r.affectedRows) return Response.json({ error: 'Empresa não encontrada' }, { status: 404 });

    const [[empresa]] = await pool.query('SELECT * FROM Company WHERE id_company = ?', [id_company]);
    const [custosFixos] = await pool.query('SELECT * FROM CustoFixo WHERE id_company = ?', [id_company]);
    return Response.json({ ...empresa, custosFixos });
  } catch (error) {
    console.error('Erro ao editar empresa:', error?.message);
    return Response.json({ error: 'Erro ao editar empresa' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const userId = await getUserId(request);
    if (!userId) return Response.json({ error: 'Usuário não autenticado' }, { status: 401 });
    const { id_company } = await params;

    const [dono] = await pool.query('SELECT 1 FROM Company WHERE id_company = ? AND id_user = ?', [id_company, userId]);
    if (!dono.length) return Response.json({ error: 'Empresa não encontrada' }, { status: 404 });

    // Orcamento não tem ON DELETE CASCADE: sem apagar antes, a chave estrangeira barra a exclusão.
    // Custos, perfil e lançamentos saem em cascata.
    await pool.query('DELETE FROM Orcamento WHERE id_company = ? AND id_user = ?', [id_company, userId]);
    await pool.query('DELETE FROM Company WHERE id_company = ? AND id_user = ?', [id_company, userId]);
    return Response.json({ message: 'Empresa excluída' });
  } catch (error) {
    console.error('Erro ao excluir empresa:', error?.message);
    return Response.json({ error: 'Erro ao excluir empresa' }, { status: 500 });
  }
}
