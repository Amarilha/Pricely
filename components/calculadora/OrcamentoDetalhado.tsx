"use client"

import React from "react"
import { Button } from "@/components/ui/button"
import { Download, Save } from "lucide-react"

// Prévia na tela = o PDF que o cliente recebe (utils/orcamento-pdf.ts): mesmos blocos, sem custos internos e sem texto de exemplo.
// Não importa o gerador do PDF para o jsPDF não entrar no carregamento da calculadora.

type Endereco = { endereco_rua?: string; endereco_numero?: string; endereco_cidade?: string; endereco_estado?: string }

interface QuoteData {
  empresa: Endereco & { nome?: string; cnpj?: string; telefone?: string; email?: string }
  cliente: Endereco & { nome?: string; cpf?: string; cnpj?: string; telefone?: string; email?: string }
  numeroOrdem?: string
  data?: string
  dataEntrega?: string
  descricaoServico?: string
  itens: { quantidade: number; descricao: string }[]
  custosVariaveis: { quantidade: number; unidade?: string; descricao: string }[]
  formaPagamento?: string
  condicoesPersonalizadas?: string
  desconto?: number
}

interface OrcamentoDetalhadoProps {
  dados: QuoteData
  total: number
  formatarMoeda: (value: number) => string
  gerarPDF: () => void
  handleSaveOrcamento: () => void
  salvando?: boolean
}

const PAGAMENTO: Record<string, string> = { avista: "À vista", pix: "Pix", boleto: "Boleto bancário (30 dias)" }
const VALIDADE_DIAS = 15 // o mesmo do PDF

const data = (iso?: string) => (iso ? iso.slice(0, 10).split("-").reverse().join("/") : "")
const somaDias = (iso: string, dias: number) => {
  const [a, m, d] = iso.slice(0, 10).split("-").map(Number)
  return new Date(a, m - 1, d + dias).toLocaleDateString("sv-SE")
}
const juntar = (...partes: (string | undefined | false)[]) => partes.filter((p) => p && p.trim()).join(" · ")
const endereco = (e: Endereco) =>
  juntar([e.endereco_rua, e.endereco_numero].filter(Boolean).join(", "), [e.endereco_cidade, e.endereco_estado].filter(Boolean).join("/"))

const Rotulo = ({ children }: { children: React.ReactNode }) => (
  <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">{children}</p>
)

