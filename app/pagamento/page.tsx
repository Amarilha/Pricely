import type { Metadata } from "next"
import { SiteHeader } from "@/components/site/site-header"
import { SiteFooter } from "@/components/site/site-footer"
import { TemaClaro } from "@/components/site/tema-claro"
import { PaymentForm } from "@/components/site/payment-form"

export const metadata: Metadata = {
  title: "Pagamento | Nexprice",
  description: "Finalize seu pagamento e tenha acesso ao plano escolhido",
}

export default function PagamentoPage() {
  return (
    <TemaClaro>
      <SiteHeader />
      <main className="flex-1">
        <div className="container max-w-md mx-auto py-16 px-4">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold mb-2">Informações de Pagamento</h1>
            <p className="text-muted-foreground">Confira o plano escolhido abaixo.</p>
          </div>
          <PaymentForm />
        </div>
      </main>
      <SiteFooter />
    </TemaClaro>
  )
}
