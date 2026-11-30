"use client"

import { useState } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Search, Trash2 } from "lucide-react"
import { MOTIVOS_RECUSA } from "@/app/src/services/analise.js"
import { formatarData, formatarMoeda, useOrcamentos, type Orcamento } from "@/hooks/use-orcamentos"

const ROTULO: Record<Orcamento["status"], string> = {
  rascunho: "Rascunho",
  enviado: "Aguardando",
  aprovado: "Aprovado",
  recusado: "Recusado",
  pago: "Pago",
}
const COR: Record<Orcamento["status"], string> = {
  rascunho: "bg-muted text-muted-foreground",
  enviado: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  aprovado: "bg-primary/15 text-primary",
  recusado: "bg-red-500/15 text-red-600 dark:text-red-400",
  pago: "bg-green-500/15 text-green-600 dark:text-green-400",
}

const hoje = () => new Date().toLocaleDateString("sv-SE") // AAAA-MM-DD no fuso local
const atrasado = (o: Orcamento) => o.status === "aprovado" && !!o.data_prevista_pagamento && o.data_prevista_pagamento < hoje()

const FILTROS: { id: string; nome: string; teste: (o: Orcamento) => boolean }[] = [
  { id: "todos", nome: "Todos", teste: () => true },
  { id: "enviado", nome: "Aguardando", teste: (o) => o.status === "enviado" || o.status === "rascunho" },
  { id: "aprovado", nome: "A receber", teste: (o) => o.status === "aprovado" },
  { id: "atrasado", nome: "Atrasados", teste: atrasado },
  { id: "pago", nome: "Pagos", teste: (o) => o.status === "pago" },
  { id: "recusado", nome: "Recusados", teste: (o) => o.status === "recusado" },
]

export function ProjectsList() {
  const { orcamentos, carregando, erro, excluir, mudarStatus } = useOrcamentos()
  const [searchTerm, setSearchTerm] = useState("")
  const [filtro, setFiltro] = useState("todos")

  const termo = searchTerm.toLowerCase()
  const teste = FILTROS.find((f) => f.id === filtro)!.teste
  const filtrados = orcamentos.filter(
    (o) => teste(o) && [o.numeroOrdem, o.cliente, o.empresa, o.descricaoServico ?? ""].some((campo) => campo.toLowerCase().includes(termo)),
  )

  const handleExcluir = async (id: string, numero: string) => {
    if (!confirm(`Excluir o orçamento ${numero}?`)) return
    try {
      await excluir(id)
    } catch (e: any) {
      toast.error(e.message)
    }
  }

  const trocarStatus = async (o: Orcamento, status: Orcamento["status"], extra: { motivo_recusa?: string; data_prevista_pagamento?: string } = {}) => {
    try {
      // Ao aprovar, já sugere a data de pagamento em 30 dias (dá para mudar na linha).
      const prevista = status === "aprovado" && !o.data_prevista_pagamento && !extra.data_prevista_pagamento
        ? new Date(Date.now() + 30 * 86400000).toLocaleDateString("sv-SE")
        : extra.data_prevista_pagamento
      await mudarStatus(o.id_orcamento, { status, motivo_recusa: extra.motivo_recusa, data_prevista_pagamento: prevista })
      toast.success(`${o.numeroOrdem}: ${ROTULO[status].toLowerCase()}${status === "recusado" && !extra.motivo_recusa ? ". Diga o motivo na linha." : ""}`)
    } catch (e: any) {
      toast.error(e.message)
    }
  }

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex flex-col sm:flex-row gap-4 mb-4 justify-between">
          <div className="relative w-full sm:w-96">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por número, cliente ou empresa..."
              className="pl-9"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <Button asChild className="rounded-full">
            <Link href="/dashboard/calculadora">Novo Orçamento</Link>
          </Button>
        </div>

        <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Filtrar por status">
          {FILTROS.map((f) => (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={filtro === f.id}
              onClick={() => setFiltro(f.id)}
              className={`rounded-full px-3 py-1 text-sm transition-colors ${filtro === f.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground"}`}
            >
              {f.nome} ({orcamentos.filter(f.teste).length})
            </button>
          ))}
        </div>

        {erro && <p className="mb-4 text-red-500">{erro}</p>}

        <div className="rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Orçamento</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Detalhe</TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {carregando ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground">Carregando...</TableCell>
                </TableRow>
              ) : filtrados.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground">
                    {orcamentos.length ? "Nenhum orçamento neste filtro." : "Nenhum orçamento salvo ainda."}
                  </TableCell>
                </TableRow>
              ) : (
                filtrados.map((o) => (
                  <TableRow key={o.id_orcamento}>
                    <TableCell>
                      <div className="font-medium">{o.numeroOrdem}</div>
                      <div className="text-xs text-muted-foreground">
                        {formatarData(o.data || o.created_at)} · {o.descricaoServico || o.empresa}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>{o.cliente}</div>
                      <div className="text-xs text-muted-foreground">{o.empresa}</div>
                    </TableCell>
                    <TableCell className="text-right">{formatarMoeda(o.total)}</TableCell>
                    <TableCell>
                      <Select value={o.status} onValueChange={(v) => trocarStatus(o, v as Orcamento["status"])}>
                        <SelectTrigger className={`h-8 w-[130px] border-0 text-xs font-medium ${COR[o.status]}`} aria-label={`Status de ${o.numeroOrdem}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {(Object.keys(ROTULO) as Orcamento["status"][]).map((s) => (
                            <SelectItem key={s} value={s}>{ROTULO[s]}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="text-xs">
                      {o.status === "recusado" && (
                        <Select value={o.motivo_recusa ?? "outro"} onValueChange={(m) => trocarStatus(o, "recusado", { motivo_recusa: m })}>
                          <SelectTrigger className="h-8 w-[150px] text-xs" aria-label={`Motivo da recusa de ${o.numeroOrdem}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {Object.entries(MOTIVOS_RECUSA).map(([v, nome]) => (
                              <SelectItem key={v} value={v}>{nome}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                      {o.status === "aprovado" && (
                        <label className={`flex items-center gap-2 ${atrasado(o) ? "text-red-500 font-medium" : "text-muted-foreground"}`}>
                          {atrasado(o) ? "Atrasado desde" : "Paga em"}
                          <input
                            type="date"
                            className="rounded-md border bg-background px-2 py-1 text-xs text-foreground"
                            value={o.data_prevista_pagamento ?? ""}
                            onChange={(e) => e.target.value && trocarStatus(o, "aprovado", { data_prevista_pagamento: e.target.value })}
                            aria-label={`Data prevista de pagamento de ${o.numeroOrdem}`}
                          />
                        </label>
                      )}
                      {o.status === "pago" && <span className="text-muted-foreground">Pago em {formatarData(o.data_pagamento ?? o.data_status)}</span>}
                      {o.status === "enviado" && <span className="text-muted-foreground">Enviado em {formatarData(o.data || o.created_at)}</span>}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleExcluir(o.id_orcamento, o.numeroOrdem)}
                        aria-label={`Excluir orçamento ${o.numeroOrdem}`}
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}
