// A validated company cannot add ciclos or raise places by itself (SEC-002:
// that would give it students the centre never offered), but it can ASK. The
// request travels inside the company's pending change request
// (dual_empresa_cambios, payload.proposed.ciclos) so the centre reviews data
// and places together; on approval it is applied the way staff would apply it,
// and a new ciclo opens the convenio renewal (migration 026).
//
//   proposed.ciclos = [{ id_especialidad, nombre, desde, cantidad }]
//     desde = places when asked (null for a new ciclo), cantidad = places wanted
const conveniosEmpresa = require("./conveniosEmpresa");
const { recordEvent } = require("./auditLog");
const { HttpError } = require("../db/transaction");
const { MAX_PLAZAS_POR_CICLO, PLAZAS_EXCEDIDAS } = require("./solicitudEmpresaComun");

// Keeps only well-formed entries, one per ciclo (the last one wins).
function leerPeticion(input) {
  if (!Array.isArray(input)) throw new HttpError(400, "Indica los ciclos y las plazas que pedís.");
  const porCiclo = new Map();
  for (const it of input) {
    const id = Number(it?.id_especialidad);
    const cantidad = Number(it?.cantidad);
    if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, "Ciclo no válido.");
    if (!Number.isInteger(cantidad) || cantidad < 1) throw new HttpError(400, "Indica al menos una plaza por ciclo.");
    if (cantidad > MAX_PLAZAS_POR_CICLO) throw new HttpError(400, PLAZAS_EXCEDIDAS);
    porCiclo.set(id, cantidad);
  }
  return porCiclo;
}

// Checks the request against the application now and returns what to store:
// only real enlargements (more places, or a ciclo not yet offered).
async function validarPeticion(conn, idSolicitud, input) {
  const porCiclo = leerPeticion(input);
  if (!porCiclo.size) return [];
  const [ofertas] = await conn.query(
    `SELECT e.id_especialidad, e.nombre, o.cantidad_alumnos
       FROM dual_especialidades e
       LEFT JOIN dual_solicitud_empresa_especialidades o
              ON o.id_especialidad = e.id_especialidad AND o.id_solicitud_empresa = ?
      WHERE e.id_especialidad IN (?)`,
    [idSolicitud, [...porCiclo.keys()]],
  );
  const [activas] = await conn.query(
    "SELECT id_especialidad FROM dual_especialidades WHERE activa = 1 AND id_especialidad IN (?)",
    [[...porCiclo.keys()]],
  );
  const activa = new Set(activas.map((r) => r.id_especialidad));
  const fila = new Map(ofertas.map((r) => [r.id_especialidad, r]));
  const peticion = [];
  for (const [id, cantidad] of porCiclo) {
    const r = fila.get(id);
    if (!r) throw new HttpError(400, "Ciclo no válido.");
    // 0 places = the ciclo was taken out: asking for it again is a new ciclo.
    const desde = r.cantidad_alumnos == null || Number(r.cantidad_alumnos) === 0 ? null : Number(r.cantidad_alumnos);
    if (desde == null && !activa.has(id)) throw new HttpError(400, `El ciclo ${r.nombre} no está disponible.`);
    if (desde != null && cantidad <= desde) {
      throw new HttpError(400, `${r.nombre}: ya tenéis ${desde} plazas. Para pedir menos, cámbialo directamente en la lista.`);
    }
    peticion.push({ id_especialidad: id, nombre: r.nombre, desde, cantidad });
  }
  return peticion.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

// Rows for the change-request diff the centre and the company see.
function filasDiff(ciclos) {
  return (ciclos || []).map((c) =>
    c.desde == null
      ? { field: `ciclo:${c.id_especialidad}`, label: `Nuevo ciclo: ${c.nombre}`, actual: "—", solicitado: `${c.cantidad} ${c.cantidad === 1 ? "plaza" : "plazas"}` }
      : { field: `ciclo:${c.id_especialidad}`, label: `Plazas de ${c.nombre}`, actual: String(c.desde), solicitado: String(c.cantidad) },
  );
}

// Applies an approved request inside the approval transaction. Places are
// only ever raised here (if the company lowered them since, the request's
// number still wins, it is what the centre just approved). Returns the
// convenio renewal to announce after commit, or null.
async function aplicarPeticion(conn, idSolicitud, ciclos, user) {
  if (!ciclos?.length) return null;
  const antes = await conveniosEmpresa.ciclosDe(conn, idSolicitud);
  for (const c of ciclos) {
    const [[oferta]] = await conn.query(
      `SELECT id_solicitud_empresa_especialidad AS id, cantidad_alumnos
         FROM dual_solicitud_empresa_especialidades
        WHERE id_solicitud_empresa = ? AND id_especialidad = ?
        FOR UPDATE`,
      [idSolicitud, c.id_especialidad],
    );
    const antesN = oferta ? Number(oferta.cantidad_alumnos) : 0;
    if (c.cantidad <= antesN) continue;
    if (antesN === 0) {
      const [[esp]] = await conn.query("SELECT nombre FROM dual_especialidades WHERE id_especialidad = ? AND activa = 1", [c.id_especialidad]);
      if (!esp) throw new HttpError(409, `El ciclo ${c.nombre} ya no está disponible. Rechaza la petición indicando el motivo.`);
    }
    if (oferta) {
      await conn.query("UPDATE dual_solicitud_empresa_especialidades SET cantidad_alumnos = ? WHERE id_solicitud_empresa_especialidad = ?", [c.cantidad, oferta.id]);
      await recordEvent(conn, {
        entidad: "OFERTA", id: oferta.id, accion: "CUPO", antes: String(antesN), despues: String(c.cantidad), user,
        detalle: { id_solicitud_empresa: idSolicitud, peticion_empresa: true },
      });
    } else {
      const [ins] = await conn.query(
        "INSERT INTO dual_solicitud_empresa_especialidades (id_solicitud_empresa, id_especialidad, cantidad_alumnos) VALUES (?, ?, ?)",
        [idSolicitud, c.id_especialidad, c.cantidad],
      );
      await recordEvent(conn, {
        entidad: "OFERTA", id: ins.insertId, accion: "ALTA", despues: String(c.cantidad), user,
        detalle: { id_solicitud_empresa: idSolicitud, id_especialidad: c.id_especialidad, peticion_empresa: true },
      });
    }
  }
  // New ciclos (or ones brought back from 0) change what the convenio covers.
  return conveniosEmpresa.renovarSiCambianCiclos(conn, { idSolicitud, antes, user });
}

module.exports = { validarPeticion, filasDiff, aplicarPeticion, leerPeticion };
