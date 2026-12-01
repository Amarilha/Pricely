import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fluxoMensal, contasEmAberto, dre, margemPorCliente, inadimplencia, saldoAtual } from '../services/caixa.js';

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

test('DRE do mês em andamento: uma conta lançada não apaga as que faltam lançar', () => {
  const r = dre({ hoje, orcamentos: [], mes: '2026-11', custosMensais: 10065, lancamentos: [saida({ valor: 50, vencimento: '2026-11-05', categoria: 'outro' })] });
  perto(r.despesas, 10065);
  assert.equal(r.despesasEstimadas, true);
  const fechado = dre({ hoje, orcamentos: [], mes: '2026-10', custosMensais: 10065, lancamentos: [saida({ valor: 9000, vencimento: '2026-10-05' })] });
  perto(fechado.despesas, 9000); // mês fechado: vale o lançado
});

test('DRE do MEI: o DAS lançado como imposto entra no resultado', () => {
  const orcamentos = [{ total: 3000, status: 'pago', data_status: '2026-11-03', resumo: resumo({}) }];
  const das = [saida({ valor: 76.9, vencimento: '2026-11-20', categoria: 'imposto' })];
  perto(dre({ hoje, orcamentos, mes: '2026-11', lancamentos: das, regime: 'MEI' }).impostos, 76.9);
  perto(dre({ hoje, orcamentos, mes: '2026-11', lancamentos: das }).impostos, 0); // ME: o DAS é das vendas do mês anterior
});

test('saldo de hoje = informado no perfil + entradas − saídas depois da data; o gráfico termina nele', () => {
  const orcamentos = [
    { total: 1000, status: 'pago', data_pagamento: '2026-11-15' },
    { total: 700, status: 'pago', data_pagamento: '2026-11-01' }, // antes do perfil: já estava no saldo informado
  ];
  const lancamentos = [saida({ valor: 300, vencimento: '2026-11-12', data_pagamento: '2026-11-12' })];
  const saldo = saldoAtual({ caixaInformado: 5000, desde: '2026-11-10 14:00:00', lancamentos, orcamentos });
  perto(saldo, 5700);
  const serie = fluxoMensal({ hoje, meses: 2, lancamentos, orcamentos, saldoHoje: saldo });
  perto(serie[1].saldo, 5700);
  perto(serie[0].saldo, 5700 - serie[1].resultado);
});

test('previsão de 30 dias soma o saldo de hoje e os custos ainda não lançados', () => {
  const c = contasEmAberto({ hoje, lancamentos: [], orcamentos: [{ total: 2000, status: 'aprovado', data_prevista_pagamento: '2026-12-01' }], saldoHoje: 4000, custosMensais: 3000 });
  perto(c.previsao.sai, 3000);
  perto(c.previsao.saldoFinal, 3000);
  perto(c.previsao.entraAtrasado, 0);
});

test('previsão separa o que entra mas já está atrasado', () => {
  const c = contasEmAberto({ hoje, lancamentos: [{ tipo: 'entrada', valor: 300, vencimento: '2026-11-01' }], orcamentos: [
    { total: 2000, status: 'aprovado', data_prevista_pagamento: '2026-11-10' },
    { total: 500, status: 'aprovado', data_prevista_pagamento: '2026-12-01' },
  ] });
  perto(c.previsao.entra, 2800);
  perto(c.previsao.entraAtrasado, 2300);
});

test('inadimplência separa atraso recente de calote (mais de 90 dias)', () => {
  const r = inadimplencia([
    { total: 1000, status: 'aprovado', data_prevista_pagamento: '2026-11-10' },
    { total: 400, status: 'aprovado', data_prevista_pagamento: '2026-07-01' },
  ], { hoje });
  perto(r.valorEmAtraso, 1400);
  perto(r.valorCalote, 400);
});

test('DRE devolve a reserva que a calculadora somou às taxas (igual à Home)', () => {
  const orcamentos = [{ total: 1000, status: 'pago', data_status: '2026-10-05', resumo: { impostos: 60, taxas: 70, custoVariavel: 0 } }];
  const sem = dre({ lancamentos: [], orcamentos, mes: '2026-10', hoje });
  const com = dre({ lancamentos: [], orcamentos, mes: '2026-10', hoje, reservaPct: 5 });
  perto(sem.margemContribuicao, 870);
  perto(com.margemContribuicao, 920);
});

test('DRE do MEI no mês em andamento não conta o DAS duas vezes', () => {
  // custos do cadastro 1000 já incluem o DAS de 80, que também foi lançado como imposto
  const lancamentos = [{ tipo: 'saida', categoria: 'imposto', valor: 80, vencimento: '2026-11-20' }];
  const r = dre({ lancamentos, orcamentos: [], mes: '2026-11', hoje, custosMensais: 1000, regime: 'MEI' });
  perto(r.impostos, 80);
  perto(r.despesas, 920);
  perto(r.lucro, -1000);
});
