import type { MetadataRoute } from "next"
import { PROFISSOES } from "./calculadoras/profissoes"

const SITE = "https://nexprice.com.br"

// Só páginas públicas: o painel exige login e não deve aparecer no Google.
export default function sitemap(): MetadataRoute.Sitemap {
  const paginas = ["", "/planos", "/calculadoras", "/calculadoras/fator-r", "/calculadoras/simples-nacional"]
  return [
    ...paginas.map((p) => ({ url: `${SITE}${p}` })),
    ...Object.keys(PROFISSOES).map((s) => ({ url: `${SITE}/calculadoras/quanto-cobrar-por-hora/${s}` })),
  ]
}
