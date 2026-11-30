# Dados a coletar: Pricely/Nexprice

**Objetivo:** pedir o mínimo para começar, mostrar resultado logo, e pedir mais dados só quando o usuário já viu valor.

**Regra:** cada dado pedido precisa melhorar um cálculo ou uma decisão. O que não muda nenhum número fica fora.

**Legenda**
- **Nível:** O = obrigatório · R = recomendado · Op = opcional
- **Frequência:** 1× = uma vez (revisar quando mudar) · Mês = todo mês · Orç = a cada orçamento · Ano = uma vez por ano

---

## 1 e 2. Dados por momento de coleta

### (a) Cadastro inicial da empresa (onboarding: até 5 minutos)

| # | Dado (nome para o usuário) | Por que importa | Nível | Frequência | De onde tirar |
|---|---|---|---|---|---|
| A1 | **Você é MEI ou empresa do Simples (ME/EPP)?** | Define se há imposto sobre a venda (ME) ou só o DAS mensal fixo (MEI) | O | 1× | Cartão CNPJ, contador |
| A2 | **Que tipo de serviço você faz?** (lista: design, TI, consultoria, obra/reforma, beleza, manutenção, outro) | Sugere o anexo do Simples e se o serviço é sujeito ao Fator R | O | 1× | O próprio usuário; a confirmação vem do CNAE |
| A3 | **Quanto você faturou nos últimos 12 meses?** (aproximado) | Faixa do Simples (alíquota efetiva), limite do MEI, Fator R | O | Mês (depois fica automático) | Extrato da conta PJ, relatório do contador, PGDAS-D, notas emitidas |
| A4 | **Quanto você gasta por mês para manter a empresa aberta?** (total; detalhar depois) | Custo fixo por hora e ponto de equilíbrio. **É o dado que mais pesa no preço.** | O | Mês | Extrato, faturas de aluguel, internet, software, contador, DAS (no MEI) |
| A5 | **Quanto você precisa tirar por mês para você?** (pró-labore / retirada) | Entra como custo mensal. Sem ele, o preço só paga as contas da empresa e não paga o dono. | O | 1× | Orçamento pessoal do dono |
| A6 | **Tem funcionários? Quanto paga de salários por mês (total)?** | Custo de mão de obra e Fator R (folha ÷ faturamento) | O (0 se não tiver) | Mês | Folha de pagamento, contador |
| A7 | **Quantos dias por semana e quantas horas por dia você trabalha?** | Capacidade (horas disponíveis) e custo por hora | O | 1× | O próprio usuário |
| A8 | **Quanto você cobra hoje por hora (ou por um serviço típico)?** | Mostra logo "você cobra X, deveria cobrar Y". É o momento em que o usuário vê o valor do app. | O | 1× | Últimos orçamentos/notas |
| A9 | % do tempo que vira cobrança (horas faturáveis) | Corrige o custo por hora: vendas, administração e retrabalho não são pagos | R (padrão 70%) | Ano | Estimativa; depois o app calcula pelas horas reais |
| A10 | Férias e feriados por ano | Reduzem as horas vendáveis | R (padrão: 20 dias úteis de férias + 10 feriados) | Ano | Calendário do usuário |
| A11 | Como você recebe: % Pix/dinheiro, % cartão, % boleto; parcela? | Taxa média sobre a venda (vai para o divisor do preço) | R (padrão 0%) | 1× | Extrato da maquininha/gateway, contrato da adquirente |
| A12 | Paga comissão a alguém ou a uma plataforma? (%) | Também vai para o divisor do preço | R (padrão 0%) | 1× | Contrato com vendedor/plataforma |
| A13 | Margem de lucro desejada (%) | Preço ideal | R (padrão 20%) | 1× | Decisão do dono; o app sugere |
| A14 | Quanto tem em caixa hoje (conta PJ + aplicação de giro) | Meses de reserva, fluxo de caixa | R | Mês | Extrato bancário |
| A15 | Lista dos custos fixos (detalhar o total de A4) | Mostra quem pesa mais e permite o alerta "custo subiu" | R | Mês | Extrato, faturas |
| A16 | Equipamentos (valor de compra e vida útil em anos) | Depreciação: separa dinheiro para trocar computador e máquinas | Op | 1× | Notas de compra |
| A17 | Encargos dos funcionários (%) | Custo real do funcionário | Op (padrão 29% CLT; +22% no Anexo IV) | Ano | Contador, folha |
| A18 | Calote médio: de cada R$ 100 vendidos, quanto não recebe? | Vai para o divisor do preço; depois o app calcula sozinho | Op (padrão 2%) | Ano | Histórico do usuário |
| A19 | Reserva para imprevistos (%) | Colchão no preço para retrabalho e mês ruim | Op (padrão 5%) | 1× | Decisão do dono |
| A20 | CNAE principal | Confirma o anexo e o Fator R com certeza | Op | 1× | Cartão CNPJ (consulta pela Receita) |

