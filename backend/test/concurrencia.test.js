// Concurrent users: two requests for the same thing at the same moment.
//
// The real serialisation happens in MySQL (row locks taken by the procedures
// and the services, migration 018); the database tests (test/db, DB_INTEGRATION=1)
// check it against a real server. Here a fake pool stands in for it with ONE
// row lock: a locking read (FOR UPDATE) or a reservation procedure waits until
// the transaction holding the lock commits or rolls back. That is enough to
// fire two requests with Promise.all and check that exactly one wins and the
// other gets a 409 with a message the user can act on, never a 500.
const test = require('node:test');
const assert = require('node:assert/strict');
const { stub, load, mockReq, mockRes } = require('./helpers/harness');

let handler = async () => [];
const calls = [];

function lockingPool() {
  let cola = Promise.resolve();
  const norm = (sql) => String(sql).replace(/\s+/g, ' ').trim();
  const tick = () => new Promise((resolve) => setImmediate(resolve));

  function nuevaConexion() {
    let soltar = null;
    const liberar = () => {
      if (soltar) {
        soltar();
        soltar = null;
      }
    };
    const conn = {
      async query(sql, params = []) {
        const text = norm(sql);
        calls.push({ sql: text, params, via: 'conn' });
        if (!soltar && (/FOR UPDATE/.test(text) || /^CALL sp_(reservar|cancelar|confirmar|reasignar)/.test(text))) {
          const anterior = cola;
          let r;
          cola = new Promise((resolve) => { r = resolve; });
          await anterior;
          soltar = r;
        }
        if (text === 'COMMIT' || text === 'ROLLBACK') liberar();
        await tick(); // let the other request run between statements
        const out = await handler(text, params);
        return [out === undefined ? [] : out, []];
      },
      beginTransaction: async () => { calls.push({ sql: 'BEGIN', via: 'conn' }); },
      commit: async () => { calls.push({ sql: 'COMMIT', via: 'conn' }); liberar(); },
      rollback: async () => { calls.push({ sql: 'ROLLBACK', via: 'conn' }); liberar(); },
      release: () => liberar(),
      destroy: () => liberar(),
    };
    return conn;
  }

  return {
    async query(sql, params = []) {
      const text = norm(sql);
      calls.push({ sql: text, params, via: 'pool' });
      await tick();
      const out = await handler(text, params);
      return [out === undefined ? [] : out, []];
    },
    getConnection: async () => nuevaConexion(),
  };
}

stub('src/db/pool', lockingPool());
const avisos = [];
stub('src/services/notificaciones', new Proxy({}, { get: (_t, n) => (...a) => { avisos.push([n, ...a]); } }));

const reservas = load('src/services/reservasService');
const { aplicarTransicion } = load('src/services/solicitudTransiciones');

function signal(message) {
  return Object.assign(new Error(message), { sqlState: '45000', sqlMessage: message });
}

// ── Reservations ────────────────────────────────────────────────────────────

const EMPRESA_A = { id: 31, rol: 'EMPRESA' };
const EMPRESA_B = { id: 32, rol: 'EMPRESA' };
const STAFF = { id: 1, rol: 'ADMINISTRADOR' };

// One offer per company; the procedure applies the same three rules as
// sp_reservar_alumno, against state that only changes under the lock.
function mundoReservas({ plazas = 1 } = {}) {
  const db = { plazas, reservas: [], siguiente: 100 };
  handler = async (sql, params) => {
    if (sql.includes('SELECT d.idempresa FROM dual_usuarios u')) return [{ idempresa: params[0] === EMPRESA_A.id ? 1 : 2 }];
    if (sql.startsWith('SELECT id_tipo_contrato, nombre FROM dual_tipos_contrato')) return [{ id_tipo_contrato: params[0], nombre: 'BECA' }];
    if (sql.startsWith('SELECT ee.id_solicitud_empresa_especialidad, c.activa')) {
      // Offer 5 belongs to company 1, offer 6 to company 2.
      return (params[0] === 5 && params[1] === 1) || (params[0] === 6 && params[1] === 2)
        ? [{ id_solicitud_empresa_especialidad: params[0], activa: 1, estado_empresa: 'VALIDADO' }]
        : [];
    }
    if (sql.includes('po.plazas_disponibles FROM dual_solicitudes_alumno sa')) {
      return [{
        id_solicitud_alumno: params[1], conv_alumno: 5, id_especialidad_solicitud: 2, estado_alumno: 'VALIDADO',
        esp_oferta: 2, conv_empresa: 5, estado_empresa: 'VALIDADO', activa: 1, plazas_disponibles: 1,
      }];
    }
    if (sql.startsWith('CALL sp_reservar_alumno')) {
      const [alumno, oferta] = params;
      const activas = db.reservas.filter((r) => r.estado !== 'CANCELADA');
      if (activas.some((r) => r.alumno === alumno && r.oferta === oferta)) throw signal('El alumno ya tiene una reserva activa con esta oferta.');
      if (activas.some((r) => r.alumno === alumno && r.estado === 'CONFIRMADA')) throw signal('El alumno ya tiene una reserva confirmada.');
      if (activas.filter((r) => r.oferta === oferta).length >= db.plazas) throw signal('No quedan plazas disponibles para esta especialidad.');
      const id = db.siguiente++;
      db.reservas.push({ id, alumno, oferta, estado: 'PENDIENTE' });
      return [[{ id_reserva: id }]];
    }
    if (sql.startsWith('CALL sp_cancelar_reserva_admin')) {
      const r = db.reservas.find((x) => x.id === params[0]);
      if (!r || r.estado === 'CANCELADA') throw signal('La reserva ya está cancelada.');
      r.estado = 'CANCELADA';
      return [];
    }
    if (sql.startsWith('INSERT INTO')) return { insertId: 1, affectedRows: 1 };
    return [];
  };
  return db;
}

