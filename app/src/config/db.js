// Banco local em SQLite (arquivo data/pricely.db), usando o node:sqlite que já vem no Node.
// Imita a interface do mysql2 (query/execute devolvem [rows]) para as rotas não mudarem.
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, existsSync } from 'node:fs';
import path from 'node:path';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS Company (
  id_company TEXT PRIMARY KEY,
  id_user TEXT NOT NULL,
  nome TEXT NOT NULL,
  cnpj TEXT NOT NULL,
  endereco_rua TEXT, endereco_numero TEXT, endereco_bairro TEXT,
  endereco_cidade TEXT, endereco_estado TEXT, endereco_cep TEXT,
  telefone TEXT,
  email TEXT NOT NULL,
  logoChar TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS Client (
  id_client TEXT PRIMARY KEY,
  id_user TEXT NOT NULL,
  nome TEXT NOT NULL,
  cpf TEXT, cnpj TEXT, telefone TEXT,
  email TEXT NOT NULL,
  endereco_rua TEXT, endereco_numero TEXT, endereco_cidade TEXT,
  endereco_estado TEXT, endereco_cep TEXT,
  observacoes TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS CustoFixo (
  id_custo_fixo TEXT PRIMARY KEY,
  id_company TEXT NOT NULL REFERENCES Company(id_company) ON DELETE CASCADE,
  id_user TEXT NOT NULL,
  descricao TEXT NOT NULL,
  valor REAL NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS MaoDeObra (
  id_Mobra TEXT PRIMARY KEY,
  id_user TEXT NOT NULL,
  nome TEXT NOT NULL,
  valor_hora REAL NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS PerfilFinanceiro (
  id_company TEXT PRIMARY KEY REFERENCES Company(id_company) ON DELETE CASCADE,
  id_user TEXT NOT NULL,
  dados TEXT NOT NULL,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS Orcamento (
  id_orcamento TEXT PRIMARY KEY,
  id_user TEXT NOT NULL,
  id_company TEXT NOT NULL REFERENCES Company(id_company),
  id_client TEXT NOT NULL REFERENCES Client(id_client),
  numeroOrdem TEXT NOT NULL,
  total REAL NOT NULL,
  dados TEXT NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS Lancamento (
  id_lancamento TEXT PRIMARY KEY,
  id_user TEXT NOT NULL,
  id_company TEXT NOT NULL REFERENCES Company(id_company) ON DELETE CASCADE,
  tipo TEXT NOT NULL CHECK (tipo IN ('entrada', 'saida')),
  categoria TEXT NOT NULL,
  descricao TEXT NOT NULL,
  valor REAL NOT NULL,
  vencimento TEXT NOT NULL, -- AAAA-MM-DD; o mês do DRE
  data_pagamento TEXT, -- null = em aberto; o mês do caixa
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
`;

const arquivo = path.join(process.cwd(), 'data', 'pricely.db');
mkdirSync(path.dirname(arquivo), { recursive: true });
// "criado agora" a cada deploy = volume não montado em /app/data (os dados somem no próximo deploy).
console.log(`[db] banco: ${arquivo} (${existsSync(arquivo) ? 'já existia' : 'criado agora'})`);
const db = new DatabaseSync(arquivo);
// Vários processos (workers do build, requisições ao mesmo tempo) abrem o arquivo: espera o lock em vez de falhar.
db.exec('PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
// Arquivo corrompido costuma falhar de forma confusa depois; avisa logo na abertura (sem derrubar o app).
const checagem = db.prepare('PRAGMA quick_check').all().map((r) => Object.values(r)[0]);
if (checagem.join() !== 'ok') {
  console.error(`[db] banco corrompido: restaure o backup de /app/data (${arquivo}). quick_check: ${checagem.slice(0, 5).join('; ')}`);
}
db.exec(SCHEMA);

// Migrações: colunas novas em tabelas que já existem (CREATE TABLE IF NOT EXISTS não altera tabela antiga).
const COLUNAS_NOVAS = {
  Orcamento: {
    status: "TEXT NOT NULL DEFAULT 'enviado'", // rascunho | enviado | aprovado | recusado | pago
    motivo_recusa: 'TEXT',
    data_status: 'TEXT', // quando o status mudou pela última vez (aprovado = mês da venda)
    data_prevista_pagamento: 'TEXT',
    data_pagamento: 'TEXT', // separada de data_status: marcar como pago não muda o mês da venda
  },
};
for (const [tabela, colunas] of Object.entries(COLUNAS_NOVAS)) {
  const existentes = new Set(db.prepare(`PRAGMA table_info(${tabela})`).all().map((c) => c.name));
  for (const [coluna, tipo] of Object.entries(colunas)) {
    if (!existentes.has(coluna)) db.exec(`ALTER TABLE ${tabela} ADD COLUMN ${coluna} ${tipo}`);
  }
}

/** @returns {Promise<[any]>} linhas no SELECT, { affectedRows } no resto (igual ao mysql2) */
async function query(sql, params = []) {
  const stmt = db.prepare(sql);
  const valores = params.map((v) => v ?? null); // o SQLite não aceita undefined
  if (/^\s*select/i.test(sql)) return [stmt.all(...valores)];
  const r = stmt.run(...valores);
  return [{ affectedRows: Number(r.changes) }];
}

const pool = { query, execute: query };
export default pool;
