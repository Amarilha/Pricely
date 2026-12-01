"use client"

import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import { ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts"
import { AlertTriangle, ArrowDownCircle, ArrowUpCircle, CalendarClock, Trash2, Wallet } from "lucide-react"
import { PageHeader } from "@/components/page-header"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { apiFetch } from "@/app/src/services/estadoAuth.js"
import { CATEGORIAS, contasEmAberto, dre, fluxoMensal, inadimplencia, saldoAtual } from "@/app/src/services/caixa.js"
import { formatarData, formatarMoeda, useOrcamentos } from "@/hooks/use-orcamentos"
import { useEmpresas } from "@/hooks/use-empresas"

type Lancamento = {
  id_lancamento: string
  id_company: string
  tipo: "entrada" | "saida"
  categoria: keyof typeof CATEGORIAS
  descricao: string
  valor: number
  vencimento: string
  data_pagamento: string | null
}

const MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"]
const nomeMes = (m: string) => `${MESES[Number(m.slice(5, 7)) - 1]}/${m.slice(2, 4)}`
const hojeIso = () => new Date().toLocaleDateString("sv-SE")
const pct = (x: number | null) => (x === null ? "—" : `${Math.round(x * 100)}%`)
const aviso = "flex gap-2 rounded-xl p-3 text-sm"

export default function CaixaPage() {
  const { orcamentos, carregando } = useOrcamentos()
  const empresas = useEmpresas()
  const [idEmpresa, setIdEmpresa] = useState("")
  const [lancamentos, setLancamentos] = useState<Lancamento[]>([])
  const [mesDre, setMesDre] = useState(() => hojeIso().slice(0, 7))
  const [novo, setNovo] = useState({ tipo: "saida", categoria: "fixo", descricao: "", valor: "", vencimento: hojeIso(), pago: false })

  const carregar = useCallback(async () => {
    const r = await apiFetch("/dashboard/api/lancamentos")
    if (r.ok) setLancamentos(await r.json())
  }, [])
  useEffect(() => {
    carregar()
  }, [carregar])

  useEffect(() => {
    if (!idEmpresa && empresas?.length) setIdEmpresa(empresas[0].id)
  }, [empresas, idEmpresa])

  const empresa = empresas?.find((e) => e.id === idEmpresa)
  const daEmpresa = orcamentos.filter((o) => o.id_company === idEmpresa)
  const lancs = lancamentos.filter((l) => l.id_company === idEmpresa)
  const perfil = empresa?.perfil?.calculo
  const custosMensais = (empresa?.custosFixos ?? 0) + (perfil ? perfil.custoMensal - perfil.custoFixo : 0)

  // Saldo no banco hoje: o do Perfil, corrigido pelo que entrou e saiu depois que ele foi salvo.
  const saldoHoje = empresa?.perfil
    ? saldoAtual({ caixaInformado: empresa.perfil.perfil.caixa, desde: empresa.perfil.perfil.caixaEm ?? empresa.perfil.atualizadoEm, lancamentos: lancs, orcamentos: daEmpresa })
    : null
  const serie = fluxoMensal({ lancamentos: lancs, orcamentos: daEmpresa, saldoHoje }).map((m) => ({ ...m, name: nomeMes(m.mes) }))
  const contas = contasEmAberto({ lancamentos: lancs, orcamentos: daEmpresa, saldoHoje, custosMensais })
  const fimPrevisto = contas.previsao.saldoFinal ?? contas.previsao.resultado
  const resultado = dre({ lancamentos: lancs, orcamentos: daEmpresa, mes: mesDre, custosMensais, regime: empresa?.perfil?.perfil?.regime, reservaPct: empresa?.perfil?.perfil?.reservaPct ?? 0 })
  const inad = inadimplencia(daEmpresa)
  const mesAtual = serie[serie.length - 1]
  const inadPerfil = empresa?.perfil?.perfil?.inadimplenciaPct

  const enviar = async (corpo: object) => {
    const r = await apiFetch("/dashboard/api/lancamentos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id_company: idEmpresa, ...corpo }),
    })
    if (!r.ok) throw new Error((await r.json()).error || "Falha ao salvar o lançamento.")
  }

  const lancar = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await enviar({ ...novo, valor: Number(novo.valor) })
      toast.success("Lançamento salvo.")
      setNovo((n) => ({ ...n, descricao: "", valor: "", pago: false }))
      carregar()
    } catch (e: any) {
      toast.error(e.message)
    }
  }

  // Lança a lista de custos fixos da empresa como contas do mês (vencimento dia 10), sem repetir as já lançadas.
  const lancarFixosDoMes = async () => {
    const mes = hojeIso().slice(0, 7)
    const r = await apiFetch(`/dashboard/api/empresas/${idEmpresa}/custos`)
    const custos: { descricao: string; valor: number }[] = r.ok ? await r.json() : []
    const pendentes = custos.filter((c) => !lancs.some((l) => l.descricao === c.descricao && l.vencimento.startsWith(mes)))
    if (!pendentes.length) return toast.info(custos.length ? "Os custos fixos deste mês já foram lançados." : "Cadastre os custos fixos em Empresas.")
    try {
      for (const c of pendentes) await enviar({ tipo: "saida", categoria: "fixo", descricao: c.descricao, valor: c.valor, vencimento: `${mes}-10` })
      toast.success(`${pendentes.length} custo(s) fixo(s) lançado(s) para dia 10.`)
    } catch (e: any) {
      toast.error(e.message)
    }
    carregar()
  }

  const marcarPago = async (l: Lancamento) => {
    const r = await apiFetch(`/dashboard/api/lancamentos?id=${l.id_lancamento}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data_pagamento: l.data_pagamento ? null : hojeIso() }),
    })
    if (!r.ok) return toast.error("Falha ao atualizar o lançamento.")
    carregar()
  }

  const excluir = async (l: Lancamento) => {
    if (!confirm(`Excluir "${l.descricao}"?`)) return
    const r = await apiFetch(`/dashboard/api/lancamentos?id=${l.id_lancamento}`, { method: "DELETE" })
    if (!r.ok) return toast.error("Falha ao excluir o lançamento.")
    carregar()
  }

  const cards = [
    { titulo: "Caixa do mês", valor: formatarMoeda(mesAtual?.resultado ?? 0), detalhe: `${formatarMoeda(mesAtual?.entradas ?? 0)} entraram, ${formatarMoeda(mesAtual?.saidas ?? 0)} saíram`, icone: Wallet },
    { titulo: "A receber", valor: formatarMoeda(contas.totalAReceber), detalhe: "orçamentos aprovados e entradas em aberto", icone: ArrowDownCircle },
    { titulo: "A pagar", valor: formatarMoeda(contas.totalAPagar), detalhe: `${contas.pagarAtrasadas.length} conta(s) vencida(s)`, icone: ArrowUpCircle },
    {
      titulo: saldoHoje === null ? "Próximos 30 dias" : "Saldo em 30 dias",
      valor: formatarMoeda(fimPrevisto),
      detalhe: `${saldoHoje === null ? "" : `hoje ${formatarMoeda(saldoHoje)}, `}entra ${formatarMoeda(contas.previsao.entra)}${contas.previsao.entraAtrasado > 0 ? ` (${formatarMoeda(contas.previsao.entraAtrasado)} já atrasado)` : ""}, sai ${formatarMoeda(contas.previsao.sai)}`,
      icone: CalendarClock,
    },
  ]

  const linhasDre: [string, number, string?][] = [
    ["Vendas do mês", resultado.receita],
    ["(−) Impostos", -resultado.impostos],
    ["(−) Taxas e comissões", -resultado.taxas],
    ["(−) Material e custos variáveis", -resultado.variaveis],
    ["= Margem de contribuição", resultado.margemContribuicao, "font-medium"],
    [resultado.despesasEstimadas ? "(−) Custos fixos e salários (estimados pelo cadastro)" : "(−) Custos fixos e salários lançados", -resultado.despesas],
    ...(resultado.outrasReceitas ? [["(+) Outras entradas", resultado.outrasReceitas] as [string, number]] : []),
    ["= Lucro do mês", resultado.lucro, "font-semibold text-base"],
  ]

  return (
    <div className="flex flex-col gap-6 p-6">
      <PageHeader title="Caixa" description="O dinheiro que entrou e saiu, as contas a pagar e o lucro de verdade do mês." />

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

      {carregando || !empresas ? (
        <p className="text-muted-foreground">Carregando...</p>
      ) : !empresa ? (
        <p className="text-muted-foreground">Cadastre uma empresa em Empresas para começar.</p>
      ) : (
        <>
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

          {fimPrevisto < 0 && (
            <div className={`${aviso} bg-red-500/10`}>
              <AlertTriangle className="h-4 w-4 shrink-0 text-red-500" />
              <span>
                <strong>Caixa no vermelho nos próximos 30 dias:</strong>{saldoHoje !== null && <> com {formatarMoeda(saldoHoje)} hoje,</>} vão sair{" "}
                {formatarMoeda(contas.previsao.sai)} e a previsão de entrada é {formatarMoeda(contas.previsao.entra)}. Cobre os clientes em atraso ou negocie os vencimentos.
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Entradas × saídas</CardTitle>
                <CardDescription>
                  Dinheiro pago nos últimos 6 meses;{" "}
                  {saldoHoje === null ? "a linha é o acumulado do período (preencha o dinheiro em caixa no Perfil para ver o saldo real)" : "a linha é o saldo no banco no fim de cada mês"}
                </CardDescription>
              </CardHeader>
              <CardContent className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={serie}>
                    <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      width={80}
                      tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                      tickFormatter={(v) => `R$ ${new Intl.NumberFormat("pt-BR", { notation: "compact" }).format(v)}`}
                    />
                    <Tooltip
                      cursor={{ fill: "hsl(var(--muted))" }}
                      contentStyle={{ background: "hsl(var(--card))", border: "none", borderRadius: 12, boxShadow: "var(--sombra)" }}
                      formatter={(v, nome) => [formatarMoeda(Number(v)), { entradas: "Entradas", saidas: "Saídas", saldo: "Saldo" }[nome as string]]}
                    />
                    <Legend formatter={(v) => ({ entradas: "Entradas", saidas: "Saídas", saldo: "Saldo" })[v as string]} />
                    <Bar dataKey="entradas" fill="#30d158" radius={[6, 6, 6, 6]} maxBarSize={22} />
                    <Bar dataKey="saidas" fill="#ff375f" radius={[6, 6, 6, 6]} maxBarSize={22} />
                    <Line dataKey="saldo" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
                  </ComposedChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
                <div className="space-y-1.5">
                  <CardTitle>Resultado do mês (DRE)</CardTitle>
                  <CardDescription>Vendas aprovadas no mês menos tudo que elas custaram</CardDescription>
                </div>
                <Select value={mesDre} onValueChange={setMesDre}>
                  <SelectTrigger className="h-8 w-[110px]" aria-label="Mês do resultado">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[...serie].reverse().map((m) => (
                      <SelectItem key={m.mes} value={m.mes}>{nomeMes(m.mes)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </CardHeader>
              <CardContent className="space-y-3">
                <dl className="space-y-1 text-sm">
                  {linhasDre.map(([nome, valor, classe]) => (
                    <div key={nome} className={`flex justify-between ${classe ?? "text-muted-foreground"}`}>
                      <dt>{nome}</dt>
                      <dd className={classe && valor < 0 ? "text-red-500" : ""}>{formatarMoeda(valor)}</dd>
                    </div>
                  ))}
                </dl>
                <p className="text-xs text-muted-foreground">
                  Margem líquida: {pct(resultado.margemLiquida)}.{" "}
                  {resultado.despesasEstimadas && "Lance as contas do mês abaixo para trocar a estimativa pelo valor real. "}
                  {resultado.semResumo > 0 && `${resultado.semResumo} venda(s) antiga(s) sem custos salvos deixam o resultado otimista.`}
                </p>
                <div className="border-t pt-3 text-sm">
                  <p className="font-medium">Inadimplência</p>
                  <p className="text-muted-foreground">
                    {inad.taxa === null
                      ? "Marque a data prevista de pagamento nos orçamentos aprovados para medir."
                      : <>
                          {pct(inad.taxa)} do vendido está em atraso ({formatarMoeda(inad.valorEmAtraso)})
                          {inad.valorCalote > 0 ? <>, sendo {formatarMoeda(inad.valorCalote)} há mais de 90 dias (calote provável: cobre ou negocie)</> : null}.
                          {inad.pagosComAtraso !== null && <> {pct(inad.pagosComAtraso)} dos clientes que pagaram, pagaram atrasado
                            {inad.atrasoMedioDias ? <>, em média {Math.round(inad.atrasoMedioDias)} dias</> : null}.</>}
                          {inadPerfil !== undefined && inad.taxa * 100 > inadPerfil && (
                            <span className="text-amber-600 dark:text-amber-400"> Acima dos {inadPerfil}% previstos no Perfil Financeiro: aumente a reserva no preço ou peça entrada.</span>
                          )}
                        </>}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
              <div className="space-y-1.5">
                <CardTitle>Contas</CardTitle>
                <CardDescription>Contas a pagar e outras entradas. As vendas entram sozinhas quando você marca o orçamento como pago.</CardDescription>
              </div>
              <Button variant="outline" className="rounded-full" onClick={lancarFixosDoMes}>Lançar custos fixos do mês</Button>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={lancar} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6 lg:items-end">
                <div className="space-y-1">
                  <Label>Tipo</Label>
                  <Select value={novo.tipo} onValueChange={(tipo) => setNovo((n) => ({ ...n, tipo, categoria: tipo === "entrada" ? "outro" : n.categoria }))}>
                    <SelectTrigger aria-label="Tipo"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="saida">Saída (pagar)</SelectItem>
                      <SelectItem value="entrada">Entrada (receber)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Categoria</Label>
                  <Select value={novo.categoria} onValueChange={(categoria) => setNovo((n) => ({ ...n, categoria }))}>
                    <SelectTrigger aria-label="Categoria"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(CATEGORIAS).map(([v, nome]) => <SelectItem key={v} value={v}>{nome}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1 lg:col-span-2">
                  <Label htmlFor="lanc-desc">Descrição</Label>
                  <Input id="lanc-desc" required value={novo.descricao} onChange={(e) => setNovo((n) => ({ ...n, descricao: e.target.value }))} placeholder="Ex.: aluguel, fornecedor, DAS" />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="lanc-valor">Valor (R$)</Label>
                  <Input id="lanc-valor" required type="number" min="0.01" step="0.01" value={novo.valor} onChange={(e) => setNovo((n) => ({ ...n, valor: e.target.value }))} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="lanc-venc">Vencimento</Label>
                  <Input id="lanc-venc" required type="date" value={novo.vencimento} onChange={(e) => setNovo((n) => ({ ...n, vencimento: e.target.value }))} />
                </div>
                <label className="flex items-center gap-2 text-sm lg:col-span-5">
                  <input type="checkbox" checked={novo.pago} onChange={(e) => setNovo((n) => ({ ...n, pago: e.target.checked }))} />
                  Já foi pago (na data do vencimento)
                </label>
                <Button type="submit" className="rounded-full">Lançar</Button>
              </form>

              <div className="rounded-xl border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Vencimento</TableHead>
                      <TableHead>Descrição</TableHead>
                      <TableHead className="text-right">Valor</TableHead>
                      <TableHead>Situação</TableHead>
                      <TableHead className="w-[50px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {!lancs.length ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center text-muted-foreground">Nenhum lançamento ainda.</TableCell>
                      </TableRow>
                    ) : (
                      // Em aberto primeiro (vencimento mais próximo), depois os pagos mais recentes.
                      ([...contas.aPagar, ...lancs.filter((l) => l.tipo === "entrada" && !l.data_pagamento), ...lancs.filter((l) => l.data_pagamento)] as Lancamento[]).map((l) => {
                        const vencida = !l.data_pagamento && l.vencimento < hojeIso()
                        return (
                          <TableRow key={l.id_lancamento}>
                            <TableCell className={vencida ? "font-medium text-red-500" : ""}>{formatarData(l.vencimento)}</TableCell>
                            <TableCell>
                              <div>{l.descricao}</div>
                              <div className="text-xs text-muted-foreground">{CATEGORIAS[l.categoria]}</div>
                            </TableCell>
                            <TableCell className={`text-right ${l.tipo === "entrada" ? "text-green-600 dark:text-green-400" : ""}`}>
                              {l.tipo === "entrada" ? "+" : "−"} {formatarMoeda(l.valor)}
                            </TableCell>
                            <TableCell>
                              <Button variant={l.data_pagamento ? "ghost" : "outline"} size="sm" className="h-8 rounded-full text-xs" onClick={() => marcarPago(l)}>
                                {l.data_pagamento ? `Pago em ${formatarData(l.data_pagamento)}` : vencida ? "Vencida: marcar pago" : "Marcar pago"}
                              </Button>
                            </TableCell>
                            <TableCell>
                              <Button variant="ghost" size="icon" onClick={() => excluir(l)} aria-label={`Excluir ${l.descricao}`}>
                                <Trash2 className="h-4 w-4 text-red-500" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        )
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
