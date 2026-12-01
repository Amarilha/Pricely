"use client"

// Calculadoras públicas (sem login): mesmas contas do app, para quem chega pelo Google.
import { useState } from "react"
import Link from "next/link"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { ArrowRight } from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { calcularFatorR } from "@/app/src/services/calculadoras.js"
import { aliquotaSimples, FATOR_R_MINIMO, LIMITE_MEI } from "@/app/src/services/simples.js"
import { calcularPerfil } from "@/app/src/services/perfil.js"
import type { Profissao } from "@/app/calculadoras/profissoes"

const moeda = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v)
const pct = (v: number) => `${v.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`
const num = (v: string) => Math.max(Number(v) || 0, 0)

function Campo({ id, rotulo, valor, onChange, prefixo, ajuda }: { id: string; rotulo: string; valor: string; onChange: (v: string) => void; prefixo?: string; ajuda?: string }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{rotulo}</Label>
      <div className="relative">
        {prefixo && <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">{prefixo}</span>}
        <Input id={id} type="number" inputMode="decimal" min={0} value={valor} onChange={(e) => onChange(e.target.value)} className={`h-11 rounded-xl text-base ${prefixo ? "pl-10" : ""}`} />
      </div>
      {ajuda && <p className="text-xs text-muted-foreground">{ajuda}</p>}
    </div>
  )
}

export function Cabecalho({ rotulo, titulo, texto }: { rotulo: string; titulo: string; texto: string }) {
  return (
    <header className="mx-auto max-w-2xl space-y-4 text-center">
      <p className="text-sm font-medium text-primary">{rotulo}</p>
      <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">{titulo}</h1>
      <p className="text-lg text-muted-foreground">{texto}</p>
    </header>
  )
}

export function Texto({ children }: { children: React.ReactNode }) {
  return (
    <article className="mx-auto max-w-2xl space-y-4 leading-relaxed text-muted-foreground [&_h2]:pt-4 [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-foreground">
      {children}
    </article>
  )
}

function Numero({ rotulo, valor, destaque, detalhe }: { rotulo: string; valor: string; destaque?: boolean; detalhe?: string }) {
  return (
    <div className={`rounded-2xl ${destaque ? "bg-primary p-6 text-primary-foreground" : "bg-muted p-4"}`}>
      <p className={`text-xs font-medium ${destaque ? "opacity-80" : "text-muted-foreground"}`}>{rotulo}</p>
      <p className={`mt-1 font-semibold tracking-tight tabular-nums transition-all ${destaque ? "text-4xl" : "text-xl"}`}>{valor}</p>
      {detalhe && <p className={`mt-1 text-xs ${destaque ? "opacity-80" : "text-muted-foreground"}`}>{detalhe}</p>}
    </div>
  )
}

function Layout({ campos, resultado }: { campos: React.ReactNode; resultado: React.ReactNode }) {
  return (
    <Card className="rounded-3xl">
      <CardContent className="grid gap-10 p-6 sm:p-10 md:grid-cols-2" aria-live="polite">
        <div className="space-y-5">{campos}</div>
        <div className="space-y-3 self-start md:sticky md:top-24">{resultado}</div>
      </CardContent>
    </Card>
  )
}

export function Convite({ texto }: { texto: string }) {
  return (
    <div className="flex flex-col items-start gap-4 rounded-3xl bg-foreground p-8 text-background sm:flex-row sm:items-center sm:justify-between">
      <p className="max-w-md text-lg font-medium leading-snug">{texto}</p>
      <Button asChild size="lg" className="shrink-0 rounded-full">
        <Link href="/cadastro">
          Criar conta grátis <ArrowRight className="ml-1 h-4 w-4" />
        </Link>
      </Button>
    </div>
  )
}

