import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calcularPerfil, validarPerfil, normalizarPerfil } from '../services/perfil.js';

const perto = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) < tol, `${a} != ${b}`);

// Mesmo cenário do teste manual: Estúdio Aurora Design.
const aurora = {
  regime: 'ME', tipoServico: 'design', rbt12: 300000, custoFixoMensal: 4050,
  proLabore: 1500, salarios: 3500, diasSemana: 5, horasDia: 8, precoHoraAtual: 90,
  pctFaturavel: 70, taxasPct: 3.5, comissaoPct: 0, inadimplenciaPct: 2, reservaPct: 5, margemPct: 20,
};

test('custo por hora inclui custos fixos, pró-labore e salário com encargos', () => {
  const r = calcularPerfil(aurora);
  const horas = (5 * 52 / 12) * 8 * 0.7; // 121,33 h
  perto(r.horasFaturaveisMes, horas);
  perto(r.custoMensal, 4050 + 1500 + 3500 * 1.29); // 10.065
  perto(r.custoHora, 10065 / horas);
});

test('equipe de 3 pessoas: o triplo de horas e um terço do custo por hora', () => {
  const um = calcularPerfil(aurora);
  const tres = calcularPerfil({ ...aurora, pessoas: 3 });
  perto(tres.horasFaturaveisMes, um.horasFaturaveisMes * 3);
  perto(tres.custoHora, um.custoHora / 3);
  perto(tres.custoMensal, um.custoMensal); // o custo do mês não muda
  assert.equal(normalizarPerfil({}).pessoas, 1); // perfis antigos continuam com 1
});

test('Fator R de design: folha de 60 mil em 300 mil (20%) cai no Anexo V', () => {
  const r = calcularPerfil(aurora);
  assert.equal(r.anexo, 'R');
  assert.equal(r.simples.anexoAplicado, 'V');
  perto(r.aliquota, 16.5);
  perto(r.fatorR.atual, 0.2);
  perto(r.fatorR.faltaPorMes, (84000 - 60000) / 12); // R$ 2.000/mês a mais de folha
  perto(r.fatorR.economiaAno, 300000 * (16.5 - 8.08) / 100); // ~R$ 25.260/ano
});

test('preço ideal e mínimo por hora com todas as deduções no divisor', () => {
  const r = calcularPerfil(aurora);
  const d = (16.5 + 3.5 + 0 + 2 + 5) / 100; // 27%
  perto(r.precoHoraMinimo, r.custoHora / (1 - d));
  perto(r.precoHoraIdeal, r.custoHora / (1 - d - 0.2));
  perto(r.pontoEquilibrio, r.custoMensal / (1 - d + 0.05)); // a reserva (5%) não é custo: fica fora do equilíbrio
  assert.ok(r.diferencaPreco < 0, 'R$ 90/h está abaixo do ideal');
});

test('custos fixos da empresa (lista) têm prioridade sobre o total digitado', () => {
  const r = calcularPerfil(aurora, { custosFixosLista: 5000 });
  assert.equal(r.custoFixo, 5000);
});

test('MEI: sem imposto por venda, com uso do limite', () => {
  const r = calcularPerfil({ ...aurora, regime: 'MEI', rbt12: 70000, salarios: 0 });
  assert.equal(r.aliquota, 0);
  assert.equal(r.fatorR, null);
  perto(r.limiteMei.usado, 70000 / 81000);
});

test('validações pegam os erros comuns', () => {
  const campos = (p) => validarPerfil(p).map((a) => a.campo);
  assert.ok(campos({ ...aurora, rbt12: 10000 }).includes('rbt12'), 'faturamento mensal no campo anual');
  assert.ok(campos({ ...aurora, regime: 'MEI', rbt12: 90000 }).includes('rbt12'), 'limite do MEI');
  assert.ok(campos({ ...aurora, pctFaturavel: 100 }).includes('pctFaturavel'));
  assert.ok(campos({ ...aurora, proLabore: 0 }).includes('proLabore'));
  assert.deepEqual(validarPerfil(aurora), []);
});

test('normalizar descarta campo desconhecido e segura valores absurdos', () => {
  const p = normalizarPerfil({ regime: 'XYZ', horasDia: 99, margemPct: 'abc', hack: 1 });
  assert.equal(p.regime, 'ME');
  assert.equal(p.horasDia, 24);
  assert.equal(p.margemPct, 20);
  assert.equal(p.hack, undefined);
});

test('Anexo IV (obra): INSS patronal de 20% sobre pró-labore e salários entra no custo', () => {
  const r = calcularPerfil({ ...aurora, tipoServico: 'obra', proLabore: 5000, salarios: 2000 });
  perto(r.custoMensal, 4050 + 5000 * 1.2 + 2000 * 1.49);
});

test('Fator R: economia líquida desconta o INSS de 11% do pró-labore extra', () => {
  const r = calcularPerfil(aurora);
  perto(r.fatorR.economiaLiquidaAno, r.fatorR.economiaAno - 2000 * 12 * 0.11);
});

test('avisos: fora do Simples, percentuais que somam 90% e dívida sem juros; perfil nulo não quebra', () => {
  const campos = (p) => validarPerfil({ ...aurora, ...p }).map((a) => a.texto);
  assert.ok(campos({ rbt12: 10e6 }).some((t) => t.includes('sai do Simples')));
  assert.ok(campos({ margemPct: 60, reservaPct: 30 }).some((t) => t.includes('90%')));
  assert.ok(campos({ dividas: 5000 }).some((t) => t.includes('juros das dívidas')));
  assert.doesNotThrow(() => calcularPerfil(null));
});
