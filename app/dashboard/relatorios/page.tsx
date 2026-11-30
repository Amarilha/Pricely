import { ReportsView } from "@/components/reports-view"
import { PageHeader } from "@/components/page-header"
import { AdsBanner } from "@/components/ads-banner"

export default function RelatoriosPage() {
  // Simulando um usuário do plano gratuito
  const userPlan = "free"

  return (
    <div className="flex flex-col gap-6 p-6">
      {userPlan === "free" && <AdsBanner dataAdFormat="auto" dataFullWidthResponsive={ true } dataAdSlot="8323063714" className="my-4"/>}

      <PageHeader title="Relatórios" description="De quem vem o seu faturamento e por que você perde vendas." />
      <ReportsView />
    </div>
  )
}
