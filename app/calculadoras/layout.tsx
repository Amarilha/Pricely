import { SiteHeader } from "@/components/site/site-header"
import { SiteFooter } from "@/components/site/site-footer"
import { AdsBanner } from "@/components/ads-banner"
import { TemaClaro } from "@/components/site/tema-claro"

// Páginas públicas de conteúdo: é aqui (e não no painel) que o anúncio cabe dentro das regras do AdSense.
export default function CalculadorasLayout({ children }: { children: React.ReactNode }) {
  return (
    <TemaClaro>
      <SiteHeader />
      <main className="flex-1">
        <div className="container mx-auto max-w-5xl space-y-16 px-4 py-16">
          {children}
          <AdsBanner dataAdSlot="8323063714" />
        </div>
      </main>
      <SiteFooter />
    </TemaClaro>
  )
}
