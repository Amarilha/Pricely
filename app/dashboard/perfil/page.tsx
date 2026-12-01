"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { AlertTriangle, ArrowLeft, ArrowRight, Lightbulb } from "lucide-react"
import { apiFetch } from "@/app/src/services/estadoAuth.js"
import { PADRAO, TIPOS_SERVICO } from "@/app/src/services/perfil.js"
import { formatarMoeda } from "@/hooks/use-orcamentos"

type Perfil = typeof PADRAO
type Resultado = { perfil: Perfil; calculo: any; avisos: { campo: string; texto: string }[] }

const pct = (v: number) => `${v.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`

// As 8 perguntas mínimas do cadastro (DADOS-COLETA.md, seção 3), uma por tela.
const PERGUNTAS: { titulo: string; ajuda: string; campos: (keyof Perfil)[] }[] = [
  { titulo: "Você é MEI ou empresa do Simples (ME)?", ajuda: "Está no seu cartão CNPJ. Define se há imposto em cada venda.", campos: ["regime"] },
  { titulo: "Que tipo de serviço você faz?", ajuda: "Usamos para descobrir em qual anexo do Simples você paga imposto.", campos: ["tipoServico"] },
  { titulo: "Quanto você faturou nos últimos 12 meses?", ajuda: "Tudo o que entrou, antes de pagar qualquer conta. Valor aproximado serve. Abriu agora? Deixe 0.", campos: ["rbt12"] },
  { titulo: "Quanto custa manter a empresa por mês?", ajuda: "Aluguel, internet, sistemas, contador, DAS (se MEI)... Sem os salários.", campos: ["custoFixoMensal"] },
  { titulo: "Quanto você precisa tirar por mês para você?", ajuda: "Seu pró-labore ou retirada, bruto. Sem isso o preço não paga o seu trabalho.", campos: ["proLabore"] },
  { titulo: "Tem funcionários? Quanto paga de salários por mês?", ajuda: "Total dos salários brutos (0 se não tiver). Os encargos (~29%) a gente soma.", campos: ["salarios"] },
  { titulo: "Quanto vocês trabalham?", ajuda: "A rotina normal, não a de pico. Pessoas: só quem faz o serviço cobrado (você, sócios e funcionários).", campos: ["diasSemana", "horasDia", "pessoas"] },
  { titulo: "Quanto você cobra hoje por hora?", ajuda: "Se cobra por serviço, divida o preço de um serviço típico pelas horas que ele leva.", campos: ["precoHoraAtual"] },
]

const AJUSTE_FINO: { campo: keyof Perfil; rotulo: string; ajuda: string; sufixo: string }[] = [
  { campo: "pctFaturavel", rotulo: "Horas que viram cobrança", ajuda: "Desconte vendas, administração, férias e feriados. Normal: 60% a 75%.", sufixo: "%" },
  { campo: "margemPct", rotulo: "Margem de lucro desejada", ajuda: "Lucro sobre o preço de venda.", sufixo: "%" },
  { campo: "taxasPct", rotulo: "Taxa de cartão / maquininha", ajuda: "Média: 0% só Pix, ~3% cartão à vista, 5–8% parcelado.", sufixo: "%" },
  { campo: "comissaoPct", rotulo: "Comissão (vendedor ou plataforma)", ajuda: "Percentual pago sobre cada venda.", sufixo: "%" },
  { campo: "inadimplenciaPct", rotulo: "Calote", ajuda: "De cada R$ 100 vendidos, quanto você não recebe. Padrão: 2%.", sufixo: "%" },
  { campo: "reservaPct", rotulo: "Reserva para imprevistos", ajuda: "Colchão no preço para retrabalho e mês ruim. Padrão: 5%.", sufixo: "%" },
  { campo: "caixa", rotulo: "Dinheiro em caixa hoje", ajuda: "Conta PJ + aplicação de giro.", sufixo: "R$" },
  { campo: "dividas", rotulo: "Dívidas da empresa", ajuda: "Quanto falta pagar de cartão, cheque especial e empréstimos. 0 se não tiver.", sufixo: "R$" },
  { campo: "jurosDividaMes", rotulo: "Juros das dívidas", ajuda: "Média ao mês. Cartão e cheque especial: 8% a 15%; empréstimo: 1,5% a 4%.", sufixo: "% ao mês" },
]

