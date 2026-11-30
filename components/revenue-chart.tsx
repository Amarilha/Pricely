"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ReferenceLine } from "recharts"
import { serieMensal } from "@/app/src/services/analise.js"
import { formatarMoeda, type Orcamento } from "@/hooks/use-orcamentos"

const MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"]

// Orçado × vendido nos últimos 6 meses, com a linha do ponto de equilíbrio.
export function RevenueChart({ orcamentos, pontoEquilibrio }: { orcamentos: Orcamento[]; pontoEquilibrio?: number | null }) {
  const data = serieMensal(orcamentos, { meses: 6 }).map((m) => ({ ...m, name: MESES[Number(m.mes.slice(5, 7)) - 1] }))

  return (
    <Card>
      <CardHeader>
        <CardTitle>Orçado × vendido</CardTitle>
        <CardDescription>Últimos 6 meses{pontoEquilibrio ? "; a linha laranja é o ponto de equilíbrio" : ""}</CardDescription>
      </CardHeader>
      <CardContent className="h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
            <YAxis
              axisLine={false}
              tickLine={false}
              width={80}
              tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
              tickFormatter={(value) => `R$ ${new Intl.NumberFormat("pt-BR", { notation: "compact" }).format(value)}`}
            />
            <Tooltip
              cursor={{ fill: "hsl(var(--muted))" }}
              contentStyle={{ background: "hsl(var(--card))", border: "none", borderRadius: 12, boxShadow: "var(--sombra)" }}
              formatter={(value, nome) => [formatarMoeda(Number(value)), nome === "orcado" ? "Orçado" : "Vendido"]}
            />
            <Legend formatter={(v) => (v === "orcado" ? "Orçado" : "Vendido")} />
            {pontoEquilibrio ? <ReferenceLine y={pontoEquilibrio} stroke="#ff9f0a" strokeDasharray="4 4" /> : null}
            <Bar dataKey="orcado" fill="hsl(var(--muted-foreground) / 0.35)" radius={[6, 6, 6, 6]} maxBarSize={22} />
            <Bar dataKey="vendido" fill="hsl(var(--primary))" radius={[6, 6, 6, 6]} maxBarSize={22} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
