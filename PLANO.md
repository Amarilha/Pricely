# Plano de correção do Pricely

Branch `fix/plano-correcao`, criada a partir de `fix/auth-api-e-calculo-preco`.
Decisões: o **login com Google (Firebase)** e o **AdSense** continuam; o resto roda local.

## Fase 0: segurança (feito)
- [x] As APIs validam o ID token do Firebase (`firebaseAdmin.js` → `getUserId`)
- [x] O dono dos registros (`id_user`) vem do token, nunca do body
- [x] Delete e update filtrados por `id_user`
- [x] O middleware verifica o token do cookie `session`
- [x] A rota de pagamento falsa (`abacadepay`) foi removida
- [x] Cálculo de preço em `preco.js` com teste

## Fase 1: tudo local (feito)
- [x] MySQL remoto → SQLite local (`node:sqlite`, sem dependência nova; tabelas criadas sozinhas)
- [x] O orçamento é salvo em SQL, sem Prisma (o conteúdo completo fica em JSON na coluna `dados`)
- [x] Removidos: Gemini (chat IA), Clerk, Prisma, Microsoft Clarity, mysql2
- [x] Dockerfile: Node 22, sem Prisma, Gemini ou MySQL; pasta `/app/data` para o banco
- [x] README atualizado
- [x] `npm test`: 7 testes (preço + banco)
- [x] Modo local sem login (só fora de produção e sem chaves do Firebase)
- [x] Todas as abas do menu ativas; Home, Projetos e Relatórios usam os orçamentos reais (antes eram dados inventados)
- [x] Calculadora: aviso de salvo/erro, sem número de OS repetido, sem erro de hidratação

## Preço certo e decisões (plano de produto em `PLANO-PRODUTO.md`, feito com o consultor)
- [x] Fase 0 do produto: correções A1–A9 do consultor (imposto no divisor, Simples por faixa/anexo + Fator R, desconto com alerta de prejuízo, DAS do MEI fora do orçamento, horas faturáveis, salário em dobro, encargos, código morto apagado)
- [x] Fase 1 do produto: preço mínimo × ideal × desconto máximo; ponto de equilíbrio na Home; alerta de orçamento com prejuízo
- [x] Teste com o cenário "Estúdio Aurora Design" (3 orçamentos pela tela): contas conferidas à mão; corrigidos 4 bugs que o teste revelou (calculadora perdia os dados ao recarregar, mão de obra sumia do preço sem aviso, campo de desconto estava desativado, página recarregava em loop no modo dev por causa do PWA)
- [x] Fase 2: Perfil Financeiro por empresa no banco (tabela PerfilFinanceiro): cadastro guiado de 8 perguntas, resultado "cobre R$ X/h", ajuste fino, 10 validações, Fator R com economia em R$, alerta de limite do MEI; a calculadora aplica o perfil ao escolher a empresa; a Home calcula o equilíbrio por empresa com a mão de obra do perfil
- [ ] Fase 2 (resto): histórico mensal dos custos fixos → alerta "custo fixo subindo"; valores legais (limite MEI, DAS, tabelas) num arquivo de configuração com ano de vigência; CNAE para confirmar o anexo
- [x] Fase 3: status do orçamento (aguardando → aprovado/recusado com motivo → pago, com data prevista e data de pagamento), funil e conversão (quantidade e valor, perda por preço), ponto de equilíbrio com vendas reais e alerta "abaixo do equilíbrio", capacidade e horas livres, a receber e atrasados, gráfico orçado × vendido com a linha do equilíbrio, Home por empresa, relatórios de vendido por cliente e motivos de recusa. Histórico de teste jun–nov/2026 (70 orçamentos)
- [x] Fase 4: aba Caixa (tabela Lancamento): contas a pagar e outras entradas, botão "lançar custos fixos do mês", vendas pagas entram sozinhas no caixa; entradas × saídas com saldo acumulado; previsão de 30 dias com alerta de caixa no vermelho; DRE do mês (vendas − impostos − taxas − variáveis − custos fixos e salários lançados, ou estimados pelo cadastro); inadimplência medida (valor em atraso, % que paga atrasado, atraso médio, comparada ao % do perfil); lucro e margem por cliente nos Relatórios. Histórico de teste jun–dez/2026 (91 lançamentos)
- [ ] Fase 4 (resto): conciliação bancária / importar extrato OFX, contas recorrentes automáticas, centro de custo
- [x] Fase 5: aba Decisões: diagnóstico do último mês fechado (vendido × equilíbrio, lucro, alertas e uma ação), semáforo de saúde com 6 indicadores (margem líquida, meses de reserva, ocupação, conversão, maior cliente, inadimplência) e o que fazer em cada um, simulador "E se...?" (mudar o preço, contratar com Fator R, novo custo fixo), meses fortes e fracos com a reserva sazonal; preço de mercado opcional na Calculadora com comparação ao mínimo e ao ideal
- [ ] Fase 5 (resto): faixas do semáforo ajustáveis, diagnóstico enviado por e-mail no dia 1º, preço de mercado por tipo de serviço (hoje é por orçamento)

## Fase 2: para testar o dashboard
- [ ] Criar o `.env.local` com as chaves do app web do Firebase (veja o README)
- [ ] Teste manual no portal: login Google → empresas → custos → mão de obra → calculadora → salvar orçamento
- [ ] Gerar uma nova chave do Gemini, ou apagar a antiga no Google AI Studio (ela ficou exposta no bundle antigo)

## Fase 3: produção
- [x] Dados do MySQL: não migrar, o lançamento começa com o banco vazio (decisão de 30/11/2026)
- [ ] Railway: criar o volume em `/app/data` e as variáveis (passo a passo no README, seção "Deploy no Railway")
- [x] `railway.json` usa o Dockerfile, com healthcheck; workflow do GitHub Pages apagado; `.dockerignore` exclui `data` e `.env*`; SQLite com `busy_timeout`
- [ ] Pagamento de verdade: checkout hospedado da AbacatePay + webhook (adiado: lançamento grátis com AdSense; a página de pagamento diz "em breve")

## Fase 4: build confiável e limpeza
- [x] Tirar o `ignoreBuildErrors` e o `ignoreDuringBuilds` e corrigir os erros (corrigidos: cadastro com Google não redirecionava, link /pagamento quebrado, `params` do Next 15)
- [ ] ESLint: o `eslint.config.mjs` usa `eslint-config-next`, que não está instalado, então o lint não roda
- [x] CI: `npm ci && npm test && npm run build` (`.github/workflows/ci.yml`)
- [x] Deixar um só `next.config` e um só lockfile (apagar `next.config.ts` e `pnpm-lock.yaml`)
- [ ] Manter só `components/ui`; apagar as calculadoras não usadas; escolher Recharts e remover MUI, PrimeReact e Chart.js
- [x] Remover os `console.log` com dados de clientes (LGPD)
- [x] Site: "Consultor IA" (removido) trocado por "Decisões" nos planos e recursos
- [ ] Site: os depoimentos parecem inventados (fotos de exemplo); trocar por depoimentos reais ou tirar a seção