function CampoNumero({ id, valor, onChange, prefixo, sufixo }: { id: string; valor: number; onChange: (v: number) => void; prefixo?: string; sufixo?: string }) {
  return (
    <div className="flex items-center gap-2">
      {prefixo && <span className="text-muted-foreground">{prefixo}</span>}
      <Input
        id={id}
        type="number"
        inputMode="decimal"
        min={0}
        className="h-12 text-lg"
        value={Number.isFinite(valor) ? valor : 0}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      {sufixo && <span className="text-muted-foreground">{sufixo}</span>}
    </div>
  )
}

export default function PerfilPage() {
  const [empresas, setEmpresas] = useState<any[] | null>(null)
  const [idEmpresa, setIdEmpresa] = useState<string>("")
  const [perfil, setPerfil] = useState<Perfil>(PADRAO)
  const [resultado, setResultado] = useState<Resultado | null>(null)
  const [passo, setPasso] = useState(0)
  const [modo, setModo] = useState<"carregando" | "cadastro" | "resultado">("carregando")
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    apiFetch("/dashboard/api/empresas")
      .then((r) => (r.ok ? r.json() : []))
      .then((lista) => {
        setEmpresas(lista)
        if (lista.length) setIdEmpresa(lista[0].id_company)
      })
      .catch(() => setEmpresas([]))
  }, [])

  const empresa = empresas?.find((e) => e.id_company === idEmpresa)
  const custosDaLista = empresa?.custosFixos?.length
    ? empresa.custosFixos.reduce((s: number, c: any) => s + Number(c.valor || 0), 0)
    : null

  useEffect(() => {
    if (!idEmpresa) return
    setModo("carregando")
    // Trocou de empresa antes da resposta chegar: ignora a antiga, senão "Salvar" gravaria o perfil de uma na outra.
    let atual = true
    apiFetch(`/dashboard/api/empresas/${idEmpresa}/perfil`)
      .then((r) => r.json())
      .then((r) => {
        if (!atual) return
        if (r.existe) {
          setPerfil(r.perfil)
          setResultado(r)
          setModo("resultado")
        } else {
          setPerfil({ ...PADRAO, custoFixoMensal: custosDaLista ?? 0 })
          setPasso(0)
          setModo("cadastro")
        }
      })
    return () => {
      atual = false
    }
    // custosDaLista deriva de idEmpresa/empresas
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idEmpresa])

  const set = (campo: keyof Perfil, valor: any) => setPerfil((p) => ({ ...p, [campo]: valor }))

  const salvar = async () => {
    setSalvando(true)
    try {
      const r = await apiFetch(`/dashboard/api/empresas/${idEmpresa}/perfil`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(perfil),
      })
      if (!r.ok) throw new Error((await r.json()).error || "Falha ao salvar o perfil.")
      const dados = await r.json()
      setPerfil(dados.perfil)
      setResultado(dados)
      setModo("resultado")
      toast.success("Perfil financeiro salvo. A calculadora já usa esses dados.")
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setSalvando(false)
    }
  }

  if (empresas === null) return <p className="p-6 text-muted-foreground">Carregando...</p>

  if (!empresas.length) {
    return (
      <div className="flex flex-col gap-6 p-6">
        <h1 className="text-3xl font-semibold tracking-tight">Perfil Financeiro</h1>
        <Card>
          <CardContent className="p-6">
            Cadastre sua empresa primeiro em <Link href="/dashboard/empresas" className="text-primary underline">Empresas</Link>.
          </CardContent>
        </Card>
      </div>
    )
  }

  const pergunta = PERGUNTAS[passo]

  return (
    <div className="flex flex-col gap-8 p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-semibold tracking-tight">Perfil Financeiro</h1>
          <p className="text-muted-foreground">Conte como sua empresa funciona e descubra quanto você deveria cobrar.</p>
        </div>
        {empresas.length > 1 && (
          <Select value={idEmpresa} onValueChange={setIdEmpresa}>
            <SelectTrigger className="w-full sm:w-64" aria-label="Empresa">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {empresas.map((e) => (
                <SelectItem key={e.id_company} value={e.id_company}>{e.nome}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {modo === "carregando" && <p className="text-muted-foreground">Carregando...</p>}

      {modo === "cadastro" && (
        <Card className="mx-auto w-full max-w-2xl">
          <CardHeader className="space-y-4">
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">Pergunta {passo + 1} de {PERGUNTAS.length}</p>
              <Progress value={((passo + 1) / PERGUNTAS.length) * 100} aria-label="Progresso do cadastro" />
            </div>
            <CardTitle className="text-2xl font-semibold tracking-tight">{pergunta.titulo}</CardTitle>
            <CardDescription>{pergunta.ajuda}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {pergunta.campos[0] === "regime" && (
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  { v: "MEI", t: "MEI", d: "Paga o DAS fixo todo mês" },
                  { v: "ME", t: "ME / EPP (Simples)", d: "Paga imposto sobre o que vende" },
                ].map((o) => (
                  <button
                    key={o.v}
                    type="button"
                    onClick={() => set("regime", o.v)}
                    className={`rounded-2xl border-2 p-4 text-left transition-colors ${perfil.regime === o.v ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"}`}
                  >
                    <div className="font-semibold">{o.t}</div>
                    <div className="text-sm text-muted-foreground">{o.d}</div>
                  </button>
                ))}
              </div>
            )}

            {pergunta.campos[0] === "tipoServico" && (
              <div className="grid gap-2 sm:grid-cols-2">
                {Object.entries(TIPOS_SERVICO).map(([v, t]) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => set("tipoServico", v)}
                    className={`rounded-xl border-2 px-4 py-3 text-left text-sm transition-colors ${perfil.tipoServico === v ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"}`}
                  >
                    {t.nome}
                  </button>
                ))}
              </div>
            )}

            {pergunta.campos[0] === "rbt12" && <CampoNumero id="rbt12" prefixo="R$" valor={perfil.rbt12} onChange={(v) => set("rbt12", v)} />}

            {pergunta.campos[0] === "custoFixoMensal" && (
              <div className="space-y-2">
                <CampoNumero id="custo" prefixo="R$" sufixo="por mês" valor={perfil.custoFixoMensal} onChange={(v) => set("custoFixoMensal", v)} />
                {custosDaLista !== null && (
                  <p className="text-sm text-muted-foreground">
                    Você já tem {formatarMoeda(custosDaLista)} de custos cadastrados em Empresas. A lista detalhada é a que vale nas contas.
                  </p>
                )}
              </div>
            )}

            {pergunta.campos[0] === "proLabore" && <CampoNumero id="prolabore" prefixo="R$" sufixo="por mês" valor={perfil.proLabore} onChange={(v) => set("proLabore", v)} />}
            {pergunta.campos[0] === "salarios" && <CampoNumero id="salarios" prefixo="R$" sufixo="por mês" valor={perfil.salarios} onChange={(v) => set("salarios", v)} />}

            {pergunta.campos[0] === "diasSemana" && (
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="dias">Dias por semana</Label>
                  <CampoNumero id="dias" valor={perfil.diasSemana} onChange={(v) => set("diasSemana", v)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="horas">Horas por dia</Label>
                  <CampoNumero id="horas" valor={perfil.horasDia} onChange={(v) => set("horasDia", v)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pessoas">Pessoas</Label>
                  <CampoNumero id="pessoas" valor={perfil.pessoas} onChange={(v) => set("pessoas", v)} />
                </div>
              </div>
            )}

            {pergunta.campos[0] === "precoHoraAtual" && <CampoNumero id="preco" prefixo="R$" sufixo="por hora" valor={perfil.precoHoraAtual} onChange={(v) => set("precoHoraAtual", v)} />}

            <div className="flex justify-between">
              <Button variant="ghost" className="rounded-full" onClick={() => setPasso((p) => p - 1)} disabled={passo === 0}>
                <ArrowLeft className="h-4 w-4" /> Voltar
              </Button>
              {passo < PERGUNTAS.length - 1 ? (
                <Button className="rounded-full" onClick={() => setPasso((p) => p + 1)}>
                  Continuar <ArrowRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button className="rounded-full" onClick={salvar} disabled={salvando}>
                  {salvando ? "Calculando..." : "Ver meu resultado"}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {modo === "resultado" && resultado && <ResultadoPerfil resultado={resultado} perfil={perfil} set={set} salvar={salvar} salvando={salvando} refazer={() => { setPasso(0); setModo("cadastro") }} />}
    </div>
  )
}

function ResultadoPerfil({ resultado, perfil, set, salvar, salvando, refazer }: {
  resultado: Resultado; perfil: Perfil; set: (c: keyof Perfil, v: any) => void; salvar: () => void; salvando: boolean; refazer: () => void
}) {
  const c = resultado.calculo
  const abaixo = c.diferencaPreco !== null && c.diferencaPreco < -1

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardContent className="space-y-2 p-8 text-center">
          <p className="text-muted-foreground">Para ter {pct(c.perfil.margemPct)} de lucro, cobre</p>
          <p className="text-5xl font-semibold tracking-tight">{formatarMoeda(c.precoHoraIdeal)}<span className="text-2xl text-muted-foreground">/hora</span></p>
          {c.diferencaPreco !== null && (
            <p className={abaixo ? "text-red-500" : "text-green-600"}>
              Hoje você cobra {formatarMoeda(c.perfil.precoHoraAtual)}/h: {pct(Math.abs(c.diferencaPreco))} {c.diferencaPreco < 0 ? "abaixo" : "acima"} do ideal.
            </p>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { t: "Seu custo por hora", v: formatarMoeda(c.custoHora), d: `${c.horasFaturaveisMes.toFixed(0)} horas cobráveis por mês` },
          { t: "Preço mínimo por hora", v: formatarMoeda(c.precoHoraMinimo), d: "abaixo disso, prejuízo" },
          { t: "Precisa vender por mês", v: formatarMoeda(c.pontoEquilibrio), d: "para não ter prejuízo" },
          {
            t: "Imposto sobre a venda",
            v: c.simples ? pct(c.aliquota) : "R$ 0 (MEI)",
            d: c.simples ? `Anexo ${c.simples.anexoAplicado}, faixa ${c.simples.faixa}` : "o DAS entra nos custos fixos",
          },
        ].map((k) => (
          <Card key={k.t}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{k.t}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold tracking-tight">{k.v}</div>
              <p className="text-xs text-muted-foreground">{k.d}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {(c.fatorR?.faltaPorMes > 0 || c.limiteMei || resultado.avisos.length > 0) && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg"><Lightbulb className="h-5 w-5 text-primary" /> O que olhar agora</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {c.fatorR?.faltaPorMes > 0 && (
              <p>
                <strong>Fator R:</strong> sua folha é {pct(c.fatorR.atual * 100)} do faturamento, então você paga pelo Anexo V.
                Com {formatarMoeda(c.fatorR.faltaPorMes)}/mês a mais de pró-labore ou salários, chegaria a 28% e pagaria pelo Anexo III:
                cerca de <strong>{formatarMoeda(c.fatorR.economiaAno)} a menos de imposto por ano</strong>. Se o aumento vier do seu pró-labore, você paga 11% de INSS sobre ele: a economia líquida fica em torno de <strong>{formatarMoeda(c.fatorR.economiaLiquidaAno)}</strong>, antes do IR. Confirme com o contador.
              </p>
            )}
            {c.limiteMei && (
              <p><strong>Limite do MEI:</strong> você usou {pct(c.limiteMei.usado * 100)} dos {formatarMoeda(c.limiteMei.limite)} do ano.</p>
            )}
            {resultado.avisos.map((a) => (
              <p key={a.campo + a.texto} className="flex gap-2 text-amber-600 dark:text-amber-400">
                <AlertTriangle className="h-4 w-4 shrink-0" /> {a.texto}
              </p>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Ajuste fino</CardTitle>
          <CardDescription>Já preenchemos com valores padrão. Ajuste para deixar o preço mais certeiro.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-6 sm:grid-cols-2">
            {AJUSTE_FINO.map((f) => (
              <div key={f.campo} className="space-y-2">
                <Label htmlFor={f.campo}>{f.rotulo}</Label>
                <CampoNumero
                  id={f.campo}
                  prefixo={f.sufixo === "R$" ? "R$" : undefined}
                  sufixo={f.sufixo === "R$" ? undefined : f.sufixo}
                  valor={perfil[f.campo] as number}
                  onChange={(v) => set(f.campo, v)}
                />
                <p className="text-xs text-muted-foreground">{f.ajuda}</p>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap justify-between gap-2">
            <Button variant="ghost" className="rounded-full" onClick={refazer}>Refazer as 8 perguntas</Button>
            <Button className="rounded-full" onClick={salvar} disabled={salvando}>{salvando ? "Salvando..." : "Salvar e recalcular"}</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
