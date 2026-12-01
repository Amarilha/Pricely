import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calcularFatorR } from '../services/calculadoras.js';

const perto = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} != ${b}`);

test('Fator R abaixo de 28%: Anexo V, quanto falta de folha e a economia', () => {
  const r = calcularFatorR({ rbt12: 300000, folha12: 60000 }); // 20%
  perto(r.fatorR, 0.2);
  assert.equal(r.anexo, 'V');
  perto(r.aliquota, 16.5);
  perto(r.faltaFolhaMes, (84000 - 60000) / 12); // R$ 2.000/mês
  perto(r.economiaAno, 300000 * (16.5 - 8.08) / 100);
  perto(r.economiaLiquidaAno, r.economiaAno - 2000 * 12 * 0.11);
});

test('Fator R de 28% ou mais: Anexo III e nada a ganhar', () => {
  const r = calcularFatorR({ rbt12: 420000, folha12: 228000 });
  assert.equal(r.anexo, 'III');
  perto(r.aliquota, 9.3);
  perto(r.economiaAno, 0);
  perto(r.faltaFolhaMes, 0);
});

test('sem faturamento ou com texto inválido não quebra', () => {
  const r = calcularFatorR({ rbt12: 'abc', folha12: -5 });
  assert.equal(r.fatorR, null);
  assert.equal(r.anexo, 'V');
  perto(r.impostoAno, 0);
});
