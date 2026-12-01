// Notícias que ajudam a decidir: o setor da empresa, impostos/MEI e economia (juros, inflação, crédito).
// Fontes gratuitas com RSS (conferidas em 01/12/2026). Fica de fora o que não muda decisão de pequena empresa.

const google = (q) => `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=pt-BR&gl=BR&ceid=BR:pt-419`;

// Busca e filtro por tipo de serviço (TIPOS_SERVICO em perfil.js). O Google Notícias devolve muita coisa solta
// (crime, cursos de prefeitura): só fica a notícia cujo título fala do setor.
export const BUSCA_SETOR = {
  design: { q: '(publicidade OR "marketing digital" OR design OR agência) mercado empresas', filtro: /publicidad|marketing|design|ag[eê]ncia de (publicidade|comunica|marketing)|propaganda|comunica[cç][aã]o/i },
  ti: { q: '(tecnologia OR software OR "inteligência artificial") mercado empresas', filtro: /tecnolog|software|intelig[eê]ncia artificial|\bIA\b|startup|dados/i },
  consultoria: { q: '(consultoria OR contabilidade OR contador) mercado empresas', filtro: /consultori|cont[aá]b|contador|gest[aã]o/i },
  engenharia: { q: '(engenharia OR arquitetura) mercado empresas', filtro: /engenh|arquitet|projeto/i },
  obra: { q: '"construção civil" OR "setor da construção" OR "materiais de construção" OR "mercado imobiliário"', filtro: /constru[cç][aã]o civil|setor da constru|materiais de constru|imobili|cimento/i },
  beleza: { q: '"setor de beleza" OR "mercado de beleza" OR "salões de beleza" OR estética mercado', filtro: /beleza|sal[aã]o|est[eé]tic|cosm[eé]t|cabel|unha/i },
  manutencao: { q: '(manutenção OR "instalação elétrica" OR climatização OR "ar-condicionado") mercado', filtro: /manuten|instala|el[eé]tric|climatiza|ar-condicionado|refrigera/i },
  comercio: { q: '(varejo OR "comércio varejista") vendas pequenas empresas', filtro: /varej|com[eé]rcio|vendas|loja|consumo/i },
  industria: { q: '(indústria OR "produção industrial") pequenas empresas', filtro: /ind[uú]stri|produ[cç][aã]o|f[aá]brica/i },
  outro: { q: '"pequenas empresas" serviços mercado', filtro: /pequen|empreend|servi[cç]o|neg[oó]cio|empresa/i },
};
const setor = (tipo) => BUSCA_SETOR[tipo] ?? BUSCA_SETOR.outro;

export const SECOES = {
  setor: {
    nome: 'Seu setor',
    porque: 'Demanda, preços e mudanças no seu mercado: sinal para ajustar preço, serviço ou onde buscar clientes.',
    fontes: (tipo) => [google(`${setor(tipo).q} when:30d`)],
    filtro: (tipo) => setor(tipo).filtro,
  },
  impostos: {
    nome: 'Impostos, MEI e Simples',
    porque: 'Mudança de regra muda o seu preço e o que você paga: limite do MEI, DAS, tabelas do Simples, reforma tributária.',
    fontes: () => [
      'https://www.gov.br/receitafederal/pt-br/assuntos/noticias/RSS',
      'https://www.contabeis.com.br/rss/noticias/',
      google('("Simples Nacional" OR MEI OR "reforma tributária") pequenas empresas when:30d'),
    ],
    filtro: () => /simples|mei\b|microempreendedor|das\b|reforma tribut|ibs|cbs|imposto de renda|pgdas|dasn|nota fiscal|pequenas empresas|empresa/i,
  },
  economia: {
    nome: 'Juros, inflação e crédito',
    porque: 'Inflação alta pede reajuste de preço; juros mexem no custo de empréstimo e no rendimento da sua reserva.',
    fontes: () => [
      'https://agenciasebrae.com.br/feed/',
      'https://agenciabrasil.ebc.com.br/rss/economia/feed.xml',
      google('(Selic OR Copom OR IPCA OR Pronampe OR "crédito para pequenas empresas") when:30d'),
    ],
    filtro: () => /selic|copom|juros|ipca|infla|cr[eé]dito|pronampe|empr[eé]stimo|pequen|empreend|sal[aá]rio m[ií]nimo|desemprego|consumo|varejo|servi[cç]os/i,
  },
};

// Bolsa, cripto e "dicas de ação" não ajudam a decidir e esbarram em recomendação de investimento (CVM).
// Cursos e vagas de prefeitura e notícia policial também não.
const BLOQUEIO = /bitcoin|cripto|a[cç][oõ]es para comprar|ibovespa|day ?trade|loteria|mega-sena|bbb\b|hor[oó]scopo|patrocinado|cursos? gratuitos?|inscri[cç][oõ]es|vagas (abertas|para)|\bpres[oa]\b|\bmorre|acidente|assassin|pol[ií]cia|crime/i;

const ENTIDADES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const texto = (s = '') =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) =>
      e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : ENTIDADES[e.toLowerCase()] ?? m)
    .replace(/\s+/g, ' ')
    .trim();
const tag = (bloco, nome) => bloco.match(new RegExp(`<${nome}\\b[^>]*>([\\s\\S]*?)</${nome}>`, 'i'))?.[1];

/** Lê RSS (<item>) ou Atom (<entry>). Só fica link http(s): um link "javascript:" viraria XSS na tela. */
export function lerFeed(xml, fonte = '') {
  const blocos = xml.match(/<(item|entry)\b[\s\S]*?<\/\1>/gi) ?? [];
  return blocos
    .map((b) => {
      const link = texto(tag(b, 'link') ?? b.match(/<link\b[^>]*href="([^"]+)"/i)?.[1] ?? '');
      const data = Date.parse(texto(tag(b, 'pubDate') ?? tag(b, 'updated') ?? tag(b, 'published') ?? ''));
      let titulo = texto(tag(b, 'title'));
      // O Google Notícias põe " - Fonte" no fim do título e o nome em <source>.
      const origem = texto(tag(b, 'source')) || fonte;
      if (origem && titulo.endsWith(` - ${origem}`)) titulo = titulo.slice(0, -(origem.length + 3));
      return { titulo, link, data: Number.isFinite(data) ? new Date(data).toISOString() : null, fonte: origem };
    })
    .filter((n) => n.titulo && /^https?:\/\//i.test(n.link));
}

/** Junta as notícias de uma seção: sem bloqueadas, sem repetidas, mais novas primeiro. */
export function montarSecao(listas, { filtro, limite = 8 } = {}) {
  const vistos = new Set();
  return listas
    .flat()
    .filter((n) => !BLOQUEIO.test(n.titulo) && (!filtro || filtro.test(n.titulo)))
    .filter((n) => {
      const chave = n.titulo.toLowerCase().slice(0, 60);
      return !vistos.has(chave) && vistos.add(chave);
    })
    .sort((a, b) => (b.data ?? '').localeCompare(a.data ?? ''))
    .slice(0, limite);
}