const OrcamentoDetalhado: React.FC<OrcamentoDetalhadoProps> = ({ dados, total, formatarMoeda, gerarPDF, handleSaveOrcamento, salvando }) => {
  const emissao = dados.data || new Date().toLocaleDateString("sv-SE")
  const desconto = dados.desconto ?? 0
  const linhas = [
    ...dados.itens.filter((i) => i.descricao?.trim()).map((i) => [i.descricao.trim(), String(i.quantidade || 1)]),
    ...dados.custosVariaveis
      .filter((c) => c.descricao?.trim())
      .map((c) => [c.descricao.trim(), `${c.quantidade || 1}${c.unidade ? ` ${c.unidade}` : ""}`]),
  ]
  const condicoes = [
    ["Válido até", data(somaDias(emissao, VALIDADE_DIAS))],
    ["Entrega", data(dados.dataEntrega)],
    ["Pagamento", dados.formaPagamento ? PAGAMENTO[dados.formaPagamento] ?? dados.formaPagamento : ""],
  ].filter(([, v]) => v)
  const documento = dados.cliente.cpf ? `CPF ${dados.cliente.cpf}` : dados.cliente.cnpj ? `CNPJ ${dados.cliente.cnpj}` : ""

  return (
    <>
      <div className="mx-auto w-full max-w-3xl rounded-xl bg-white p-6 text-gray-900 shadow-lg ring-1 ring-black/5 sm:p-10">
        <header className="flex flex-col gap-4 border-b border-gray-200 pb-6 sm:flex-row sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold">{dados.empresa.nome || "Orçamento"}</h2>
            <p className="mt-1 text-sm text-gray-500">
              {juntar(dados.empresa.cnpj && `CNPJ ${dados.empresa.cnpj}`, dados.empresa.telefone, dados.empresa.email)}
            </p>
            <p className="text-sm text-gray-500">{endereco(dados.empresa)}</p>
          </div>
          <div className="sm:text-right">
            <Rotulo>Orçamento</Rotulo>
            <p className="text-lg font-bold">{dados.numeroOrdem}</p>
            <p className="text-sm text-gray-500">Emitido em {data(emissao)}</p>
          </div>
        </header>

        <section className="grid gap-6 py-6 sm:grid-cols-2">
          <div>
            <Rotulo>Para</Rotulo>
            <p className="mt-2 font-semibold">{dados.cliente.nome || "Escolha o cliente na aba Informações"}</p>
            {[documento, juntar(dados.cliente.telefone, dados.cliente.email), endereco(dados.cliente)]
              .filter(Boolean)
              .map((l) => (
                <p key={l} className="text-sm text-gray-500">{l}</p>
              ))}
          </div>
          <div>
            <Rotulo>Condições</Rotulo>
            <dl className="mt-2 space-y-1 text-sm">
              {condicoes.map(([nome, valor]) => (
                <div key={nome} className="flex justify-between gap-4">
                  <dt className="text-gray-500">{nome}</dt>
                  <dd>{valor}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {dados.descricaoServico?.trim() && (
          <section className="pb-6">
            <Rotulo>Serviço</Rotulo>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed">{dados.descricaoServico.trim()}</p>
          </section>
        )}

        {linhas.length > 0 && (
          <section className="pb-6">
            <Rotulo>O que está incluído</Rotulo>
            <table className="mt-2 w-full text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase text-gray-500">
                  <th className="py-2 font-semibold">Descrição</th>
                  <th className="py-2 text-right font-semibold">Qtd.</th>
                </tr>
              </thead>
              <tbody>
                {linhas.map(([descricao, qtd], i) => (
                  <tr key={i} className="border-b border-gray-200">
                    <td className="py-2">{descricao}</td>
                    <td className="py-2 text-right">{qtd}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        <section className="ml-auto w-full max-w-xs space-y-1 text-sm">
          {desconto > 0 && (
            <>
              <div className="flex justify-between">
                <span className="text-gray-500">Valor</span>
                <span>{formatarMoeda(total + desconto)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Desconto</span>
                <span>– {formatarMoeda(desconto)}</span>
              </div>
            </>
          )}
          <div className="flex items-baseline justify-between border-t border-gray-200 pt-3">
            <span className="font-semibold">Total</span>
            <span className="text-2xl font-bold text-[#0071e3]">{formatarMoeda(total)}</span>
          </div>
        </section>

        {dados.condicoesPersonalizadas?.trim() && (
          <section className="pt-6">
            <Rotulo>Observações</Rotulo>
            <p className="mt-2 whitespace-pre-line text-sm">{dados.condicoesPersonalizadas.trim()}</p>
          </section>
        )}

        <footer className="mt-10 grid gap-8 text-xs text-gray-500 sm:grid-cols-2">
          <p className="border-t border-gray-300 pt-2">{dados.empresa.nome || "Empresa"}</p>
          <p className="border-t border-gray-300 pt-2">De acordo: {dados.cliente.nome || "cliente"}</p>
        </footer>
      </div>

      <div className="mt-6 flex justify-center gap-3 print:hidden">
        <Button onClick={gerarPDF}>
          <Download className="mr-2 h-4 w-4" />
          Gerar PDF
        </Button>
        <Button onClick={handleSaveOrcamento} variant="outline" disabled={salvando}>
          <Save className="mr-2 h-4 w-4" />
          {salvando ? "Salvando..." : "Salvar Orçamento"}
        </Button>
      </div>
    </>
  )
}

export default OrcamentoDetalhado
