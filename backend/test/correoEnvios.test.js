// Migration 031 · record of sent emails: every send is written down, temporary
// errors are retried, failed ones can be resent, and the health summary raises
// an alert when sending breaks. No database: the pool and the mail are fakes.
const test = require('node:test');
const assert = require('node:assert/strict');
const { stub, load, fakePool, mockReq, mockRes } = require('./helpers/harness');
const { correoDb } = require('./helpers/correoSeed');

let handler = () => [];
const pool = fakePool((sql, params) => handler(sql, params));
stub('src/db/pool', pool);

const sent = [];
let fallo = null;
let verificacion = { ok: true };
stub('src/mail/config', {
  maskEmail: (v) => `${String(v)[0]}***`,
  transporter: {
    mode: 'smtp',
    sendMail: async (m) => {
      if (fallo) {
        const err = fallo;
        fallo = null;
        throw err;
      }
      sent.push(m);
      return { messageId: '<id-1@test>' };
    },
    verificar: async () => verificacion,
  },
});

const smtpError = (props) => Object.assign(new Error(props.response || props.code || 'fallo'), props);

// The email tables plus the application rows the events read; every write to
// dual_correo_envios is kept in `escrito`.
let escrito = [];
let siguienteId = 100;
function db({ envios = [], reclamo = 1, ultimos = [] } = {}) {
  return (sql, params) => {
    if (sql.startsWith('INSERT INTO dual_correo_envios')) {
      escrito.push({ sql, params });
      siguienteId += 1;
      return { insertId: siguienteId };
    }
    if (sql.startsWith('UPDATE dual_correo_envios SET siguiente_intento = NULL')) return { affectedRows: reclamo };
    if (sql.startsWith('UPDATE dual_correo_envios')) {
      escrito.push({ sql, params });
      return { affectedRows: 1 };
    }
    if (sql.startsWith('SELECT id_envio, clave_plantilla') && sql.includes("WHERE estado = 'PENDIENTE'")) return envios;
    if (sql.includes('FROM dual_correo_envios WHERE id_envio = ?')) return envios.filter((e) => e.id_envio === params[0]);
    if (sql.startsWith('SELECT (SELECT MAX(enviado_en)')) {
      return [{ ultimo_envio: '2026-12-10 08:00:00', fallidos_24h: 2, reintentando: 1, enviados_24h: 5 }];
    }
    if (sql.startsWith('SELECT estado FROM dual_correo_envios')) return ultimos;
    const plantilla = correoDb(sql, params);
    if (plantilla) return plantilla;
    if (sql.includes('FROM dual_solicitudes_alumno sa') && sql.includes('a.email')) {
      return [{ nombre: 'Ana', email: 'ana@example.test', convocatoria: '2026/2027', especialidad: 'Joyería' }];
    }
    return [];
  };
}

function reset(opciones) {
  sent.length = 0;
  escrito = [];
  fallo = null;
  handler = db(opciones);
}

const insert = () => escrito.find((e) => e.sql.startsWith('INSERT'));
// State updates (the stored copy of the email, 033, is checked on its own).
const updates = () => escrito.filter((e) => e.sql.startsWith('UPDATE') && !e.sql.includes('SET contenido'));
const copias = () => escrito.filter((e) => e.sql.includes('SET contenido'));

test('errors: an address the server refuses is final; no connection or a refused login is retried', () => {
  const envios = load('src/services/correoEnvios');
  assert.equal(envios.esPermanente(smtpError({ responseCode: 550, response: '550 5.1.1 User unknown' })), true);
  assert.equal(envios.esPermanente(smtpError({ code: 'EENVELOPE' })), true);
  assert.equal(envios.esPermanente(smtpError({ code: 'ECONNECTION' })), false);
  assert.equal(envios.esPermanente(smtpError({ code: 'EAUTH', responseCode: 535 })), false);
  assert.equal(envios.esPermanente(smtpError({ responseCode: 421 })), false);
  assert.match(envios.explicar(smtpError({ code: 'EAUTH', responseCode: 535, response: '535 Bad credentials' })),
    /no acepta el usuario o la contraseña\. \(535 Bad credentials\)/);
  assert.match(envios.explicar(smtpError({ responseCode: 550, response: '550 User unknown' })), /rechazó la dirección/);
});

