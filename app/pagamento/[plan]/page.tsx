import type { Metadata } from "next"
import { SiteHeader } from "@/components/site/site-header"
import { SiteFooter } from "@/components/site/site-footer"
import { TemaClaro } from "@/components/site/tema-claro"
import { PaymentForm } from "@/components/site/payment-form"

// Os mesmos planos da página de Planos: grátis no lançamento; o Pro ainda não tem preço.
const plans = [
  { slug: "gratuito", name: "Grátis", price: "R$ 0", period: "com anúncios" },
  { slug: "pro", name: "Pro", price: "Em breve", period: "" },
]

export async function generateMetadata({ params }: { params: Promise<{ plan: string }> }): Promise<Metadata> {
  const { plan: slug } = await params
  const plan = plans.find((p) => p.slug === slug)
  return {
    title: plan ? `Pagamento - ${plan.name}` : "Pagamento",
    description: "Finalize seu pagamento e tenha acesso ao plano escolhido",
  }
}

export default async function PagamentoPlanPage({ params }: { params: Promise<{ plan: string }> }) {
  const { plan: slug } = await params
  const plan = plans.find((p) => p.slug === slug)

  if (!plan) {
    return (
      <TemaClaro>
        <SiteHeader />
        <main className="flex-1 flex items-center justify-center">
          <p className="text-xl">Plano não encontrado.</p>
        </main>
        <SiteFooter />
      </TemaClaro>
    )
  }

  return (
    <TemaClaro>
      <SiteHeader />
      <main className="flex-1">
        <div className="container max-w-md mx-auto py-16 px-4">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold mb-2">Finalizar Assinatura: {plan.name}</h1>
            <p className="text-muted-foreground">Confira o plano escolhido abaixo.</p>
          </div>
          <div className="mb-6 text-center">
            <p className="text-xl font-semibold">
              {plan.price} <span className="text-sm font-normal text-muted-foreground">{plan.period}</span>
            </p>
          </div>
          <PaymentForm plan={plan.name} />
        </div>
      </main>
      <SiteFooter />
    </TemaClaro>
  )
}
