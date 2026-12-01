"use client"

import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { AlertTriangle, Scale } from "lucide-react"
import { formatarMoeda, type Orcamento } from "@/hooks/use-orcamentos"
import type { EmpresaResumo } from "@/hooks/use-empresas"

const aviso = "flex gap-2 rounded-xl p-3 text-sm"

// "Meu negócio se paga?": vendido no mês × ponto de equilíbrio, e alertas que pedem ação.
export function PontoEquilibrio({ empresa, analise: a }: { empresa: EmpresaResumo; analise: any }) {
  const perfil = empresa.perfil?.calculo
  const progresso = a.pontoEquilibrio ? (a.vendidoMes / a.pontoEquilibrio) * 100 : 0
  const fatorR = perfil?.fatorR?.faltaPorMes > 0 ? perfil.fatorR : null

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Scale className="h-5 w-5 text-primary" />
          Meu negócio se paga?
        </CardTitle>
        <CardDescription>Ponto de equilíbrio: quanto você precisa vender por mês para não ter prejuízo</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {empresa.custosFixos === 0 && !perfil ? (
          <p className="text-muted-foreground">
            Cadastre os custos fixos em <Link href="/dashboard/empresas" className="underline">Empresas</Link> ou preencha o{" "}
            <Link href="/dashboard/perfil" className="underline">Perfil Financeiro</Link> para calcular o ponto de equilíbrio.
          </p>
        ) : a.mcNegativa ? (
          <div className={`${aviso} bg-red-500/10 text-red-600 dark:text-red-400`} role="alert">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              Cada venda está custando mais do que rende: material, impostos e taxas passam do preço. Vender mais aumenta o prejuízo.
              Suba o preço na <Link href="/dashboard/calculadora" className="underline">Calculadora</Link> antes de buscar mais clientes.
            </span>
          </div>
        ) : a.pontoEquilibrio === null && perfil ? (
          <p>
            Pelo seu Perfil Financeiro, você precisa vender cerca de <strong>{formatarMoeda(perfil.pontoEquilibrio)} por mês</strong> para
            pagar {formatarMoeda(perfil.custoMensal)} de custos e salários.{" "}
            <span className="text-muted-foreground">
              Salve orçamentos na <Link href="/dashboard/calculadora" className="underline">Calculadora</Link> para acompanhar o mês.
            </span>
          </p>
        ) : a.pontoEquilibrio === null ? (
          <p className="text-muted-foreground">
            Custos fixos: <strong>{formatarMoeda(empresa.custosFixos)}/mês</strong>. Salve orçamentos na{" "}
            <Link href="/dashboard/calculadora" className="underline">Calculadora</Link> para saber quanto precisa vender.
          </p>
        ) : (
          <>
            <p>
              Você precisa vender <strong>{formatarMoeda(a.pontoEquilibrio)} por mês</strong>
              {a.horasEquilibrio !== null && <> (cerca de <strong>{Math.ceil(a.horasEquilibrio)} horas</strong>)</>} para pagar{" "}
              {formatarMoeda(empresa.custosFixos)} de custos fixos
              {a.maoDeObraMensal > 0 ? <> e {formatarMoeda(a.maoDeObraMensal)} de mão de obra.</> : <>. Seu salário não está incluído: preencha o Perfil Financeiro.</>}
            </p>
            <div className="space-y-1">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Vendido este mês (aprovado + pago): {formatarMoeda(a.vendidoMes)}</span>
                <span>{progresso.toFixed(0)}%</span>
              </div>
              <Progress value={Math.min(progresso, 100)} aria-label="Vendido no mês em relação ao ponto de equilíbrio" />
              <p className="text-xs text-muted-foreground">
                De cada R$ 100 vendidos, sobram R$ {((a.mc ?? 0) * 100).toFixed(0)} para pagar os custos do mês e dar lucro
                {a.mcEstimada ? " (estimativa pelos orçamentos: ainda não há vendas aprovadas)" : ""}.
              </p>
            </div>
            {a.faltaVenderMes > 0 ? (
              <div className={`${aviso} bg-amber-500/10`}>
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
                <span>
                  <strong>Abaixo do equilíbrio:</strong> faltam {formatarMoeda(a.faltaVenderMes)} em vendas
                  {a.horasEquilibrio ? <> (cerca de {Math.ceil((a.faltaVenderMes / a.pontoEquilibrio) * a.horasEquilibrio)} horas)</> : null}{" "}
                  para fechar o mês no zero. Você tem {formatarMoeda(a.orcadoMes)} orçados este mês: cobre as respostas pendentes.
                </span>
              </div>
            ) : (
              <p className={`${aviso} bg-green-500/10`}>Equilíbrio atingido com vendas aprovadas: o que entrar agora é lucro.</p>
            )}
          </>
        )}

        {!perfil && (
          <p className={`${aviso} bg-primary/10`}>
            <span>
              Complete o <Link href="/dashboard/perfil" className="font-medium text-primary underline">Perfil Financeiro</Link> (8 perguntas,
              5 minutos) para a conta usar o seu pró-labore e os salários reais.
            </span>
          </p>
        )}
        {perfil?.limiteMei?.usado >= 0.8 && (
          <div className={`${aviso} bg-amber-500/10`}>
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
            <span>
              <strong>Limite do MEI:</strong> {(perfil.limiteMei.usado * 100).toFixed(0)}% dos {formatarMoeda(perfil.limiteMei.limite)} do
              ano já usados. Planeje a mudança para ME com o contador antes de passar do limite.
            </span>
          </div>
        )}
        {fatorR && (
          <p className={`${aviso} bg-primary/10`}>
            <span>
              <strong>Dica de imposto:</strong> com {formatarMoeda(fatorR.faltaPorMes)}/mês a mais de folha você sairia do Anexo V para o III,
              cerca de {formatarMoeda(fatorR.economiaLiquidaAno)} a menos por ano, já descontado o INSS do pró-labore extra. Veja no{" "}
              <Link href="/dashboard/perfil" className="font-medium text-primary underline">Perfil Financeiro</Link>.
            </span>
          </p>
        )}
        {a.comPrejuizo.length > 0 && (
          <div className={`${aviso} bg-red-500/10`}>
            <AlertTriangle className="h-4 w-4 shrink-0 text-red-500" />
            <span>
              {a.comPrejuizo.length === 1 ? "1 orçamento dá" : `${a.comPrejuizo.length} orçamentos dão`} prejuízo:{" "}
              {(a.comPrejuizo as Orcamento[]).map((o) => o.numeroOrdem).join(", ")}. Reduza o desconto ou o escopo.
            </span>
          </div>
        )}
        {a.semResumo > 0 && (
          <p className="text-xs text-muted-foreground">
            {a.semResumo} orçamento(s) antigo(s) ficaram fora desta conta (foram salvos antes desta análise existir).
          </p>
        )}
      </CardContent>
    </Card>
  )
}