test('a sent email is recorded with its subject, values, documents and the server message id', async () => {
  reset();
  const n = load('src/services/notificaciones');
  assert.equal(await n.solicitudAlumno(3, 'VALIDADO'), true);
  assert.equal(sent.length, 1);
  const ins = insert();
  assert.ok(ins, 'a row is written before sending');
  const [clave, destinatario, asunto, estado, modo, , valores, documentos, reenviable] = ins.params;
  assert.equal(clave, 'solicitud_alumno_validada');
  assert.equal(destinatario, 'ana@example.test');
  assert.equal(asunto, sent[0].subject);
  assert.equal(estado, 'PENDIENTE');
  assert.equal(modo, 'smtp');
  assert.equal(JSON.parse(valores).alumno, 'Ana');
  assert.equal(JSON.parse(valores).enlace_portal, undefined, 'the portal link comes from the code on every send');
  assert.deepEqual(JSON.parse(documentos), { id_solicitud_alumno: 3, id_solicitud_empresa: null, id_reserva: null, nombre: 'Ana' });
  assert.equal(reenviable, 1);
  const [up] = updates();
  assert.match(up.sql, /estado = 'ENVIADO'/);
  assert.deepEqual(up.params, [sent[0].subject, '<id-1@test>', siguienteId]);
  // 033: the email as it went out, for Configuración › Envíos.
  const [copia] = copias();
  const contenido = JSON.parse(copia.params[0]);
  assert.equal(contenido.asunto, sent[0].subject);
  assert.equal(contenido.html, sent[0].html);
  assert.ok(Array.isArray(contenido.adjuntos));
});

test('a temporary error leaves it PENDIENTE for a retry in 1 minute; a refused address fails at once', async () => {
  reset();
  const n = load('src/services/notificaciones');
  fallo = smtpError({ code: 'ECONNECTION', message: 'connect ECONNREFUSED' });
  assert.equal(await n.solicitudAlumno(3, 'VALIDADO'), false);
  let [up] = updates();
  assert.match(up.sql, /siguiente_intento = NOW\(\) \+ INTERVAL \? MINUTE/);
  assert.equal(up.params[0], 'PENDIENTE');
  assert.equal(up.params[1], 1, 'one attempt made');
  assert.match(up.params[2], /No se pudo conectar/);
  assert.equal(up.params[4], 1, 'next attempt in 1 minute');

  reset();
  fallo = smtpError({ responseCode: 550, response: '550 User unknown' });
  assert.equal(await n.solicitudAlumno(3, 'VALIDADO'), false);
  [up] = updates();
  assert.equal(up.params[0], 'FALLIDO');
  assert.match(up.sql, /siguiente_intento = NULL/);
});

test('without an address the email is recorded as OMITIDO and nothing is sent', async () => {
  reset();
  handler = ((base) => (sql, params) => {
    if (sql.includes('FROM dual_solicitudes_alumno sa') && sql.includes('a.email')) {
      return [{ nombre: 'Ana', email: null, convocatoria: '2026/2027', especialidad: 'Joyería' }];
    }
    return base(sql, params);
  })(db());
  const n = load('src/services/notificaciones');
  assert.equal(await n.solicitudAlumno(3, 'VALIDADO'), false);
  assert.equal(sent.length, 0);
  assert.equal(insert().params[3], 'OMITIDO');
  assert.equal(insert().params[5], 'No hay dirección de correo.');
});

