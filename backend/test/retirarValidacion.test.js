// Phase F: staff take back a document validation. The document goes back to
// review with its file and signatures; never when a confirmed reservation or a
// company with reservations rests on it. A convenio that had validated the
// company puts the application back to pending and reopens the renewal it closed.
const test = require('node:test');
const assert = require('node:assert/strict');
const { stub, load, fakePool, mockReq, mockRes } = require('./helpers/harness');

let st = {};
const pool = fakePool((sql, params) => {
  for (const [match, out] of st.respuestas || []) {
    if (sql.includes(match)) return typeof out === 'function' ? out(sql, params) : out;
  }
  return [];
});
stub('src/db/pool', pool);
const avisos = [];
stub('src/services/notificaciones', new Proxy({}, { get: (_t, n) => (...a) => { avisos.push([n, ...a]); } }));
const svc = load('src/services/documentosService');
const reglas = require('../src/services/estadoReglas');
const { defByClave } = require('../src/services/documentCatalogue');

const ADMIN = { id: 1, rol: 'ADMINISTRADOR' };

async function llamar(respuestas) {
  st = { respuestas };
  avisos.length = 0;
  pool.calls.length = 0;
  const res = mockRes();
  await svc.retirarValidacion(mockReq({ params: { id: '50' }, body: {}, user: ADMIN }), res);
  return res;
}
const escrituras = () => pool.calls.filter((c) => /^(INSERT|UPDATE|DELETE)/.test(c.sql));

const ANEXO = { id_documento: 50, id_reserva: 8, id_solicitud_alumno: null, id_solicitud_empresa: null, es_actual: 1, tiene_archivo: 1, tipo: 'ANEXO_II', estado_validacion: 'VALIDADO', estado_reserva: 'PENDIENTE' };
const CONVENIO = { id_documento: 50, id_reserva: null, id_solicitud_alumno: null, id_solicitud_empresa: 10, es_actual: 1, tiene_archivo: 1, tipo: 'CONVENIO', estado_validacion: 'VALIDADO', estado_reserva: null, estado_solicitud_empresa: 'VALIDADO' };
const conDoc = (doc, extra = []) => [
  ['SELECT id_solicitud_alumno, id_solicitud_empresa, id_reserva FROM dual_documentos', [{ id_reserva: doc.id_reserva, id_solicitud_empresa: doc.id_solicitud_empresa }]],
  ['FOR UPDATE OF d, r, se', [doc]],
  ...extra,
];
const validadaPorEste = (n) => [
  ["accion = 'VALIDAR'", [{ detalle: JSON.stringify({ por_convenio: 50 }) }]],
  ["er.nombre IN ('PENDIENTE', 'CONFIRMADA')", [{ n }]],
];

test('rule: only a current, validated document; never under a confirmed reservation or a company with reservations', () => {
  const def = defByClave('ANEXO_II');
  assert.equal(reglas.validacionRetirable(def, ANEXO), null);
  assert.equal(reglas.validacionRetirable(def, null).code, 'NO_ENCONTRADO');
  assert.equal(reglas.validacionRetirable(def, { ...ANEXO, es_actual: 0 }).code, 'VERSION_ANTERIOR');
  assert.equal(reglas.validacionRetirable(def, { ...ANEXO, estado_validacion: 'PENDIENTE' }).code, 'NO_VALIDADO');
  assert.equal(reglas.validacionRetirable(def, { ...ANEXO, estado_reserva: 'CANCELADA' }).code, 'RESERVA_CANCELADA');
  assert.equal(reglas.validacionRetirable(def, { ...ANEXO, estado_reserva: 'CONFIRMADA' }).code, 'RESERVA_CONFIRMADA');
  // An optional document of a confirmed reservation can still go back.
  assert.equal(reglas.validacionRetirable({ ...def, required: false }, { ...ANEXO, estado_reserva: 'CONFIRMADA' }), null);
  const conv = defByClave('CONVENIO');
  assert.equal(reglas.validacionRetirable(conv, CONVENIO, { validoEmpresa: true, reservasActivas: 2 }).code, 'EMPRESA_CON_RESERVAS');
  assert.equal(reglas.validacionRetirable(conv, CONVENIO, { validoEmpresa: true, reservasActivas: 0 }), null);
});

