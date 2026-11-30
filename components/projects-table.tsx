import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { formatarData, formatarMoeda, type Orcamento } from "@/hooks/use-orcamentos"

export function ProjectsTable({ orcamentos }: { orcamentos: Orcamento[] }) {
  const recentes = orcamentos.slice(0, 5)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Orçamentos Recentes</CardTitle>
        <CardDescription>Os 5 últimos orçamentos salvos</CardDescription>
      </CardHeader>
      <CardContent>
        {recentes.length === 0 ? (
          <p className="py-8 text-center text-muted-foreground">Nenhum orçamento salvo ainda. Crie um na Calculadora.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-2 text-sm font-medium">Orçamento</th>
                  <th className="text-left py-3 px-2 text-sm font-medium">Cliente</th>
                  <th className="text-right py-3 px-2 text-sm font-medium">Valor</th>
                  <th className="text-right py-3 px-2 text-sm font-medium">Data</th>
                </tr>
              </thead>
              <tbody>
                {recentes.map((o) => (
                  <tr key={o.id_orcamento} className="border-b border-border">
                    <td className="py-3 px-2">
                      <div className="font-medium">{o.numeroOrdem}</div>
                      <div className="text-xs text-muted-foreground">{o.empresa}</div>
                    </td>
                    <td className="py-3 px-2">{o.cliente}</td>
                    <td className="py-3 px-2 text-right">{formatarMoeda(o.total)}</td>
                    <td className="py-3 px-2 text-right text-sm text-muted-foreground">{formatarData(o.data || o.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
