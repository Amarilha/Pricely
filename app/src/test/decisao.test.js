import { test } from 'node:test';
import assert from 'node:assert/strict';
import { simularPreco, simularContratacao, simularCustoFixo, concentracao, semaforo, sazonalidade, diagnostico } from '../services/decisao.js';

const perto = (a, b) => assert.ok(Math.abs(a - b) < 0.001, `${a} != ${b}`);
const hoje = new Date(2026, 10, 20, 12);

test('aumentar o preço: +10% com MC de 35% aguenta perder 22% das vendas', () => {
  perto(simularPreco({ mc: 0.35, aumentoPct: 10 }).quedaMaxima, 0.1 / 0.45);
  // desconto de 10%: vender 40% a mais só para empatar (0,35 ÷ 0,25 = 1,4)
  perto(simularPreco({ mc: 0.35, aumentoPct: -10 }).quedaMaxima, -0.4);
  assert.equal(simularPreco({ mc: null, aumentoPct: 10 }), null);
});

test('contratar: custo com encargos, venda extra, horas e Fator R cruzando 28%', () => {
  const r = simularContratacao({ salario: 2000, mc: 0.4, contribuicaoHora: 50, folha12: 48000, rbt12: 300000 });
  perto(r.custoMensal, 2580);
  perto(r.vendaExtra, 6450);
  perto(r.horasExtra, 51.6);
  perto(r.fatorRDepois, 72000 / 300000);
  assert.equal(r.passaParaAnexoIII, false);
  assert.equal(simularContratacao({ salario: 2000, mc: 0.4, folha12: 72000, rbt12: 300000 }).passaParaAnexoIII, true);
});

test('novo custo fixo: custo da hora e equilíbrio sobem', () => {
  const r = simularCustoFixo({ valor: 1000, custoMensal: 9000, horasFaturaveisMes: 100, mc: 0.5 });
  perto(r.custoHoraAntes, 90);
  perto(r.custoHoraDepois, 100);
  perto(r.equilibrioDepois - r.equilibrioAntes, 2000);
});

test('concentração: maior cliente nos últimos 12 meses, só vendas', () => {
  const r = concentracao([
    { cliente: 'A', total: 600, status: 'pago', data_status: '2026-10-01' },
    { cliente: 'B', total: 400, status: 'aprovado', data_status: '2026-11-01' },
    { cliente: 'C', total: 9000, status: 'recusado', data: '2026-11-01' },
    { cliente: 'D', total: 9000, status: 'pago', data_status: '2025-10-01' }, // mais de 12 meses
  ], { hoje });
  assert.equal(r.cliente, 'A');
  perto(r.fracao, 0.6);
});

test('semáforo: cores pelas faixas, ocupação alta e baixa, sem dado fica de fora', () => {
  const s = Object.fromEntries(semaforo({ margemLiquida: 0.2, mesesReserva: 0.5, ocupacao: 0.97, conversao: 0.2, concentracao: null, inadimplencia: 0.03 }).map((i) => [i.chave, i]));
  assert.equal(s.margemLiquida.cor, 'verde');
  assert.equal(s.mesesReserva.cor, 'vermelho');
  assert.equal(s.ocupacao.cor, 'vermelho');
  assert.match(s.ocupacao.acao, /suba o preço/);
  assert.equal(s.conversao.cor, 'amarelo');
  assert.equal(s.inadimplencia.cor, 'verde');
  assert.equal(s.concentracao, undefined);
});

test('sazonalidade: reserva = soma do que faltou nos meses abaixo do equilíbrio', () => {
  const venda = (mes, total) => ({ total, status: 'pago', data_status: `${mes}-05` });
  const r = sazonalidade([venda('2026-08', 500), venda('2026-09', 1500), venda('2026-11', 1200)], { hoje, pontoEquilibrio: 1000 });
  assert.deepEqual(r.serie.map((m) => m.mes), ['2026-08', '2026-09', '2026-10', '2026-11']);
  assert.deepEqual(r.fracos, ['2026-08', '2026-10']);
  perto(r.reservaSazonal, 500 + 1000);
  perto(r.media, 2000 / 3); // novembro (mês corrente) fica fora da média
  assert.equal(r.poucoHistorico, true);
});

test('sazonalidade: o mês corrente, ainda no começo, não conta como mês fraco', () => {
  const venda = (mes, total) => ({ total, status: 'pago', data_status: `${mes}-05` });
  const r = sazonalidade([venda('2026-10', 1500)], { hoje, pontoEquilibrio: 1000 });
  assert.deepEqual(r.serie.map((m) => m.mes), ['2026-10', '2026-11']);
  assert.deepEqual(r.fracos, []);
  perto(r.media, 1500);
});

test('diagnóstico: alertas vermelhos e a ação do primeiro', () => {
  const indicadores = semaforo({ margemLiquida: 0.02, conversao: 0.5 });
  const d = diagnostico({ dreMes: { receita: 5000, lucro: 100, margemLiquida: 0.02 }, pontoEquilibrio: 10000, indicadores });
  perto(d.pctEquilibrio, 0.5);
  assert.deepEqual(d.alertas, ['Margem líquida']);
  assert.match(d.acao, /Reveja o preço/);
});

test('aumento de preço: imposto e taxas comem parte do aumento (MC 40%, tributos 10%, +10% → 18,4%)', () => {
  perto(simularPreco({ mc: 0.4, aumentoPct: 10, tributosPct: 10 }).quedaMaxima, 0.09 / 0.49);
});

test('diagnóstico sem todos os indicadores não diz "tudo no verde"', () => {
  const d = diagnostico({ dreMes: { receita: 5000, lucro: 1000, margemLiquida: 0.2 }, pontoEquilibrio: 4000, indicadores: semaforo({ margemLiquida: 0.2 }) });
  assert.equal(d.semDados, 5);
  assert.ok(!d.acao.startsWith('Tudo no verde'));
});