test('an annex goes back to review, audited; signatures and file untouched; its uploader is told (033)', async () => {
  const res = await llamar(conDoc(ANEXO));
  assert.equal(res.statusCode, 200, JSON.stringify(res.body));
  assert.equal(res.body.empresa_a_pendiente, false);
  const w = escrituras();
  assert.match(w[0].sql, /^UPDATE dual_documentos\s+SET id_estado_validacion = \(SELECT id_estado_validacion FROM dual_estados_validacion WHERE nombre = 'PENDIENTE'\)/);
  assert.deepEqual(w[0].params, [50]);
  assert.deepEqual([w[1].params[0], w[1].params[2], w[1].params[3], w[1].params[4]], ['DOCUMENTO', 'RETIRAR_VALIDACION', 'VALIDADO', 'PENDIENTE']);
  assert.equal(w.length, 2);
  assert.ok(!pool.calls.some((c) => c.sql.includes('dual_documento_firmas')));
  assert.ok(pool.calls.some((c) => c.sql === 'COMMIT'));
  assert.deepEqual(avisos, [['documentoARevision', 50]]);
});

test('the convenio that validated the company: the company back to pending, the renewal reopened', async () => {
  const res = await llamar(conDoc(CONVENIO, [...validadaPorEste(0), ['UPDATE dual_convenio_renovaciones', { affectedRows: 1 }]]));
  assert.equal(res.statusCode, 200, JSON.stringify(res.body));
  assert.deepEqual([res.body.empresa_a_pendiente, res.body.renovacion_reabierta], [true, true]);
  const ren = escrituras().find((c) => c.sql.startsWith('UPDATE dual_convenio_renovaciones'));
  assert.deepEqual(ren.params, [10, 50]);
  const emp = escrituras().find((c) => c.sql.startsWith('UPDATE dual_solicitudes_empresa'));
  assert.deepEqual(emp.params, [10]);
  const ev = escrituras().filter((c) => c.sql.startsWith('INSERT INTO dual_eventos')).map((c) => [c.params[0], c.params[2]]);
  assert.deepEqual(ev, [['DOCUMENTO', 'RETIRAR_VALIDACION'], ['SOLICITUD_EMPRESA', 'RETIRAR_VALIDACION']]);
  // 032: the company is told its application is back under review.
  assert.deepEqual(avisos.map((a) => a.slice(0, 2)), [['solicitudEmpresaARevision', 10]]);
  assert.match(avisos[0][2], /^«.+»$/);
});

test('a convenio validated after the company was already validated leaves the company alone', async () => {
  const res = await llamar(conDoc(CONVENIO, [["accion = 'VALIDAR'", [{ detalle: JSON.stringify({ manual: true }) }]]]));
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.empresa_a_pendiente, false);
  assert.ok(!escrituras().some((c) => c.sql.startsWith('UPDATE dual_solicitudes_empresa')));
  // Only the document goes back: the company hears that, not «application to review».
  assert.deepEqual(avisos.map((a) => a[0]), ['documentoARevision']);
});

test('refused, nothing written: the company already has reservations; a confirmed reservation needed the annex', async () => {
  let res = await llamar(conDoc(CONVENIO, validadaPorEste(3)));
  assert.equal(res.statusCode, 409);
  assert.equal(res.body.code, 'EMPRESA_CON_RESERVAS');
  assert.equal(escrituras().length, 0);
  assert.ok(pool.calls.some((c) => c.sql === 'ROLLBACK'));
  res = await llamar(conDoc({ ...ANEXO, estado_reserva: 'CONFIRMADA' }));
  assert.equal(res.statusCode, 409);
  assert.equal(res.body.code, 'RESERVA_CONFIRMADA');
  assert.equal(escrituras().length, 0);
});
