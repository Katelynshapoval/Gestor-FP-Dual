// A validated company asks for more places or a new ciclo: the request is
// stored in its pending change request, the centre sees it in the diff, and on
// approval it is applied (places raised, ciclo added, convenio renewal opened).
const test = require('node:test');
const assert = require('node:assert/strict');
const { stub, load, fakePool, mockReq, mockRes } = require('./helpers/harness');

let st = {};
const pool = fakePool((sql, params) => {
  for (const [match, out] of st.respuestas || []) {
    if (sql.includes(match)) return typeof out === 'function' ? out(sql, params) : out;
  }
  if (sql.includes('SELECT d.idempresa FROM dual_usuarios u')) return [{ idempresa: 100 }];
  if (sql.startsWith('INSERT')) return { insertId: 500, affectedRows: 1 };
  return [];
});
stub('src/db/pool', pool);
stub('src/mail/config', { transporter: { mode: 'log', sendMail: async () => ({}) } });
const real = require('../src/services/empresaDatos');
const aplicados = [];
stub('src/services/empresaDatos', {
  ...real,
  loadEmpresaDatosRead: async () => ({ ...st.datos }),
  loadEmpresaDatos: async () => ({ ...st.datos }),
  applyEmpresaDatos: async (_c, _ctx, proposed) => { aplicados.push(proposed); },
});
let ciclosLeidos = 0;
const renovaciones = [];
const anunciadas = [];
stub('src/services/conveniosEmpresa', {
  convenioActual: async () => (st.conConvenio ? { id: 1 } : null),
  renovacionAbierta: async () => null,
  // Before the approval only Automoción has places; afterwards Mecatrónica too.
  ciclosDe: async () => (ciclosLeidos++ % 2 === 0 ? [{ id: 1, nombre: 'Automoción' }] : [{ id: 1, nombre: 'Automoción' }, { id: 2, nombre: 'Mecatrónica' }]),
  renovarSiCambianCiclos: async (conn, a) => {
    const ahora = [{ id: 1, nombre: 'Automoción' }, { id: 2, nombre: 'Mecatrónica' }];
    if (a.antes.length === ahora.length || !st.conConvenio) return null;
    renovaciones.push({ ...a, detalle: 'se añade el ciclo Mecatrónica' });
    return { motivoEmpresa: 'x', motivoCentro: 'y' };
  },
  nombres: (l) => l.map((c) => c.nombre),
  abrirRenovacion: async (_c, a) => { renovaciones.push(a); },
  despuesDeAbrir: async (...a) => { anunciadas.push(a); },
});
stub('src/services/documentGenerationService', { generateDocument: async () => ({ ok: false }) });
stub('src/services/notificaciones', new Proxy({}, { get: () => async () => {} }));
const svc = load('src/services/solicitudEmpresaCambiosService');

const EMPRESA = { id: 3, rol: 'EMPRESA' };
const ADMIN = { id: 1, rol: 'ADMINISTRADOR' };
const DATOS = {
  id_solicitud_empresa: 10, id_empresa: 100, convocatoria_activa: true, estado_validacion: 'VALIDADO',
  empresa: 'ACME', domicilioLegal: 'C/ Mayor 1', cpLegal: '50001', provinciaLegal: 'Zaragoza', localidadLegal: 'Zaragoza',
  dniRepresentante: '12345678Z', nombreRepresentante: 'Ana', emailRepresentante: 'a@acme.test', telefonoRepresentante: '600000000',
  dniCoordinador: '87654321X', nombreCoordinador: 'Luis', emailCoordinador: 'l@acme.test', telefonoCoordinador: '600000001',
  descripcion_puesto: 'Taller', web: '', cif: 'B12345674', transportes: [],
};

// Automoción offered with 1 place; Mecatrónica (2) not offered; 3 inactive.
const OFERTAS = ['LEFT JOIN dual_solicitud_empresa_especialidades', [
  { id_especialidad: 1, nombre: 'Automoción', cantidad_alumnos: 1 },
  { id_especialidad: 2, nombre: 'Mecatrónica', cantidad_alumnos: null },
  { id_especialidad: 3, nombre: 'Química', cantidad_alumnos: null },
]];
const ACTIVAS = ['WHERE activa = 1 AND id_especialidad IN', [{ id_especialidad: 1 }, { id_especialidad: 2 }]];

