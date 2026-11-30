import { ProjectsList } from "@/components/projects-list"
import { PageHeader } from "@/components/page-header"
import { AdsBanner } from "@/components/ads-banner"

export default function ProjetosPage() {
  // Simulando um usuário do plano gratuito
  const userPlan = "free"

  return (
    <div className="flex flex-col gap-6 p-6">
      {userPlan === "free" && <AdsBanner dataAdFormat="auto" dataFullWidthResponsive={ true } dataAdSlot="9052054975" className="my-4"/>}

      <PageHeader title="Projetos" description="Todos os orçamentos salvos na Calculadora." />
      <ProjectsList />
    </div>
  )
}
