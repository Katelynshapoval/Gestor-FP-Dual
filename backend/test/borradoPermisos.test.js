// The application's database account may DELETE only from the tables listed
// in scripts/cuentaApp.js (BORRADO). A `DELETE FROM` on any other table works
// in tests (they use a fake pool) and fails on the real database, so every
// one in src/ must name a listed table.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const SRC = path.join(__dirname, '..', 'src');

function ficheros(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return ficheros(p);
    return e.name.endsWith('.js') ? [p] : [];
  });
}

test('every DELETE FROM in src/ is on a table the application account may delete from', () => {
  const cuenta = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'cuentaApp.js'), 'utf8');
  const lista = cuenta.match(/const BORRADO = \[([^\]]*)\]/);
  assert.ok(lista, 'BORRADO not found in cuentaApp.js');
  const permitidas = new Set([...lista[1].matchAll(/'([a-z_]+)'/g)].map((m) => m[1]));

  const usadas = new Map();
  for (const f of ficheros(SRC)) {
    for (const m of fs.readFileSync(f, 'utf8').matchAll(/DELETE\s+FROM\s+`?([a-z_]+)`?/gi)) {
      usadas.set(m[1], path.relative(SRC, f));
    }
  }
  assert.ok(usadas.size > 0);
  const faltan = [...usadas].filter(([t]) => !permitidas.has(t)).map(([t, f]) => `${t} (${f})`);
  assert.deepEqual(faltan, [], 'add these tables to BORRADO in scripts/cuentaApp.js and run it again');
});
