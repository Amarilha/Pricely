"use client"

import Link from "next/link"
import { Building2, Check, ChevronRight, FileText, Gauge } from "lucide-react"

// Guia do primeiro acesso: aparece na Home até a pessoa ter empresa, Perfil Financeiro e um orçamento salvo.
export function PrimeirosPassos({ temEmpresa, temPerfil, temOrcamento }: { temEmpresa: boolean; temPerfil: boolean; temOrcamento: boolean }) {
  const passos = [
    { feito: temEmpresa, icone: Building2, titulo: "Cadastre a sua empresa", texto: "Nome, CNPJ e os custos fixos do mês (aluguel, internet, contador).", href: "/dashboard/empresas", acao: "Cadastrar empresa" },
    { feito: temPerfil, icone: Gauge, titulo: "Responda o Perfil Financeiro", texto: "8 perguntas e você descobre o seu custo por hora e quanto cobrar.", href: "/dashboard/perfil", acao: "Fazer o perfil" },
    { feito: temOrcamento, icone: FileText, titulo: "Faça o primeiro orçamento", texto: "Escolha o cliente, ajuste as horas e mande o PDF.", href: "/dashboard/calculadora", acao: "Abrir a calculadora" },
  ]
  const feitos = passos.filter((p) => p.feito).length
  if (feitos === passos.length) return null
  const proximo = passos.findIndex((p) => !p.feito)

  return (
    <section className="rounded-3xl bg-card p-6 shadow-[var(--sombra)] sm:p-8" aria-labelledby="primeiros-passos">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-primary">{feitos === 0 ? "Boas-vindas ao Nexprice" : "Primeiros passos"}</p>
          <h2 id="primeiros-passos" className="mt-1 text-2xl font-semibold tracking-tight">
            {feitos === 0 ? "Vamos descobrir quanto você deve cobrar" : `Falta${passos.length - feitos > 1 ? "m" : ""} ${passos.length - feitos} passo${passos.length - feitos > 1 ? "s" : ""}`}
          </h2>
        </div>
        <p className="text-sm text-muted-foreground tabular-nums">{feitos} de {passos.length}</p>
      </div>
      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${(feitos / passos.length) * 100}%` }} />
      </div>

      <ol className="mt-6 space-y-3">
        {passos.map((p, i) => {
          const atual = i === proximo
          return (
            <li key={p.titulo}>
              <Link
                href={p.href}
                className={`flex items-center gap-4 rounded-2xl p-4 transition-colors ${atual ? "bg-primary/10" : "hover:bg-muted"}`}
                aria-current={atual ? "step" : undefined}
              >
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${p.feito ? "bg-green-500 text-white" : atual ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}
                >
                  {p.feito ? <Check className="h-5 w-5" /> : <p.icone className="h-5 w-5" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block font-medium ${p.feito ? "text-muted-foreground line-through" : ""}`}>{p.titulo}</span>
                  {!p.feito && <span className="block text-sm text-muted-foreground">{p.texto}</span>}
                </span>
                {atual && (
                  <span className="hidden items-center gap-1 text-sm font-medium text-primary sm:flex">
                    {p.acao} <ChevronRight className="h-4 w-4" />
                  </span>
                )}
              </Link>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
