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
- [x] Fase 6: aba Investimento (divisão do caixa em potes: dono, operação, reserva, dívidas, lucro; ajusta pela reserva e por dívida cara; meta de reserva de 1 e 3 meses; ordem do que fazer; só tipos de aplicação, aviso CVM 20) e aba Notícias (setor da empresa, impostos/MEI, juros e crédito; RSS de Google Notícias, Receita, Contábeis, Sebrae, Agência Brasil; cache de 1 h). Dívidas e juros no Perfil. Evidências em `docs/investimento-evidencias.md`
- [x] Auditoria de confiabilidade (01/12/2026): DRE não apaga mais custos estimados por um lançamento; DAS do MEI no DRE; saldo real (perfil + movimento) na reserva, no gráfico e na previsão de 30 dias (que soma custos ainda não lançados); calote (> 90 dias) separado do atraso; CPP de 20% no Anexo IV; ponto de equilíbrio sem a reserva; simulador de preço desconta imposto e taxas; alerta de margem de contribuição negativa; diagnóstico não diz "tudo no verde" sem dados; Fator R com economia líquida; avisos de fora do Simples e de percentuais ≥ 90%
- [x] Teste com software house (01/12/2026, "Código Norte Software": ME, TI, 3 pessoas, 10 orçamentos set–dez): campo "pessoas" no Perfil (a hora saía R$ 421 em vez de R$ 140 porque contava só 1 pessoa); equilíbrio da Home igual ao do Perfil (a reserva não é custo); previsão de 30 dias mostra quanto do "entra" já está atrasado; ocupação do semáforo e sazonalidade pelo mês fechado (o mês corrente ficava vermelho no dia 1º); Investimento sugere o mês passado no início do mês, divide dono × operação pelo custo real e avisa quando o mês não paga os custos; Relatórios por empresa
- [x] Calculadora (01/12/2026): barra de preço ao vivo em todas as abas (final, mínimo, lucro, R$/h, margem colorida), horas do projeto com slider e atalhos (antes só pelo calendário), margem com slider, ✓ nas abas, prévia igual ao PDF (sem custos internos nem "Rua, Número"); horas/dia e dias do perfil guardados no rascunho (ao recarregar o custo/hora triplicava); data de hoje no próximo orçamento
- [x] Calculadoras públicas sem login (01/12/2026, sugestão do consultor para tráfego orgânico e AdSense em página de conteúdo): `/calculadoras`, Fator R, Simples Nacional e "quanto cobrar por hora" para 8 profissões; `sitemap.xml`; link no menu do site
- [x] Revisão de bugs (01/12/2026): editar/excluir empresa davam 404 (rota criada; a exclusão apaga os orçamentos antes); DRE descontava a reserva como despesa; DAS do MEI contado 2× no DRE; Decisões prometia mudar de anexo fora do Fator R; calculadora não reaplicava o perfil ao abrir, herdava custos/perfil da empresa anterior, mantinha a data velha do rascunho e perdia o rascunho no modo dev; margem decimal ×10; perfil de uma empresa podia ser salvo em outra; bairro não era salvo; custo fixo diferente entre Perfil e as outras telas com a lista vazia
- [x] Site público no visual claro estilo Apple (01/12/2026): página inicial nova (sem números inventados nem depoimentos falsos), login, cadastro, recuperar senha e calculadoras; sempre claro (`.apple.claro`); rodapé só com links que existem. Guia "Primeiros passos" na Home do painel (empresa → Perfil Financeiro → 1º orçamento) e login/cadastro levam para a Home
- [x] Planos fiéis ao lançamento (Grátis com anúncios + Pro "em breve"; FAQ sem promessas que não existem), página de Parceiros (empresas inventadas) removida, todo o site público no padrão claro. Anúncios: corrigido o `key={Date.now()}` que apagava o anúncio a cada render; blocos na página inicial, em Planos, 2 por calculadora e em Notícias
- [ ] Faturamento (consultor, nota 4/10): cobrar orçamentos sem resposta (WhatsApp), reativar clientes parados, meta do mês em orçamentos e horas, lucro por tipo de serviço, origem das vendas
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
- [x] ESLint: `eslint-config-next` instalado, o lint roda no build (0 erros; `any` virou aviso). Restam ~135 avisos: imports sem uso e `<img>`
- [x] CI: `npm ci && npm test && npm run build` (`.github/workflows/ci.yml`)
- [x] Deixar um só `next.config` e um só lockfile (apagar `next.config.ts` e `pnpm-lock.yaml`)
- [x] Manter só `components/ui`; apagar as calculadoras não usadas; escolher Recharts e remover MUI, PrimeReact e Chart.js (01/12/2026: 143 arquivos que nenhuma página alcançava apagados; dependências de 68 para 35; calculadora de 449 kB para 291 kB)
- [x] PDF do orçamento desenhado direto no jsPDF 4 (antes: foto da tela com html2canvas): texto nítido e copiável, ~10 KB, sem custos internos nem texto de exemplo, validade, entrega, pagamento, observações e aceite; carregado só no clique. jsPDF 2 → 4 tirou a falha crítica (npm audit: 39 → 23, nenhuma crítica)
- [ ] Peso restante: as páginas com gráfico (Home, Caixa, Decisões, Relatórios) carregam o Recharts junto (~330 kB); dá para carregá-lo sob demanda
- [x] Remover os `console.log` com dados de clientes (LGPD)
- [x] Site: "Consultor IA" (removido) trocado por "Decisões" nos planos e recursos
- [ ] Site: os depoimentos parecem inventados (fotos de exemplo); trocar por depoimentos reais ou tirar a seção
