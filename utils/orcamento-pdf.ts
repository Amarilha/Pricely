// PDF do orçamento para o cliente, desenhado direto com o jsPDF (texto de verdade: nítido, leve e copiável).
// O cliente vê o que será feito e o preço final; custos e margem ficam só no app.
// Carregado sob demanda pela calculadora (import dinâmico), para o jsPDF não pesar na abertura da página.
import { jsPDF } from "jspdf"
import { autoTable } from "jspdf-autotable"

type Endereco = { endereco_rua?: string; endereco_numero?: string; endereco_cidade?: string; endereco_estado?: string }
export type DadosPdf = {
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

const PAGAMENTO: Record<string, string> = { avista: "À vista", pix: "Pix", boleto: "Boleto bancário (30 dias)" }
export const VALIDADE_DIAS = 15

// Cores do app (tema claro): texto, cinza secundário, linhas e o azul de destaque.
const TEXTO: [number, number, number] = [29, 29, 31]
const CINZA: [number, number, number] = [110, 110, 115]
const LINHA: [number, number, number] = [229, 229, 234]
const AZUL: [number, number, number] = [0, 113, 227]

const moeda = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v)
const data = (iso?: string) => (iso ? iso.slice(0, 10).split("-").reverse().join("/") : "")
const somaDias = (iso: string, dias: number) => {
  const [a, m, d] = iso.slice(0, 10).split("-").map(Number)
  return new Date(a, m - 1, d + dias).toLocaleDateString("sv-SE")
}
const endereco = (e: Endereco) =>
  [[e.endereco_rua, e.endereco_numero].filter(Boolean).join(", "), [e.endereco_cidade, e.endereco_estado].filter(Boolean).join("/")]
    .filter(Boolean)
    .join(" · ")
// Só o que foi preenchido: nada de "Nome da Empresa" ou "00.000.000/0000-00" no documento do cliente.
const juntar = (...partes: (string | undefined)[]) => partes.filter((p) => p && p.trim()).join(" · ")

