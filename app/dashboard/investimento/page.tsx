"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { AlertTriangle, CheckCircle2, Circle, PiggyBank } from "lucide-react"
import { PageHeader } from "@/components/page-header"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { apiFetch } from "@/app/src/services/estadoAuth.js"
import { analisarNegocio } from "@/app/src/services/analise.js"
import { fluxoMensal, saldoAtual } from "@/app/src/services/caixa.js"
import { dividirCaixa, RESERVA_ALVO_MESES } from "@/app/src/services/investimento.js"
import { formatarMoeda, useOrcamentos } from "@/hooks/use-orcamentos"
import { useEmpresas } from "@/hooks/use-empresas"

const aviso = "flex gap-2 rounded-xl p-3 text-sm"
const meses = (m: number) => `${m.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} ${m >= 1 && m < 2 ? "mês" : "meses"}`

export default function InvestimentoPage() {
  const { orcamentos, carregando } = useOrcamentos()
  const empresas = useEmpresas()
  const [idEmpresa, setIdEmpresa] = useState("")
  const [lancamentos, setLancamentos] = useState<any[]>([])
  const [valorDigitado, setValorDigitado] = useState("")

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
  const perfil = empresa?.perfil?.perfil
  const calculo = empresa?.perfil?.calculo

  const a = empresa
    ? analisarNegocio({
        custosFixosMensais: empresa.custosFixos,
        orcamentos: daEmpresa,
        maoDeObraPerfil: calculo ? calculo.custoMensal - calculo.custoFixo : 0,
        reservaPct: calculo?.perfil.reservaPct ?? 0,
        horasDisponiveisMes: calculo?.horasFaturaveisMes ?? 0,
      })
    : null
  const saldo = perfil
    ? saldoAtual({ caixaInformado: perfil.caixa, desde: empresa?.perfil?.perfil?.caixaEm ?? empresa?.perfil?.atualizadoEm, lancamentos: lancs, orcamentos: daEmpresa })
    : null
  // Começo de mês ainda sem entradas: sugere o que entrou no mês passado, para a tela não abrir zerada.
  const [mesPassado, esteMes] = fluxoMensal({ lancamentos: lancs, orcamentos: daEmpresa, meses: 2 }).map((m) => m.entradas)
  const usaMesPassado = !esteMes && mesPassado > 0
  const entrouNoMes = usaMesPassado ? mesPassado : esteMes ?? 0

  // Quanto de cada venda é imposto e quanto é taxa + material: pelo resumo das vendas pagas (o MEI não tem imposto por venda).
  const pagos = daEmpresa.filter((o) => o.status === "pago" && o.resumo && o.total > 0)
  const totalPago = pagos.reduce((s, o) => s + o.total, 0)
  const fracao = (f: (o: any) => number) => (totalPago > 0 ? pagos.reduce((s, o) => s + f(o), 0) / totalPago : 0)
  const pctImpostos = totalPago > 0 ? fracao((o) => o.resumo.impostos || 0) : (calculo?.aliquota ?? 0) / 100
  // A reserva vem somada às taxas no orçamento, mas é sobra guardada, não custo (ela tem o pote dela).
  const reservaPct = calculo?.perfil.reservaPct ?? 0
  const pctMaterial = fracao((o) => (o.resumo.taxas || 0) - Math.min(o.resumo.taxas || 0, o.total * reservaPct / 100) + (o.resumo.custoVariavel || 0))

  const valor = valorDigitado === "" ? entrouNoMes : Number(valorDigitado)
  const r = a
    ? dividirCaixa({
        valor,
        pctImpostos,
        pctMaterial,
        regime: perfil?.regime ?? "ME",
        saldo,
        custoMensal: a.custoMensal,
        dividas: perfil?.dividas ?? 0,
        jurosDividaMes: perfil?.jurosDividaMes ?? 0,
        mc: a.mc,
        proLabore: perfil?.proLabore ?? 0,
        entrouNoMes,
      })
    : null

  return (
    <div className="flex flex-col gap-6 p-6">
      <PageHeader title="Investimento" description="Para onde vai cada real que entra, para a empresa ficar saudável e você receber o seu." />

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
      ) : !empresa || !r ? (
        <p className="text-muted-foreground">Cadastre uma empresa em Empresas para começar.</p>
      ) : (
        <>
          {!perfil && (
            <div className={`${aviso} bg-amber-500/10`}>
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
              <span>
                Preencha o <Link href="/dashboard/perfil" className="underline">Perfil Financeiro</Link> (dinheiro em caixa e dívidas) para a divisão
                considerar a sua reserva e as suas dívidas.
              </span>
            </div>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Quanto entrou</CardTitle>
              <CardDescription>
                {usaMesPassado ? "No mês passado" : "Este mês"} entraram {formatarMoeda(entrouNoMes)}. Recebeu agora de um cliente? Digite o valor para ver como dividir.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="max-w-xs space-y-2">
                <Label htmlFor="valor">Valor recebido (R$)</Label>
                <Input
                  id="valor"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  placeholder={entrouNoMes.toFixed(2)}
                  value={valorDigitado}
                  onChange={(e) => setValorDigitado(e.target.value)}
                />
              </div>
              <div className="grid gap-2 text-sm sm:grid-cols-3">
                {r.impostos > 0 && (
                  <p>
                    <span className="text-muted-foreground">Imposto (separe já, vence dia 20):</span> <strong>{formatarMoeda(r.impostos)}</strong>
                  </p>
                )}
                {r.material > 0 && (
                  <p>
                    <span className="text-muted-foreground">Taxas e material:</span> <strong>{formatarMoeda(r.material)}</strong>
                  </p>
                )}
                <p>
                  <span className="text-muted-foreground">Sobra para dividir:</span> <strong>{formatarMoeda(r.receitaReal)}</strong>
                </p>
              </div>
            </CardContent>
          </Card>

          {r.avisos.map((t) => (
            <div key={t} className={`${aviso} bg-amber-500/10`}>
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
              <span>{t}</span>
            </div>
          ))}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {r.potes.map((p) => (
              <Card key={p.chave}>
                <CardHeader className="pb-2">
                  <CardDescription>
                    {p.nome} · {Math.round(p.pct)}%
                  </CardDescription>
                  <CardTitle className="text-2xl">{formatarMoeda(p.valor)}</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">{p.guardar}</CardContent>
              </Card>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <PiggyBank className="h-5 w-5 text-primary" />
                  Sua reserva
                </CardTitle>
                <CardDescription>
                  Meta: {RESERVA_ALVO_MESES} meses de custos{r.reserva ? ` (${formatarMoeda(r.reserva.alvo)})` : ""}. Metade das pequenas empresas tem menos de 15 dias.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {saldo === null || r.mesesReserva === null || !r.reserva ? (
                  <p className="text-muted-foreground">Informe o dinheiro em caixa no Perfil Financeiro para acompanhar a reserva.</p>
                ) : (
                  <>
                    <p>
                      Hoje você tem <strong>{formatarMoeda(saldo)}</strong>, que pagam <strong>{meses(r.mesesReserva)}</strong> de custos.
                    </p>
                    <Progress value={Math.min((r.mesesReserva / RESERVA_ALVO_MESES) * 100, 100)} aria-label="Reserva em relação à meta" />
                    <p className="text-sm text-muted-foreground">
                      {r.reserva.falta ? <>Faltam {formatarMoeda(r.reserva.falta)} para a meta.</> : "Meta atingida: a divisão já libera mais lucro."}
                    </p>
                  </>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Ordem do que fazer com a sobra</CardTitle>
                <CardDescription>Um passo de cada vez. A divisão acima já segue esta ordem.</CardDescription>
              </CardHeader>
              <CardContent>
                <ol className="space-y-2">
                  {r.passos.map((p, i) => (
                    <li key={p.texto} className={`flex items-center gap-2 ${p.feito ? "text-muted-foreground line-through" : ""}`}>
                      {p.feito ? <CheckCircle2 className="h-4 w-4 text-green-500" /> : <Circle className="h-4 w-4 text-muted-foreground" />}
                      <span>
                        {i + 1}. {p.texto}
                      </span>
                    </li>
                  ))}
                </ol>
                {r.dividaCara && perfil && (
                  <p className="mt-3 text-sm">
                    Suas dívidas de {formatarMoeda(perfil.dividas)} custam {perfil.jurosDividaMes}% ao mês. Nenhuma aplicação segura rende isso: quitar é o melhor
                    investimento agora.
                  </p>
                )}
                {!r.dividaCara && perfil && perfil.dividas > 0 && (
                  <p className="mt-3 text-sm text-muted-foreground">
                    Suas dívidas de {formatarMoeda(perfil.dividas)} custam {perfil.jurosDividaMes}% ao mês. Pague as parcelas em dia pela operação e
                    monte a reserva primeiro (ela evita um empréstimo novo e mais caro); depois da meta de 3 meses, antecipar parcelas rende mais que aplicar.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>

          <details className="rounded-xl bg-card p-4 text-sm text-muted-foreground shadow-sm">
            <summary className="cursor-pointer font-medium text-foreground">De onde vêm esses números?</summary>
            <ul className="mt-3 list-disc space-y-1 pl-5">
              <li>Separar o dinheiro em potes com regras simples funciona melhor que contabilidade completa para pequenos negócios (Drexler, Fischer e Schoar, 2014; Soman e Cheema, 2011).</li>
              <li>A pequena empresa típica guarda 27 dias de despesas, e metade tem menos de 15 (JPMorgan Chase Institute). Por isso a meta mínima é 1 mês e a ideal, 3.</li>
              <li>Dívida de cartão e cheque especial custa muito mais do que qualquer aplicação segura rende: quitar vem antes de investir, sem zerar o caixa (Telyukova, 2013).</li>
              <li>Os percentuais dos potes são um ponto de partida (método Profit First, adaptado): é um método prático, sem estudo científico que o comprove. Ajuste à sua realidade.</li>
            </ul>
          </details>

          <p className="text-xs text-muted-foreground">
            Conteúdo educativo. Não é recomendação de investimento: o app fala de tipos de aplicação, nunca de produtos ou emissores (Resolução CVM 20/2021).
            Para escolher onde aplicar, fale com um profissional certificado.
          </p>
        </>
      )}
    </div>
  )
}
