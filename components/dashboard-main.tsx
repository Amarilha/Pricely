"use client"

import { useEffect } from "react"
import { useSidebar } from "./sidebar-provider"
import { cn } from "@/lib/utils"

export function DashboardMain({ children }: { children: React.ReactNode }) {
  const { expanded } = useSidebar()

  // Menus, selects e diálogos abrem fora do layout (direto no <body>): o tema do painel precisa estar lá também.
  useEffect(() => {
    document.body.classList.add("apple")
    return () => document.body.classList.remove("apple")
  }, [])

  return (
    <main
      className={cn(
        "flex-1 min-w-0 p-4 sm:p-8 min-h-screen transition-all duration-300",
        expanded ? "lg:ml-64" : "lg:ml-20"
      )}
    >
      <div className="mx-auto w-full max-w-6xl">{children}</div>
    </main>
  )
}
