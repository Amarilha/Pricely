// app/dashboard/api/empresas/route.js
import { getEmpresas, createCompany } from '@/app/src/services/routes.js';
import { getUserId } from '@/app/src/config/firebaseAdmin.js';
import { lerJson, textoLongo, LIMITE_TEXTO } from '@/app/src/config/requisicao.js';

export async function GET(request) {
  try {
    const userId = await getUserId(request);
    if (!userId) {
      return Response.json({ error: 'Usuário não autenticado' }, { status: 401 });
    }
    const empresas = await getEmpresas(userId);
    return Response.json(empresas);
  } catch (error) {
    console.error('Erro ao buscar empresas:', error?.message);
    return Response.json({ error: 'Erro ao buscar empresas' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const userId = await getUserId(request);
    if (!userId) {
      return Response.json({ error: 'Usuário não autenticado' }, { status: 401 });
    }
    const { dados: companyData, resposta } = await lerJson(request);
    if (resposta) return resposta;
    if (!companyData.nome || !companyData.cnpj || !companyData.email) {
      return Response.json({ error: 'Nome, CNPJ e email são obrigatórios' }, { status: 400 });
    }
    if (textoLongo(companyData)) {
      return Response.json({ error: `Textos com no máximo ${LIMITE_TEXTO} caracteres` }, { status: 400 });
    }
    // O dono vem do token, nunca do corpo da requisição.
    const newCompany = await createCompany({ ...companyData, id_user: userId });
    return Response.json(newCompany, { status: 201 });
  } catch (error) {
    // A mensagem interna (SQL, stack) fica no log; o cliente recebe só a genérica.
    console.error('Erro no endpoint POST:', error?.message);
    return Response.json({ error: 'Erro ao criar empresa' }, { status: 500 });
  }
}
