// Migration 035 (withdrawn change requests kept as RETIRADO) — end-to-end on
// the ISOLATED verification database <DBNAME>_verify (decision D8), never on
// DBNAME.
//
//   DB_INTEGRATION=1 node --test test/db/stage035.db.test.js
//
// Rebuilds <DBNAME>_verify up to 034, applies 035 and checks: the
// application's account marks a pending request RETIRADO, which frees the
// one-pending-per-application slot (skipped when the verification database
// has no company application); an unknown state is refused; the rollback
// restores the 034 schema.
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
let schema034;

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

test.before(async () => {
  if (!enabled) return;
  const created = verifyDb('create', '--to', '034');
  assert.ok(created.ok, created.out);
  const { connect } = require('../../scripts/lib/connect');
  conn = await connect(VERIFY);
  schemaDump = require('../../scripts/lib/schemaDump');
  schema034 = await dump();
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

test('035 applies: RETIRADO is a valid state, anything else is refused', opts, async () => {
  const r = verifyDb('migrate', '--to', '035');
  assert.ok(r.ok, r.out);
  const chk = await one(conn,
    "SELECT CHECK_CLAUSE AS c FROM information_schema.CHECK_CONSTRAINTS WHERE CONSTRAINT_SCHEMA = ? AND CONSTRAINT_NAME = 'chk_dec_estado'", [VERIFY]);
  assert.match(chk.c, /RETIRADO/);
});

test("the application's account withdraws a pending request; the slot is free again", opts, async (t) => {
  const sol = await one(conn, 'SELECT id_solicitud_empresa, id_empresa FROM dual_solicitudes_empresa LIMIT 1');
  const usr = await one(conn, 'SELECT id_usuario FROM dual_usuarios LIMIT 1');
  if (!sol || !usr) return t.skip('la base de verificación no tiene solicitudes de empresa');
  const nuevo = () => app.query(
    `INSERT INTO dual_empresa_cambios (id_solicitud_empresa, id_empresa, id_usuario_solicitante, payload, estado)
     VALUES (?, ?, ?, '{"proposed":{}}', 'PENDIENTE')`, [sol.id_solicitud_empresa, sol.id_empresa, usr.id_usuario]);
  const [ins] = await nuevo();
  await app.query(
    "UPDATE dual_empresa_cambios SET estado = 'RETIRADO', fecha_resolucion = NOW(), id_usuario_resolutor = ? WHERE id_cambio = ?",
    [usr.id_usuario, ins.insertId]);
  const [otro] = await nuevo();
  assert.ok(otro.insertId > ins.insertId, 'a new pending request fits after a withdrawn one');
  const malo = await sqlError(app.query("UPDATE dual_empresa_cambios SET estado = 'RARO' WHERE id_cambio = ?", [otro.insertId]));
  assert.match(String(malo), /chk_dec_estado/);
  await conn.query('DELETE FROM dual_empresa_cambios WHERE id_cambio IN (?, ?)', [ins.insertId, otro.insertId]);
});

test('the rollback restores the 034 schema and 035 applies again', opts, async () => {
  const back = verifyDb('rollback', '035');
  assert.ok(back.ok, back.out);
  const diff = schemaDump.diffSchemas(schema034, await dump());
  assert.equal(diff.length, 0, JSON.stringify(diff).slice(0, 2000));
  const again = verifyDb('migrate', '--to', '035');
  assert.ok(again.ok, again.out);
});