export function gerarOrcamentoPdf(dados: DadosPdf, total: number): jsPDF {
  const doc = new jsPDF({ unit: "mm", format: "a4" })
  const L = 20 // margem
  const W = doc.internal.pageSize.getWidth()
  const H = doc.internal.pageSize.getHeight()
  const direita = W - L
  const emissao = dados.data || new Date().toLocaleDateString("sv-SE")
  let y = 24

  const texto = (t: string, x: number, yy: number, o: { tam?: number; cor?: [number, number, number]; negrito?: boolean; alinhar?: "left" | "right" } = {}) => {
    doc.setFont("helvetica", o.negrito ? "bold" : "normal").setFontSize(o.tam ?? 10).setTextColor(...(o.cor ?? TEXTO))
    doc.text(t, x, yy, { align: o.alinhar ?? "left" })
  }
  const rotulo = (t: string, x: number, yy: number, alinhar: "left" | "right" = "left") =>
    texto(t.toUpperCase(), x, yy, { tam: 7.5, cor: CINZA, negrito: true, alinhar })
  const paragrafo = (t: string, x: number, yy: number, largura: number, tam = 10) => {
    doc.setFont("helvetica", "normal").setFontSize(tam).setTextColor(...TEXTO)
    const linhas = doc.splitTextToSize(t, largura)
    doc.text(linhas, x, yy, { lineHeightFactor: 1.45 })
    return yy + linhas.length * tam * 0.3528 * 1.45
  }
  const garantirEspaco = (altura: number) => {
    if (y + altura > H - 25) {
      doc.addPage()
      y = 24
    }
  }

  // Cabeçalho: empresa à esquerda, número e data à direita.
  texto(dados.empresa.nome || "Orçamento", L, y, { tam: 18, negrito: true })
  rotulo("Orçamento", direita, y - 6.5, "right")
  texto(dados.numeroOrdem || "", direita, y, { tam: 13, negrito: true, alinhar: "right" })
  y += 6
  const contato = juntar(dados.empresa.cnpj && `CNPJ ${dados.empresa.cnpj}`, dados.empresa.telefone, dados.empresa.email)
  if (contato) texto(contato, L, y, { tam: 9, cor: CINZA })
  texto(`Emitido em ${data(emissao)}`, direita, y, { tam: 9, cor: CINZA, alinhar: "right" })
  y += 4.5
  if (endereco(dados.empresa)) texto(endereco(dados.empresa), L, y, { tam: 9, cor: CINZA })
  y += 7
  doc.setDrawColor(...LINHA).setLineWidth(0.3).line(L, y, direita, y)
  y += 10

  // Para quem e condições, em duas colunas.
  const meio = L + (direita - L) / 2 + 5
  rotulo("Para", L, y)
  rotulo("Condições", meio, y)
  let yEsq = y + 6
  texto(dados.cliente.nome || "Cliente", L, yEsq, { tam: 11, negrito: true })
  for (const linha of [
    dados.cliente.cpf ? `CPF ${dados.cliente.cpf}` : dados.cliente.cnpj ? `CNPJ ${dados.cliente.cnpj}` : "",
    juntar(dados.cliente.telefone, dados.cliente.email),
    endereco(dados.cliente),
  ].filter(Boolean)) {
    yEsq += 5
    texto(doc.splitTextToSize(linha, meio - L - 8)[0], L, yEsq, { tam: 9, cor: CINZA })
  }
  let yDir = y + 6
  for (const [nome, valor] of [
    ["Válido até", data(somaDias(emissao, VALIDADE_DIAS))],
    ["Entrega", data(dados.dataEntrega)],
    ["Pagamento", dados.formaPagamento ? PAGAMENTO[dados.formaPagamento] ?? dados.formaPagamento : ""],
  ].filter(([, v]) => v)) {
    texto(nome, meio, yDir, { tam: 9, cor: CINZA })
    texto(valor, direita, yDir, { tam: 9, alinhar: "right" })
    yDir += 5
  }
  y = Math.max(yEsq, yDir) + 10

  if (dados.descricaoServico?.trim()) {
    rotulo("Serviço", L, y)
    y = paragrafo(dados.descricaoServico.trim(), L, y + 6, direita - L) + 6
  }

  // O que está incluído: descrição e quantidade, sem os custos internos de cada item.
  const linhas = [
    ...dados.itens.filter((i) => i.descricao?.trim()).map((i) => [i.descricao.trim(), String(i.quantidade || 1)]),
    ...dados.custosVariaveis.filter((c) => c.descricao?.trim()).map((c) => [c.descricao.trim(), `${c.quantidade || 1}${c.unidade ? ` ${c.unidade}` : ""}`]),
  ]
  if (linhas.length) {
    garantirEspaco(20)
    rotulo("O que está incluído", L, y)
    autoTable(doc, {
      startY: y + 3,
      head: [["Descrição", "Qtd."]],
      body: linhas,
      margin: { left: L, right: L, bottom: 25 },
      theme: "plain",
      styles: { font: "helvetica", fontSize: 9.5, textColor: TEXTO, cellPadding: { top: 3, bottom: 3, left: 0, right: 0 } },
      headStyles: { fontSize: 7.5, fontStyle: "bold", textColor: CINZA },
      columnStyles: { 1: { halign: "right", cellWidth: 30 } },
      didParseCell: (c) => {
        if (c.section === "head" && c.column.index === 1) c.cell.styles.halign = "right"
      },
      didDrawCell: (c) => {
        if (c.section === "body") doc.setDrawColor(...LINHA).setLineWidth(0.2).line(c.cell.x, c.cell.y + c.cell.height, c.cell.x + c.cell.width, c.cell.y + c.cell.height)
      },
    })
    y = (doc as any).lastAutoTable.finalY + 10
  }

  // Total: valor antes do desconto, desconto e o total em destaque.
  garantirEspaco(32)
  const desconto = dados.desconto ?? 0
  const xRotulo = direita - 70
  if (desconto > 0) {
    texto("Valor", xRotulo, y, { tam: 9.5, cor: CINZA })
    texto(moeda(total + desconto), direita, y, { tam: 9.5, alinhar: "right" })
    y += 6
    texto("Desconto", xRotulo, y, { tam: 9.5, cor: CINZA })
    texto(`– ${moeda(desconto)}`, direita, y, { tam: 9.5, alinhar: "right" }) // "−" (U+2212) não existe na fonte padrão do PDF
    y += 4
  }
  doc.setDrawColor(...LINHA).setLineWidth(0.3).line(xRotulo, y, direita, y)
  y += 9
  texto("Total", xRotulo, y, { tam: 11, negrito: true })
  texto(moeda(total), direita, y, { tam: 18, negrito: true, cor: AZUL, alinhar: "right" })
  y += 14

  if (dados.condicoesPersonalizadas?.trim()) {
    garantirEspaco(20)
    rotulo("Observações", L, y)
    y = paragrafo(dados.condicoesPersonalizadas.trim(), L, y + 6, direita - L, 9) + 6
  }

  // Aceite: duas assinaturas.
  garantirEspaco(30)
  y = Math.max(y + 12, H - 55)
  const larg = (direita - L - 16) / 2
  doc.setDrawColor(...CINZA).setLineWidth(0.2)
  doc.line(L, y, L + larg, y)
  doc.line(direita - larg, y, direita, y)
  texto(dados.empresa.nome || "Empresa", L, y + 5, { tam: 8.5, cor: CINZA })
  texto(`De acordo: ${dados.cliente.nome || "cliente"}`, direita - larg, y + 5, { tam: 8.5, cor: CINZA })
  texto("Data: ____/____/______", direita - larg, y + 10, { tam: 8.5, cor: CINZA })

  // Rodapé em todas as páginas.
  const paginas = doc.getNumberOfPages()
  for (let p = 1; p <= paginas; p++) {
    doc.setPage(p)
    texto(juntar(`Orçamento ${dados.numeroOrdem || ""}`.trim(), `válido por ${VALIDADE_DIAS} dias`), L, H - 12, { tam: 7.5, cor: CINZA })
    texto(paginas > 1 ? `${p} de ${paginas}` : "Feito com nexprice.com.br", direita, H - 12, { tam: 7.5, cor: CINZA, alinhar: "right" })
  }
  return doc
}
