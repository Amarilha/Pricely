"use client"

import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { AlertTriangle, Clock, Filter } from "lucide-react"
import { MOTIVOS_RECUSA } from "@/app/src/services/analise.js"
import { formatarData, formatarMoeda, type Orcamento } from "@/hooks/use-orcamentos"

const pct = (v: number | null) => (v === null ? "—" : `${Math.round(v * 100)}%`)

// "Quanto do que eu orço vira dinheiro?" e "Posso aceitar mais um projeto?" (P1.3 e P1.4 do plano).
export function FunilVendas({ analise: a }: { analise: any }) {
  const f = a.funil
  const etapas = [
    { nome: "Aguardando resposta", valor: f.enviado + f.rascunho },
    { nome: "Aprovados (a receber)", valor: f.aprovado },
    { nome: "Pagos", valor: f.pago },
    { nome: "Recusados", valor: f.recusado },
  ]
  const motivos = Object.entries(f.motivos as Record<string, number>).filter(([, n]) => n > 0).sort((x, y) => y[1] - x[1])
  const cap = a.capacidade
  // Ocupação: acima de 90% → subir preço ou contratar; abaixo de 50% → foco em vender.
  const leituraCapacidade = !cap
    ? null
    : cap.ocupacao > 0.9
      ? "Agenda quase cheia: é hora de subir o preço ou contratar."
      : cap.ocupacao < 0.5
        ? "Sobra agenda: o foco do mês é vender."
        : "Agenda saudável."

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Filter className="h-5 w-5 text-primary" /> Funil de vendas</CardTitle>
          <CardDescription>Quanto do que você orça vira venda</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Taxa de conversão</p>
              <p className="text-3xl font-semibold tracking-tight">{pct(f.conversao)}</p>
              <p className="text-xs text-muted-foreground">dos orçamentos respondidos</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Em valor</p>
              <p className="text-3xl font-semibold tracking-tight">{pct(f.conversaoValor)}</p>
              <p className="text-xs text-muted-foreground">do valor orçado foi vendido</p>
            </div>
          </div>
          <ul className="space-y-2 text-sm">
            {etapas.map((e) => (
              <li key={e.nome} className="flex justify-between border-b border-border/60 pb-2 last:border-0">
                <span className="text-muted-foreground">{e.nome}</span>
                <span className="font-medium">{e.valor}</span>
              </li>
            ))}
          </ul>
          {motivos.length > 0 && (
            <p className="text-sm">
              <span className="text-muted-foreground">Por que perdeu: </span>
              {motivos.map(([m, n]) => `${MOTIVOS_RECUSA[m as keyof typeof MOTIVOS_RECUSA]} (${n})`).join(", ")}
            </p>
          )}
          {f.perdaPorPreco !== null && f.perdaPorPreco >= 0.5 && (
            <div className="flex gap-2 rounded-xl bg-amber-500/10 p-3 text-sm">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
              <span>
                {pct(f.perdaPorPreco)} das recusas foram por preço. Antes de baixar o preço, confira no{" "}
                <Link href="/dashboard/perfil" className="font-medium text-primary underline">Perfil Financeiro</Link> se ele cobre seus custos;
                se cobre, explique melhor o valor ou ofereça um pacote menor.
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Clock className="h-5 w-5 text-primary" /> Agenda e dinheiro a receber</CardTitle>
          <CardDescription>Posso aceitar mais um projeto? Quem está me devendo?</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {cap ? (
            <div className="space-y-1">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">
                  {Math.round(cap.horasVendidas)}h vendidas de {Math.round(cap.horasDisponiveis)}h disponíveis este mês
                </span>
                <span>{pct(cap.ocupacao)}</span>
              </div>
              <Progress value={Math.min(cap.ocupacao * 100, 100)} aria-label="Ocupação da agenda no mês" />
              <p className="text-xs text-muted-foreground">
                {Math.round(cap.horasLivres)}h livres para vender. {leituraCapacidade}
              </p>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Preencha o <Link href="/dashboard/perfil" className="underline">Perfil Financeiro</Link> para ver quantas horas você ainda tem para vender.
            </p>
          )}
          <div>
            <p className="text-sm text-muted-foreground">A receber (aprovado e ainda não pago)</p>
            <p className="text-3xl font-semibold tracking-tight">{formatarMoeda(a.aReceber)}</p>
          </div>
          {a.atrasados.length > 0 && (
            <div className="flex gap-2 rounded-xl bg-red-500/10 p-3 text-sm">
              <AlertTriangle className="h-4 w-4 shrink-0 text-red-500" />
              <span>
                <strong>Pagamento atrasado:</strong>{" "}
                {(a.atrasados as Orcamento[])
                  .map((o) => `${o.numeroOrdem} (${o.cliente}, ${formatarMoeda(o.total)}, venceu ${formatarData(o.data_prevista_pagamento)})`)
                  .join("; ")}
                . Cobre o cliente ou marque como pago em <Link href="/dashboard/projetos" className="font-medium underline">Projetos</Link>.
              </span>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
