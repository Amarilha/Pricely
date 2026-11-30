import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fluxoMensal, contasEmAberto, dre, margemPorCliente, inadimplencia } from '../services/caixa.js';

const perto = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} != ${b}`);
const hoje = new Date(2026, 10, 20, 12); // 20/11/2026
const resumo = (r) => ({ impostos: 0, taxas: 0, custoVariavel: 0, lucro: 0, horas: 0, ...r });
const saida = (l) => ({ tipo: 'saida', categoria: 'fixo', data_pagamento: null, ...l });

test('fluxo: venda entra no mês do pagamento, saída paga sai, saldo acumula', () => {
  const serie = fluxoMensal({
    hoje,
    meses: 2,
    orcamentos: [
      { total: 1000, status: 'pago', data_status: '2026-10-05', data_pagamento: '2026-11-02 10:00:00' },
      { total: 500, status: 'aprovado', data_status: '2026-10-05' }, // não pago: fora do caixa
    ],
    lancamentos: [
      saida({ valor: 300, vencimento: '2026-10-10', data_pagamento: '2026-10-10' }),
      saida({ valor: 200, vencimento: '2026-11-10' }), // pendente: fora do caixa
    ],
  });
  assert.deepEqual(serie.map((m) => m.mes), ['2026-10', '2026-11']);
  perto(serie[0].saidas, 300);
  perto(serie[1].entradas, 1000);
  perto(serie[1].saldo, 700);
});

test('contas em aberto: atrasadas e previsão de 30 dias', () => {
  const c = contasEmAberto({
    hoje,
    orcamentos: [
      { total: 2000, status: 'aprovado', data_prevista_pagamento: '2026-12-01' },
      { total: 9000, status: 'aprovado', data_prevista_pagamento: '2027-03-01' }, // fora dos 30 dias
    ],
    lancamentos: [
      saida({ valor: 100, vencimento: '2026-11-15' }),
      saida({ valor: 400, vencimento: '2026-12-10' }),
      saida({ valor: 50, vencimento: '2026-11-01', data_pagamento: '2026-11-01' }),
    ],
  });
  perto(c.totalAPagar, 500);
  assert.equal(c.pagarAtrasadas.length, 1);
  perto(c.totalAReceber, 11000);
  perto(c.previsao.resultado, 2000 - 500);
});

test('DRE: despesas lançadas no lugar da estimativa; material e imposto lançados não contam duas vezes', () => {
  const orcamentos = [
    { total: 10000, status: 'aprovado', data_status: '2026-11-03', resumo: resumo({ impostos: 600, taxas: 400, custoVariavel: 1000 }) },
    { total: 5000, status: 'recusado', data: '2026-11-03', resumo: resumo({}) },
  ];
  const estimado = dre({ orcamentos, lancamentos: [], mes: '2026-11', custosMensais: 3000 });
  perto(estimado.margemContribuicao, 8000);
  assert.equal(estimado.despesasEstimadas, true);
  perto(estimado.lucro, 5000);

  const real = dre({
    orcamentos,
    mes: '2026-11',
    custosMensais: 3000,
    lancamentos: [
      saida({ valor: 2500, vencimento: '2026-11-10' }),
      saida({ valor: 1000, vencimento: '2026-11-10', categoria: 'pessoal' }),
      saida({ valor: 900, vencimento: '2026-11-10', categoria: 'variavel' }),
      saida({ valor: 600, vencimento: '2026-11-20', categoria: 'imposto' }),
    ],
  });
  perto(real.despesas, 3500);
  perto(real.lucro, 4500);
  perto(real.margemLiquida, 0.45);
});

test('margem por cliente: ordena pelo lucro e calcula lucro por hora', () => {
  const r = margemPorCliente([
    { cliente: 'A', total: 1000, status: 'pago', resumo: resumo({ lucro: 100, horas: 10 }) },
    { cliente: 'A', total: 1000, status: 'aprovado', resumo: resumo({ lucro: 100, horas: 10 }) },
    { cliente: 'B', total: 1000, status: 'aprovado', resumo: resumo({ lucro: 400, horas: 5 }) },
    { cliente: 'C', total: 9000, status: 'recusado', resumo: resumo({ lucro: 900 }) },
  ]);
  assert.deepEqual(r.map((c) => c.cliente), ['B', 'A']);
  perto(r[1].margem, 0.1);
  perto(r[0].lucroPorHora, 80);
});

test('inadimplência: valor em atraso e atraso médio dos que pagaram', () => {
  const r = inadimplencia(
    [
      { total: 1000, status: 'aprovado', data_prevista_pagamento: '2026-11-01' }, // atrasado
      { total: 3000, status: 'aprovado', data_prevista_pagamento: '2026-12-01' },
      { total: 1000, status: 'pago', data_prevista_pagamento: '2026-10-01', data_pagamento: '2026-10-11 09:00:00' },
      { total: 5000, status: 'pago', data_prevista_pagamento: '2026-10-01', data_pagamento: '2026-09-30' },
    ],
    { hoje },
  );
  perto(r.valorEmAtraso, 1000);
  perto(r.taxa, 0.1);
  perto(r.pagosComAtraso, 0.5);
  perto(r.atrasoMedioDias, 10);
});