export function CalcFatorR() {
  const [fat, setFat] = useState("300000")
  const [folha, setFolha] = useState("60000")
  const r = calcularFatorR({ rbt12: num(fat), folha12: num(folha) })
  return (
    <Layout
      campos={
        <>
          <Campo id="rbt12" rotulo="Faturamento dos últimos 12 meses" prefixo="R$" valor={fat} onChange={setFat} ajuda="Tudo o que entrou, antes de pagar qualquer conta." />
          <Campo id="folha12" rotulo="Folha dos últimos 12 meses" prefixo="R$" valor={folha} onChange={setFolha} ajuda="Pró-labore dos sócios + salários + FGTS e INSS sobre a folha." />
        </>
      }
      resultado={
        <>
          <Numero destaque rotulo="Seu Fator R" valor={r.fatorR === null ? "—" : pct(r.fatorR * 100)} detalhe={`Você paga pelo Anexo ${r.anexo}: ${pct(r.aliquota)} sobre o faturamento`} />
          <div className="grid grid-cols-2 gap-3">
            <Numero rotulo="Anexo III" valor={pct(r.aliquotaIII)} />
            <Numero rotulo="Anexo V" valor={pct(r.aliquotaV)} />
          </div>
          <p className="text-sm">
            {r.fatorR === null
              ? "Informe o faturamento para calcular."
              : r.anexo === "III"
                ? `Sua folha já passa de ${Math.round(FATOR_R_MINIMO * 100)}% do faturamento: você paga a alíquota menor. Imposto no ano: cerca de ${moeda(r.impostoAno)}.`
                : `Com ${moeda(r.faltaFolhaMes)} a mais de pró-labore ou salários por mês, você chega a ${Math.round(FATOR_R_MINIMO * 100)}% e passa para o Anexo III: cerca de ${moeda(r.economiaAno)} a menos de imposto por ano. Descontando os 11% de INSS do pró-labore, sobram uns ${moeda(r.economiaLiquidaAno)}. Confirme com o seu contador.`}
          </p>
        </>
      }
    />
  )
}

const ANEXOS = [
  ["I", "Anexo I · comércio"],
  ["II", "Anexo II · indústria"],
  ["III", "Anexo III · serviços (e Fator R ≥ 28%)"],
  ["IV", "Anexo IV · obras, limpeza, vigilância, advocacia"],
  ["V", "Anexo V · serviços intelectuais (Fator R < 28%)"],
]

