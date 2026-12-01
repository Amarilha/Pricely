import type { Metadata } from "next"
import { CalcFatorR, Convite } from "@/components/calculadoras/calculadoras"

export const metadata: Metadata = {
  title: "Calculadora de Fator R 2026: Anexo III ou V? | Nexprice",
  description: "Calcule o Fator R da sua empresa, veja se paga pelo Anexo III ou V do Simples Nacional e quanto economiza ajustando o pró-labore.",
}

export default function FatorRPage() {
  return (
    <>
      <header className="space-y-3">
        <h1 className="text-4xl font-bold">Calculadora de Fator R</h1>
        <p className="text-lg text-muted-foreground">Descubra se a sua empresa paga pelo Anexo III ou pelo Anexo V do Simples Nacional, e quanto dá para economizar.</p>
      </header>
      <CalcFatorR />
      <Convite texto="No Nexprice o Fator R entra sozinho no preço de cada orçamento, e você manda o PDF para o cliente." />
      <article className="space-y-4 text-muted-foreground [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-foreground">
        <h2>O que é o Fator R?</h2>
        <p>
          É a divisão da folha de pagamento dos últimos 12 meses (pró-labore, salários e encargos) pelo faturamento do mesmo período. Ele vale para
          serviços como design, programação, consultoria, engenharia e publicidade (LC 123/2006, art. 18, §5º-J e §5º-M).
        </p>
        <h2>Por que ele importa?</h2>
        <p>
          Com Fator R de 28% ou mais, a empresa paga pelo Anexo III, que começa em 6%. Abaixo de 28%, paga pelo Anexo V, que começa em 15,5%. Na mesma faixa
          de faturamento, a diferença passa de 9 pontos percentuais.
        </p>
        <h2>Vale aumentar o pró-labore?</h2>
        <p>
          Muitas vezes sim: o imposto que cai costuma ser maior que os 11% de INSS pagos sobre o pró-labore a mais. Mas o pró-labore também tem Imposto de Renda
          na pessoa física, que depende de cada sócio. Use o resultado acima para conversar com o seu contador.
        </p>
      </article>
    </>
  )
}
