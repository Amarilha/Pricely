# Plano de Produto: Pricely/Nexprice

**Objetivo:** deixar de ser só uma calculadora de orçamento e virar o painel que ajuda o dono de uma pequena empresa de serviços (MEI/ME) a responder três perguntas:

1. **Quanto eu preciso cobrar?** (preço certo)
2. **Meu negócio se paga?** (ponto de equilíbrio, caixa, margem)
3. **O que eu faço agora?** (alertas e simulações para decidir)

**Pré-requisito:** as correções A1 a A9 do cálculo de preço (imposto sobre o preço total, alíquota efetiva, DAS do MEI como custo mensal, horas faturáveis, encargos, desconto com alerta). Tudo abaixo depende de o preço base estar certo.

**Regra do plano:** só entra o que ajuda a tomar uma decisão. Funcionalidade que é só enfeite fica de fora.

---

## 1. Perfil financeiro da empresa

Uma tela única por empresa ("Perfil financeiro"), preenchida uma vez e revisada todo mês. Hoje existem apenas os custos fixos e o valor-hora.

| Dado | Por que importa | Onde entra no cálculo | Já existe? |
|---|---|---|---|
| **Regime** (MEI / Simples / outro) | Define como o imposto é calculado | Imposto do preço | Parcial (seletor MEI/ME na calculadora) |
| **Faturamento dos últimos 12 meses (RBT12)** | Define a faixa do Simples | Alíquota efetiva | Não |
| **CNAE e anexo** (III, IV ou V) | Cada anexo tem uma tabela diferente | Alíquota efetiva | Não |
| **Folha dos últimos 12 meses** (salários + pró-labore + encargos) | Calcula o Fator R | Anexo III ou V | Não |
| **Valor do DAS do MEI** (mensal) | Custo fixo do MEI, não imposto por venda | Custo fixo mensal | Fixo no código (R$ 80) |
| **Custos fixos mensais** | Base de tudo | Custo fixo por hora, ponto de equilíbrio | **Sim** |
| **Pró-labore** (separado da retirada de lucro) | Salário do dono é custo; lucro é o que sobra | Custo fixo, Fator R | Misturado nos custos fixos |
| **Funcionários: salário + encargos** | O salário de R$ 2.000 custa bem mais que isso | Custo da mão de obra por hora | Só o valor-hora, sem encargos |
| **Horas por dia e dias por semana** | Capacidade bruta | Horas do mês | **Sim** |
| **% de horas faturáveis** (padrão 70%) | Ninguém cobra 100% do tempo | Custo fixo por hora, capacidade | Não |
| **Férias e feriados por ano** | Reduzem as horas vendáveis | Horas faturáveis | Não |
| **Taxa do cartão / meio de pagamento** (%) | Sai da receita | Divisor do preço | Não |
| **Comissão de venda** (%) | Sai da receita | Divisor do preço | Não |
| **Inadimplência média** (%) | Parte do que você vende não recebe | Divisor do preço | Não |
| **Reserva / imprevistos** (%) | Colchão para mês ruim e equipamento que quebra | Divisor do preço | Não |
| **Depreciação de equipamentos** (valor ÷ meses de vida útil) | Computador e máquina precisam ser trocados | Custo fixo mensal | Não (o usuário pode lançar à mão) |
| **Margem de lucro desejada** (%) | Meta do dono | Preço ideal | **Sim** (por orçamento) |
| **Saldo de caixa atual** | Fôlego da empresa | Meses de reserva, fluxo de caixa | Não |

### Fórmulas-base usadas pelo resto do plano

```
Alíquota efetiva (Simples) = (RBT12 × alíquota nominal − parcela a deduzir) ÷ RBT12
Fator R                    = folha 12 meses ÷ RBT12          (≥ 28% → Anexo III; < 28% → Anexo V)
Horas faturáveis/mês       = (dias úteis no ano − férias − feriados) × horas/dia × % faturável ÷ 12
Custo fixo por hora        = custo fixo mensal ÷ horas faturáveis/mês
Deduções da venda (D)      = alíquota efetiva + taxa de cartão + comissão + inadimplência + reserva
Preço mínimo               = custo direto do serviço ÷ (1 − D)           (lucro zero)
Preço ideal                = custo direto do serviço ÷ (1 − D − margem)
```

