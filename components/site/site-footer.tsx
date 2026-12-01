import Link from "next/link"

// Rodapé do site: só links que existem (antes eram redes sociais e páginas "#").
const COLUNAS = [
  {
    titulo: "Produto",
    links: [
      ["Calculadoras grátis", "/calculadoras"],
      ["Planos", "/planos"],
      ["Criar conta", "/cadastro"],
      ["Entrar", "/login"],
    ],
  },
  {
    titulo: "Calculadoras",
    links: [
      ["Quanto cobrar por hora", "/calculadoras/quanto-cobrar-por-hora/designer"],
      ["Fator R", "/calculadoras/fator-r"],
      ["Simples Nacional", "/calculadoras/simples-nacional"],
    ],
  },
  {
    titulo: "Legal",
    links: [
      ["Termos de Uso", "/Termos-de-Uso"],
      ["Política de Privacidade", "/Politica-de-Privacidade"],
    ],
  },
]

export function SiteFooter() {
  return (
    <footer className="border-t bg-background">
      <div className="container mx-auto grid gap-10 px-4 py-12 md:grid-cols-4">
        <div className="space-y-3">
          <p className="text-lg font-semibold">Nexprice</p>
          <p className="text-sm text-muted-foreground">Preço certo e um negócio saudável para quem vende serviço.</p>
        </div>
        {COLUNAS.map((c) => (
          <nav key={c.titulo} aria-label={c.titulo} className="space-y-3">
            <p className="text-sm font-medium">{c.titulo}</p>
            <ul className="space-y-2 text-sm">
              {c.links.map(([nome, href]) => (
                <li key={href}>
                  <Link href={href} className="text-muted-foreground hover:text-foreground">
                    {nome}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="container mx-auto border-t px-4 py-6 text-xs text-muted-foreground">© {new Date().getFullYear()} Nexprice</div>
    </footer>
  )
}
