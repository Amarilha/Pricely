import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, Calculator, FileText, HeartPulse, Lightbulb } from "lucide-react"
import { Button } from "@/components/ui/button"
import { SiteHeader } from "@/components/site/site-header"
import { SiteFooter } from "@/components/site/site-footer"
import { TemaClaro } from "@/components/site/tema-claro"
import { AdsBanner } from "@/components/ads-banner"

export const metadata: Metadata = {
  title: "Nexprice | Quanto cobrar pelo seu serviço, com o imposto certo",
  description:
    "Precificação e orçamento para MEI e pequenas empresas de serviço: preço com o Simples e o Fator R, orçamento em PDF e a saúde do negócio num lugar só.",
}

const RECURSOS = [
  { icone: Calculator, titulo: "Preço certo", texto: "Custos, horas que ninguém paga, imposto do Simples com Fator R e o seu lucro. Você vê o mínimo, o ideal e até quanto dá para descontar." },
  { icone: FileText, titulo: "Orçamento em PDF", texto: "Pronto para mandar no WhatsApp, com validade, prazo, forma de pagamento e aceite. Seus custos internos nunca aparecem para o cliente." },
  { icone: HeartPulse, titulo: "Saúde do negócio", texto: "Quanto precisa vender no mês, quem está devendo, o caixa dos próximos 30 dias e um semáforo do que olhar primeiro." },
  { icone: Lightbulb, titulo: "Decisões", texto: "E se eu subir o preço 10%? Dá para contratar? O simulador responde com os números da sua empresa." },
]

const PASSOS = [
  ["Cadastre a empresa", "Nome, CNPJ e os custos fixos do mês."],
  ["Responda 8 perguntas", "O Perfil Financeiro calcula o seu custo e o preço por hora."],
  ["Mande o orçamento", "Escolha o cliente, ajuste as horas e gere o PDF."],
]

// Exemplo real do teste com uma software house fictícia (3 pessoas, ME no Anexo III).
const EXEMPLO = [
  ["Preço mínimo", "R$ 105,69/h"],
  ["Imposto (Anexo III)", "9,3%"],
  ["Precisa vender no mês", "R$ 33.640"],
]

export default function HomePage() {
  return (
    <TemaClaro>
      <SiteHeader />
      <main className="flex-1">
        <section className="container mx-auto px-4 pb-20 pt-20 text-center sm:pt-28">
          <p className="text-sm font-medium text-primary">Para MEI e pequenas empresas de serviço</p>
          <h1 className="mx-auto mt-4 max-w-3xl text-5xl font-semibold tracking-tight sm:text-7xl">
            Saiba quanto cobrar.
            <br />
            <span className="text-muted-foreground">Feche mais orçamentos.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg text-muted-foreground">
            O Nexprice calcula o preço certo com o imposto do Simples, gera o orçamento em PDF e mostra se o seu negócio está saudável.
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Button asChild size="lg" className="rounded-full px-8">
              <Link href="/cadastro">Começar grátis</Link>
            </Button>
            <Link href="/calculadoras" className="flex items-center gap-1 font-medium text-primary hover:underline">
              Testar uma calculadora <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mx-auto mt-16 max-w-3xl rounded-3xl bg-card p-6 text-left shadow-[var(--sombra)] sm:p-10">
            <p className="text-xs font-medium text-muted-foreground">Exemplo: software house com 3 pessoas</p>
            <div className="mt-4 grid gap-6 sm:grid-cols-[1.2fr_1fr] sm:items-center">
              <div className="rounded-2xl bg-primary p-6 text-primary-foreground">
                <p className="text-sm opacity-80">Cobre por hora</p>
                <p className="mt-1 text-5xl font-semibold tracking-tight">R$ 140,52</p>
                <p className="mt-2 text-sm opacity-80">com 20% de lucro, depois do imposto</p>
              </div>
              <dl className="space-y-4">
                {EXEMPLO.map(([nome, valor]) => (
                  <div key={nome} className="flex items-baseline justify-between gap-4 border-b pb-3 last:border-0">
                    <dt className="text-sm text-muted-foreground">{nome}</dt>
                    <dd className="font-semibold tabular-nums">{valor}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        <section className="bg-card py-24">
          <div className="container mx-auto px-4">
            <h2 className="mx-auto max-w-2xl text-center text-4xl font-semibold tracking-tight">Tudo o que a planilha não faz por você.</h2>
            <div className="mx-auto mt-14 grid max-w-5xl gap-6 sm:grid-cols-2">
              {RECURSOS.map((r) => (
                <div key={r.titulo} className="rounded-3xl bg-background p-8">
                  <r.icone className="h-7 w-7 text-primary" />
                  <h3 className="mt-5 text-xl font-semibold tracking-tight">{r.titulo}</h3>
                  <p className="mt-2 text-muted-foreground">{r.texto}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="container mx-auto px-4 py-24">
          <h2 className="text-center text-4xl font-semibold tracking-tight">Do cadastro ao primeiro orçamento em 5 minutos.</h2>
          <ol className="mx-auto mt-14 grid max-w-5xl gap-6 sm:grid-cols-3">
            {PASSOS.map(([titulo, texto], i) => (
              <li key={titulo} className="rounded-3xl bg-card p-8 shadow-[var(--sombra)]">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">{i + 1}</span>
                <h3 className="mt-5 text-lg font-semibold">{titulo}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{texto}</p>
              </li>
            ))}
          </ol>
        </section>

        <AdsBanner dataAdSlot="8323063714" className="container mx-auto mb-16 max-w-5xl px-4" />

        <section className="container mx-auto px-4 pb-24">
          <div className="mx-auto flex max-w-5xl flex-col items-start gap-6 rounded-3xl bg-foreground p-10 text-background sm:flex-row sm:items-center sm:justify-between sm:p-14">
            <div className="space-y-2">
              <h2 className="text-3xl font-semibold tracking-tight">Grátis durante o lançamento.</h2>
              <p className="opacity-70">Sem cartão. Comece pelas calculadoras ou crie a sua conta.</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="rounded-full px-8">
                <Link href="/cadastro">Criar conta</Link>
              </Button>
              <Button asChild size="lg" variant="secondary" className="rounded-full px-8">
                <Link href="/calculadoras">Ver calculadoras</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </TemaClaro>
  )
}