*Custo direto do serviço* = custos variáveis + horas × (custo fixo por hora + mão de obra por hora com encargos).
No MEI, a alíquota é 0% e o DAS entra no custo fixo.

---

## 2. Funcionalidades de análise e decisão

### P1: sem isso, o dono decide no escuro

#### P1.1 Preço mínimo × ideal × mercado
- **O que é:** em cada orçamento, três números lado a lado. O orçamento fica vermelho se o preço final (depois do desconto) estiver abaixo do mínimo.
- **Pergunta:** "Esse preço me dá lucro? Até quanto posso dar de desconto?"
- **Fórmula:** mínimo e ideal conforme a seção 1. O preço de mercado é informado pelo usuário (opcional). Desconto máximo = preço ideal − preço mínimo.
- **Dados:** os que já existem, mais o perfil financeiro (D). Antes do perfil, funciona com a alíquota informada.

#### P1.2 Ponto de equilíbrio
- **O que é:** um card na Home: "Você precisa faturar R$ X ou vender Y horas por mês para não ter prejuízo."
- **Pergunta:** "Quanto preciso vender para pagar as contas?"
- **Fórmula:**
  ```
  Margem de contribuição (MC%) = 1 − (custos variáveis + deduções D) ÷ receita
  Ponto de equilíbrio (R$/mês) = custos fixos mensais ÷ MC%
  Ponto de equilíbrio (horas)  = custos fixos mensais ÷ (preço médio da hora − custo variável por hora − D × preço da hora)
  ```
  A MC% inicial vem da média dos orçamentos salvos. Depois da Fase 3, vem dos orçamentos aprovados.
- **Dados:** custos fixos (existe), orçamentos salvos (existe), deduções (perfil).

#### P1.3 Status do orçamento e taxa de conversão
- **O que é:** cada orçamento passa a ter um status: Rascunho → Enviado → Aprovado / Recusado (+ motivo: preço, prazo, outro) → Pago.
- **Pergunta:** "Quanto do que eu orço vira dinheiro? Estou perdendo venda por preço?"
- **Fórmula:**
  ```
  Conversão (qtd)   = aprovados ÷ (aprovados + recusados)
  Conversão (R$)    = valor aprovado ÷ valor enviado
  Perda por preço   = recusados com motivo "preço" ÷ recusados
  ```
- **Dados:** campo novo `status` (+ `motivo_recusa`, `data_status`) na tabela Orcamento. É a base de quase tudo o que vem depois: só orçamento aprovado é venda de verdade.

#### P1.4 Capacidade e horas livres
- **O que é:** "Neste mês você tem 123 h vendáveis; 90 h já estão vendidas; restam 33 h."
- **Pergunta:** "Posso aceitar mais um projeto? Preciso contratar? Estou ocioso?"
- **Fórmula:**
  ```
  Ocupação      = horas dos orçamentos aprovados no mês ÷ horas faturáveis/mês
  Horas livres  = horas faturáveis/mês − horas aprovadas
  ```
  Ocupação acima de 90% por 2 meses seguidos indica aumentar o preço ou contratar. Abaixo de 50% indica foco em vender.
- **Dados:** horas do orçamento (já estão no JSON `dados`), status aprovado (P1.3), % faturável (perfil).

#### P1.5 Alertas essenciais
Avisos curtos na Home, cada um com **o que fazer**:

| Alerta | Regra | Ação sugerida |
|---|---|---|
| **Orçamento com prejuízo** | Preço final < preço mínimo | "Reduza o desconto ou o escopo" |
| **Limite do MEI** | Faturamento do ano ≥ 80% do limite anual (hoje R$ 81 mil; confirmar se mudou) | "Planeje a migração para ME. Até 20% acima do limite, você paga a diferença; acima disso, o desenquadramento é retroativo" |
| **Fator R abaixo de 28%** | Folha 12m ÷ RBT12 < 28% (Anexo III/V) | "Aumentar o pró-labore em R$ X/mês reduz seu imposto de ~15,5% para ~6%" (mostrar a conta) |
| **Abaixo do ponto de equilíbrio** | Vendas aprovadas no mês < ponto de equilíbrio | "Faltam R$ X / Y horas para fechar o mês no zero" |
| **Custo fixo subindo** | Custo fixo atual > média dos 3 meses anteriores + 10% | "Seu custo/hora subiu de R$ A para R$ B; revise o preço" |