test('the password reset email keeps no values (its link is secret) and is never retried', async () => {
  reset();
  const n = load('src/services/notificaciones');
  fallo = smtpError({ code: 'ETIMEDOUT' });
  assert.equal(await n.restablecerContrasena('ana@example.test', 'Ana', 'https://portal.test/restablecer?t=SECRETO'), false);
  const ins = insert();
  assert.equal(ins.params[6], null);
  assert.equal(ins.params[7], null);
  assert.equal(ins.params[8], 0);
  assert.ok(!JSON.stringify(ins.params).includes('SECRETO'));
  assert.equal(updates()[0].params[0], 'FALLIDO');
});

test('the worker sends due emails again from their stored values; one taken by another server is skipped', async () => {
  const fila = {
    id_envio: 7, clave_plantilla: 'solicitud_alumno_validada', destinatario: 'ana@example.test', intentos: 1, reenviable: 1,
    valores: JSON.stringify({ alumno: 'Ana', ciclo: 'Joyería', convocatoria: '2026/2027' }),
    documentos: { id_solicitud_alumno: 3, nombre: 'Ana' }, siguiente_intento: '2026-12-10 08:00:00',
  };
  reset({ envios: [fila] });
  const n = load('src/services/notificaciones');
  assert.equal(await n.procesarPendientes(), 1);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, 'ana@example.test');
  assert.match(sent[0].html, /Ana/);
  const [up] = updates();
  assert.match(up.sql, /estado = 'ENVIADO', intentos = intentos \+ 1/);
  assert.equal(up.params.at(-1), 7);

  reset({ envios: [fila], reclamo: 0 });
  assert.equal(await n.procesarPendientes(), 0);
  assert.equal(sent.length, 0);

  // Third retry failing: four attempts made, no more.
  reset({ envios: [{ ...fila, intentos: 3 }] });
  fallo = smtpError({ code: 'ECONNECTION' });
  assert.equal(await n.procesarPendientes(), 0);
  assert.equal(updates()[0].params[0], 'FALLIDO');
  assert.equal(updates()[0].params[1], 4);
});

test('resend: a failed email goes again as a new row linked to the old one, to a corrected address if given', async () => {
  const fallido = {
    id_envio: 9, clave_plantilla: 'solicitud_alumno_validada', destinatario: 'ana@exmaple.test', estado: 'FALLIDO', reenviable: 1,
    valores: { alumno: 'Ana', ciclo: 'Joyería', convocatoria: '2026/2027' }, documentos: null,
  };
  reset({ envios: [fallido, { ...fallido, id_envio: 10, estado: 'PENDIENTE' }, { ...fallido, id_envio: 11, reenviable: 0, valores: null }] });
  const svc = load('src/services/correosService');

  let res = mockRes();
  await svc.reenviar(mockReq({ params: { id: '9' }, body: { destinatario: 'ana@example.test' }, user: { id: 1 } }), res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.enviado, true);
  assert.equal(sent[0].to, 'ana@example.test');
  const ins = insert();
  assert.equal(ins.params[1], 'ana@example.test');
  assert.equal(ins.params[9], 9, 'id_envio_origen');
  assert.equal(ins.params[10], 1, 'who resent it');

  res = mockRes();
  await svc.reenviar(mockReq({ params: { id: '10' }, body: {}, user: { id: 1 } }), res);
  assert.equal(res.statusCode, 409);
  assert.match(res.body.error, /ya se está reintentando/);

  res = mockRes();
  await svc.reenviar(mockReq({ params: { id: '11' }, body: {}, user: { id: 1 } }), res);
  assert.equal(res.statusCode, 409);

  res = mockRes();
  await svc.reenviar(mockReq({ params: { id: '9' }, body: { destinatario: 'no es un correo' }, user: { id: 1 } }), res);
  assert.equal(res.statusCode, 400);

  res = mockRes();
  await svc.reenviar(mockReq({ params: { id: '404' }, body: {}, user: { id: 1 } }), res);
  assert.equal(res.statusCode, 404);
});