### (b) Por orçamento

| # | Dado | Por que importa | Nível | De onde tirar |
|---|---|---|---|---|
| B1 | Cliente | Margem e concentração por cliente | O | Cadastro de clientes |
| B2 | **Horas estimadas** | Custo do serviço (custo/hora × horas) e capacidade | O | Experiência do usuário; o app sugere a média de serviços parecidos |
| B3 | Custos que só existem por causa deste serviço (material, deslocamento, terceiros) | Custo variável: entra direto no preço | O (pode ser 0) | Cotação de fornecedores |
| B4 | **Tipo de serviço** (categoria) | Margem real e desvio de horas por tipo; preço médio de mercado | R | Lista criada pelo usuário |
| B5 | Forma de pagamento deste cliente (Pix, cartão, parcelas) | Ajusta a taxa daquele orçamento | R (padrão: o do cadastro) | Negociação com o cliente |
| B6 | Desconto (R$ ou %) | Mostra a margem real e o alerta de prejuízo | Op | Negociação |
| B7 | Preço que o concorrente cobra (se souber) | Compara preço mínimo × ideal × mercado | Op | Pesquisa, cliente |
| B8 | **Status:** enviado → aprovado / recusado (+ motivo) → pago | Conversão e vendas reais (o ponto de equilíbrio passa a usar o que foi vendido) | O depois de enviado | Resposta do cliente |
| B9 | Data prevista de pagamento | Fluxo de caixa a receber, inadimplência | R (ao aprovar) | Acordo com o cliente |
| B10 | Horas reais gastas (ao concluir) | Desvio de horas: "você sempre subestima obras em 30%" | R (ao concluir) | Anotação/controle de horas |

### (c) Acompanhamento mensal (o que realmente aconteceu)

Um **fechamento do mês** em uma tela só, sugerido no dia 1º, com 2 a 3 minutos de preenchimento. Os campos vêm pré-preenchidos com o que o app já sabe; o usuário só confirma ou corrige.

| # | Dado | Por que importa | Nível | De onde tirar |
|---|---|---|---|---|
| C1 | Orçamentos que fecharam / recusaram (confirmar status) | Vendas reais, conversão | O | Lista do próprio app |
| C2 | **Quanto entrou na conta** (recebimentos do mês) | Faturamento real → atualiza o RBT12 sozinho | O | Extrato da conta PJ |
| C3 | **Quanto saiu** (despesas pagas: fixas confirmadas + extras) | Lucro real, alerta "custo subindo" | O | Extrato, faturas |
| C4 | Pró-labore e salários pagos no mês | Fator R automático, lucro real | R | Folha, extrato |
| C5 | Valor do DAS pago | Confere a alíquota efetiva usada no preço com a real | R | Guia do DAS / PGDAS-D |
| C6 | Saldo da conta no último dia | Meses de reserva, conferência do fluxo de caixa | R | Extrato |
| C7 | Clientes que atrasaram (marcar como "não pago") | Inadimplência real | R | Extrato × orçamentos aprovados |
| C8 | Horas reais trabalhadas no mês (total) | % faturável real (horas cobradas ÷ horas trabalhadas) | Op | Controle de horas, agenda |

---

## 3. O MÍNIMO para começar (8 perguntas)

O onboarding pede **só A1 a A8**, uma pergunta por tela, com o resultado aparecendo ao fim:

