import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"

// Respostas fiéis ao que existe hoje (antes falavam de teste de 14 dias, PayPal e planos que não existem).
const faqs = [
  {
    question: "É grátis mesmo?",
    answer: "Sim. Durante o lançamento todas as funções estão liberadas, sem cartão de crédito. O serviço se paga com anúncios exibidos nas páginas.",
  },
  {
    question: "Por que tem anúncios?",
    answer: "São eles que mantêm o Nexprice gratuito. Quem preferir sem anúncios vai poder assinar o plano Pro quando ele for lançado.",
  },
  {
    question: "Quando sai o plano Pro e quanto vai custar?",
    answer: "Ainda não tem data nem preço definidos. Quem tiver conta será avisado antes, e nada muda no plano grátis sem aviso.",
  },
  {
    question: "Preciso entender de finanças para usar?",
    answer: "Não. O Perfil Financeiro faz 8 perguntas simples e calcula o resto: custo por hora, preço ideal, imposto do Simples e quanto você precisa vender no mês.",
  },
  {
    question: "O cálculo de imposto substitui o meu contador?",
    answer: "Não. O Nexprice usa as tabelas do Simples Nacional para estimar o imposto no preço, mas o anexo certo depende do CNAE da empresa. Confirme com o seu contador.",
  },
  {
    question: "Quem vê os meus dados?",
    answer: "Só a sua conta. Você pode apagar orçamentos e empresas quando quiser. Veja os detalhes na Política de Privacidade.",
  },
]

export function PricingFAQ() {
  return (
    <div className="max-w-3xl mx-auto mt-20">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold mb-2">Perguntas Frequentes</h2>
        <p className="text-muted-foreground">O que você precisa saber antes de começar</p>
      </div>

      <Accordion type="single" collapsible className="w-full">
        {faqs.map((faq, index) => (
          <AccordionItem key={index} value={`item-${index}`}>
            <AccordionTrigger className="text-left">{faq.question}</AccordionTrigger>
            <AccordionContent>{faq.answer}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  )
}
