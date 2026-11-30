"use client"

import { useCallback, useEffect, useState } from "react"
import { apiFetch } from "@/app/src/services/estadoAuth.js"

export type Orcamento = {
  id_orcamento: string
  id_company: string
  numeroOrdem: string
  total: number
  created_at: string
  data: string | null
  dataEntrega: string | null
  descricaoServico: string | null
  cliente: string
  empresa: string
  status: 'rascunho' | 'enviado' | 'aprovado' | 'recusado' | 'pago'
  motivo_recusa: string | null
  data_status: string | null
  data_prevista_pagamento: string | null
  data_pagamento: string | null
  resumo: {
    custoFixo: number
    custoVariavel: number
    custoMaoDeObra?: number
    maoDeObraHora?: number
    horasMes?: number
    impostos: number
    taxas: number
    lucro: number
    precoMinimo: number
    horas: number
  } | null
}

// Orçamentos salvos do usuário: é a fonte de dados de Home, Projetos e Relatórios.
export function useOrcamentos() {
  const [orcamentos, setOrcamentos] = useState<Orcamento[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState<string | null>(null)

  const carregar = useCallback(async () => {
    setCarregando(true)
    try {
      const resposta = await apiFetch("/api/dashboard/orcamentos")
      if (!resposta.ok) throw new Error("Falha ao carregar os orçamentos.")
      setOrcamentos(await resposta.json())
      setErro(null)
    } catch (e: any) {
      setErro(e.message)
    } finally {
      setCarregando(false)
    }
  }, [])

  const mudarStatus = async (id: string, mudanca: { status: Orcamento["status"]; motivo_recusa?: string; data_prevista_pagamento?: string }) => {
    const resposta = await apiFetch(`/api/dashboard/orcamentos?id=${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(mudanca),
    })
    if (!resposta.ok) throw new Error((await resposta.json()).error || "Falha ao mudar o status.")
    await carregar()
  }

  const excluir = async (id: string) => {
    const resposta = await apiFetch(`/api/dashboard/orcamentos?id=${encodeURIComponent(id)}`, { method: "DELETE" })
    if (!resposta.ok) throw new Error("Falha ao excluir o orçamento.")
    setOrcamentos((lista) => lista.filter((o) => o.id_orcamento !== id))
  }

  useEffect(() => {
    carregar()
  }, [carregar])

  return { orcamentos, carregando, erro, excluir, mudarStatus }
}

export const formatarMoeda = (valor: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor)

// "2026-11-25" ou "2026-11-25 12:00:00" → "25/11/2026" (sem passar por Date, para não mudar o dia por fuso).
export const formatarData = (iso?: string | null) => (iso ? iso.slice(0, 10).split("-").reverse().join("/") : "—")
