"use client"

import { useEffect, useState } from "react"
import { DashboardHeader } from "@/components/dashboard-header"
import { DashboardCards } from "@/components/dashboard-cards"
import { RevenueChart } from "@/components/revenue-chart"
import { ProjectsTable } from "@/components/projects-table"
import { PontoEquilibrio } from "@/components/ponto-equilibrio"
import { FunilVendas } from "@/components/funil-vendas"
import { PrimeirosPassos } from "@/components/primeiros-passos"
import { useOrcamentos } from "@/hooks/use-orcamentos"
import { useEmpresas } from "@/hooks/use-empresas"
import { analisarNegocio } from "@/app/src/services/analise.js"

export default function DashboardPage() {
  const { orcamentos, carregando, erro } = useOrcamentos()
  const empresas = useEmpresas()
  const [idEmpresa, setIdEmpresa] = useState("")

  // Começa pela empresa com mais orçamentos. Uma empresa por vez: somar empresas mistura custos de uma com vendas de outra.
  useEffect(() => {
    if (!empresas?.length || carregando || idEmpresa) return
    const contagem = (id: string) => orcamentos.filter((o) => o.id_company === id).length
    setIdEmpresa([...empresas].sort((a, b) => contagem(b.id) - contagem(a.id))[0].id)
  }, [empresas, carregando, orcamentos, idEmpresa])

  const empresa = empresas?.find((e) => e.id === idEmpresa)
  const daEmpresa = orcamentos.filter((o) => o.id_company === idEmpresa)
  const perfil = empresa?.perfil?.calculo
  const analise = empresa
    ? analisarNegocio({
        custosFixosMensais: empresa.custosFixos,
        orcamentos: daEmpresa,
        maoDeObraPerfil: perfil ? perfil.custoMensal - perfil.custoFixo : 0,
        reservaPct: perfil?.perfil.reservaPct ?? 0,
        horasDisponiveisMes: perfil?.horasFaturaveisMes ?? 0,
      })
    : null

  return (
    <div className="relative flex flex-col gap-6 p-6">
      <DashboardHeader />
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
      {erro && <p className="text-red-500">{erro}</p>}
      {!carregando && empresas && (
        <PrimeirosPassos temEmpresa={empresas.length > 0} temPerfil={empresas.some((e) => e.perfil)} temOrcamento={orcamentos.length > 0} />
      )}
      {carregando || !empresas ? (
        <p className="text-muted-foreground">Carregando...</p>
      ) : !empresa || !analise ? null : (
        <>
          <DashboardCards orcamentos={daEmpresa} analise={analise} />
          <PontoEquilibrio empresa={empresa} analise={analise} />
          <FunilVendas analise={analise} />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <RevenueChart orcamentos={daEmpresa} pontoEquilibrio={analise.pontoEquilibrio ?? perfil?.pontoEquilibrio} />
            <ProjectsTable orcamentos={daEmpresa} />
          </div>
        </>
      )}
    </div>
  )
}
