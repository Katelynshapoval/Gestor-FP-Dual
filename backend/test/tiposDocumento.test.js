// Document types added by the centre (migration 025): the catalogue turns each
// row into a document definition (parent, signers, required, contract family),
// lists and generation pick them up, the confirmation of a reservation waits
// for the required ones. (Creating them from the page was removed.)
const test = require('node:test');
const assert = require('node:assert/strict');
const { stub, load, fakePool } = require('./helpers/harness');

let st = {};
const pool = fakePool((sql, params) => {
  for (const [match, out] of st.respuestas || []) {
    if (sql.includes(match)) return typeof out === 'function' ? out(sql, params) : out;
  }
  if (sql.startsWith('INSERT')) return { insertId: 50 };
  return [];
});
stub('src/db/pool', pool);

const cat = require('../src/services/documentCatalogue');
const reglas = load('src/services/estadoReglas');
const tipos = load('src/services/tiposDocumento');
const cfg = load('src/services/documentGenerationConfig');

const fila = (extra) => ({
  id_tipo_documento: 20, nombre: 'ANEXO_IV', nombre_mostrar: 'Anexo IV', ambito: 'reserva', generado: 1,
  firma_empresa: 1, firma_centro: 1, firma_alumno: 0, requerido: 1, familia_contrato: 'beca',
  activo: 1, es_sistema: 0, orden: 110, ...extra,
});

test.afterEach(() => cat.setCustomTypes([]));

// ── Catalogue ───────────────────────────────────────────────────────────────

test('a custom type becomes a generated, reviewed definition with its signers and family', () => {
  cat.setCustomTypes([fila(), { ...fila({ nombre: 'CV', es_sistema: 1 }) }]);
  const def = cat.defByClave('ANEXO_IV');
  assert.equal(def.nombre, 'Anexo IV');
  assert.equal(def.custom, true);
  assert.equal(def.generated, true);
  assert.equal(def.requiresReview, true);
  assert.equal(def.required, true);
  assert.equal(def.contractFamily, 'beca');
  assert.deepEqual(def.signers, ['EMPRESA', 'GESTOR']);
  assert.deepEqual(def.actor, { GESTOR: 'review', EMPRESA: 'upload', ALUMNO: 'view' });
  assert.equal(cat.defByClave('CV').custom, undefined, 'system rows stay in the code');
  assert.ok(cat.generatedDefs().some((d) => d.clave === 'ANEXO_IV'), 'it gets a template');
});

test('who sees a custom type depends on where it belongs', () => {
  cat.setCustomTypes([
    fila({ nombre: 'A', nombre_mostrar: 'A', ambito: 'solicitud_alumno', firma_empresa: 0, firma_alumno: 1, familia_contrato: null }),
    fila({ nombre: 'E', nombre_mostrar: 'E', ambito: 'solicitud_empresa', firma_alumno: 0, familia_contrato: null }),
  ]);
  assert.deepEqual(cat.defByClave('A').actor, { GESTOR: 'review', ALUMNO: 'upload', EMPRESA: 'hidden' });
  assert.equal(cat.defByClave('A').requeridoParaValidarAlumno, true);
  assert.ok(cat.requiredForStudentValidation().some((d) => d.clave === 'A'));
  assert.deepEqual(cat.defByClave('E').actor, { GESTOR: 'review', EMPRESA: 'upload', ALUMNO: 'hidden' });
  assert.equal(cat.defByClave('E').requeridoParaValidarAlumno, false);
});

test('a reservation lists the types of its contract family; none of them before the type is set', () => {
  cat.setCustomTypes([fila(), fila({ nombre: 'TODAS', nombre_mostrar: 'Para todas', familia_contrato: null, orden: 120 })]);
  const claves = (tc) => cat.defsFor('reserva', { tipoContrato: tc }).map((d) => d.clave);
  assert.deepEqual(claves('BECA'), ['ANEXO_III', 'CALENDARIO', 'ANEXO_IV', 'TODAS']);
  assert.deepEqual(claves('CONTRATO_DE_FORMACION_EN_ALTERNANCIA'), ['ANEXO_II', 'CALENDARIO', 'TODAS']);
  assert.deepEqual(claves(null), ['CALENDARIO', 'TODAS']);
  assert.equal(cat.familiaContrato('Beca'), 'beca');
  assert.equal(cat.familiaContrato('Convenio'), 'contrato');
  assert.equal(cat.familiaContrato(''), null);
});

test('a switched-off type is no longer offered but keeps its definition', () => {
  cat.setCustomTypes([fila({ activo: 0 })]);
  assert.ok(cat.defByClave('ANEXO_IV').legacy);
  assert.ok(!cat.defsFor('reserva', { tipoContrato: 'BECA' }).some((d) => d.clave === 'ANEXO_IV'));
  assert.ok(!cat.generatedDefs().some((d) => d.clave === 'ANEXO_IV'));
});

// ── Generation data ─────────────────────────────────────────────────────────

