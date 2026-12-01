import { SiteHeader } from "@/components/site/site-header"
import { SiteFooter } from "@/components/site/site-footer"
import { TemaClaro } from "@/components/site/tema-claro"

// Moldura do login, cadastro e recuperar senha: visual claro do site, formulário centralizado.
export function PaginaAcesso({ titulo, texto, children }: { titulo: string; texto: string; children: React.ReactNode }) {
  return (
    <TemaClaro>
      <SiteHeader />
      <main className="flex flex-1 items-start justify-center px-4 py-16 sm:py-24">
        <div className="w-full max-w-md space-y-8">
          <div className="space-y-3 text-center">
            <img src="/nexprice-logo-branco-sem-texto.png" alt="" className="logo-adaptavel mx-auto h-12 w-auto" />
            <h1 className="text-3xl font-semibold tracking-tight">{titulo}</h1>
            <p className="text-muted-foreground">{texto}</p>
          </div>
          {children}
        </div>
      </main>
      <SiteFooter />
    </TemaClaro>
  )
}
