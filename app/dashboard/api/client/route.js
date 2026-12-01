import { NextResponse } from 'next/server';
import { getClient, createClient } from '../../../src/services/routes.js';
import { getUserId } from '@/app/src/config/firebaseAdmin.js';
import { lerJson, textoLongo, LIMITE_TEXTO } from '@/app/src/config/requisicao.js';

export async function GET(request) {
  try {
    const userId = await getUserId(request);
    if (!userId) {
      return NextResponse.json({ error: 'Usuário não autenticado' }, { status: 401 });
    }
    const client = await getClient(userId);
    return NextResponse.json(client);
  } catch (error) {
    console.error('Erro ao buscar client na API:', error?.message);
    return NextResponse.json({ error: 'Erro ao buscar client' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const userId = await getUserId(request);
    if (!userId) {
      return NextResponse.json({ error: 'Usuário não autenticado' }, { status: 401 });
    }
    const { dados: clientData, resposta } = await lerJson(request);
    if (resposta) return resposta;
    if (!clientData.nome || !clientData.email) {
      return NextResponse.json({ error: 'Nome e email são obrigatórios' }, { status: 400 });
    }
    if (textoLongo(clientData)) {
      return NextResponse.json({ error: `Textos com no máximo ${LIMITE_TEXTO} caracteres` }, { status: 400 });
    }
    // O dono vem do token, nunca do corpo da requisição.
    const newClient = await createClient({ ...clientData, id_user: userId });
    return NextResponse.json(newClient, { status: 201 });
  } catch (error) {
    // A mensagem interna (SQL, stack) fica no log; o cliente recebe só a genérica.
    console.error('Erro no endpoint POST:', error?.message);
    return NextResponse.json({ error: 'Erro ao criar client' }, { status: 500 });
  }
}