1. Você é **MEI** ou **empresa do Simples (ME)**?
2. **Que tipo de serviço** você faz?
3. **Quanto você faturou nos últimos 12 meses?** (aproximado; "acabei de abrir" é uma opção)
4. **Quanto custa manter a empresa por mês?** (aluguel, internet, sistemas, contador, DAS)
5. **Quanto você precisa tirar por mês para você?**
6. **Tem funcionários? Quanto paga de salários por mês?** (0 se não tiver)
7. **Quantos dias por semana e horas por dia você trabalha?**
8. **Quanto você cobra hoje por hora ou por um serviço típico?**

**Tela final do onboarding:** "Seu custo por hora é R$ X. Para ter 20% de lucro, cobre **R$ Y por hora**. Hoje você cobra R$ Z (**N% abaixo/acima**). Você precisa vender R$ W por mês para não ter prejuízo."

**O que fica para depois, e quando pedir**
| Dado | Quando pedir |
|---|---|
| A9 a A13 (faturável, férias, taxas, comissão, margem) | No 1º orçamento, como "ajuste fino" com os padrões já preenchidos |
| A15 (lista dos custos fixos) | Quando o usuário clicar no total de custos, ou no 1º fechamento do mês |
| A14 (caixa) e C (fechamento mensal) | No 1º dia do mês seguinte ao cadastro |
| A16 a A20 (depreciação, encargos, calote, reserva, CNAE) | Pela tela "Melhorar a precisão", com um medidor de "% do perfil completo" |
| B8 a B10 (status, data de pagamento, horas reais) | Na própria lista de orçamentos, com 1 clique |

---

## 4. Validação e valores padrão

### Validações (avisar e pedir confirmação, sem bloquear)

| Regra | Mensagem | Erro comum que ela pega |
|---|---|---|
| Faturamento de 12 meses < custos fixos mensais × 3 | "Esse valor é do ano todo? Parece o faturamento de um mês." | Digitar o faturamento **mensal** no campo anual |
| MEI com faturamento de 12 meses > R$ 81 mil (limite vigente, em arquivo de configuração) | "Acima do limite do MEI. Até 20% a mais você paga a diferença; acima disso o desenquadramento é retroativo. Fale com o contador." | Não saber do limite |
| Custos fixos mensais > faturamento mensal médio × 1,5 | "Seus custos são maiores do que o que você fatura. Confira os valores ou veja o alerta de prejuízo." | Incluir gastos pessoais, ou duplicar itens |
| Pró-labore < salário mínimo (ME) | "O pró-labore não pode ser menor que o salário mínimo para o INSS." | Pró-labore simbólico |
| Pró-labore lançado também como custo fixo **e** como mão de obra | "Seu salário está contado duas vezes." | Duplicidade (já há aviso; manter) |
| Folha de 12 meses > faturamento de 12 meses | "A folha é maior que o faturamento. Confira." | Trocar campos, ou incluir o salário pessoal do sócio de outra empresa |
| Horas por dia > 12 ou dias por semana = 7 | "Trabalhar assim todo mês é sustentável? Use a rotina normal, não a de pico." | Superestimar a capacidade e baratear a hora |
| % faturável > 90% ou < 30% | "O normal é de 60% a 75%. Tem certeza?" | Achar que toda hora trabalhada é cobrada |
| Margem desejada > 60% ou < 5% | "Margem fora do comum para serviços." | Confundir margem com markup (ex.: 100%) |
| Taxas sobre a venda > 15% | "Taxa alta. Confira se não é o total parcelado." | Somar a taxa de todas as parcelas |
| Desconto > (preço − preço mínimo) | "Com esse desconto o orçamento dá prejuízo de R$ X." | Dar desconto no impulso |
| Horas do orçamento > horas livres do mês | "Você não tem horas livres suficientes este mês." | Vender mais do que consegue entregar |
| DAS pago ÷ faturamento do mês muito diferente da alíquota usada (± 2 pontos) | "Seu imposto real foi X%, o app usou Y%. Atualize o anexo, o faturamento ou o Fator R." | Anexo ou faixa errados |
| Custo do orçamento = 0 e horas = 0 | "Orçamento sem custo nem horas: o preço não será confiável." | Orçamento só com o "preço de cabeça" |

