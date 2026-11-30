import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

// O banco é criado em <cwd>/data: roda numa pasta temporária para não tocar no banco de verdade.
process.chdir(mkdtempSync(path.join(tmpdir(), 'pricely-db-')));
const { default: pool } = await import('../config/db.js');

test('insert/select/update/delete no formato do mysql2', async () => {
  await pool.query('INSERT INTO MaoDeObra (id_Mobra, id_user, nome, valor_hora) VALUES (?, ?, ?, ?)', ['m1', 'u1', 'Pintor', 50]);

  const [rows] = await pool.query('SELECT * FROM MaoDeObra WHERE id_user = ?', ['u1']);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].valor_hora, 50);

  const [outro] = await pool.execute('DELETE FROM MaoDeObra WHERE id_Mobra = ? AND id_user = ?', ['m1', 'u2']);
  assert.equal(outro.affectedRows, 0); // outro usuário não apaga

  const [dono] = await pool.execute('DELETE FROM MaoDeObra WHERE id_Mobra = ? AND id_user = ?', ['m1', 'u1']);
  assert.equal(dono.affectedRows, 1);
});

test('undefined vira NULL', async () => {
  await pool.query(
    'INSERT INTO Client (id_client, id_user, nome, email, cpf) VALUES (?, ?, ?, ?, ?)',
    ['c1', 'u1', 'Ana', 'ana@x.com', undefined]
  );
  const [[cliente]] = await pool.query('SELECT cpf FROM Client WHERE id_client = ?', ['c1']);
  assert.equal(cliente.cpf, null);
});
