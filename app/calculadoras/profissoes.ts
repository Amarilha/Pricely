// Uma página "quanto cobrar por hora" por profissão: é o que as pessoas buscam no Google.
// Os valores iniciais são um ponto de partida; a pessoa troca pelos dela na própria página.
// MEI só onde a atividade é permitida no MEI; programação, arquitetura e consultoria não são.
export type Profissao = {
  titulo: string // "designer"
  tipoServico: "design" | "ti" | "consultoria" | "engenharia" | "obra" | "beleza" | "manutencao" | "outro"
  regime: "MEI" | "ME"
  retirada: number
  custos: number
  dica: string
}

export const PROFISSOES: Record<string, Profissao> = {
  designer: { titulo: "designer", tipoServico: "design", regime: "ME", retirada: 5000, custos: 600, dica: "Some as licenças (Adobe, Figma), o computador dividido em 36 meses e a internet." },
  desenvolvedor: { titulo: "desenvolvedor", tipoServico: "ti", regime: "ME", retirada: 8000, custos: 900, dica: "Programação não pode ser MEI: conte o contador e a nuvem nos custos fixos." },
  "social-media": { titulo: "social media", tipoServico: "design", regime: "ME", retirada: 4000, custos: 450, dica: "Inclua as ferramentas de agendamento e o banco de imagens nos custos fixos." },
  eletricista: { titulo: "eletricista", tipoServico: "manutencao", regime: "MEI", retirada: 4500, custos: 700, dica: "Combustível e desgaste das ferramentas entram nos custos fixos; o material da obra vai à parte no orçamento." },
  pedreiro: { titulo: "pedreiro", tipoServico: "obra", regime: "MEI", retirada: 4500, custos: 500, dica: "O material é cobrado à parte: aqui entra só o que mantém o seu trabalho (transporte, ferramentas)." },
  arquiteto: { titulo: "arquiteto", tipoServico: "engenharia", regime: "ME", retirada: 7000, custos: 1200, dica: "Some a anuidade do conselho, os softwares e o seguro de responsabilidade." },
  consultor: { titulo: "consultor", tipoServico: "consultoria", regime: "ME", retirada: 9000, custos: 1000, dica: "Conte as horas de proposta e deslocamento como não faturáveis: elas existem e ninguém paga." },
  cabeleireiro: { titulo: "cabeleireiro", tipoServico: "beleza", regime: "MEI", retirada: 4000, custos: 1500, dica: "Aluguel da cadeira, produtos e a maquininha de cartão pesam: confira a taxa na aba de ajustes." },
}