- **Dados:** os alertas 1 e 5 funcionam com os dados atuais (o 5 exige guardar o histórico mensal dos custos fixos). Os alertas 2 a 4 exigem perfil e status.

### P2: entender e melhorar o resultado

#### P2.1 Fluxo de caixa simples
- **O que é:** lançamento de entradas (recebimentos) e saídas (contas pagas). Mostra o saldo de hoje e a projeção para 30/60/90 dias.
- **Pergunta:** "Vou ter dinheiro para pagar as contas do mês que vem?"
- **Fórmula:**
  ```
  Saldo projetado = saldo atual + a receber (orçamentos aprovados com data prevista) − custos fixos − contas a pagar lançadas
  ```
- **Dados:** tabela nova `Lancamento` (data, tipo entrada/saída, valor, categoria, orçamento vinculado opcional, pago sim/não). Ao marcar um orçamento como "Pago", a entrada é criada automaticamente.

#### P2.2 Margem real por cliente e por tipo de serviço
- **O que é:** compara o lucro **planejado** (no orçamento) com o **realizado** (horas e custos de verdade).
- **Pergunta:** "Quais clientes e serviços me dão lucro de verdade? Qual está me custando caro?"
- **Fórmula:**
  ```
  Margem real = (valor recebido − impostos − taxas − horas reais × custo/hora − custos variáveis reais) ÷ valor recebido
  Desvio de horas = horas reais ÷ horas orçadas − 1
  ```
- **Dados:** campo "horas reais" ao concluir o orçamento, campo "tipo de serviço", lançamentos de custo vinculados (P2.1).

#### P2.3 Simulador "E se...?"
Três simulações que respondem às decisões mais comuns:

| Simulação | Fórmula | Resposta mostrada |
|---|---|---|
| **Aumentar o preço em X%** | Queda de vendas que ainda empata = X ÷ (MC% + X) | "Com +10% no preço, você pode perder até 22% dos clientes e ainda ganhar o mesmo" |
| **Contratar alguém** | Custo mensal = salário × (1 + encargos); receita extra necessária = custo mensal ÷ MC%; horas a vender = custo mensal ÷ (preço-hora − custo var./hora) | "Para pagar o contratado, você precisa vender mais R$ X / Y horas por mês. Seu Fator R sobe para Z%" |
| **Novo custo fixo** (aluguel, software, máquina) | Novo custo/hora e novo ponto de equilíbrio | "Seu custo/hora vai de R$ A para R$ B; o ponto de equilíbrio sobe R$ C" |

- **Dados:** perfil + MC% (P1.2). Funciona sem fluxo de caixa.

#### P2.4 Inadimplência real
- **O que é:** orçamentos aprovados e vencidos sem pagamento.
- **Fórmula:** inadimplência = valor vencido não pago ÷ valor vencido total (12 meses). O resultado **substitui** o % estimado no perfil.
- **Dados:** status Pago (P1.3) + data prevista de pagamento.

### P3: visão de saúde e planejamento

#### P3.1 Indicadores de saúde financeira (semáforo)
Um quadro com 6 números, cada um verde, amarelo ou vermelho:

| Indicador | Fórmula | Verde | Vermelho |
|---|---|---|---|
| Margem líquida | lucro ÷ receita (do mês) | ≥ 15% | < 5% |
| Meses de reserva | saldo de caixa ÷ custo fixo mensal | ≥ 3 | < 1 |
| Ocupação | ver P1.4 | 60–85% | < 40% ou > 95% |
| Conversão | ver P1.3 | ≥ 30% | < 15% |
| Concentração de clientes | receita do maior cliente ÷ receita total (12m) | ≤ 25% | > 40% |
| Inadimplência | ver P2.4 | ≤ 3% | > 10% |

As faixas são referências gerais para serviços. Elas devem ser ajustáveis no futuro, mas o MVP usa valores fixos.

#### P3.2 Sazonalidade
- **O que é:** faturamento mês a mês dos últimos 12–24 meses, com a média e os meses fracos destacados.
- **Pergunta:** "Quanto preciso guardar nos meses bons para cobrir os fracos?"
- **Fórmula:** reserva sazonal = Σ (ponto de equilíbrio − receita) nos meses abaixo do ponto de equilíbrio.
- **Dados:** histórico de recebimentos (P2.1). Antes disso, usa os orçamentos aprovados.

