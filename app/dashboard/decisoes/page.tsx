"use client"

import { useEffect, useState } from "react"
import { BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from "recharts"
import { PageHeader } from "@/components/page-header"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { apiFetch } from "@/app/src/services/estadoAuth.js"
import { analisarNegocio, mesDe } from "@/app/src/services/analise.js"
import { dre, inadimplencia, saldoAtual } from "@/app/src/services/caixa.js"
import { encargosDe } from "@/app/src/services/perfil.js"
import { concentracao, diagnostico, sazonalidade, semaforo, simularContratacao, simularCustoFixo, simularPreco } from "@/app/src/services/decisao.js"
import { formatarMoeda, useOrcamentos } from "@/hooks/use-orcamentos"
import { useEmpresas } from "@/hooks/use-empresas"

const MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"]
const MESES_LONGOS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"]
const nomeMes = (m: string) => `${MESES[Number(m.slice(5, 7)) - 1]}/${m.slice(2, 4)}`
const pct = (x: number | null | undefined) => (x === null || x === undefined ? "—" : `${Math.round(x * 100)}%`)
const COR = { verde: "bg-green-500", amarelo: "bg-amber-500", vermelho: "bg-red-500" } as const
const NOME_COR = { verde: "bom", amarelo: "atenção", vermelho: "ruim" } as const

function Numero({ id, rotulo, valor, onChange, sufixo }: { id: string; rotulo: string; valor: number; onChange: (v: number) => void; sufixo: string }) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id}>{rotulo}</Label>
      <div className="flex items-center gap-2">
        <Input id={id} type="number" className="max-w-[160px]" value={valor} onChange={(e) => onChange(Number(e.target.value))} />
        <span className="text-sm text-muted-foreground">{sufixo}</span>
      </div>
    </div>
  )
}

