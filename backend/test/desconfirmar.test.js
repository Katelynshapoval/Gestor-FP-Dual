// Phase F (migration 032): staff take a confirmation back. One transaction:
// sp_desconfirmar_reserva, then a RESERVA DESCONFIRMAR event with the reason;
// the student and the company are emailed only after the commit.
const test = require('node:test');
const assert = require('node:assert/strict');
const { stub, load, fakePool, mockReq, mockRes } = require('./helpers/harness');

let handler = () => [];
const pool = fakePool((sql, params) => handler(sql, params));
stub('src/db/pool', pool);
const avisos = [];
stub('src/services/notificaciones', new Proxy({}, { get: (_t, n) => (...a) => { avisos.push([n, ...a]); } }));
const svc = load('src/services/reservasService');

const ADMIN = { id: 1, rol: 'ADMINISTRADOR' };
async function llamar(body, id = '7') {
  pool.calls.length = 0;
  avisos.length = 0;
  const res = mockRes();
  await svc.desconfirmar(mockReq({ params: { id }, body, user: ADMIN }), res);
  return res;
}
const sqls = () => pool.calls.map((c) => c.sql);

test('a reason is required; nothing runs without one', async () => {
  handler = () => [];
  for (const body of [{}, { motivo: '   ' }]) {
    const res = await llamar(body);
    assert.equal(res.statusCode, 400);
  }
  assert.equal((await llamar({ motivo: 'x'.repeat(501) })).statusCode, 400);
  assert.equal((await llamar({ motivo: 'x' }, 'abc')).statusCode, 400);
  assert.ok(!sqls().some((s) => s.startsWith('CALL')));
  assert.deepEqual(avisos, []);
});

test('procedure, then the event with the reason, then COMMIT; both are emailed after', async () => {
  handler = () => [];
  const res = await llamar({ motivo: '  El anexo no era el definitivo. ' });
  assert.equal(res.statusCode, 200, JSON.stringify(res.body));
  assert.equal(res.body.estado_reserva, 'PENDIENTE');
  const call = sqls().findIndex((s) => s.startsWith('CALL sp_desconfirmar_reserva'));
  const ev = pool.calls.findIndex((c) => c.sql.startsWith('INSERT INTO dual_eventos'));
  const commit = sqls().indexOf('COMMIT');
  assert.ok(call >= 0 && call < ev && ev < commit, sqls().join('\n'));
  assert.deepEqual(pool.calls[call].params, [7]);
  const evento = pool.calls[ev].params;
  assert.deepEqual([evento[0], evento[1], evento[2]], ['RESERVA', 7, 'DESCONFIRMAR']);
  assert.ok(evento.includes('El anexo no era el definitivo.'));
  assert.deepEqual(avisos, [['reservaDesconfirmada', 7, 'El anexo no era el definitivo.']]);
});

test('refused by the database (not confirmed any more): rolled back, nobody emailed', async () => {
  handler = (sql) => {
    if (sql.startsWith('CALL sp_desconfirmar_reserva')) {
      throw Object.assign(new Error('Solo se puede deshacer la confirmación de una reserva CONFIRMADA.'), { sqlState: '45000' });
    }
    return [];
  };
  const res = await llamar({ motivo: 'x' });
  assert.equal(res.statusCode, 409);
  assert.equal(res.body.code, 'RESERVA_CAMBIADA');
  assert.match(res.body.error, /acaba de cambiar de estado/);
  assert.ok(sqls().includes('ROLLBACK'));
  assert.ok(!sqls().includes('COMMIT'));
  assert.deepEqual(avisos, []);
});