### Formatos que costumam vir errados
- **Valor anual × mensal:** deixar sempre visível no rótulo ("por mês" / "nos últimos 12 meses").
- **Bruto × líquido:** pró-labore e salário devem ser **brutos** (antes do INSS). Se o usuário só souber o líquido, oferecer "Sei só o líquido" e calcular bruto = líquido ÷ 0,89 (pró-labore).
- **Faturamento × lucro:** reforçar que faturamento é "tudo o que entrou, antes de pagar qualquer conta".
- **Percentuais:** aceitar "3" e "3%"; recusar "0,03" quando digitado como porcentagem (perguntar).

### Valores padrão (quando o usuário não souber)

| Dado | Padrão | Observação |
|---|---|---|
| Horas faturáveis | **70%** (quem trabalha sozinho: 65%) | Ajustado depois com as horas reais |
| Férias + feriados | 20 dias úteis + 10 feriados/ano | |
| Margem de lucro | **20%** | |
| Taxas sobre a venda | 0% se só Pix; ~3% se cartão à vista; ~5–8% se parcelado | Média ponderada pela forma de recebimento |
| Comissão | 0% | |
| Calote (inadimplência) | 2% | Substituído pelo real após 6 meses |
| Reserva / imprevistos | 5% | |
| Encargos CLT | 29% (Anexos III e V); ~51% no Anexo IV | O Anexo IV paga INSS patronal fora do DAS |
| Faturamento de 12 meses (empresa nova) | Média mensal desde a abertura × 12 | É a regra do Simples para quem tem menos de 12 meses |
| Anexo, se o serviço for sujeito ao Fator R e a folha não for informada | **Anexo V** (mais caro) | Erra para o lado seguro |
| DAS do MEI | Valor do ano vigente (arquivo de configuração) | Muda com o salário mínimo |

---

## 5. Indicadores disponíveis por nível de dado

| Nível | O que o usuário preencheu | O que o app consegue mostrar |
|---|---|---|
| **0: só orçamentos** (sem cadastro) | Orçamentos | Total orçado, nº de orçamentos, ticket médio, orçado por cliente/mês |
| **1: cadastro mínimo** (8 perguntas) | A1 a A8 | Custo por hora · preço mínimo e ideal · **"você cobra X% abaixo do ideal"** · ponto de equilíbrio estimado (R$ e horas) · alíquota efetiva e anexo · Fator R estimado e quanto subir o pró-labore para mudar de anexo · alerta do limite do MEI · horas disponíveis por mês · alerta de orçamento com prejuízo |
| **2: perfil completo** | + A9 a A20 | Preço com taxas, comissão, calote e reserva (mais certeiro) · desconto máximo por orçamento · simulador "E se...?" (aumentar o preço, contratar, novo custo fixo) · depreciação no custo |
| **3: status dos orçamentos** (a partir do 1º mês) | + B8 | Taxa de conversão e motivo de perda · **vendido × ponto de equilíbrio (real)** · ocupação e horas livres · alerta "abaixo do equilíbrio" |
| **4: 3 meses de fechamento** | + C1 a C7 por 3 meses | Lucro real do mês · margem real × planejada · fluxo de caixa com projeção de 30/60/90 dias · meses de reserva · alerta "custo fixo subindo" (média de 3 meses) · alíquota real × usada (conferida pelo DAS) · margem por cliente e por tipo de serviço (com B4 e B10) · desvio de horas orçadas × reais |
| **5: 6 meses** | + C7, B10 | Inadimplência real (substitui o padrão) · % faturável real (substitui os 70%) · tempo médio para fechar e para receber |
| **6: 12 meses** | Histórico completo | Faturamento de 12 meses e Fator R **automáticos** (sem digitar) · sazonalidade (meses fracos e quanto guardar) · concentração de clientes · tendência de crescimento · diagnóstico mensal completo com o semáforo de saúde |

**Como mostrar ao usuário:** um medidor "Precisão da sua análise: 40%" com a próxima ação que mais aumenta a precisão (ex.: "Marque quais orçamentos foram aprovados: +20%"). Cada nível novo desbloqueia um card na Home, e isso incentiva o usuário a preencher mais.
