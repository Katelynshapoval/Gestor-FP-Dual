// Changing a company's principal coordinator to one of its tutors.
//
// The coordinator receives the portal's notices and gives the company
// account its name; the login stays the CIF. Staff change it at once; a
// company asks for it and the centre approves it with the rest of its
// pending changes (dual_empresa_cambios, payload.proposed.coordinador).
// Only the application of the active convocatoria changes: earlier years
// keep the coordinator they had. The previous coordinator stays as an
// ordinary tutor, who can then be edited or deactivated.
const { HttpError } = require('../db/transaction');
const { recordEvent } = require('./auditLog');

// The company's application in the active convocatoria, locked.
async function solicitudActiva(conn, idEmpresa) {
  const [rows] = await conn.query(
    `SELECT se.id_solicitud_empresa, se.id_coordinador_empresa
       FROM dual_solicitudes_empresa se
       JOIN dual_convocatorias c ON c.id_convocatoria = se.id_convocatoria
      WHERE se.id_empresa = ? AND c.activa = 1
      FOR UPDATE`,
    [idEmpresa],
  );
  if (!rows[0]) throw new HttpError(400, 'La empresa no tiene solicitud en la convocatoria activa.');
  return rows[0];
}

// The tutor that would become coordinator, checked: active, of this
// company, not already the coordinator, with the email the notices go to
// and the DNI/NIE the documents need.
async function candidato(conn, idSolicitud, idEmpresaTutor) {
  const [[sol]] = await conn.query(
    `SELECT se.id_solicitud_empresa, se.id_empresa, se.id_coordinador_empresa, c.nombre AS coordinador_actual
       FROM dual_solicitudes_empresa se
       JOIN ge_contactos c ON c.idcontacto = se.id_coordinador_empresa
      WHERE se.id_solicitud_empresa = ?
      FOR UPDATE`,
    [idSolicitud],
  );
  if (!sol) throw new HttpError(404, 'Solicitud de empresa no encontrada.');
  const [[t]] = await conn.query(
    `SELECT t.id_empresa_tutor, t.id_contacto, t.activo, c.nombre, c.email, c.dni
       FROM dual_empresa_tutores t
       JOIN ge_contactos c ON c.idcontacto = t.id_contacto
      WHERE t.id_empresa_tutor = ? AND t.id_empresa = ?
      FOR UPDATE`,
    [idEmpresaTutor, sol.id_empresa],
  );
  if (!t) throw new HttpError(404, 'Ese tutor no es de esta empresa.');
  if (Number(t.id_contacto) === Number(sol.id_coordinador_empresa)) {
    throw new HttpError(409, `${t.nombre} ya es el coordinador principal.`);
  }
  if (!Number(t.activo)) throw new HttpError(400, `${t.nombre} está desactivado: reactívalo antes.`);
  if (!t.email || !t.dni) {
    throw new HttpError(400, `A ${t.nombre} le falta el email o el DNI/NIE: complétalos con «Editar» antes.`);
  }
  return { sol, tutor: t };
}

// Applies the change inside the caller's transaction. Returns the new name.
async function aplicar(conn, idSolicitud, idEmpresaTutor, user) {
  const { sol, tutor } = await candidato(conn, idSolicitud, idEmpresaTutor);
  await conn.query(
    'UPDATE dual_solicitudes_empresa SET id_coordinador_empresa = ? WHERE id_solicitud_empresa = ?',
    [tutor.id_contacto, idSolicitud],
  );
  // The company account follows its coordinator (name shown, password reset
  // email); it signs in with the CIF as before.
  await conn.query(
    `UPDATE dual_usuarios u
       JOIN dual_roles r ON r.id_rol = u.id_rol
        SET u.id_contacto = ?, u.nombre_mostrar = ?
      WHERE u.id_contacto = ? AND r.nombre = 'EMPRESA'`,
    [tutor.id_contacto, tutor.nombre, sol.id_coordinador_empresa],
  );
  await recordEvent(conn, {
    entidad: 'SOLICITUD_EMPRESA', id: idSolicitud, accion: 'CAMBIAR_COORDINADOR', user,
    detalle: { id_empresa: sol.id_empresa, id_empresa_tutor: tutor.id_empresa_tutor },
  });
  return tutor.nombre;
}

// The row the centre sees in the request.
function filaDiff(coordinador, actual) {
  if (!coordinador) return [];
  return [{ field: 'coordinador', label: 'Coordinador principal', actual: actual || '—', solicitado: coordinador.nombre }];
}

module.exports = { solicitudActiva, candidato, aplicar, filaDiff };
