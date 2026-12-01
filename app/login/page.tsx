import type { Metadata } from "next"
import { LoginForm } from "@/components/site/login-form"
import { PaginaAcesso } from "@/components/site/pagina-acesso"

export const metadata: Metadata = {
  title: "Entrar | Nexprice",
  description: "Acesse sua conta na plataforma Nexprice",
  icons: { icon: "/nexprice-logo-branco-sem-texto.png" },
}

export default function LoginPage() {
  return (
    <PaginaAcesso titulo="Entrar no Nexprice" texto="Bom te ver de novo. Seus orçamentos estão esperando.">
      <LoginForm />
    </PaginaAcesso>
  )
}
