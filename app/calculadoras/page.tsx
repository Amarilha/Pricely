import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, Clock, Landmark, Scale } from "lucide-react"
import { Cabecalho } from "@/components/calculadoras/calculadoras"
import { PROFISSOES } from "./profissoes"

export const metadata: Metadata = {
  title: "Calculadoras grátis para MEI e pequena empresa | Nexprice",
  description: "Calcule quanto cobrar por hora, o Fator R e a alíquota do Simples Nacional. Grátis, sem cadastro.",
}

const CALCULADORAS = [
  { href: "/calculadoras/quanto-cobrar-por-hora/designer", icone: Clock, titulo: "Quanto cobrar por hora", texto: "O preço da sua hora com impostos, custos e o seu salário. Por profissão." },
  { href: "/calculadoras/fator-r", icone: Scale, titulo: "Fator R", texto: "Anexo III ou V? E quanto você economiza ajustando o pró-labore." },
  { href: "/calculadoras/simples-nacional", icone: Landmark, titulo: "Simples Nacional", texto: "A alíquota efetiva da sua faixa e o DAS do mês, nos cinco anexos." },
]

export default function CalculadorasPage() {
  return (
    <>
      <Cabecalho
        rotulo="Grátis · sem cadastro"
        titulo="Calculadoras para quem vende serviço"
        texto="As mesmas contas que o Nexprice usa para montar os seus orçamentos."
      />
      <div className="grid gap-5 md:grid-cols-3">
        {CALCULADORAS.map((c) => (
          <Link key={c.href} href={c.href} className="group flex flex-col gap-4 rounded-3xl bg-card p-7 shadow-[var(--sombra)] transition-transform hover:-translate-y-1">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <c.icone className="h-5 w-5" />
            </span>
            <div className="flex-1 space-y-2">
              <h2 className="text-xl font-semibold tracking-tight">{c.titulo}</h2>
              <p className="text-sm text-muted-foreground">{c.texto}</p>
            </div>
            <span className="flex items-center gap-1 text-sm font-medium text-primary">
              Calcular <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </span>
          </Link>
        ))}
      </div>
      <section className="space-y-5 text-center">
        <h2 className="text-2xl font-semibold tracking-tight">Quanto cobrar por hora, por profissão</h2>
        <div className="flex flex-wrap justify-center gap-2">
          {Object.entries(PROFISSOES).map(([slug, p]) => (
            <Link key={slug} href={`/calculadoras/quanto-cobrar-por-hora/${slug}`} className="rounded-full bg-card px-5 py-2 text-sm shadow-[var(--sombra)] hover:text-primary">
              {p.titulo}
            </Link>
          ))}
        </div>
      </section>
    </>
  )
}
