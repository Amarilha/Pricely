import type { Metadata } from "next"
import { RecuperarSenhaForm } from "@/components/site/recuperar-senha-form"
import { PaginaAcesso } from "@/components/site/pagina-acesso"

export const metadata: Metadata = {
  title: "Recuperar Senha | Nexprice",
  description: "Recupere o acesso à sua conta Nexprice",
  icons: { icon: "/nexprice-logo-branco-sem-texto.png" },
}

export default function RecuperarSenhaPage() {
  return (
    <PaginaAcesso titulo="Recuperar sua senha" texto="Digite seu e-mail para receber um link de redefinição de senha.">
      <RecuperarSenhaForm />
    </PaginaAcesso>
  )
}
