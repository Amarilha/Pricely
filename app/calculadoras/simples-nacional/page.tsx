import type { Metadata } from "next"
import { CalcSimples, Convite } from "@/components/calculadoras/calculadoras"

export const metadata: Metadata = {
  title: "Calculadora do Simples Nacional: alíquota efetiva e DAS | Nexprice",
  description: "Calcule a alíquota efetiva do Simples Nacional pela sua faixa de faturamento, nos Anexos I a V, e estime o DAS do mês.",
}

export default function SimplesNacionalPage() {
  return (
    <>
      <header className="space-y-3">
        <h1 className="text-4xl font-bold">Calculadora do Simples Nacional</h1>
        <p className="text-lg text-muted-foreground">A alíquota que você paga de verdade, pela faixa de faturamento, e o DAS estimado do mês.</p>
      </header>
      <CalcSimples />
      <Convite texto="O Nexprice põe essa alíquota no preço de cada orçamento: o imposto nunca sai do seu lucro." />
      <article className="space-y-4 text-muted-foreground [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-foreground">
        <h2>Como a alíquota efetiva é calculada?</h2>
        <p>
          Alíquota efetiva = (faturamento dos últimos 12 meses × alíquota nominal da faixa − parcela a deduzir) ÷ faturamento dos últimos 12 meses. As tabelas
          são as da LC 155/2016, com seis faixas até R$ 4,8 milhões por ano.
        </p>
        <h2>Qual é o meu anexo?</h2>
        <p>
          Depende da atividade (CNAE): comércio no I, indústria no II, a maioria dos serviços no III, obras e limpeza no IV e serviços intelectuais no V, que
          pode virar III pelo Fator R. Na dúvida, confirme com o contador.
        </p>
        <h2>Por que cobrar o imposto no preço?</h2>
        <p>
          O imposto é calculado sobre o valor cobrado. Se o preço não o inclui, ele sai do seu lucro em toda venda. Por isso ele entra no preço dividindo, e não
          somando: preço = custo ÷ (1 − imposto − margem).
        </p>
      </article>
    </>
  )
}
