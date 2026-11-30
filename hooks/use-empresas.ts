"use client"

import { useEffect, useState } from "react"
import { apiFetch } from "@/app/src/services/estadoAuth.js"

export type EmpresaResumo = {
  id: string
  nome: string
  custosFixos: number // soma da lista de custos fixos cadastrada
  perfil: any | null // resposta do /perfil (perfil + calculo + avisos), ou null se ainda não preenchido
}

// Empresas do usuário com o Perfil Financeiro de cada uma (Home analisa uma empresa por vez).
export function useEmpresas() {
  const [empresas, setEmpresas] = useState<EmpresaResumo[] | null>(null)

  useEffect(() => {
    apiFetch("/dashboard/api/empresas")
      .then((r) => (r.ok ? r.json() : []))
      .then((lista: any[]) =>
        Promise.all(
          lista.map(async (e) => {
            const perfil = await apiFetch(`/dashboard/api/empresas/${e.id_company}/perfil`)
              .then((r) => (r.ok ? r.json() : null))
              .catch(() => null)
            return {
              id: e.id_company,
              nome: e.nome,
              custosFixos: (e.custosFixos ?? []).reduce((s: number, c: any) => s + Number(c.valor || 0), 0),
              perfil: perfil?.existe ? perfil : null,
            }
          }),
        ),
      )
      .then(setEmpresas)
      .catch(() => setEmpresas([]))
  }, [])

  return empresas
}
