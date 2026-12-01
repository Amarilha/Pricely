import { SiteHeader } from "@/components/site/site-header"
import { SiteFooter } from "@/components/site/site-footer"
import { AdsBanner } from "@/components/ads-banner"

// Páginas públicas de conteúdo: é aqui (e não no painel) que o anúncio cabe dentro das regras do AdSense.
export default function CalculadorasLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <div className="container mx-auto max-w-4xl space-y-10 px-4 py-12">
          {children}
          <AdsBanner dataAdSlot="8323063714" />
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
