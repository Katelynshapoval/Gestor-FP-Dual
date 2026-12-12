// Changing a company's principal coordinator to one of its tutors: staff
// change it at once; a company's request waits in its pending change request
// until the centre approves it; checks on the tutor; the company account
// follows; a request survives later data edits.
const test = require('node:test');
const assert = require('node:assert/strict');
const { stub, load, fakePool, mockReq, mockRes } = require('./helpers/harness');

let st = {};
const pool = fakePool((sql, params) => {
  for (const [match, out] of st.respuestas || []) {
    if (sql.includes(match)) return typeof out === 'function' ? out(sql, params) : out;
  }
  if (sql.includes('SELECT d.idempresa FROM dual_usuarios u')) return [{ idempresa: 100 }];
  if (sql.startsWith('SELECT id_empresa_tutor, id_empresa FROM dual_empresa_tutores')) {
    return st.sinTutor ? [] : [{ id_empresa_tutor: params[0], id_empresa: st.empresaTutor || 100 }];
  }
  if (sql.includes('JOIN dual_convocatorias c ON c.id_convocatoria = se.id_convocatoria')) {
    return st.sinSolicitud ? [] : [{ id_solicitud_empresa: 10, id_coordinador_empresa: 61 }];
  }
  if (sql.includes('c.nombre AS coordinador_actual')) {
    return [{ id_solicitud_empresa: 10, id_empresa: 100, id_coordinador_empresa: 61, coordinador_actual: 'Luis' }];
  }
  if (sql.includes('SELECT t.id_empresa_tutor, t.id_contacto, t.activo, c.nombre, c.email, c.dni')) {
    return [{ id_empresa_tutor: 5, id_contacto: 62, activo: 1, nombre: 'Eva', email: 'e@acme.test', dni: '12345678Z', ...st.candidato }];
  }
  if (sql.includes('FROM dual_empresa_cambios') && sql.includes('FOR UPDATE')) {
    return st.pendiente ? [{ id_cambio: 7, payload: JSON.stringify(st.pendiente), ...st.pendienteFila }] : [];
  }
  if (sql.startsWith('INSERT')) return { insertId: 500, affectedRows: 1 };
  return [];
});
stub('src/db/pool', pool);
stub('src/mail/config', { transporter: { mode: 'log', sendMail: async () => ({}) } });
const real = require('../src/services/empresaDatos');
const DATOS = {
  id_solicitud_empresa: 10, id_empresa: 100, convocatoria_activa: true, estado_validacion: 'VALIDADO',
  empresa: 'ACME', domicilioLegal: 'C/ Mayor 1', cpLegal: '50001', provinciaLegal: 'Zaragoza', localidadLegal: 'Zaragoza',
  dniRepresentante: '12345678Z', nombreRepresentante: 'Ana', emailRepresentante: 'a@acme.test', telefonoRepresentante: '600000000',
  dniCoordinador: '87654321X', nombreCoordinador: 'Luis', emailCoordinador: 'l@acme.test', telefonoCoordinador: '600000001',
  descripcion_puesto: 'Taller', web: '', cif: 'B12345674', transportes: [],
};
stub('src/services/empresaDatos', {
  ...real,
  loadEmpresaDatosRead: async () => ({ ...DATOS }),
  loadEmpresaDatos: async () => ({ ...DATOS }),
  applyEmpresaDatos: async () => {},
});
stub('src/services/conveniosEmpresa', new Proxy({}, { get: () => async () => null }));
stub('src/services/documentGenerationService', { generateDocument: async () => ({ ok: false }) });
stub('src/services/notificaciones', new Proxy({}, { get: () => async () => {} }));
const tutores = load('src/services/empresaTutoresService');
const cambios = require('../src/services/solicitudEmpresaCambiosService');

const EMPRESA = { id: 3, rol: 'EMPRESA' };
const ADMIN = { id: 1, rol: 'ADMINISTRADOR' };