export function CalcSimples() {
  const [anexo, setAnexo] = useState("III")
  const [fat, setFat] = useState("360000")
  const [mes, setMes] = useState("30000")
  const r = aliquotaSimples({ anexo, rbt12: num(fat) })
  return (
    <Layout
      campos={
        <>
          <div className="space-y-1.5">
            <Label htmlFor="anexo">Anexo</Label>
            <Select value={anexo} onValueChange={setAnexo}>
              <SelectTrigger id="anexo"><SelectValue /></SelectTrigger>
              <SelectContent>
                {ANEXOS.map(([v, nome]) => <SelectItem key={v} value={v}>{nome}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <Campo id="rbt12-s" rotulo="Faturamento dos últimos 12 meses" prefixo="R$" valor={fat} onChange={setFat} ajuda="É ele que define a faixa. Empresa nova: use a média dos meses × 12." />
          <Campo id="mes" rotulo="Faturamento deste mês" prefixo="R$" valor={mes} onChange={setMes} />
        </>
      }
      resultado={
        <>
          <Numero destaque rotulo="Alíquota efetiva" valor={pct(r.aliquota)} detalhe={`Anexo ${r.anexoAplicado}, faixa ${r.faixa} de 6`} />
          <Numero rotulo="DAS estimado deste mês" valor={moeda((num(mes) * r.aliquota) / 100)} />
          <p className="text-sm text-muted-foreground">
            A alíquota da tabela (nominal) é maior, mas a parcela a deduzir baixa o que você paga de fato.
            {num(fat) > 4800000 && " Acima de R$ 4,8 milhões a empresa sai do Simples."}
          </p>
        </>
      }
    />
  )
}

export function CalcPrecoHora({ profissao }: { profissao: Profissao }) {
  const [regime, setRegime] = useState<"MEI" | "ME">(profissao.regime)
  const [retirada, setRetirada] = useState(String(profissao.retirada))
  const [custos, setCustos] = useState(String(profissao.custos))
  const [horasDia, setHorasDia] = useState("8")
  const [dias, setDias] = useState("5")
  const [margem, setMargem] = useState("20")
  const [fat, setFat] = useState("0")
  const base = {
    regime,
    tipoServico: profissao.tipoServico,
    // Folha = o próprio pró-labore: decide o Fator R de quem trabalha sozinho.
    proLabore: num(retirada),
    custoFixoMensal: num(custos),
    horasDia: num(horasDia) || 8,
    diasSemana: Math.min(num(dias) || 5, 7),
    margemPct: num(margem),
  }
  // Sem o faturamento, estima pelo próprio preço (horas cobráveis × preço ideal × 12): sem isso o Fator R seria 0 e cairia no Anexo V.
  const previa = calcularPerfil({ ...base, rbt12: 1 })
  const c = calcularPerfil({ ...base, rbt12: num(fat) || previa.precoHoraIdeal * previa.horasFaturaveisMes * 12 })
  return (
    <Layout
      campos={
        <>
          <Campo id="retirada" rotulo="Quanto você quer tirar por mês" prefixo="R$" valor={retirada} onChange={setRetirada} ajuda="O seu salário, bruto." />
          <Campo id="custos" rotulo="Custos fixos do mês" prefixo="R$" valor={custos} onChange={setCustos} ajuda={profissao.dica} />
          <div className="grid grid-cols-2 gap-3">
            <Campo id="horas" rotulo="Horas por dia" valor={horasDia} onChange={setHorasDia} />
            <Campo id="dias" rotulo="Dias por semana" valor={dias} onChange={setDias} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="regime">Empresa</Label>
              <Select value={regime} onValueChange={(v) => setRegime(v as "MEI" | "ME")}>
                <SelectTrigger id="regime"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="MEI">MEI</SelectItem>
                  <SelectItem value="ME">ME (Simples)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Campo id="margem" rotulo="Lucro desejado (%)" valor={margem} onChange={setMargem} />
          </div>
          {regime === "ME" && (
            <Campo id="fat-ph" rotulo="Faturamento dos últimos 12 meses" prefixo="R$" valor={fat} onChange={setFat} ajuda="Opcional. Sem ele estimamos pelo preço calculado aqui." />
          )}
        </>
      }
      resultado={
        <>
          <Numero destaque rotulo="Cobre por hora" valor={moeda(c.precoHoraIdeal)} detalhe={`para ter ${pct(num(margem))} de lucro`} />
          <div className="grid grid-cols-2 gap-3">
            <Numero rotulo="Mínimo por hora" valor={moeda(c.precoHoraMinimo)} detalhe="abaixo disso, prejuízo" />
            <Numero rotulo="Seu custo por hora" valor={moeda(c.custoHora)} detalhe={`${c.horasFaturaveisMes.toFixed(0)} h cobráveis/mês`} />
          </div>
          <p className="text-sm text-muted-foreground">
            Contamos só 70% das horas como cobráveis: o resto vai para orçamento, deslocamento, administração e férias.
            Imposto: {regime === "MEI" ? "MEI paga o DAS fixo (some nos custos fixos)." : `${pct(c.aliquota)} (Anexo ${c.simples?.anexoAplicado}).`}{" "}
            Para pagar as contas você precisa faturar {moeda(c.pontoEquilibrio)} por mês.
          </p>
          {regime === "MEI" && num(retirada) * 12 > LIMITE_MEI && (
            <p className="text-sm text-amber-600 dark:text-amber-400">
              Com essa retirada o faturamento passa do limite do MEI ({moeda(LIMITE_MEI)} por ano): planeje virar ME.
            </p>
          )}
        </>
      }
    />
  )
}