async function llamar(fn, { user = EMPRESA, params = {}, body = {}, ...estado } = {}) {
  st = { datos: { ...DATOS }, ...estado };
  for (const l of [aplicados, renovaciones, anunciadas, pool.calls]) l.length = 0;
  const res = mockRes();
  await svc[fn](mockReq({ params: { id: '10', ...params }, body, user }), res);
  return res;
}
const escrituras = () => pool.calls.filter((c) => /^(INSERT|UPDATE|DELETE)/.test(c.sql));

test('only a validated application in the active convocatoria can ask', async () => {
  assert.equal((await llamar('pedirAmpliacion', { datos: { ...DATOS, estado_validacion: 'PENDIENTE' }, body: { ciclos: [] } })).statusCode, 400);
  assert.equal((await llamar('pedirAmpliacion', { datos: { ...DATOS, convocatoria_activa: false }, body: { ciclos: [] } })).statusCode, 400);
});

test('refuses asking for fewer places, inactive ciclos and too many places', async () => {
  let res = await llamar('pedirAmpliacion', { body: { ciclos: [{ id_especialidad: 1, cantidad: 1 }] }, respuestas: [OFERTAS, ACTIVAS] });
  assert.equal(res.statusCode, 400);
  assert.match(res.body.error, /ya tenéis 1 plazas/);
  res = await llamar('pedirAmpliacion', { body: { ciclos: [{ id_especialidad: 3, cantidad: 2 }] }, respuestas: [OFERTAS, ACTIVAS] });
  assert.equal(res.statusCode, 400);
  res = await llamar('pedirAmpliacion', { body: { ciclos: [{ id_especialidad: 2, cantidad: 999 }] }, respuestas: [OFERTAS, ACTIVAS] });
  assert.equal(res.statusCode, 400);
  assert.equal(escrituras().length, 0);
});

test('a new request becomes a pending change; the diff says what changes', async () => {
  const res = await llamar('pedirAmpliacion', {
    body: { ciclos: [{ id_especialidad: 2, cantidad: 2 }, { id_especialidad: 1, cantidad: 3 }] },
    respuestas: [OFERTAS, ACTIVAS, ['SELECT * FROM dual_empresa_cambios WHERE id_cambio', (sql, p) => [{ id_cambio: p[0], estado: 'PENDIENTE', payload: pool.calls.find((c) => c.sql.startsWith('INSERT')).params[3] }]]],
  });
  assert.equal(res.statusCode, 201, JSON.stringify(res.body));
  const ins = escrituras()[0];
  assert.match(ins.sql, /^INSERT INTO dual_empresa_cambios/);
  assert.deepEqual(JSON.parse(ins.params[3]).proposed, {
    ciclos: [
      { id_especialidad: 1, nombre: 'Automoción', desde: 1, cantidad: 3 },
      { id_especialidad: 2, nombre: 'Mecatrónica', desde: null, cantidad: 2 },
    ],
  });
  assert.deepEqual(res.body.cambio.diff.map((d) => [d.label, d.actual, d.solicitado]), [
    ['Plazas de Automoción', '1', '3'],
    ['Nuevo ciclo: Mecatrónica', '—', '2 plazas'],
  ]);
});

