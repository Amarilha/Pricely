import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"

export function DashboardHeader() {
  return (
    <div className="flex items-center justify-between">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">Visualize os valores dos seus orçamentos</p>
      </div>
      <Button asChild className="rounded-full">
        <Link href="/dashboard/calculadora">
          <Plus className="mr-2 h-4 w-4" />
          Novo Orçamento
        </Link>
      </Button>
    </div>
  )
}
