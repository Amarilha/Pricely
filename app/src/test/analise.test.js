import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analisarNegocio, serieMensal } from '../services/analise.js';

const perto = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} != ${b}`);
const resumo = (r) => ({ custoFixo: 0, impostos: 0, taxas: 0, lucro: 1, precoMinimo: 0, horas: 10, maoDeObraHora: 0, horasMes: 0, ...r });
const hoje = new Date(2026, 10, 20, 12); // 20/11/2026, horário local

test('ponto de equilíbrio = custos do mês ÷ margem de contribuição', () => {
  const r = analisarNegocio({
    custosFixosMensais: 3000,
    hoje,
    orcamentos: [
      // receita 2000; variáveis 600 + imposto 160 + taxas 40 = 800 → contribuição 1200 (MC 60%)
      { total: 2000, created_at: '2026-11-10 10:00:00', resumo: resumo({ custoVariavel: 600, impostos: 160, taxas: 40, horas: 20 }) },
    ],
  });
  perto(r.mc, 0.6);
  assert.equal(r.mcEstimada, true, 'sem venda aprovada, MC é estimada');
  perto(r.pontoEquilibrio, 5000);
  perto(r.horasEquilibrio, 50);
  perto(r.orcadoMes, 2000);
  perto(r.vendidoMes, 0, 'orçado não é vendido');
});

test('a reserva do perfil (somada às taxas pela calculadora) não reduz a margem de contribuição', () => {
  // taxas 200 = 10% de taxas/calote + 10% de reserva; a reserva volta para a MC
  const orcamentos = [{ total: 1000, created_at: '2026-11-10 10:00:00', resumo: resumo({ custoVariavel: 300, taxas: 200 }) }];
  perto(analisarNegocio({ custosFixosMensais: 1000, hoje, orcamentos }).mc, 0.5);
  perto(analisarNegocio({ custosFixosMensais: 1000, hoje, orcamentos, reservaPct: 10 }).mc, 0.6);
  perto(analisarNegocio({ custosFixosMensais: 1000, hoje, orcamentos, reservaPct: 50 }).mc, 0.7); // nunca devolve mais que as taxas
});

test('salário da mão de obra entra no custo do mês (estimado pelos orçamentos ou vindo do perfil)', () => {
  const orcamentos = [
    { total: 1000, created_at: '2026-11-10 10:00:00', resumo: resumo({ custoVariavel: 600, maoDeObraHora: 40, horasMes: 125 }) },
  ];
  const r = analisarNegocio({ custosFixosMensais: 2000, hoje, orcamentos });
  perto(r.maoDeObraMensal, 5000);
  perto(r.pontoEquilibrio, 7000 / 0.4);
  const p = analisarNegocio({ custosFixosMensais: 2000, hoje, orcamentos, maoDeObraPerfil: 6000 });
  perto(p.pontoEquilibrio, 8000 / 0.4);
});

test('venda conta no mês da aprovação, e a MC passa a vir só das vendas', () => {
  const r = analisarNegocio({
    custosFixosMensais: 1000,
    hoje,
    orcamentos: [
      // orçado em outubro, aprovado em novembro: venda de novembro
      { total: 1000, data: '2026-10-28', status: 'aprovado', data_status: '2026-11-03', resumo: resumo({ custoVariavel: 500 }) },
      // recusado com MC diferente: não entra na MC
      { total: 1000, data: '2026-11-05', status: 'recusado', motivo_recusa: 'preco', resumo: resumo({ custoVariavel: 100 }) },
    ],
  });
  assert.equal(r.mcEstimada, false);
  perto(r.mc, 0.5);
  perto(r.vendidoMes, 1000);
  perto(r.faltaVenderMes, 2000 - 1000);
});

test('funil: conversão por quantidade e por valor, perda por preço', () => {
  const r = analisarNegocio({
    custosFixosMensais: 0,
    hoje,
    orcamentos: [
      { total: 1000, data: '2026-11-01', status: 'aprovado', resumo: null },
      { total: 3000, data: '2026-11-01', status: 'pago', resumo: null },
      { total: 4000, data: '2026-11-01', status: 'recusado', motivo_recusa: 'preco', resumo: null },
      { total: 2000, data: '2026-11-01', status: 'recusado', motivo_recusa: 'prazo', resumo: null },
      { total: 9000, data: '2026-11-01', status: 'enviado', resumo: null }, // sem resposta: fora da conversão
    ],
  });
  perto(r.funil.conversao, 0.5);
  perto(r.funil.conversaoValor, 4000 / 10000);
  perto(r.funil.perdaPorPreco, 0.5);
  assert.equal(r.funil.enviado, 1);
});

test('capacidade: horas vendidas no mês sobre as horas disponíveis do perfil', () => {
  const r = analisarNegocio({
    custosFixosMensais: 0,
    hoje,
    horasDisponiveisMes: 120,
    orcamentos: [
      { total: 1000, data: '2026-11-02', status: 'aprovado', data_status: '2026-11-04', resumo: resumo({ custoVariavel: 0, horas: 30 }) },
      { total: 1000, data: '2026-11-02', status: 'enviado', resumo: resumo({ custoVariavel: 0, horas: 50 }) },
      { total: 1000, data: '2026-10-02', status: 'pago', data_status: '2026-10-05', resumo: resumo({ custoVariavel: 0, horas: 40 }) },
    ],
  });
  perto(r.capacidade.horasVendidas, 30);
  perto(r.capacidade.ocupacao, 0.25);
  perto(r.capacidade.horasLivres, 90);
});

test('a receber e atrasados: aprovado sem pagamento, com data prevista vencida', () => {
  const r = analisarNegocio({
    custosFixosMensais: 0,
    hoje,
    orcamentos: [
      { total: 800, data: '2026-10-01', status: 'aprovado', data_prevista_pagamento: '2026-11-10', resumo: null },
      { total: 500, data: '2026-11-01', status: 'aprovado', data_prevista_pagamento: '2026-12-10', resumo: null },
      { total: 900, data: '2026-10-01', status: 'pago', data_prevista_pagamento: '2026-10-10', resumo: null },
    ],
  });
  perto(r.aReceber, 1300);
  assert.equal(r.atrasados.length, 1);
});

test('horas do equilíbrio ignoram orçamentos sem horas', () => {
  const r = analisarNegocio({
    custosFixosMensais: 1000,
    hoje,
    orcamentos: [
      { total: 1000, created_at: '2026-11-10 10:00:00', resumo: resumo({ custoVariavel: 500, horas: 10 }) },
      { total: 5000, created_at: '2026-11-11 10:00:00', resumo: resumo({ custoVariavel: 1000, horas: 0 }) },
    ],
  });
  perto(r.horasEquilibrio, 20);
});

test('sem orçamentos com resumo não inventa número; recusado com prejuízo não alerta', () => {
  const r = analisarNegocio({
    custosFixosMensais: 3000,
    hoje,
    orcamentos: [
      { total: 1000, created_at: '2026-01-01 00:00:00', resumo: null },
      { total: 500, data: '2026-11-01', status: 'recusado', resumo: resumo({ custoVariavel: 600, lucro: -100 }) },
    ],
  });
  assert.equal(r.semResumo, 1);
  assert.equal(r.comPrejuizo.length, 0);
});

test('série mensal: orçado pela data do orçamento, vendido pela data da aprovação', () => {
  const s = serieMensal([
    { total: 1000, data: '2026-10-28', status: 'aprovado', data_status: '2026-11-03' },
    { total: 500, data: '2026-11-05', status: 'enviado' },
  ], { hoje, meses: 2 });
  assert.deepEqual(s.map((m) => m.mes), ['2026-10', '2026-11']);
  perto(s[0].orcado, 1000);
  perto(s[0].vendido, 0);
  perto(s[1].orcado, 500);
  perto(s[1].vendido, 1000);
});

test('margem de contribuição negativa é sinalizada (cada venda dá prejuízo)', () => {
  const a = analisarNegocio({
    custosFixosMensais: 1000,
    orcamentos: [{ total: 100, status: 'aprovado', data_status: '2026-11-05', created_at: '2026-11-01', resumo: { custoVariavel: 150, impostos: 0, taxas: 0, lucro: -50, horas: 0 } }],
  });
  assert.equal(a.mcNegativa, true);
  assert.equal(a.pontoEquilibrio, null);
});

test('resumo com campo faltando não vira NaN', () => {
  const a = analisarNegocio({ custosFixosMensais: 1000, orcamentos: [{ total: 1000, status: 'pago', data_status: '2026-11-05', created_at: '2026-11-01', resumo: { lucro: 100 } }] });
  assert.ok(Number.isFinite(a.mc));
});