async function llamar(svc, fn, { user = EMPRESA, params = {}, body = {}, ...estado } = {}) {
  st = estado;
  pool.calls.length = 0;
  const res = mockRes();
  await svc[fn](mockReq({ params, body, user }), res);
  return res;
}
const escrituras = () => pool.calls.filter((c) => /^(INSERT|UPDATE|DELETE)/.test(c.sql.trim()));
const hubo = (s) => pool.calls.some((c) => c.sql === s);
const pedir = (opts = {}) => llamar(tutores, 'hacerCoordinador', { params: { id: '5' }, ...opts });

test('a company asks: a pending change for the centre, nothing changes yet', async () => {
  const res = await pedir();
  assert.equal(res.statusCode, 202, JSON.stringify(res.body));
  assert.match(res.body.message, /Cuando la apruebe, Eva será el coordinador principal/);
  const w = escrituras();
  assert.equal(w.length, 1);
  assert.match(w[0].sql, /^INSERT INTO dual_empresa_cambios/);
  const payload = JSON.parse(w[0].params[3]);
  assert.deepEqual(payload.proposed, { coordinador: { id_empresa_tutor: 5, nombre: 'Eva' } });
  assert.equal(payload.snapshot.nombreCoordinador, 'Luis');
  assert.ok(hubo('COMMIT'));
});

test('a company request joins its pending data change; asking twice for the same tutor is refused', async () => {
  let res = await pedir({ pendiente: { proposed: { web: 'https://n.test' }, snapshot: { web: '' } } });
  assert.equal(res.statusCode, 202);
  const upd = escrituras()[0];
  assert.match(upd.sql, /^UPDATE dual_empresa_cambios SET payload/);
  assert.deepEqual(JSON.parse(upd.params[0]).proposed, { web: 'https://n.test', coordinador: { id_empresa_tutor: 5, nombre: 'Eva' } });

  res = await pedir({ pendiente: { proposed: { coordinador: { id_empresa_tutor: 5, nombre: 'Eva' } } } });
  assert.equal(res.statusCode, 409);
  assert.match(res.body.error, /Ya habéis pedido que Eva/);
  assert.equal(escrituras().length, 0);
});

test('staff change it at once: the application, the company account and the audit log', async () => {
  const res = await pedir({ user: ADMIN });
  assert.equal(res.statusCode, 200, JSON.stringify(res.body));
  assert.equal(res.body.message, 'Eva es ahora el coordinador principal.');
  const w = escrituras();
  assert.deepEqual(w[0].params, [62, 10], 'the active application points at the new contact');
  assert.match(w[1].sql, /UPDATE dual_usuarios u/);
  assert.deepEqual(w[1].params, [62, 'Eva', 61], 'the company account follows (name shown, reset email)');
  assert.match(w[2].sql, /^INSERT INTO dual_eventos/);
  assert.equal(w[2].params[2], 'CAMBIAR_COORDINADOR');
  assert.ok(!JSON.stringify(w[2].params).includes('Eva'), 'no personal data in the audit');
});

test('staff changing it settle a company request for it; the rest of that request stays', async () => {
  await pedir({ user: ADMIN, pendiente: { proposed: { web: 'https://n.test', coordinador: { id_empresa_tutor: 9, nombre: 'Otro' } } } });
  const upd = escrituras().find((c) => c.sql.startsWith('UPDATE dual_empresa_cambios SET payload'));
  assert.deepEqual(JSON.parse(upd.params[0]).proposed, { web: 'https://n.test' });
  await pedir({ user: ADMIN, pendiente: { proposed: { coordinador: { id_empresa_tutor: 9, nombre: 'Otro' } } } });
  const retirada = escrituras().find((c) => /^UPDATE dual_empresa_cambios\s+SET estado = \?/.test(c.sql.trim()));
  assert.deepEqual(retirada?.params, ['RETIRADO', 1, 7, 'PENDIENTE'], 'nothing else asked: the request is marked withdrawn');
});