test('templates use the fields of their parent; a reservation type checks its family', async () => {
  cat.setCustomTypes([fila()]);
  const c = cfg.generationConfig('ANEXO_IV');
  assert.deepEqual(c.variables, cfg.GENERATION.ANEXO_II.variables);
  assert.ok(cfg.variablesPorAmbito('solicitud_alumno').some((v) => v.nombre === 'dniAlumno' && v.marcador === '<<dniAlumno>>'));
  st = { respuestas: [['FROM dual_reservas r', [{ alumno: 'Ana', tipo_contrato: 'CONVENIO', nombre_mostrar: 'Convenio' }]]] };
  await assert.rejects(c.loadData({ id_reserva: 8 }), (e) => e.status === 400 && /solo corresponde a reservas de beca/.test(e.message));
  st = { respuestas: [['FROM dual_reservas r', [{ alumno: 'Ana', tipo_contrato: 'BECA', nombre_mostrar: 'Beca' }]]] };
  assert.equal((await c.loadData({ id_reserva: 8 })).alumno, 'Ana');
  assert.equal(cfg.generationConfig('EXCEL'), null, 'an uploaded type is not generated');
});

// ── Confirmation ────────────────────────────────────────────────────────────

test('a reservation is confirmed only when every required added document is there, signed and validated', () => {
  cat.setCustomTypes([fila()]);
  const def = cat.defByClave('ANEXO_IV');
  const anexoDef = cat.defByClave('ANEXO_III');
  const reserva = { estado: 'PENDIENTE', id_tipo_contrato: 1, tipo_contrato: 'BECA' };
  const anexo = { id_documento: 3, tiene_archivo: 1, estado_validacion: 'VALIDADO' };
  const firmado = ['EMPRESA', 'GESTOR', 'ALUMNO'].map((rol) => ({ rol, estado: 'FIRMADO' }));
  const confirmar = (extra) => reglas.reservaConfirmable(reserva, null, anexoDef, anexo, firmado, [{ def, ...extra }]);

  assert.equal(confirmar({ row: null, firmas: [] }).code, 'DOCUMENTO_FALTA');
  const fichero = { id_documento: 9, tiene_archivo: 1, estado_validacion: 'PENDIENTE' };
  assert.equal(confirmar({ row: fichero, firmas: [{ rol: 'EMPRESA', estado: 'FIRMADO' }] }).code, 'FIRMAS_PENDIENTES');
  assert.equal(confirmar({ row: fichero, firmas: firmado }).code, 'DOCUMENTO_SIN_VALIDAR');
  assert.equal(confirmar({ row: { ...fichero, estado_validacion: 'VALIDADO' }, firmas: firmado }), null);
});

test('changing beca ↔ contrato is refused while an added document of that family is under review', () => {
  cat.setCustomTypes([fila()]);
  const reserva = { estado: 'PENDIENTE', tipo_contrato: 'BECA' };
  const denied = reglas.tipoContratoCambiable(reserva, 'CONVENIO', [{ clave: 'ANEXO_IV', tiene_archivo: 1, estado_validacion: 'PENDIENTE' }]);
  assert.equal(denied.code, 'ANEXO_EXISTENTE');
  assert.match(denied.error, /«Anexo IV»/);
  assert.equal(reglas.tipoContratoCambiable(reserva, 'CONVENIO', [{ clave: 'ANEXO_IV', tiene_archivo: 1, estado_validacion: 'RECHAZADO' }]), null);
});

// ── API ─────────────────────────────────────────────────────────────────────

test('loading before migration 025 keeps the system types only', async () => {
  st = { respuestas: [['SELECT * FROM dual_tipos_documento', () => { const e = new Error('x'); e.code = 'ER_BAD_FIELD_ERROR'; throw e; }]] };
  const warn = console.warn;
  console.warn = () => {};
  try {
    assert.equal(await tipos.cargar(), 0);
  } finally {
    console.warn = warn;
  }
  assert.equal(cat.allDefs().length, cat.CATALOGUE.length);
});

test('lists: a reservation shows the added type to staff (to generate) and to the company (in preparation)', async () => {
  cat.setCustomTypes([fila()]);
  const wf = load('src/services/documentosWorkflow');
  st = { respuestas: [['WHERE p.es_activa = 1', [{ clave: 'ANEXO_IV' }]]] };
  const reserva = { id_reserva: 8, tipo_contrato_clave: 'BECA', tipo_contrato: 'Beca', estado_reserva: 'PENDIENTE' };
  const staff = await wf.reservaDocumentos(reserva, 'ADMINISTRADOR');
  assert.deepEqual(staff.map((d) => d.clave), ['ANEXO_III', 'CALENDARIO', 'ANEXO_IV']);
  const iv = staff.find((d) => d.clave === 'ANEXO_IV');
  assert.equal(iv.puede_generar, true);
  assert.equal(iv.requerido, true);
  assert.equal(iv.personalizado, true);
  assert.equal(iv.tipo_contrato, 'Beca');

  const empresa = (await wf.reservaDocumentos(reserva, 'EMPRESA')).find((d) => d.clave === 'ANEXO_IV');
  assert.equal(empresa.estado_operativo_label, 'En preparación por el centro');
  assert.equal(empresa.puede_subir, false);
  assert.equal(empresa.falta_plantilla, false);

  const contrato = await wf.reservaDocumentos({ ...reserva, tipo_contrato_clave: 'CONVENIO' }, 'ADMINISTRADOR');
  assert.ok(!contrato.some((d) => d.clave === 'ANEXO_IV'), 'not on a contrato reservation');
});