async function reservar(user, alumno, oferta) {
  const res = mockRes();
  await reservas.reservar(mockReq({ user, body: { id_solicitud_alumno: alumno, id_solicitud_empresa_especialidad: oferta, id_tipo_contrato: 1 } }), res);
  return res;
}

const estados = (resList) => resList.map((r) => r.statusCode).sort();

test('the last free place, booked by two people of the same company at the same moment: one wins, the other gets SIN_PLAZAS', async () => {
  const db = mundoReservas({ plazas: 1 });
  avisos.length = 0;
  const [a, b] = await Promise.all([reservar(EMPRESA_A, 40, 5), reservar(EMPRESA_A, 41, 5)]);
  assert.deepEqual(estados([a, b]), [201, 409]);
  const perdedor = a.statusCode === 409 ? a : b;
  assert.equal(perdedor.body.code, 'SIN_PLAZAS');
  assert.match(perdedor.body.error, /Ya no quedan plazas libres/);
  assert.equal(db.reservas.length, 1, 'the place is taken once');
  assert.equal(avisos.length, 1, 'only the booking that committed is announced');
});

test('double click on «Reservar»: one reservation, the second request is told it already exists', async () => {
  const db = mundoReservas({ plazas: 3 });
  const [a, b] = await Promise.all([reservar(EMPRESA_A, 40, 5), reservar(EMPRESA_A, 40, 5)]);
  assert.deepEqual(estados([a, b]), [201, 409]);
  assert.equal((a.statusCode === 409 ? a : b).body.code, 'RESERVA_DUPLICADA');
  assert.equal(db.reservas.length, 1);
});

test('two companies reserve the same student at once: both pending (by design), each on its own offer', async () => {
  const db = mundoReservas({ plazas: 1 });
  const [a, b] = await Promise.all([reservar(EMPRESA_A, 40, 5), reservar(EMPRESA_B, 40, 6)]);
  assert.deepEqual(estados([a, b]), [201, 201]);
  assert.equal(db.reservas.length, 2);
});

test('a company reserves a student the centre has just confirmed elsewhere: 409 ALUMNO_YA_ASIGNADO, nothing written', async () => {
  const db = mundoReservas({ plazas: 2 });
  db.reservas.push({ id: 1, alumno: 40, oferta: 6, estado: 'CONFIRMADA' });
  const res = await reservar(EMPRESA_A, 40, 5);
  assert.equal(res.statusCode, 409);
  assert.equal(res.body.code, 'ALUMNO_YA_ASIGNADO');
  assert.match(res.body.error, /otra empresa/);
  assert.equal(db.reservas.length, 1);
});

test('two staff cancel the same reservation at once: one cancels, the other gets RESERVA_CAMBIADA', async () => {
  const db = mundoReservas();
  db.reservas.push({ id: 7, alumno: 40, oferta: 5, estado: 'PENDIENTE' });
  const cancelar = async () => {
    const res = mockRes();
    await reservas.cancelarAdmin(mockReq({ user: STAFF, params: { id: '7' }, body: { motivo: 'Baja' } }), res);
    return res;
  };
  const [a, b] = await Promise.all([cancelar(), cancelar()]);
  assert.deepEqual(estados([a, b]), [200, 409]);
  assert.equal((a.statusCode === 409 ? a : b).body.code, 'RESERVA_CAMBIADA');
});

// ── Application review ─────────────────────────────────────────────────────

test('two staff validate the same student application at once: one validates, the other gets 409', async () => {
  let estado = 'PENDIENTE';
  handler = async (sql) => {
    if (sql.startsWith('SELECT ev.nombre AS estado, c.activa')) return [{ estado, activa: 1 }];
    if (sql.startsWith('CALL sp_validar_solicitud_alumno')) { estado = 'VALIDADO'; return []; }
    return [];
  };
  const [a, b] = await Promise.all([
    aplicarTransicion('SOLICITUD_ALUMNO', 9, 'VALIDAR', { user: STAFF }),
    aplicarTransicion('SOLICITUD_ALUMNO', 9, 'VALIDAR', { user: STAFF }),
  ]);
  const resultados = [a, b];
  assert.equal(resultados.filter((r) => r.ok).length, 1);
  const otro = resultados.find((r) => !r.ok);
  assert.equal(otro.status, 409);
  assert.equal(otro.code, 'ESTADO_NO_PERMITE');
  assert.equal(calls.filter((c) => c.sql.startsWith('CALL sp_validar_solicitud_alumno')).length, 1);
});

