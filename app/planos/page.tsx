import type { Metadata } from "next"
import { PricingPlans } from "@/components/site/pricing-plans"
import { PricingFAQ } from "@/components/site/pricing-faq"
import { SiteHeader } from "@/components/site/site-header"
import { SiteFooter } from "@/components/site/site-footer"
import { TemaClaro } from "@/components/site/tema-claro"
import { AdsBanner } from "@/components/ads-banner"

export const metadata: Metadata = {
  title: "Planos | Nexprice",
  description: "O Nexprice é grátis durante o lançamento: precificação, orçamento em PDF e gestão financeira para quem vende serviço.",
}

export default function PlanosPage() {
  return (
    <TemaClaro>
      <SiteHeader />
      <main className="flex-1">
        <div className="container mx-auto py-16 px-4">
          <div className="mx-auto mb-14 max-w-2xl space-y-4 text-center">
            <p className="text-sm font-medium text-primary">Lançamento</p>
            <h1 className="text-5xl font-semibold tracking-tight">Grátis. Tudo liberado.</h1>
            <p className="text-lg text-muted-foreground">Use todas as funções sem pagar nada enquanto o Nexprice está em lançamento.</p>
          </div>
          <PricingPlans />
          <AdsBanner dataAdSlot="8323063714" className="mx-auto mt-16 max-w-4xl" />
          <PricingFAQ />
        </div>
      </main>
      <SiteFooter />
    </TemaClaro>
  )
}
