"use client"

import { useEffect } from "react"

// Site público no visual claro do painel (.apple), sempre claro mesmo com o sistema no escuro.
// A classe também vai para o <body>: menus e selects abrem fora deste <div> (direto no body).
export function TemaClaro({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    document.body.classList.add("apple", "claro")
    return () => document.body.classList.remove("apple", "claro")
  }, [])
  return <div className="apple claro flex min-h-screen flex-col">{children}</div>
}
