import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { CalcPrecoHora, Convite } from "@/components/calculadoras/calculadoras"
import { PROFISSOES } from "../../profissoes"

type Props = { params: Promise<{ profissao: string }> }

export const dynamicParams = false // só as profissões da lista: o resto é 404

export function generateStaticParams() {
  return Object.keys(PROFISSOES).map((profissao) => ({ profissao }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = PROFISSOES[(await params).profissao]
  if (!p) return {}
  return {
    title: `Quanto cobrar por hora como ${p.titulo} em 2026 | Calculadora grátis`,
    description: `Calcule o valor da hora de ${p.titulo} com impostos, custos fixos e o salário que você quer tirar. Grátis e sem cadastro.`,
  }
}

export default async function PrecoHoraPage({ params }: Props) {
  const slug = (await params).profissao
  const p = PROFISSOES[slug]
  if (!p) notFound()
  return (
    <>
      <header className="space-y-3">
        <h1 className="text-4xl font-bold">Quanto cobrar por hora como {p.titulo}</h1>
        <p className="text-lg text-muted-foreground">
          Diga quanto quer tirar por mês e quanto custa manter o seu trabalho. A calculadora soma imposto, horas que ninguém paga e lucro.
        </p>
      </header>
      <CalcPrecoHora profissao={p} />
      <Convite texto="Achou o seu preço? No Nexprice ele vira orçamento em PDF em um minuto, e você acompanha quem aprovou e quem pagou." />
      <article className="space-y-4 text-muted-foreground [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-foreground">
        <h2>Como a conta é feita</h2>
        <p>
          Custo do mês (o que você quer tirar + custos fixos) ÷ horas que viram cobrança = custo por hora. Depois o preço divide esse custo pelo que sobra
          tirando imposto, taxas, calote, reserva e o lucro desejado. É por isso que o valor da hora sai bem acima de &ldquo;salário ÷ 160 horas&rdquo;.
        </p>
        <h2>Por que só 70% das horas?</h2>
        <p>
          Ninguém paga o tempo de responder mensagem, fazer orçamento, ir ao banco ou tirar férias. Contar 100% das horas é o erro mais comum de quem cobra barato
          demais.
        </p>
        <h2>Outras profissões</h2>
        <div className="flex flex-wrap gap-2">
          {Object.entries(PROFISSOES)
            .filter(([s]) => s !== slug)
            .map(([s, outra]) => (
              <Link key={s} href={`/calculadoras/quanto-cobrar-por-hora/${s}`} className="rounded-full border px-3 py-1 text-sm hover:border-primary hover:text-primary">
                {outra.titulo}
              </Link>
            ))}
        </div>
      </article>
    </>
  )
}
