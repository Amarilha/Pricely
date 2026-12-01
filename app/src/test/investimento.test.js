import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dividirCaixa } from '../services/investimento.js';

const perto = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} != ${b}`);
const pote = (r, k) => r.potes.find((p) => p.chave === k);
const soma = (r) => r.potes.reduce((s, p) => s + p.valor, 0);

test('ME com 3 a 6 meses de reserva: imposto e material saem antes, receita real dividida 40/40/10/10', () => {
  const r = dividirCaixa({ valor: 10000, pctImpostos: 0.1, pctMaterial: 0.1, regime: 'ME', saldo: 40000, custoMensal: 10000 });
  perto(r.receitaReal, 8000);
  perto(pote(r, 'dono').valor, 3200);
  perto(pote(r, 'reserva').valor, 800);
  perto(pote(r, 'lucro').valor, 800);
  perto(soma(r), 8000);
});

test('menos de 1 mês de reserva: o lucro inteiro vai para a reserva', () => {
  const r = dividirCaixa({ valor: 1000, regime: 'MEI', saldo: 500, custoMensal: 3000 });
  assert.equal(pote(r, 'lucro'), undefined);
  perto(pote(r, 'reserva').valor, 200);
  assert.equal(r.passos[0].feito, false);
});

test('6 meses de reserva ou mais: reserva cai a 5% e o resto vira lucro', () => {
  const r = dividirCaixa({ valor: 1000, regime: 'ME', saldo: 60000, custoMensal: 10000 });
  perto(pote(r, 'reserva').valor, 50);
  perto(pote(r, 'lucro').valor, 150);
});

test('dívida cara com 1 mês de reserva: lucro e parte da reserva vão para a dívida, sem passar do que se deve', () => {
  const r = dividirCaixa({ valor: 10000, regime: 'ME', saldo: 20000, custoMensal: 10000, dividas: 100000, jurosDividaMes: 12 });
  perto(pote(r, 'dividas').valor, 1500); // lucro 5% + (reserva 15% − 5% que fica) = 15%
  perto(pote(r, 'reserva').valor, 500);
  assert.equal(pote(r, 'lucro'), undefined);
  const pouca = dividirCaixa({ valor: 10000, regime: 'ME', saldo: 20000, custoMensal: 10000, dividas: 300, jurosDividaMes: 12 });
  perto(pote(pouca, 'dividas').valor, 300);
  perto(soma(pouca), 10000);
});

test('dívida barata (até 2% ao mês) não muda a divisão', () => {
  const r = dividirCaixa({ valor: 1000, regime: 'ME', saldo: 40000, custoMensal: 10000, dividas: 50000, jurosDividaMes: 1.5 });
  assert.equal(pote(r, 'dividas'), undefined);
});

test('margem baixa avisa que o problema é preço; valor inválido não quebra', () => {
  assert.ok(dividirCaixa({ valor: 1000, mc: 0.2 }).avisos[0].includes('preço'));
  assert.equal(dividirCaixa({ valor: 'abc' }).entrou, 0);
});

test('com o pró-labore do perfil, dono × operação seguem o custo real (empresa com funcionário)', () => {
  // custo do mês 30 mil, pró-labore 12 mil: dos 80% de dono + operação, 40% do custo é do dono
  const r = dividirCaixa({ valor: 10000, regime: 'ME', saldo: 120000, custoMensal: 30000, proLabore: 12000, entrouNoMes: 40000 });
  perto(pote(r, 'dono').pct, 32);
  perto(pote(r, 'operacao').pct, 48);
  perto(soma(r), 10000);
  assert.equal(r.avisos.length, 0);
});

test('mês que não paga os custos ganha aviso', () => {
  const r = dividirCaixa({ valor: 25000, pctImpostos: 0.1, regime: 'ME', saldo: 38000, custoMensal: 28830, proLabore: 12000, entrouNoMes: 25000 });
  assert.ok(r.avisos.some((t) => t.includes('não paga os custos')));
});
