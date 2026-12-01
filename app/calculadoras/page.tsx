import type { Metadata } from "next"
import Link from "next/link"
import { Card, CardContent } from "@/components/ui/card"
import { PROFISSOES } from "./profissoes"

export const metadata: Metadata = {
  title: "Calculadoras grátis para MEI e pequena empresa | Nexprice",
  description: "Calcule quanto cobrar por hora, o Fator R e a alíquota do Simples Nacional. Grátis, sem cadastro.",
}

const CALCULADORAS = [
  { href: "/calculadoras/quanto-cobrar-por-hora/designer", titulo: "Quanto cobrar por hora", texto: "O preço da sua hora com impostos, custos e o seu salário. Por profissão." },
  { href: "/calculadoras/fator-r", titulo: "Fator R", texto: "Descubra se você paga pelo Anexo III ou V e quanto economiza mudando o pró-labore." },
  { href: "/calculadoras/simples-nacional", titulo: "Alíquota do Simples Nacional", texto: "A alíquota efetiva da sua faixa e o DAS do mês, nos cinco anexos." },
]

export default function CalculadorasPage() {
  return (
    <>
      <header className="space-y-3">
        <h1 className="text-4xl font-bold">Calculadoras para quem vende serviço</h1>
        <p className="text-lg text-muted-foreground">Grátis e sem cadastro. As mesmas contas que o Nexprice usa para montar os seus orçamentos.</p>
      </header>
      <div className="grid gap-4 md:grid-cols-3">
        {CALCULADORAS.map((c) => (
          <Link key={c.href} href={c.href} className="group">
            <Card className="h-full transition-shadow group-hover:shadow-md">
              <CardContent className="space-y-2 p-6">
                <h2 className="font-semibold group-hover:text-primary">{c.titulo}</h2>
                <p className="text-sm text-muted-foreground">{c.texto}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Quanto cobrar por hora, por profissão</h2>
        <div className="flex flex-wrap gap-2">
          {Object.entries(PROFISSOES).map(([slug, p]) => (
            <Link key={slug} href={`/calculadoras/quanto-cobrar-por-hora/${slug}`} className="rounded-full border px-4 py-1.5 text-sm hover:border-primary hover:text-primary">
              {p.titulo}
            </Link>
          ))}
        </div>
      </section>
    </>
  )
}
