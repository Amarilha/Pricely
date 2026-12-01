import type { Metadata } from "next"
import { RegistrationForm } from "@/components/site/registration-form"
import { PaginaAcesso } from "@/components/site/pagina-acesso"

export const metadata: Metadata = {
  title: "Criar conta | Nexprice",
  description: "Crie sua conta grátis no Nexprice e descubra quanto cobrar pelo seu serviço",
  icons: { icon: "/nexprice-logo-branco-sem-texto.png" },
}

export default function CadastroPage() {
  return (
    <PaginaAcesso titulo="Crie sua conta grátis" texto="Em 5 minutos você descobre quanto cobrar e manda o primeiro orçamento.">
      <RegistrationForm />
    </PaginaAcesso>
  )
}
