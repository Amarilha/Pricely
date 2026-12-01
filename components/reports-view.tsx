"use client"

import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts"
import { formatarMoeda, useOrcamentos, type Orcamento } from "@/hooks/use-orcamentos"
import { MOTIVOS_RECUSA } from "@/app/src/services/analise.js"
import { margemPorCliente } from "@/app/src/services/caixa.js"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

// Cores de sistema da Apple: distinguíveis no claro e no escuro.
const COLORS = ["#0a84ff", "#30d158", "#ff9f0a", "#bf5af2", "#ff375f"]

// Soma o total por campo; acima de 5 fatias, o resto vira "Outros" para o gráfico continuar legível.
function somarPor(orcamentos: Orcamento[], chave: (o: Orcamento) => string, valor: (o: Orcamento) => number = (o) => o.total) {
  const somas = new Map<string, number>()
  for (const o of orcamentos) somas.set(chave(o), (somas.get(chave(o)) ?? 0) + valor(o))
  const ordenado = [...somas].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value)
  if (ordenado.length <= 5) return ordenado
  const outros = ordenado.slice(4).reduce((soma, item) => soma + item.value, 0)
  return [...ordenado.slice(0, 4), { name: "Outros", value: outros }]
}

function Pizza({ titulo, dados, unidade = "R$" }: { titulo: string; dados: { name: string; value: number }[]; unidade?: "R$" | "qtd" }) {
  return (
    <div className="h-[400px]">
      <h3 className="text-lg font-medium mb-4">{titulo}</h3>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={dados}
            cx="50%"
            cy="50%"
            labelLine={false}
            outerRadius="75%"
            dataKey="value"
            innerRadius="55%"
            paddingAngle={2}
            stroke="none"
            label={({ percent }) => `${((percent ?? 0) * 100).toFixed(0)}%`}
          >
            {dados.map((_, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip formatter={(value) => [unidade === "R$" ? formatarMoeda(Number(value)) : `${value} orçamento(s)`, unidade === "R$" ? "Vendido" : "Recusas"]} />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  )
}

export function ReportsView() {
  const { orcamentos: todos, carregando, erro } = useOrcamentos()
  // Um relatório por empresa: somar empresas diferentes mistura clientes e margens que não se comparam.
  const empresas = [...new Map(todos.map((o) => [o.id_company, o.empresa])).entries()]
    .sort(([a], [b]) => todos.filter((o) => o.id_company === b).length - todos.filter((o) => o.id_company === a).length)
  const [escolhida, setEscolhida] = useState("")
  const idEmpresa = empresas.some(([id]) => id === escolhida) ? escolhida : empresas[0]?.[0]
  const orcamentos = todos.filter((o) => o.id_company === idEmpresa)
  const vendas = orcamentos.filter((o) => o.status === "aprovado" || o.status === "pago")
  const recusados = orcamentos.filter((o) => o.status === "recusado")

  return (
    <Card>
      <CardContent className="p-6">
        {empresas.length > 1 && (
          <div className="mb-6 flex flex-wrap gap-2" role="tablist" aria-label="Empresa">
            {empresas.map(([id, nome]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={id === idEmpresa}
                onClick={() => setEscolhida(id)}
                className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${id === idEmpresa ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground"}`}
              >
                {nome}
              </button>
            ))}
          </div>
        )}
        {erro && <p className="mb-4 text-red-500">{erro}</p>}
        {carregando ? (
          <p className="text-muted-foreground">Carregando...</p>
        ) : !vendas.length && !recusados.length ? (
          <p className="py-12 text-center text-muted-foreground">
            Marque em Projetos quais orçamentos foram aprovados ou recusados para ver os relatórios.
          </p>
        ) : (
          <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Pizza titulo="Vendido por cliente" dados={somarPor(vendas, (o) => o.cliente)} />
            <Pizza
              titulo="Por que os orçamentos foram recusados"
              unidade="qtd"
              dados={somarPor(recusados, (o) => MOTIVOS_RECUSA[(o.motivo_recusa ?? "outro") as keyof typeof MOTIVOS_RECUSA], () => 1)}
            />
          </div>
          <MargemPorCliente orcamentos={vendas} />
          </>
        )}
      </CardContent>
    </Card>
  )
}

// Quem dá lucro e quem só dá trabalho: lucro do orçamento (já com o rateio dos custos fixos) somado por cliente.
function MargemPorCliente({ orcamentos }: { orcamentos: Orcamento[] }) {
  const clientes = margemPorCliente(orcamentos)
  if (!clientes.length) return null
  const media = clientes.reduce((s, c) => s + c.lucro, 0) / Math.max(clientes.reduce((s, c) => s + c.vendido, 0), 1)
  return (
    <div className="mt-16">
      <h3 className="text-lg font-medium">Lucro por cliente</h3>
      <p className="mb-4 text-sm text-muted-foreground">Margem média: {Math.round(media * 100)}%. Em vermelho, clientes que dão menos da metade da margem média.</p>
      <div className="rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Cliente</TableHead>
              <TableHead className="text-right">Vendas</TableHead>
              <TableHead className="text-right">Vendido</TableHead>
              <TableHead className="text-right">Lucro</TableHead>
              <TableHead className="text-right">Margem</TableHead>
              <TableHead className="text-right">Lucro por hora</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {clientes.map((c) => (
              <TableRow key={c.cliente} className={c.margem !== null && c.margem < media / 2 ? "text-red-500" : ""}>
                <TableCell>{c.cliente}</TableCell>
                <TableCell className="text-right">{c.vendas}</TableCell>
                <TableCell className="text-right">{formatarMoeda(c.vendido)}</TableCell>
                <TableCell className="text-right">{formatarMoeda(c.lucro)}</TableCell>
                <TableCell className="text-right">{c.margem === null ? "—" : `${Math.round(c.margem * 100)}%`}</TableCell>
                <TableCell className="text-right">{c.lucroPorHora === null ? "—" : formatarMoeda(c.lucroPorHora)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
