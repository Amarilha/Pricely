# Pricely

SaaS de **precificação e orçamentos** para pequenas empresas: o usuário cadastra custos e produtos, calcula o preço de venda e gera orçamentos.

🌐 Em produção: **[nexprice.com.br](https://nexprice.com.br)**

## Funcionalidades

- Login com Google e e-mail (Firebase Auth)
- Dashboard com gráficos
- Gestão de equipe e parceiros
- Planos (pagamento ainda não integrado)
- Anúncios (Google AdSense)
- Rotas de API REST em `app/api`

## Stack

| Camada | Tecnologia |
|---|---|
| Front-end | Next.js (App Router), React, TypeScript, Tailwind CSS, Radix UI |
| Back-end | Route Handlers (API REST), SQL direto |
| Banco | SQLite local (`node:sqlite`, arquivo `data/pricely.db`; schema em `app/src/config/db.js`) |
| Autenticação | Firebase Auth (token verificado no servidor com firebase-admin) |
| Infra | Docker, Railway |

## Estrutura

```
app/          páginas e rotas de API (app/api)
components/   componentes de interface reutilizáveis
hooks/        hooks React
lib/ utils/   regras de negócio e utilitários
```

## Rodando localmente

Requer Node 22.13+ (usa o `node:sqlite` embutido). O banco é criado sozinho em `data/pricely.db`.

**Modo local (sem login):** sem as chaves do Firebase, o `npm run dev` entra direto como um usuário de teste (`usuario-local`), sem tela de login. Para usar o login com Google, preencha o `.env.local` abaixo. O modo local nunca vale em produção.

Crie um `.env.local` com as chaves do app web do Firebase (Console → Configurações do projeto):

```
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
```

```bash
npm install
npm test
npm run dev
```

Acesse http://localhost:3000.

## Deploy no Railway

O `railway.json` usa o `Dockerfile` (Node 22, saída `standalone`). Antes do primeiro deploy, no serviço do Railway:

1. **Volume:** crie um volume montado em `/app/data`. É onde fica o `pricely.db`; sem ele, o banco é apagado a cada deploy.
2. **Variáveis:** as seis `NEXT_PUBLIC_FIREBASE_*` acima (elas entram no build, então mude-as e faça um novo deploy) e `RAILWAY_RUN_UID=0` (o volume do Railway pertence ao root; sem isso o app não consegue gravar no banco).
3. **Firebase:** em Authentication → Settings → Authorized domains, adicione o domínio do site (ex.: `nexprice.com.br`).
4. **Backup:** o banco é um arquivo só. Para copiar, pare o serviço e baixe `/app/data/pricely.db` (com os arquivos `-wal` e `-shm`, se existirem).

`npm run build` verifica os tipos do TypeScript: o deploy falha se houver erro de tipo.