test('refused: inactive, already coordinator, missing email or DNI, no active application, another company', async () => {
  const casos = [
    [{ candidato: { activo: 0 } }, 400, /desactivado: reactívalo/],
    [{ candidato: { id_contacto: 61 } }, 409, /ya es el coordinador principal/],
    [{ candidato: { dni: '' } }, 400, /le falta el email o el DNI\/NIE/],
    [{ candidato: { email: null } }, 400, /le falta el email o el DNI\/NIE/],
    [{ sinSolicitud: true }, 400, /no tiene solicitud en la convocatoria activa/],
    [{ empresaTutor: 200 }, 403, /otra empresa/],
    [{ sinTutor: true }, 404, /no encontrado/],
  ];
  for (const [estado, status, msg] of casos) {
    for (const user of [EMPRESA, ADMIN]) {
      if (estado.empresaTutor && user === ADMIN) continue;
      const res = await pedir({ user, ...estado });
      assert.equal(res.statusCode, status, `${JSON.stringify(estado)} ${user.rol}: ${JSON.stringify(res.body)}`);
      assert.match(res.body.error, msg);
      assert.equal(escrituras().length, 0);
      assert.ok(!hubo('COMMIT'));
    }
  }
  assert.equal((await llamar(tutores, 'hacerCoordinador', { params: { id: 'x' } })).statusCode, 400);
});

test('the centre sees the change in the request and approving it applies it', async () => {
  const CAMBIO = [{
    id_cambio: 7, id_solicitud_empresa: 10, estado: 'PENDIENTE',
    payload: JSON.stringify({ proposed: { coordinador: { id_empresa_tutor: 5, nombre: 'Eva' } }, snapshot: real.pickSnapshot(DATOS) }),
  }];
  let res = await llamar(cambios, 'getCambio', {
    user: ADMIN, params: { id: '10' },
    respuestas: [['FROM dual_empresa_cambios', CAMBIO]],
  });
  assert.deepEqual(res.body.pending.diff.map((d) => [d.label, d.actual, d.solicitado]), [['Coordinador principal', 'Luis', 'Eva']]);

  res = await llamar(cambios, 'aprobarCambio', {
    user: ADMIN, params: { id: '10', idCambio: '7' },
    respuestas: [['FROM dual_empresa_cambios WHERE id_cambio = ? AND id_solicitud_empresa = ? FOR UPDATE', CAMBIO]],
  });
  assert.equal(res.statusCode, 200, JSON.stringify(res.body));
  const w = escrituras().map((c) => c.sql.trim().split(/\s+/).slice(0, 3).join(' '));
  assert.deepEqual(w, ['UPDATE dual_solicitudes_empresa SET', 'UPDATE dual_usuarios u', 'INSERT INTO dual_eventos', 'UPDATE dual_empresa_cambios SET']);

  // The tutor was deactivated meanwhile: the approval stops and says why.
  res = await llamar(cambios, 'aprobarCambio', {
    user: ADMIN, params: { id: '10', idCambio: '7' }, candidato: { activo: 0 },
    respuestas: [['FROM dual_empresa_cambios WHERE id_cambio = ? AND id_solicitud_empresa = ? FOR UPDATE', CAMBIO]],
  });
  assert.equal(res.statusCode, 400);
  assert.match(res.body.error, /Eva está desactivado/);
  assert.ok(!hubo('COMMIT'));
});

test('editing data or asking for places later keeps the coordinator request', async () => {
  const coordinador = { id_empresa_tutor: 5, nombre: 'Eva' };
  await llamar(cambios, 'upsertCambio', {
    params: { id: '10' }, body: { web: 'https://otra.test' }, pendiente: { proposed: { coordinador } },
    respuestas: [['SELECT * FROM dual_empresa_cambios WHERE id_cambio', [{ id_cambio: 7, estado: 'PENDIENTE', payload: '{}' }]]],
  });
  const upd = escrituras().find((c) => c.sql.trim().startsWith('UPDATE dual_empresa_cambios'));
  assert.deepEqual(JSON.parse(upd.params[0]).proposed.coordinador, coordinador);
});
