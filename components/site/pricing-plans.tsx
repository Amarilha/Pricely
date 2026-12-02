import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Check } from "lucide-react"
import { cn } from "@/lib/utils"

// Só o que o app tem hoje. Lançamento: tudo grátis, pago pelos anúncios; o plano sem anúncios vem depois (AbacatePay).
const plans = [
  {
    name: "Grátis",
    description: "Tudo liberado durante o lançamento",
    price: "R$ 0",
    period: "com anúncios",
    features: [
      "Calculadora de preço com imposto do Simples e Fator R",
      "Orçamento em PDF para mandar ao cliente",
      "Perfil Financeiro: custo e preço por hora",
      "Projetos, funil de vendas e quem está devendo",
      "Caixa, resultado do mês e previsão de 30 dias",
      "Decisões: semáforo de saúde e simulador",
      "Várias empresas na mesma conta",
    ],
    cta: { texto: "Começar grátis", href: "/cadastro" },
    destaque: true,
  },
  {
    name: "Pro",
    description: "Para quem não quer anúncio no caminho",
    price: "Em breve",
    period: "",
    features: ["Tudo do plano Grátis", "Sem anúncios", "Suporte por e-mail", "Novidades antes de todo mundo"],
    cta: null,
    destaque: false,
  },
]

export function PricingPlans() {
  return (
    <div className="mx-auto grid max-w-4xl grid-cols-1 gap-6 md:grid-cols-2">
      {plans.map((plan) => (
        <Card key={plan.name} className={cn("flex flex-col rounded-3xl", plan.destaque && "ring-2 ring-primary")}>
          <CardHeader className="p-8 pb-4">
            <CardTitle className="text-2xl tracking-tight">{plan.name}</CardTitle>
            <CardDescription>{plan.description}</CardDescription>
            <p className="pt-4">
              <span className="text-4xl font-semibold tracking-tight">{plan.price}</span>
              {plan.period && <span className="ml-2 text-muted-foreground">{plan.period}</span>}
            </p>
          </CardHeader>
          <CardContent className="flex-1 px-8">
            <ul className="space-y-3">
              {plan.features.map((f) => (
                <li key={f} className="flex items-start gap-3 text-sm">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-green-500" />
                  {f}
                </li>
              ))}
            </ul>
          </CardContent>
          <CardFooter className="p-8 pt-4">
            {plan.cta ? (
              <Button asChild size="lg" className="w-full rounded-full">
                <Link href={plan.cta.href}>{plan.cta.texto}</Link>
              </Button>
            ) : (
              <Button size="lg" variant="secondary" className="w-full rounded-full" disabled>
                Em breve
              </Button>
            )}
          </CardFooter>
        </Card>
      ))}
    </div>
  )
}
