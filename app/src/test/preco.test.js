import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calcularPreco, MARGEM_MAXIMA } from '../services/preco.js';
import { aliquotaSimples } from '../services/simples.js';

const perto = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) < tol, `${a} != ${b}`);

test('margem 0 cobra pelo menos o custo', () => {
  const r = calcularPreco({ custo: 1000, margem: 0 });
  assert.equal(r.total, 1000);
  assert.equal(r.lucro, 0);
});

test('margem de 30% sobre o preço de venda', () => {
  const r = calcularPreco({ custo: 1000, margem: 30 });
  perto(r.total, 1428.57);
  perto(r.margemReal, 30);
});

test('imposto sobre o valor cobrado: a margem prometida é a margem real (bug A1)', () => {
  const r = calcularPreco({ custo: 1000, margem: 30, impostoPct: 8 });
  perto(r.total, 1612.90); // 1000 / (1 - 0,30 - 0,08)
  perto(r.impostos, r.total * 0.08);
  perto(r.margemReal, 30);
});

test('Anexo V 15,5%: preço certo do consultor', () => {
  const r = calcularPreco({ custo: 1000, margem: 30, impostoPct: 15.5 });
  perto(r.total, 1834.86);
  perto(r.margemReal, 30);
});

test('taxas sobre a venda (cartão/comissão) também entram no divisor', () => {
  const r = calcularPreco({ custo: 1000, margem: 20, impostoPct: 6, taxasPct: 4 });
  perto(r.total, 1000 / 0.7);
  perto(r.margemReal, 20);
});

test('desconto sai do lucro e acusa prejuízo abaixo do preço mínimo (bug A2)', () => {
  const sem = calcularPreco({ custo: 1000, margem: 30, impostoPct: 8 });
  const r = calcularPreco({ custo: 1000, margem: 30, impostoPct: 8, desconto: 600 });
  perto(r.precoMinimo, 1000 / 0.92);
  perto(r.total, sem.total - 600);
  assert.ok(r.prejuizo);
  assert.ok(r.lucro < 0);
  perto(r.impostos, r.total * 0.08); // imposto sobre o valor realmente cobrado
});

test('acréscimo também recebe imposto e margem', () => {
  const r = calcularPreco({ custo: 900, margem: 30, impostoPct: 8, acrescimos: 100 });
  perto(r.total, 1612.90);
});

test('MEI: sem imposto por venda (o DAS é custo fixo mensal, bug A4)', () => {
  const r = calcularPreco({ custo: 1000, margem: 0, impostoPct: 0 });
  assert.equal(r.total, 1000);
  assert.equal(r.impostos, 0);
});

test('margem + imposto acima do limite não divide por zero nem fica negativo', () => {
  for (const margem of [100, 150]) {
    const r = calcularPreco({ custo: 1000, margem, impostoPct: 10 });
    assert.ok(Number.isFinite(r.total) && r.total > 0);
    perto(r.total, 1000 / (1 - MARGEM_MAXIMA / 100));
  }
});

test('Simples: alíquota efetiva pela faixa (bug A3)', () => {
  perto(aliquotaSimples({ anexo: 'III', rbt12: 100000 }).aliquota, 6);
  // faixa 2 do Anexo III: (300.000 × 11,2% − 9.360) / 300.000 = 8,08%
  perto(aliquotaSimples({ anexo: 'III', rbt12: 300000 }).aliquota, 8.08);
  // faixa 3 do Anexo V: (500.000 × 19,5% − 9.900) / 500.000 = 17,52%
  perto(aliquotaSimples({ anexo: 'V', rbt12: 500000 }).aliquota, 17.52);
  // empresa nova (sem faturamento): 1ª faixa
  perto(aliquotaSimples({ anexo: 'V', rbt12: 0 }).aliquota, 15.5);
});

test('Simples: atividade com Fator R vai para o III com folha ≥ 28% e para o V abaixo disso', () => {
  const comFolha = aliquotaSimples({ anexo: 'R', rbt12: 300000, folha12: 90000 });
  assert.equal(comFolha.anexoAplicado, 'III');
  perto(comFolha.aliquota, 8.08);
  assert.equal(aliquotaSimples({ anexo: 'R', rbt12: 300000, folha12: 60000 }).anexoAplicado, 'V');
  // sem folha informada: Anexo V (o mais seguro)
  assert.equal(aliquotaSimples({ anexo: 'R', rbt12: 300000 }).anexoAplicado, 'V');
  // anexo escolhido explicitamente não muda
  assert.equal(aliquotaSimples({ anexo: 'V', rbt12: 300000, folha12: 90000 }).anexoAplicado, 'V');
});
