// Migration 034 (routine owner, dates, email log, descriptions) — end-to-end
// on the ISOLATED verification database <DBNAME>_verify (decision D8), never
// on DBNAME.
//
//   DB_INTEGRATION=1 node --test test/db/stage034.db.test.js
//   (KEEP_VERIFY=1 keeps the verification database afterwards)
//
// Rebuilds <DBNAME>_verify up to 033, applies 034 and checks: routines,
// triggers and the view belong to the locked account; the application's own
// account still calls a function and fires a trigger through it; new rows get
// their dates; the email log refuses an unknown state; every dual_* column is
// described; the rollback restores the 033 schema and 034 applies again.
// Tests run in order and depend on each other.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });
const BASE = process.env.DBNAME;
const VERIFY = `${BASE}_verify`;
const enabled = process.env.DB_INTEGRATION === '1' && process.env.NODE_ENV !== 'production'
  && Boolean(BASE) && !/_verify$/.test(BASE);
const opts = { skip: enabled ? false : 'DB_INTEGRATION=1 no definido' };
const BACKEND = path.join(__dirname, '..', '..');

let conn;
let app;
let schemaDump;
let schema033;

function verifyDb(...args) {
  const r = spawnSync(process.execPath, [path.join(BACKEND, 'scripts', 'verifyDb.js'), ...args], {
    env: { ...process.env, DBNAME: BASE }, encoding: 'utf8',
  });
  return { ok: r.status === 0, out: `${r.stdout}${r.stderr}` };
}

async function sqlError(promise) {
  try {
    await promise;
  } catch (err) {
    return err.sqlMessage || err.message;
  }
  return null;
}

async function one(c, sql, params = []) {
  const [rows] = await c.query(sql, params);
  return rows[0] || null;
}

async function dump() {
  const { connect } = require('../../scripts/lib/connect');
  const c = await connect(null);
  try {
    return await schemaDump.dumpSchema(c, VERIFY, { exclude: ['schema_migrations'] });
  } finally {
    await c.end();
  }
}

const propietarios = async () => {
  const [rows] = await conn.query(
    `SELECT DEFINER AS d FROM information_schema.ROUTINES WHERE ROUTINE_SCHEMA = ?
     UNION SELECT DEFINER FROM information_schema.TRIGGERS WHERE TRIGGER_SCHEMA = ?
     UNION SELECT DEFINER FROM information_schema.VIEWS WHERE TABLE_SCHEMA = ?`,
    [VERIFY, VERIFY, VERIFY],
  );
  return rows.map((r) => r.d);
};

test.before(async () => {
  if (!enabled) return;
  const created = verifyDb('create', '--to', '033');
  assert.ok(created.ok, created.out);
  const { connect } = require('../../scripts/lib/connect');
  conn = await connect(VERIFY);
  schemaDump = require('../../scripts/lib/schemaDump');
  schema033 = await dump();
  const mysql = require('mysql2/promise');
  app = await mysql.createConnection({
    host: process.env.DBHOST, port: process.env.DBPORT ? Number(process.env.DBPORT) : undefined,
    user: process.env.DBUSER, password: process.env.DBPASS, database: VERIFY,
  });
});

test.after(async () => {
  if (!enabled) return;
  await app?.end();
  await conn?.end();
  if (process.env.KEEP_VERIFY !== '1') verifyDb('drop');
});

test('034 applies; routines, triggers and the view belong to the locked account', opts, async () => {
  const r = verifyDb('migrate', '--to', '034');
  assert.ok(r.ok, r.out);
  assert.deepEqual(await propietarios(), ['fpdual_rutinas@localhost']);
  const cuenta = await one(conn, "SELECT account_locked FROM mysql.user WHERE user = 'fpdual_rutinas' AND host = 'localhost'");
  assert.equal(cuenta.account_locked, 'Y', 'nobody signs in with it');
});

test("the application's account still works through the new owner", opts, async () => {
  const id = await one(app, "SELECT fn_id_estado_reserva('PENDIENTE') AS id");
  assert.ok(Number(id.id) > 0);
  // A user row fires trg_dual_usuarios_bi_role_links, which runs as the owner.
  const msg = await sqlError(app.query(
    `INSERT INTO dual_usuarios (nombre_mostrar, password_hash, id_rol)
     VALUES ('Sintético', 'x', (SELECT id_rol FROM dual_roles WHERE nombre = 'EMPRESA'))`,
  ));
  assert.match(String(msg), /debe estar vinculado a un contacto/);
  const [ins] = await app.query(
    `INSERT INTO dual_usuarios (nombre_mostrar, email, password_hash, id_rol)
     VALUES ('Gestor sintético', 'gestor034@verify.test', 'x', (SELECT id_rol FROM dual_roles WHERE nombre = 'COORDINADOR'))`,
  );
  const u = await one(conn, 'SELECT creado_en, ultimo_acceso_en FROM dual_usuarios WHERE id_usuario = ?', [ins.insertId]);
  assert.ok(u.creado_en, 'new accounts get their date');
  assert.equal(u.ultimo_acceso_en, null);
});

test('reservations have their dates; the email log refuses an unknown state and keeps resends when a user goes', opts, async () => {
  const cols = await conn.query(
    "SELECT COLUMN_NAME, COLUMN_DEFAULT, EXTRA FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'dual_reservas' AND COLUMN_NAME IN ('creado_en', 'actualizado_en') ORDER BY COLUMN_NAME",
    [VERIFY],
  );
  const [creado, actualizado] = ['creado_en', 'actualizado_en'].map((n) => cols[0].find((c) => c.COLUMN_NAME === n));
  assert.equal(creado.COLUMN_DEFAULT, 'CURRENT_TIMESTAMP');
  assert.match(actualizado.EXTRA, /on update CURRENT_TIMESTAMP/i);
  const malo = await sqlError(conn.query(
    "INSERT INTO dual_correo_envios (clave_plantilla, destinatario, asunto, modo, estado) VALUES ('documento_rechazado', 'a@b.test', 'x', 'log', 'RARO')",
  ));
  assert.match(String(malo), /chk_dce_estado/);
  const fk = await one(conn,
    "SELECT DELETE_RULE FROM information_schema.REFERENTIAL_CONSTRAINTS WHERE CONSTRAINT_SCHEMA = ? AND CONSTRAINT_NAME = 'fk_dce_usuario'", [VERIFY]);
  assert.equal(fk.DELETE_RULE, 'SET NULL');
});

test('every dual_* table and column is described', opts, async () => {
  const [sin] = await conn.query(
    `SELECT CONCAT(TABLE_NAME, '.', COLUMN_NAME) AS c FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = ? AND TABLE_NAME LIKE 'dual\\_%' AND COLUMN_COMMENT = ''`, [VERIFY]);
  assert.deepEqual(sin.map((r) => r.c), []);
  const [tablas] = await conn.query(
    "SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = ? AND TABLE_TYPE = 'BASE TABLE' AND TABLE_NAME LIKE 'dual\\_%' AND TABLE_COMMENT = ''", [VERIFY]);
  assert.deepEqual(tablas, []);
});

test('the rollback restores the 033 schema and 034 applies again', opts, async () => {
  const back = verifyDb('rollback', '034');
  assert.ok(back.ok, back.out);
  const diff = schemaDump.diffSchemas(schema033, await dump());
  assert.equal(diff.length, 0, JSON.stringify(diff).slice(0, 2000));
  assert.ok(!(await propietarios()).includes('fpdual_rutinas@localhost'));
  const again = verifyDb('migrate', '--to', '034');
  assert.ok(again.ok, again.out);
});