export default function DecisoesPage() {
  const { orcamentos, carregando } = useOrcamentos()
  const empresas = useEmpresas()
  const [idEmpresa, setIdEmpresa] = useState("")
  const [lancamentos, setLancamentos] = useState<any[]>([])
  const [aumento, setAumento] = useState(10)
  const [salario, setSalario] = useState(2000)
  const [novoCusto, setNovoCusto] = useState(500)

  useEffect(() => {
    apiFetch("/dashboard/api/lancamentos").then((r) => (r.ok ? r.json() : [])).then(setLancamentos).catch(() => setLancamentos([]))
  }, [])
  useEffect(() => {
    if (!idEmpresa && empresas?.length) setIdEmpresa(empresas[0].id)
  }, [empresas, idEmpresa])

  const empresa = empresas?.find((e) => e.id === idEmpresa)
  const daEmpresa = orcamentos.filter((o) => o.id_company === idEmpresa)
  const lancs = lancamentos.filter((l) => l.id_company === idEmpresa)
  const calculo = empresa?.perfil?.calculo
  const perfil = empresa?.perfil?.perfil

  const a = empresa
    ? analisarNegocio({
        custosFixosMensais: empresa.custosFixos,
        orcamentos: daEmpresa,
        maoDeObraPerfil: calculo ? calculo.custoMensal - calculo.custoFixo : 0,
        reservaPct: calculo?.perfil.reservaPct ?? 0,
        horasDisponiveisMes: calculo?.horasFaturaveisMes ?? 0,
      })
    : null

  // Diagnóstico e margem pelo último mês fechado: o mês corrente ainda está pela metade.
  const hoje = new Date()
  const anterior = new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1)
  const mesFechado = `${anterior.getFullYear()}-${String(anterior.getMonth() + 1).padStart(2, "0")}`
  const pontoEquilibrio = a?.pontoEquilibrio ?? calculo?.pontoEquilibrio ?? null
  const dreMes = a ? dre({ lancamentos: lancs, orcamentos: daEmpresa, mes: mesFechado, custosMensais: a.custoMensal, regime: perfil?.regime, reservaPct: perfil?.reservaPct ?? 0 }) : null
  const conc = concentracao(daEmpresa)
  // Ocupação do mês fechado: a do mês corrente fica vermelha todo início de mês.
  const horasMesFechado = daEmpresa.filter((o) => (o.status === "aprovado" || o.status === "pago") && mesDe(o) === mesFechado)
    .reduce((s, o) => s + (o.resumo?.horas || 0), 0)
  const ocupacao = a?.capacidade ? horasMesFechado / a.capacidade.horasDisponiveis : undefined
  const indicadores = a && dreMes
    ? semaforo({
        margemLiquida: dreMes.margemLiquida,
        mesesReserva: perfil && a.custoMensal > 0
          ? saldoAtual({ caixaInformado: perfil.caixa, desde: empresa?.perfil?.perfil?.caixaEm ?? empresa?.perfil?.atualizadoEm, lancamentos: lancs, orcamentos: daEmpresa }) / a.custoMensal
          : null,
        ocupacao,
        conversao: a.funil.conversao,
        concentracao: conc?.fracao,
        inadimplencia: inadimplencia(daEmpresa).taxa,
      })
    : []
  const diag = dreMes ? diagnostico({ dreMes, pontoEquilibrio, indicadores }) : null
  const saz = sazonalidade(daEmpresa, { pontoEquilibrio })

  const contribuicaoHora = a?.horasEquilibrio ? a.custoMensal / a.horasEquilibrio : null
  const simPreco = a
    ? simularPreco({ mc: a.mc, aumentoPct: aumento, tributosPct: (calculo?.aliquota ?? 0) + (perfil ? perfil.taxasPct + perfil.comissaoPct : 0) })
    : null
  const simContratar = a
    ? simularContratacao({
        salario,
        mc: a.mc,
        contribuicaoHora: contribuicaoHora ?? 0,
        folha12: perfil ? (perfil.proLabore + perfil.salarios) * 12 : 0,
        // Só atividade sujeita ao Fator R muda de anexo; salão (III) ou obra (IV) não ganham nada com a folha.
        rbt12: perfil?.regime === "ME" && calculo?.anexo === "R" ? perfil.rbt12 : 0,
        encargosPct: encargosDe(perfil?.regime === "ME" ? calculo?.anexo : null),
      })
    : null
  const simCusto = a
    ? simularCustoFixo({ valor: novoCusto, custoMensal: a.custoMensal, horasFaturaveisMes: calculo?.horasFaturaveisMes ?? a.capacidade?.horasDisponiveis ?? 0, mc: a.mc })
    : null

  return (
    <div className="flex flex-col gap-6 p-6">
      <PageHeader title="Decisões" description="Como está a saúde da empresa e o que acontece se você mudar preço, contratar ou gastar mais." />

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
      ) : !empresa || !a || !diag ? (
        <p className="text-muted-foreground">Cadastre uma empresa em Empresas para começar.</p>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Diagnóstico de {MESES_LONGOS[anterior.getMonth()]}</CardTitle>
              <CardDescription>Resumo do último mês fechado</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <p>
                Você vendeu <strong>{formatarMoeda(diag.vendido)}</strong>
                {diag.pctEquilibrio !== null && <> ({pct(diag.pctEquilibrio)} do ponto de equilíbrio)</>} e o mês fechou com{" "}
                <strong className={diag.lucro < 0 ? "text-red-500" : "text-green-600 dark:text-green-400"}>
                  {diag.lucro < 0 ? "prejuízo" : "lucro"} de {formatarMoeda(Math.abs(diag.lucro))}
                </strong>
                {diag.margemLiquida !== null && <> (margem de {pct(diag.margemLiquida)})</>}.
                {dreMes!.despesasEstimadas && <span className="text-muted-foreground"> Custos do mês estimados pelo cadastro: lance as contas em Caixa.</span>}
              </p>
              <p className="text-sm">
                {diag.alertas.length ? <><strong>{diag.alertas.length} alerta(s):</strong> {diag.alertas.join(", ")}. </> : null}
                <strong>O que fazer:</strong> {diag.acao}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Saúde da empresa</CardTitle>
              <CardDescription>Verde: bom; amarelo: atenção; vermelho: agir agora. Faixas de referência para empresas de serviço.</CardDescription>
            </CardHeader>
            <CardContent>
              {!indicadores.length ? (
                <p className="text-muted-foreground">Ainda faltam dados: salve orçamentos e marque os aprovados e recusados em Projetos.</p>
              ) : (
                <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {indicadores.map((i) => (
                    <li key={i.chave} className="rounded-xl border p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">{i.nome}</span>
                        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <span className={`h-2.5 w-2.5 rounded-full ${COR[i.cor as keyof typeof COR]}`} aria-hidden />
                          {NOME_COR[i.cor as keyof typeof NOME_COR]}
                        </span>
                      </div>
                      <div className="text-2xl font-semibold tracking-tight">
                        {i.formato === "meses" ? `${i.valor.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} meses` : pct(i.valor)}
                      </div>
                      {i.chave === "concentracao" && conc && <p className="text-xs text-muted-foreground">{conc.cliente}</p>}
                      {i.acao && <p className="mt-1 text-xs">{i.acao}</p>}
                    </li>
                  ))}
                </ul>
              )}
              {!perfil && <p className="mt-3 text-xs text-muted-foreground">Preencha o Perfil Financeiro (dinheiro em caixa) para ver os meses de reserva.</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>E se...?</CardTitle>
              <CardDescription>Simule antes de decidir. Usa a sua margem de contribuição ({pct(a.mc)}) e os custos do mês ({formatarMoeda(a.custoMensal)}).</CardDescription>
            </CardHeader>
            <CardContent>
              {a.mc === null ? (
                <p className="text-muted-foreground">Salve orçamentos na Calculadora para simular.</p>
              ) : (
                <Tabs defaultValue="preco">
                  <TabsList>
                    <TabsTrigger value="preco">Mudar o preço</TabsTrigger>
                    <TabsTrigger value="contratar">Contratar</TabsTrigger>
                    <TabsTrigger value="custo">Novo custo fixo</TabsTrigger>
                  </TabsList>
                  <TabsContent value="preco" className="space-y-3 pt-4">
                    <Numero id="sim-aumento" rotulo="Mudança no preço" valor={aumento} onChange={setAumento} sufixo="% (negativo = desconto)" />
                    {simPreco ? (
                      <p>
                        {simPreco.quedaMaxima >= 0 ? (
                          <>Com <strong>+{aumento}%</strong> no preço, você pode perder até <strong>{pct(simPreco.quedaMaxima)} das vendas</strong> e ainda ganhar o mesmo.</>
                        ) : (
                          <>Com <strong>{aumento}%</strong> de desconto, você precisa vender <strong>{pct(-simPreco.quedaMaxima)} a mais</strong> só para ganhar o mesmo.</>
                        )}
                        {a.funil.perdaPorPreco !== null && <span className="text-muted-foreground"> Hoje, {pct(a.funil.perdaPorPreco)} das recusas são por preço.</span>}
                      </p>
                    ) : (
                      <p className="text-red-500">Com esse desconto, cada venda dá prejuízo: nenhuma quantidade compensa.</p>
                    )}
                  </TabsContent>
                  <TabsContent value="contratar" className="space-y-3 pt-4">
                    <Numero id="sim-salario" rotulo="Salário do contratado" valor={salario} onChange={setSalario} sufixo="R$/mês" />
                    {simContratar && (
                      <p>
                        Com os encargos, ele custa <strong>{formatarMoeda(simContratar.custoMensal)}/mês</strong>. Para pagar, você precisa vender mais{" "}
                        <strong>{formatarMoeda(simContratar.vendaExtra ?? 0)} por mês</strong>
                        {simContratar.horasExtra !== null && <> (cerca de <strong>{Math.ceil(simContratar.horasExtra)} horas</strong>)</>}.
                        {simContratar.fatorRDepois !== null && (
                          <> Seu Fator R vai para {pct(simContratar.fatorRDepois)}
                            {simContratar.passaParaAnexoIII ? <strong className="text-green-600 dark:text-green-400">: passa do Anexo V para o III e paga menos imposto</strong> : null}.</>
                        )}
                        {ocupacao !== undefined && ocupacao < 0.6 && (
                          <span className="text-amber-600 dark:text-amber-400"> Atenção: no mês passado sua agenda ficou {pct(ocupacao)} ocupada; contratar agora aumenta o custo sem ter trabalho para a pessoa.</span>
                        )}
                      </p>
                    )}
                  </TabsContent>
                  <TabsContent value="custo" className="space-y-3 pt-4">
                    <Numero id="sim-custo" rotulo="Novo custo fixo (aluguel, software, máquina)" valor={novoCusto} onChange={setNovoCusto} sufixo="R$/mês" />
                    {simCusto && (
                      <p>
                        {simCusto.custoHoraAntes !== null && (
                          <>Seu custo por hora vai de <strong>{formatarMoeda(simCusto.custoHoraAntes)}</strong> para <strong>{formatarMoeda(simCusto.custoHoraDepois!)}</strong>. </>
                        )}
                        {simCusto.equilibrioAntes !== null && (
                          <>O ponto de equilíbrio sobe <strong>{formatarMoeda(simCusto.equilibrioDepois! - simCusto.equilibrioAntes)}</strong>, para{" "}
                            <strong>{formatarMoeda(simCusto.equilibrioDepois!)}</strong> por mês.</>
                        )}
                      </p>
                    )}
                  </TabsContent>
                </Tabs>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Meses fortes e fracos</CardTitle>
              <CardDescription>
                Vendido por mês; em vermelho, meses abaixo do ponto de equilíbrio{pontoEquilibrio ? ` (${formatarMoeda(pontoEquilibrio)})` : ""}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {!saz.serie.length ? (
                <p className="text-muted-foreground">Ainda não há vendas aprovadas.</p>
              ) : (
                <>
                  <div className="h-[260px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={saz.serie.map((m) => ({ ...m, name: nomeMes(m.mes) }))}>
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
                          formatter={(v) => [formatarMoeda(Number(v)), "Vendido"]}
                        />
                        {pontoEquilibrio ? <ReferenceLine y={pontoEquilibrio} stroke="#ff9f0a" strokeDasharray="4 4" /> : null}
                        <Bar dataKey="vendido" radius={[6, 6, 6, 6]} maxBarSize={28}>
                          {saz.serie.map((m) => (
                            <Cell key={m.mes} fill={saz.fracos.includes(m.mes) ? "#ff375f" : "hsl(var(--primary))"} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <p>
                    Média de <strong>{formatarMoeda(saz.media)}</strong> por mês.{" "}
                    {saz.fracos.length ? (
                      <>
                        {saz.fracos.length} mês(es) ficaram abaixo do equilíbrio. Para cobrir esses meses, guarde{" "}
                        <strong>{formatarMoeda(saz.reservaSazonal)}</strong> nos meses bons (cerca de {formatarMoeda(saz.reservaSazonal / 12)} por mês).
                      </>
                    ) : pontoEquilibrio ? (
                      "Todos os meses ficaram acima do equilíbrio."
                    ) : null}
                  </p>
                  {saz.poucoHistorico && (
                    <p className="text-xs text-muted-foreground">Com menos de 12 meses de vendas ainda não dá para ver a sazonalidade do ano inteiro; o número vai ficando mais certo com o tempo.</p>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
