import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gerarOrcamentoPdf } from '../../../utils/orcamento-pdf.ts';

// O jsPDF grava o texto sem compressão: dá para procurar no conteúdo do arquivo.
const conteudo = (doc) => doc.output();
const base = {
  empresa: {},
  cliente: { nome: 'Cliente Teste' },
  numeroOrdem: 'OS-1',
  data: '2026-12-01',
  itens: [{ quantidade: 2, descricao: 'Logotipo', precoUnitario: 987.65, totalItem: 1975.3 }],
  custosVariaveis: [{ quantidade: 1, unidade: 'un', descricao: 'Impressão', valor: 123.45 }],
};

test('PDF mostra o total e os itens, mas não o custo de cada item', () => {
  const s = conteudo(gerarOrcamentoPdf(base, 4321));
  assert.ok(s.includes('4.321,00'));
  assert.ok(s.includes('Logotipo'));
  assert.ok(!s.includes('987,65') && !s.includes('1.975,30') && !s.includes('123,45'), 'custo interno vazou para o cliente');
});

test('dado que falta não vira texto de exemplo no documento', () => {
  const s = conteudo(gerarOrcamentoPdf(base, 100));
  for (const t of ['Nome da Empresa', '00.000.000/0000-00', '(00) 0000-0000', 'Rua, N']) assert.ok(!s.includes(t), t);
});

test('lista longa quebra em páginas numeradas', () => {
  const itens = Array.from({ length: 60 }, (_, i) => ({ quantidade: 1, descricao: `Item ${i + 1}` }));
  const doc = gerarOrcamentoPdf({ ...base, itens }, 100);
  const paginas = doc.getNumberOfPages();
  assert.ok(paginas > 1);
  assert.ok(conteudo(doc).includes(`1 de ${paginas}`));
});
