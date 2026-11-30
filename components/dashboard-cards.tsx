"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { DollarSign, Percent, Receipt, FolderKanban } from "lucide-react"
import { formatarMoeda, type Orcamento } from "@/hooks/use-orcamentos"

export function DashboardCards({ orcamentos, analise: a }: { orcamentos: Orcamento[]; analise: any }) {
  const vendas = orcamentos.filter((o) => o.status === "aprovado" || o.status === "pago")
  const totalVendido = vendas.reduce((soma, o) => soma + o.total, 0)

  const cards = [
    { titulo: "Vendido no mês", valor: formatarMoeda(a.vendidoMes), detalhe: `${formatarMoeda(a.orcadoMes)} orçados este mês`, icone: DollarSign },
    {
      titulo: "Conversão",
      valor: a.funil.conversao === null ? "—" : `${Math.round(a.funil.conversao * 100)}%`,
      detalhe: `${vendas.length} vendas de ${vendas.length + a.funil.recusado} respondidos`,
      icone: Percent,
    },
    { titulo: "Ticket médio", valor: formatarMoeda(vendas.length ? totalVendido / vendas.length : 0), detalhe: "por venda fechada", icone: Receipt },
    { titulo: "Orçamentos", valor: String(orcamentos.length), detalhe: `${a.funil.enviado} aguardando resposta`, icone: FolderKanban },
  ]

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {cards.map(({ titulo, valor, detalhe, icone: Icone }) => (
        <Card key={titulo}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">{titulo}</CardTitle>
            <Icone className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold tracking-tight">{valor}</div>
            <p className="text-xs text-muted-foreground">{detalhe}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