#### P3.3 Diagnóstico mensal
- **O que é:** um resumo automático no dia 1º do mês: "Você faturou R$ X (Y% do ponto de equilíbrio), lucro de Z%, 3 alertas e 1 sugestão de ação."
- **Dados:** tudo o que foi listado acima; só junta o que já existe.

### O que fica de fora (por ora)
- Integração bancária / Open Finance, emissão de nota fiscal e boletos: são úteis, mas não dizem o que decidir e custam caro para manter.
- Contabilidade completa (DRE contábil, balanço): é trabalho do contador; o app foca na gestão.
- Gráficos extras sem ação associada.

---

## 3. Ordem de entrega

Cada fase é pequena, entrega algo útil sozinha e não depende da seguinte.

### Fase 0: preço certo (em andamento)
Correções A1 a A9. **Dados:** os existentes.

### Fase 1: decisões com os dados que JÁ existem
| Entrega | Usa |
|---|---|
| P1.1 Preço mínimo × ideal (sem o preço de mercado ainda) | Custos fixos, mão de obra, orçamento |
| P1.2 Ponto de equilíbrio (MC% média dos orçamentos salvos) | Custos fixos, orçamentos |
| Alerta "orçamento com prejuízo" | Orçamento |

**Dado novo: nenhum.** A tela pode avisar "estimativa: complete o perfil para mais precisão".

### Fase 2: Perfil financeiro
| Entrega | Exige dado novo |
|---|---|
| Tela "Perfil financeiro" (seção 1) | RBT12, anexo, folha, % faturável, férias/feriados, taxas, comissão, inadimplência estimada, reserva, saldo de caixa |
| Alíquota efetiva e Fator R automáticos no preço | Idem |
| Alertas: limite do MEI, Fator R | Idem + faturamento acumulado (até haver lançamentos, informado à mão) |
| Histórico mensal dos custos fixos → alerta "custo fixo subindo" | Guardar um snapshot mensal |

### Fase 3: Funil de vendas e capacidade
| Entrega | Exige dado novo |
|---|---|
| P1.3 Status do orçamento + conversão + motivo de recusa | `status`, `motivo_recusa`, `data_status`, `data_prevista_pagamento` na tabela Orcamento |
| P1.4 Capacidade e horas livres | Nenhum além do status |
| Alerta "abaixo do ponto de equilíbrio" (com vendas aprovadas) | Nenhum além do status |
| Relatórios existentes passam a filtrar por status | Nenhum |

**Com isto, os 5 itens P1 estão completos.**

### Fase 4: Dinheiro de verdade
| Entrega | Exige dado novo |
|---|---|
| P2.1 Fluxo de caixa simples | Tabela `Lancamento` |
| P2.4 Inadimplência real | Status Pago + data prevista |
| P2.2 Margem real por cliente e serviço | `horas_reais`, `tipo_servico` no orçamento; lançamentos vinculados |

### Fase 5: Decidir o futuro
| Entrega | Exige dado novo |
|---|---|
| P2.3 Simulador "E se...?" | Nenhum (usa perfil + MC%) e pode ser antecipado para depois da Fase 2 |
| P1.1 completo: preço de mercado | Campo opcional "preço do concorrente" por tipo de serviço |
| P3.1 Indicadores de saúde | Nenhum |
| P3.2 Sazonalidade | Histórico de 12+ meses |
| P3.3 Diagnóstico mensal | Nenhum |

---

## 4. Mudanças de dados (resumo para o desenvolvimento)

| Onde | Campo / tabela nova | Fase |
|---|---|---|
| Empresa | Perfil financeiro (campos da seção 1) | 2 |
| Empresa | Snapshot mensal de custos fixos | 2 |
| Orcamento | `status`, `motivo_recusa`, `data_status`, `data_prevista_pagamento` | 3 |
| Orcamento | `horas_reais`, `tipo_servico`, `preco_mercado` | 4–5 |
| Nova | `Lancamento` (data, tipo, valor, categoria, id_orcamento?, pago) | 4 |

Os valores legais (limite do MEI, DAS, tabelas do Simples) devem ficar em **um único arquivo de configuração** com o ano de vigência, porque mudam todo ano.