test('one staff validates while another rejects: whoever is second gets 409', async () => {
  let estado = 'PENDIENTE';
  handler = async (sql) => {
    if (sql.startsWith('SELECT ev.nombre AS estado, c.activa')) return [{ estado, activa: 1 }];
    if (sql.startsWith('CALL sp_validar_solicitud_empresa')) { estado = 'VALIDADO'; return []; }
    if (sql.startsWith('CALL sp_rechazar_solicitud_empresa')) { estado = 'RECHAZADO'; return []; }
    return [];
  };
  const resultados = await Promise.all([
    aplicarTransicion('SOLICITUD_EMPRESA', 3, 'VALIDAR', { user: STAFF }),
    aplicarTransicion('SOLICITUD_EMPRESA', 3, 'RECHAZAR', { user: STAFF, motivo: 'Faltan datos' }),
  ]);
  assert.equal(resultados.filter((r) => r.ok).length, 1);
  assert.equal(resultados.find((r) => !r.ok).status, 409);
});

// ── Documents ──────────────────────────────────────────────────────────────

test('document review and signing: the parent row is locked before the transaction reads anything', async () => {
  // Under REPEATABLE READ the first plain read fixes the snapshot. lockDocumento
  // reads the document's parent through the pool, so the first statement on the
  // transaction connection is the locking read (a signature committed while we
  // waited is then visible, and no signature image is overwritten).
  const documentos = load('src/services/documentosService');
  handler = async (sql) => {
    if (sql.startsWith('SELECT id_solicitud_alumno, id_solicitud_empresa, id_reserva FROM dual_documentos')) {
      return [{ id_solicitud_alumno: null, id_solicitud_empresa: null, id_reserva: 8 }];
    }
    if (sql.includes('FROM dual_documentos d') && sql.includes('FOR UPDATE OF d')) {
      return [{ id_documento: 50, id_reserva: 8, es_actual: 1, tiene_archivo: 1, tipo: 'ANEXO_II', estado_validacion: 'VALIDADO', estado_reserva: 'PENDIENTE' }];
    }
    return [];
  };
  calls.length = 0;
  const res = mockRes();
  await documentos.validar(mockReq({ user: STAFF, params: { id: '50' } }), res);
  assert.equal(res.statusCode, 409, 'already validated by someone else');
  const padre = calls.find((c) => c.sql.startsWith('SELECT id_solicitud_alumno, id_solicitud_empresa, id_reserva FROM dual_documentos'));
  assert.equal(padre.via, 'pool');
  const enTransaccion = calls.filter((c) => c.via === 'conn' && c.sql !== 'BEGIN');
  assert.match(enTransaccion[0].sql, /^SELECT id_reserva FROM dual_reservas WHERE id_reserva = \? FOR UPDATE$/);
});

// ── Stale edit forms ───────────────────────────────────────────────────────

test('resolverEdicion: only fields the form changed are applied; a field both changed is a conflict', () => {
  const { resolverEdicion } = load('src/services/edicionConcurrente');
  const diff = (base, prop) => Object.fromEntries(Object.entries(prop).filter(([k, v]) => base[k] !== v));
  const conflictos = (base, live, cambios) => Object.keys(cambios)
    .filter((k) => base[k] !== live[k]).map((k) => ({ field: k, original: base[k], actual: live[k], solicitado: cambios[k] }));
  const esperado = { email: 'a@x.es', tel: '600', web: 'w1' };
  const live = { email: 'b@x.es', tel: '600', web: 'w1' }; // another admin changed the email
  // This form changed the phone only, but sends every field (the old email too).
  let out = resolverEdicion({ esperado, propuesto: { email: 'a@x.es', tel: '611', web: 'w1' }, live, diff, conflictos });
  assert.deepEqual(out, { aplicar: { tel: '611' }, conflictos: [] }, 'the other admin\'s email is not put back');
  // Both changed the email to different values: conflict.
  out = resolverEdicion({ esperado, propuesto: { email: 'c@x.es', tel: '600', web: 'w1' }, live, diff, conflictos });
  assert.deepEqual(out.conflictos.map((c) => c.field), ['email']);
  // Both chose the same value: no conflict.
  out = resolverEdicion({ esperado, propuesto: { email: 'b@x.es', tel: '600', web: 'w1' }, live, diff, conflictos });
  assert.deepEqual(out.conflictos, []);
  // Older clients (no esperado): everything, as before.
  out = resolverEdicion({ esperado: null, propuesto: { tel: '1' }, live, diff, conflictos });
  assert.deepEqual(out, { aplicar: { tel: '1' }, conflictos: [] });
});
