"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ExternalLink } from "lucide-react"
import { PageHeader } from "@/components/page-header"
import { AdsBanner } from "@/components/ads-banner"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { apiFetch } from "@/app/src/services/estadoAuth.js"
import { formatarData } from "@/hooks/use-orcamentos"
import { useEmpresas } from "@/hooks/use-empresas"

type Noticia = { titulo: string; link: string; data: string | null; fonte: string }
type Secao = { chave: string; nome: string; porque: string; noticias: Noticia[] }

export default function NoticiasPage() {
  const empresas = useEmpresas()
  const [idEmpresa, setIdEmpresa] = useState("")
  const [dados, setDados] = useState<{ setor: string; secoes: Secao[] } | null>(null)
  const [erro, setErro] = useState<string | null>(null)

  useEffect(() => {
    if (!idEmpresa && empresas?.length) setIdEmpresa(empresas[0].id)
  }, [empresas, idEmpresa])

  useEffect(() => {
    if (!idEmpresa) return
    setDados(null)
    setErro(null)
    apiFetch(`/dashboard/api/noticias?empresa=${encodeURIComponent(idEmpresa)}`)
      .then(async (r) => (r.ok ? setDados(await r.json()) : setErro("Não foi possível carregar as notícias agora.")))
      .catch(() => setErro("Sem conexão com a internet: as notícias precisam dela."))
  }, [idEmpresa])

  const empresa = empresas?.find((e) => e.id === idEmpresa)

  return (
    <div className="flex flex-col gap-6 p-6">
      <PageHeader title="Notícias" description="Só o que pode mudar uma decisão sua: o seu setor, impostos e a economia." />

      {empresas && empresas.length > 1 && (
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Empresa">
          {empresas.map((e) => (
            <button
              key={e.id}
              type="button"
              role="tab"
              aria-selected={e.id === idEmpresa}
              onClick={() => setIdEmpresa(e.id)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${e.id === idEmpresa ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground shadow-sm hover:text-foreground"}`}
            >
              {e.nome}
            </button>
          ))}
        </div>
      )}

      {empresas && !empresas.length ? (
        <p className="text-muted-foreground">Cadastre uma empresa em Empresas para começar.</p>
      ) : erro ? (
        <p className="text-muted-foreground">{erro}</p>
      ) : !dados ? (
        <p className="text-muted-foreground">Buscando notícias...</p>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            Setor: <strong className="text-foreground">{dados.setor}</strong>
            {!empresa?.perfil && (
              <>
                {" "}· Escolha o tipo de serviço no <Link href="/dashboard/perfil" className="underline">Perfil Financeiro</Link> para ver notícias do seu setor.
              </>
            )}
          </p>
          <div className="grid gap-6 lg:grid-cols-3">
            {dados.secoes.map((s) => (
              <Card key={s.chave}>
                <CardHeader>
                  <CardTitle>{s.nome}</CardTitle>
                  <CardDescription>{s.porque}</CardDescription>
                </CardHeader>
                <CardContent>
                  {s.noticias.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Nenhuma notícia nos últimos 30 dias, ou as fontes não responderam.</p>
                  ) : (
                    <ul className="space-y-4">
                      {s.noticias.map((n) => (
                        <li key={n.link}>
                          <a href={n.link} target="_blank" rel="noopener noreferrer" className="group block">
                            <span className="font-medium group-hover:underline">{n.titulo}</span>
                            <ExternalLink className="ml-1 inline h-3 w-3 text-muted-foreground" aria-hidden />
                            <span className="sr-only"> (abre em nova aba)</span>
                          </a>
                          <p className="text-xs text-muted-foreground">
                            {n.fonte}
                            {n.data ? ` · ${formatarData(n.data)}` : ""}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            Fontes: Google Notícias, Receita Federal, Contábeis, Agência Sebrae e Agência Brasil. Atualiza a cada hora. Bolsa, cripto e dicas de ações ficam de fora.
          </p>
          <AdsBanner dataAdSlot="2794602533" />
        </>
      )}
    </div>
  )
}