test('joins a pending data change without losing it; an empty list withdraws only the places part', async () => {
  const leido = ['SELECT * FROM dual_empresa_cambios WHERE id_cambio', [{ id_cambio: 7, estado: 'PENDIENTE', payload: '{}' }]];
  const pendiente = (proposed) => ['FOR UPDATE', [{ id_cambio: 7, payload: JSON.stringify({ proposed, snapshot: {} }) }]];
  await llamar('pedirAmpliacion', { body: { ciclos: [{ id_especialidad: 1, cantidad: 2 }] }, respuestas: [OFERTAS, ACTIVAS, leido, pendiente({ web: 'https://n.test' })] });
  const upd = escrituras()[0];
  assert.match(upd.sql, /^UPDATE dual_empresa_cambios SET payload/);
  assert.deepEqual(Object.keys(JSON.parse(upd.params[0]).proposed), ['web', 'ciclos']);

  await llamar('pedirAmpliacion', { body: { ciclos: [] }, respuestas: [leido, pendiente({ web: 'https://n.test', ciclos: [{ id_especialidad: 1 }] })] });
  assert.deepEqual(JSON.parse(escrituras()[0].params[0]).proposed, { web: 'https://n.test' });

  await llamar('pedirAmpliacion', { body: { ciclos: [] }, respuestas: [pendiente({ ciclos: [{ id_especialidad: 1 }] })] });
  assert.match(escrituras()[0].sql, /^UPDATE dual_empresa_cambios\s+SET estado = \?/, 'nothing left: the request is withdrawn');
  assert.deepEqual(escrituras()[0].params, ['RETIRADO', 3, 7, 'PENDIENTE'], 'kept as withdrawn, not deleted');
});

test('editing data keeps the places request already sent', async () => {
  const res = await llamar('upsertCambio', {
    body: { web: 'https://otra.test' },
    respuestas: [
      ['SELECT * FROM dual_empresa_cambios WHERE id_cambio', [{ id_cambio: 7, estado: 'PENDIENTE', payload: '{}' }]],
      ['FOR UPDATE', [{ id_cambio: 7, payload: JSON.stringify({ proposed: { ciclos: [{ id_especialidad: 1, cantidad: 3 }] } }) }]],
    ],
  });
  const upd = escrituras().find((c) => c.sql.startsWith('UPDATE dual_empresa_cambios'));
  assert.ok(upd, JSON.stringify(res.body));
  assert.deepEqual(JSON.parse(upd.params[0]).proposed.ciclos, [{ id_especialidad: 1, cantidad: 3 }]);
});

test('approval raises places, adds the ciclo and opens the convenio renewal', async () => {
  const CAMBIO = [{
    id_cambio: 7, id_solicitud_empresa: 10, estado: 'PENDIENTE',
    payload: JSON.stringify({
      proposed: { ciclos: [{ id_especialidad: 1, nombre: 'Automoción', desde: 1, cantidad: 3 }, { id_especialidad: 2, nombre: 'Mecatrónica', desde: null, cantidad: 2 }] },
      snapshot: real.pickSnapshot(DATOS),
    }),
  }];
  const res = await llamar('aprobarCambio', {
    user: ADMIN, params: { idCambio: '7' }, conConvenio: true,
    respuestas: [
      ['FROM dual_empresa_cambios WHERE id_cambio = ? AND id_solicitud_empresa = ? FOR UPDATE', CAMBIO],
      ['WHERE id_solicitud_empresa = ? AND id_especialidad = ? FOR UPDATE', (sql, p) => (p[1] === 1 ? [{ id: 40, cantidad_alumnos: 1 }] : [])],
      ['SELECT nombre FROM dual_especialidades', [{ nombre: 'Mecatrónica' }]],
    ],
  });
  assert.equal(res.statusCode, 200, JSON.stringify(res.body));
  assert.equal(res.body.convenio_renovado, true);
  assert.equal(aplicados.length, 0, 'no data fields to apply');
  const sqls = escrituras().map((c) => [c.sql.split(' ').slice(0, 3).join(' '), c.params]);
  assert.deepEqual(sqls.find(([s]) => s.startsWith('UPDATE dual_solicitud_empresa_especialidades'))[1], [3, 40]);
  assert.deepEqual(sqls.find(([s]) => s.startsWith('INSERT INTO dual_solicitud_empresa_especialidades'))[1], [10, 2, 2]);
  assert.equal(renovaciones.length, 1);
  assert.match(renovaciones[0].detalle, /Mecatrónica/);
  assert.equal(anunciadas.length, 1, 'the renewal is announced after commit');
});