test('health: an alert when the mail server check fails or the last three attempts failed', async () => {
  reset({ ultimos: [{ estado: 'ENVIADO' }, { estado: 'FALLIDO' }, { estado: 'FALLIDO' }] });
  const n = load('src/services/notificaciones');
  verificacion = { ok: true };
  await n.comprobarServidor();
  let s = await n.saludEnvios();
  assert.equal(s.alerta, null);
  assert.equal(s.enviados_24h, 5);
  assert.equal(s.fallidos_24h, 2);
  assert.equal(s.smtp.ok, true);

  handler = db({ ultimos: [{ estado: 'FALLIDO' }, { estado: 'PENDIENTE' }, { estado: 'FALLIDO' }] });
  s = await n.saludEnvios();
  assert.match(s.alerta, /tres últimos intentos/);

  verificacion = { ok: false, error: 'Invalid login: 535 Bad credentials' };
  await n.comprobarServidor();
  s = await n.saludEnvios();
  assert.match(s.alerta, /no responde o no acepta el acceso: Invalid login/);
  verificacion = { ok: true };
});

test('if the record cannot be written (031 not applied) the email still goes', async () => {
  reset();
  handler = ((base) => (sql, params) => {
    if (sql.includes('dual_correo_envios')) throw Object.assign(new Error("Table 'dual_correo_envios' doesn't exist"), { code: 'ER_NO_SUCH_TABLE' });
    return base(sql, params);
  })(db());
  const n = load('src/services/notificaciones');
  assert.equal(await n.solicitudAlumno(3, 'VALIDADO'), true);
  assert.equal(sent.length, 1);
});

// ── Seeing an email (033) ───────────────────────────────────────────────────

test('viewing an email: the stored copy as it went out', async () => {
  const contenido = JSON.stringify({ asunto: 'Validada', html: '<p>Hola Ana</p>', adjuntos: ['Convenio.pdf'] });
  reset({ envios: [{ id_envio: 7, clave_plantilla: 'solicitud_alumno_validada', destinatario: 'ana@example.test', asunto: 'Validada', estado: 'ENVIADO', reenviable: 1, valores: '{"alumno":"Ana"}', contenido }] });
  const n = load('src/services/notificaciones');
  const v = await n.vistaEnvio(7);
  assert.deepEqual([v.asunto, v.html, v.adjuntos, v.aproximado], ['Validada', '<p>Hola Ana</p>', ['Convenio.pdf'], false]);
});

test('viewing an email from before 033: composed again with the current text, and it says so', async () => {
  reset({ envios: [{ id_envio: 8, clave_plantilla: 'solicitud_alumno_validada', destinatario: 'ana@example.test', asunto: 'Validada', estado: 'ENVIADO', reenviable: 1, valores: '{"alumno":"Ana","convocatoria":"2026/2027","ciclo":"DAM"}', contenido: null }] });
  const n = load('src/services/notificaciones');
  const v = await n.vistaEnvio(8);
  assert.equal(v.aproximado, true);
  assert.match(v.html, /Ana/);
  assert.match(v.aviso, /texto actual de la plantilla/);
});

test('viewing a password reset email: never kept, never shown; an unknown id is null', async () => {
  reset({ envios: [{ id_envio: 9, clave_plantilla: 'restablecer_contrasena', destinatario: 'ana@example.test', estado: 'ENVIADO', reenviable: 0, valores: null, contenido: null }] });
  const n = load('src/services/notificaciones');
  const v = await n.vistaEnvio(9);
  assert.equal(v.html, null);
  assert.match(v.aviso, /enlace personal/);
  assert.equal(await n.vistaEnvio(404), null);
});

test('a password reset email is sent without storing its content', async () => {
  reset();
  const n = load('src/services/notificaciones');
  await n.restablecerContrasena('ana@example.test', 'Ana', 'https://x.test/reset?token=secreto');
  assert.equal(sent.length, 1);
  assert.equal(copias().length, 0, 'the reset link is never written to the database');
  assert.ok(!JSON.stringify(escrito).includes('secreto'));
});
