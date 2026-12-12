// Company data and data-change requests of an application: the company asks
// for a change (copy-on-write, empresaDatos), staff approve or reject it, and
// staff can edit the data directly.
const pool = require("../db/pool");
const empresaDatos = require("./empresaDatos");
const {
  sendSqlError,
} = require("../helpers/dbHelpers");
const {
  resolveSolicitudForUser,
} = require("./solicitudEmpresaComun");
const { resolverEdicion, MENSAJE_CONFLICTO } = require("./edicionConcurrente");
const ampliacion = require("./solicitudEmpresaAmpliacion");
const conveniosEmpresa = require("./conveniosEmpresa");
const { HttpError } = require("../db/transaction");
const { generarConvenio } = require("./solicitudEmpresaComun");
const coordinadorEmpresa = require("./coordinadorEmpresa");

// proposed = the company's data fields + `ciclos` (more places / new ciclos,
// see solicitudEmpresaAmpliacion.js) + `coordinador` (one of its tutors as
// principal coordinator, coordinadorEmpresa.js). The data part goes through
// empresaDatos.
const separar = (proposed = {}) => {
  const { ciclos, coordinador, ...datos } = proposed || {};
  return {
    ciclos: Array.isArray(ciclos) && ciclos.length ? ciclos : null,
    coordinador: coordinador?.id_empresa_tutor ? coordinador : null,
    datos,
  };
};

// A pending request with nothing left to ask is marked withdrawn, not
// deleted: the history keeps it and the app account needs no DELETE (035).
const retirar = (conn, idCambio, user) =>
  conn.query(
    `UPDATE dual_empresa_cambios
        SET estado = ?, fecha_resolucion = NOW(), id_usuario_resolutor = ?
      WHERE id_cambio = ? AND estado = ?`,
    [empresaDatos.ESTADOS_CAMBIO.RETIRADO, user?.id || null, idCambio, empresaDatos.ESTADOS_CAMBIO.PENDIENTE],
  );

// What a request keeps besides its data when the data part is rewritten.
const extras = ({ ciclos, coordinador }) => ({ ...(ciclos ? { ciclos } : {}), ...(coordinador ? { coordinador } : {}) });

async function transportLabelMap(conn) {
  const [rows] = await conn.query(
    `SELECT
       id_transporte,
       nombre,
       nombre_mostrar
     FROM dual_transportes`,
  );

  const map = {};

  rows.forEach((r) => {
    map[r.id_transporte] = r.nombre_mostrar || r.nombre;
  });

  return map;
}

function presentCambio(row, actualSnap, labels) {
  const payload = empresaDatos.parsePayload(row.payload) || {};
  const proposed = payload.proposed || {};
  const { ciclos, coordinador, datos } = separar(proposed);

  return {
    id_cambio: row.id_cambio,
    id_solicitud_empresa: row.id_solicitud_empresa,
    estado: row.estado,
    fecha_solicitud: row.fecha_solicitud,
    fecha_resolucion: row.fecha_resolucion,
    motivo: row.motivo,
    proposed,
    snapshot: payload.snapshot || {},
    diff: [
      ...empresaDatos.buildDiff(actualSnap, datos, labels),
      ...ampliacion.filasDiff(ciclos),
      ...coordinadorEmpresa.filaDiff(coordinador, actualSnap?.nombreCoordinador),
    ],
  };
}

exports.getDatos = async function (req, res) {
  const id = parseInt(req.params.id, 10);

  const { datos, error } = await resolveSolicitudForUser(req, id);

  if (error) {
    return res.status(error.status).json({ error: error.message });
  }

  return res.json(datos);
};

exports.putDatos = async function (req, res) {
  const id = parseInt(req.params.id, 10);

  const { datos, error } = await resolveSolicitudForUser(req, id);

  if (error) {
    return res.status(error.status).json({ error: error.message });
  }

  if (!datos.convocatoria_activa) {
    return res.status(400).json({
      error: "Solo se pueden editar los datos de la convocatoria activa.",
    });
  }

  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const proposedAll = empresaDatos.sanitizeProposed(req.body, {
      allowCif: true,
    });

    // Compared with the data as it is now, under lock (another admin may have
    // saved since `datos` was read): only the fields this form changed are
    // applied, and a field both changed is a conflict (edicionConcurrente).
    const esperadoRaw = req.body?.esperado;
    const esperado = esperadoRaw && typeof esperadoRaw === "object" && !Array.isArray(esperadoRaw)
      ? empresaDatos.sanitizeProposed(esperadoRaw, { allowCif: true })
      : null;
    const live = await empresaDatos.loadEmpresaDatos(conn, id);
    const liveSnap = empresaDatos.pickSnapshot(live || datos);
    const { aplicar, conflictos } = resolverEdicion({
      esperado,
      propuesto: proposedAll,
      live: liveSnap,
      diff: empresaDatos.diffProposed,
      conflictos: empresaDatos.detectConflicts,
    });

    if (conflictos.length) {
      await conn.rollback();

      return res.status(409).json({
        error: MENSAJE_CONFLICTO,
        code: "DATOS_CAMBIADOS",
        conflictos: conflictos.map((c) => ({ field: c.field, label: c.label })),
      });
    }

    const proposed = empresaDatos.diffProposed(liveSnap, aplicar);

    if (!Object.keys(proposed).length) {
      await conn.rollback();

      return res
        .status(400)
        .json({ error: "No hay cambios respecto a los datos actuales." });
    }

    await empresaDatos.applyEmpresaDatos(conn, datos, proposed, {
      allowCif: true,
    });

    await conn.commit();

    const updated = await empresaDatos.loadEmpresaDatosRead(pool, id);

    return res.json({
      message: "Datos de la empresa actualizados.",
      datos: updated,
    });
  } catch (err) {
    await conn.rollback();

    if (err.status) {
      return res.status(err.status).json({ error: err.message });
    }

    return sendSqlError(res, err);
  } finally {
    conn.release();
  }
};

exports.getCambio = async function (req, res) {
  const id = parseInt(req.params.id, 10);

  const { datos, error } = await resolveSolicitudForUser(req, id);

  if (error) {
    return res.status(error.status).json({ error: error.message });
  }

  const [pend] = await pool.query(
    `SELECT *
     FROM dual_empresa_cambios
     WHERE id_solicitud_empresa = ?
       AND estado = ?
     ORDER BY id_cambio DESC
     LIMIT 1`,
    [id, empresaDatos.ESTADOS_CAMBIO.PENDIENTE],
  );

  const [ultimo] = await pool.query(
    `SELECT *
     FROM dual_empresa_cambios
     WHERE id_solicitud_empresa = ?
       AND estado IN (?, ?)
     ORDER BY
       COALESCE(fecha_resolucion, fecha_solicitud) DESC,
       id_cambio DESC
     LIMIT 1`,
    [id, empresaDatos.ESTADOS_CAMBIO.APROBADO, empresaDatos.ESTADOS_CAMBIO.RECHAZADO],
  );

  const labels = await transportLabelMap(pool);
  const actualSnap = empresaDatos.pickSnapshot(datos);

  return res.json({
    pending: pend[0] ? presentCambio(pend[0], actualSnap, labels) : null,
    ultimo: ultimo[0] ? presentCambio(ultimo[0], actualSnap, labels) : null,
  });
};

exports.upsertCambio = async function (req, res) {
  const id = parseInt(req.params.id, 10);

  const { datos, error } = await resolveSolicitudForUser(req, id);

  if (error) {
    return res.status(error.status).json({ error: error.message });
  }

  if (!datos.convocatoria_activa) {
    return res.status(400).json({
      error: "Solo se pueden solicitar cambios sobre la convocatoria activa.",
    });
  }

  if ("cif" in (req.body || {})) {
    return res
      .status(403)
      .json({ error: "El CIF no se puede modificar desde la empresa." });
  }

  const proposedAll = empresaDatos.sanitizeProposed(req.body, {
    allowCif: false,
  });

  const snapshot = empresaDatos.pickSnapshot(datos);

  const proposed = empresaDatos.diffProposed(snapshot, proposedAll);

  if (!Object.keys(proposed).length) {
    return res
      .status(400)
      .json({ error: "No hay cambios respecto a los datos actuales." });
  }

  const invalid = empresaDatos.validateMerged(
    {
      ...snapshot,
      ...proposed,
    },
    {
      allowCif: false,
      changed: Object.keys(proposed),
    },
  );

  if (invalid) {
    return res.status(400).json({ error: invalid });
  }

  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const [pend] = await conn.query(
      `SELECT id_cambio, payload
       FROM dual_empresa_cambios
       WHERE id_solicitud_empresa = ?
         AND estado = ?
       FOR UPDATE`,
      [id, empresaDatos.ESTADOS_CAMBIO.PENDIENTE],
    );

    // A request for more places or a new coordinator sent earlier stays in
    // the pending change.
    const pendientes = pend[0] ? extras(separar(empresaDatos.parsePayload(pend[0].payload)?.proposed)) : {};

    const payload = JSON.stringify({
      proposed: { ...proposed, ...pendientes },
      snapshot,
    });

    let idCambio;

    if (pend[0]) {
      await conn.query(
        `UPDATE dual_empresa_cambios
         SET
           payload = ?,
           fecha_solicitud = NOW(),
           motivo = NULL
         WHERE id_cambio = ?`,
        [payload, pend[0].id_cambio],
      );

      idCambio = pend[0].id_cambio;
    } else {
      const [ins] = await conn.query(
        `INSERT INTO dual_empresa_cambios (
           id_solicitud_empresa,
           id_empresa,
           id_usuario_solicitante,
           payload,
           estado
         )
         VALUES (?, ?, ?, ?, ?)`,
        [
          id,
          datos.id_empresa,
          req.user.id,
          payload,
          empresaDatos.ESTADOS_CAMBIO.PENDIENTE,
        ],
      );

      idCambio = ins.insertId;
    }

    await conn.commit();

    const labels = await transportLabelMap(pool);

    const [row] = await pool.query(
      "SELECT * FROM dual_empresa_cambios WHERE id_cambio = ?",
      [idCambio],
    );

    return res.status(pend[0] ? 200 : 201).json({
      message: "Cambios enviados para revisión",
      cambio: presentCambio(row[0], snapshot, labels),
    });
  } catch (err) {
    await conn.rollback();
    return sendSqlError(res, err);
  } finally {
    conn.release();
  }
};

exports.aprobarCambio = async function (req, res) {
  const id = parseInt(req.params.id, 10);
  const idCambio = parseInt(req.params.idCambio, 10);

  const confirmarConflicto = Boolean(req.body?.confirmar_conflicto);

  const { error } = await resolveSolicitudForUser(req, id);

  if (error) {
    return res.status(error.status).json({ error: error.message });
  }

  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const [rows] = await conn.query(
      `SELECT *
       FROM dual_empresa_cambios
       WHERE id_cambio = ?
         AND id_solicitud_empresa = ?
       FOR UPDATE`,
      [idCambio, id],
    );

    const cambio = rows[0];

    if (!cambio) {
      await conn.rollback();

      return res
        .status(404)
        .json({ error: "Solicitud de cambio no encontrada." });
    }

    if (cambio.estado !== empresaDatos.ESTADOS_CAMBIO.PENDIENTE) {
      await conn.rollback();

      return res
        .status(409)
        .json({ error: "Otra persona acaba de resolver esta solicitud de cambio.", code: "CAMBIO_RESUELTO" });
    }

    const payload = empresaDatos.parsePayload(cambio.payload) || {};

    const { ciclos, coordinador, datos: proposed } = separar(payload.proposed);
    const snapshot = payload.snapshot || {};

    const live = await empresaDatos.loadEmpresaDatos(conn, id);

    const liveSnap = empresaDatos.pickSnapshot(live);

    const conflictos = empresaDatos.detectConflicts(
      snapshot,
      liveSnap,
      proposed,
    );

    if (conflictos.length && !confirmarConflicto) {
      await conn.rollback();

      const labels = await transportLabelMap(pool);

      return res.status(409).json({
        error:
          "Los datos actuales han cambiado desde que se envió la solicitud.",
        conflictos: conflictos.map((c) => ({
          ...c,
          label: empresaDatos.FIELD_DEFS[c.field]?.label || c.field,
        })),
        diff: [...empresaDatos.buildDiff(liveSnap, proposed, labels), ...ampliacion.filasDiff(ciclos)],
        requires_confirm: true,
      });
    }

    if (Object.keys(proposed).length) {
      await empresaDatos.applyEmpresaDatos(conn, live, proposed, {
        allowCif: false,
      });
    }

    // More places / new ciclos the company asked for; a new ciclo opens the
    // convenio renewal, announced after commit.
    const renovacion = await ampliacion.aplicarPeticion(conn, id, ciclos, req.user);

    // A new principal coordinator, after the data (which may edit the old one).
    if (coordinador) await coordinadorEmpresa.aplicar(conn, id, coordinador.id_empresa_tutor, req.user);

    await conn.query(
      `UPDATE dual_empresa_cambios
       SET
         estado = ?,
         fecha_resolucion = NOW(),
         id_usuario_resolutor = ?,
         motivo = NULL
       WHERE id_cambio = ?`,
      [empresaDatos.ESTADOS_CAMBIO.APROBADO, req.user.id, idCambio],
    );

    await conn.commit();

    if (renovacion) {
      conveniosEmpresa.despuesDeAbrir(id, { generar: generarConvenio(req.user.id), ...renovacion })
        .catch((err) => console.error("[convenio] renovación:", err.message));
    }

    const updated = await empresaDatos.loadEmpresaDatosRead(pool, id);

    return res.json({
      message: renovacion
        ? "Cambios aprobados y aplicados. Como cambian los ciclos, la empresa tendrá que firmar un convenio nuevo."
        : "Cambios aprobados y aplicados.",
      convenio_renovado: Boolean(renovacion),
      datos: updated,
    });
  } catch (err) {
    await conn.rollback();

    if (err.status) {
      return res.status(err.status).json({ error: err.message });
    }

    return sendSqlError(res, err);
  } finally {
    conn.release();
  }
};

exports.rechazarCambio = async function (req, res) {
  const id = parseInt(req.params.id, 10);
  const idCambio = parseInt(req.params.idCambio, 10);

  const motivo = String(req.body?.motivo || "").trim();

  if (!motivo) {
    return res
      .status(400)
      .json({ error: "Debe indicar el motivo del rechazo." });
  }

  const { error } = await resolveSolicitudForUser(req, id);

  if (error) {
    return res.status(error.status).json({ error: error.message });
  }

  const [rows] = await pool.query(
    `SELECT id_cambio, estado
     FROM dual_empresa_cambios
     WHERE id_cambio = ?
       AND id_solicitud_empresa = ?`,
    [idCambio, id],
  );

  if (!rows[0]) {
    return res
      .status(404)
      .json({ error: "Solicitud de cambio no encontrada." });
  }

  if (rows[0].estado !== empresaDatos.ESTADOS_CAMBIO.PENDIENTE) {
    return res
      .status(409)
      .json({ error: "Otra persona acaba de resolver esta solicitud de cambio.", code: "CAMBIO_RESUELTO" });
  }

  // Only a change still PENDIENTE is rejected: if someone resolved it in the
  // meantime, nothing is overwritten and the answer says so.
  const [upd] = await pool.query(
    `UPDATE dual_empresa_cambios
     SET
       estado = ?,
       fecha_resolucion = NOW(),
       id_usuario_resolutor = ?,
       motivo = ?
     WHERE id_cambio = ?
       AND estado = ?`,
    [empresaDatos.ESTADOS_CAMBIO.RECHAZADO, req.user.id, motivo, idCambio, empresaDatos.ESTADOS_CAMBIO.PENDIENTE],
  );
  if (!upd.affectedRows) {
    return res.status(409).json({ error: "Otra persona acaba de resolver esta solicitud de cambio.", code: "CAMBIO_RESUELTO" });
  }

  return res.json({
    message: "Solicitud de cambio rechazada.",
  });
};

// POST /solicitudes/empresa/:id/ampliacion  { ciclos: [{ id_especialidad, cantidad }] }
// A validated company asks for more places or a new ciclo. Stored in its
// pending change request (created if there is none, kept with any data
// changes already asked for); an empty list withdraws the request.
exports.pedirAmpliacion = async function (req, res) {
  const id = parseInt(req.params.id, 10);
  const { datos, error } = await resolveSolicitudForUser(req, id);
  if (error) return res.status(error.status).json({ error: error.message });
  if (!datos.convocatoria_activa) {
    return res.status(400).json({ error: "Solo se puede pedir sobre la convocatoria activa." });
  }
  if (datos.estado_validacion !== "VALIDADO") {
    return res.status(400).json({ error: "Vuestra solicitud aún no está validada: cambiad los ciclos y las plazas directamente." });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const peticion = await ampliacion.validarPeticion(conn, id, req.body?.ciclos);
    const [pend] = await conn.query(
      `SELECT id_cambio, payload FROM dual_empresa_cambios
        WHERE id_solicitud_empresa = ? AND estado = ? FOR UPDATE`,
      [id, empresaDatos.ESTADOS_CAMBIO.PENDIENTE],
    );
    const previo = pend[0] ? empresaDatos.parsePayload(pend[0].payload) || {} : {};
    const { datos: datosPedidos, coordinador: coordinadorPedido } = separar(previo.proposed);
    const proposed = { ...datosPedidos, ...extras({ ciclos: peticion.length ? peticion : null, coordinador: coordinadorPedido }) };
    const vacio = !Object.keys(proposed).length;

    let idCambio = pend[0]?.id_cambio || null;
    if (pend[0] && vacio) {
      // Nothing left to review: the pending request is withdrawn.
      await retirar(conn, idCambio, req.user);
      idCambio = null;
    } else if (pend[0]) {
      await conn.query(
        "UPDATE dual_empresa_cambios SET payload = ?, fecha_solicitud = NOW(), motivo = NULL WHERE id_cambio = ?",
        [JSON.stringify({ proposed, snapshot: previo.snapshot || empresaDatos.pickSnapshot(datos) }), idCambio],
      );
    } else if (!vacio) {
      const [ins] = await conn.query(
        `INSERT INTO dual_empresa_cambios (id_solicitud_empresa, id_empresa, id_usuario_solicitante, payload, estado)
         VALUES (?, ?, ?, ?, ?)`,
        [id, datos.id_empresa, req.user.id, JSON.stringify({ proposed, snapshot: empresaDatos.pickSnapshot(datos) }), empresaDatos.ESTADOS_CAMBIO.PENDIENTE],
      );
      idCambio = ins.insertId;
    }
    await conn.commit();

    if (!idCambio) return res.json({ message: peticion.length ? "Petición enviada." : "Petición retirada.", cambio: null });
    const labels = await transportLabelMap(pool);
    const [row] = await pool.query("SELECT * FROM dual_empresa_cambios WHERE id_cambio = ?", [idCambio]);
    return res.status(pend[0] ? 200 : 201).json({
      message: peticion.length ? "Petición enviada al centro." : "Petición de plazas retirada.",
      cambio: presentCambio(row[0], empresaDatos.pickSnapshot(datos), labels),
    });
  } catch (err) {
    await conn.rollback();
    if (err instanceof HttpError || err.status) return res.status(err.status).json({ error: err.message });
    return sendSqlError(res, err);
  } finally {
    conn.release();
  }
};

// A company asks for one of its tutors as principal coordinator, inside the
// caller's transaction: added to its pending request (one per application),
// so the centre approves it with the rest. Returns the tutor's name.
exports.pedirCoordinador = async function (conn, idSolicitud, idEmpresa, idEmpresaTutor, user) {
  const { tutor } = await coordinadorEmpresa.candidato(conn, idSolicitud, idEmpresaTutor);
  const [pend] = await conn.query(
    `SELECT id_cambio, payload FROM dual_empresa_cambios
      WHERE id_solicitud_empresa = ? AND estado = ? FOR UPDATE`,
    [idSolicitud, empresaDatos.ESTADOS_CAMBIO.PENDIENTE],
  );
  const previo = pend[0] ? empresaDatos.parsePayload(pend[0].payload) || {} : {};
  if (Number(previo.proposed?.coordinador?.id_empresa_tutor) === Number(idEmpresaTutor)) {
    throw new HttpError(409, `Ya habéis pedido que ${tutor.nombre} sea el coordinador principal; el centro lo está revisando.`);
  }
  const coordinador = { id_empresa_tutor: Number(idEmpresaTutor), nombre: tutor.nombre };
  const proposed = { ...(previo.proposed || {}), coordinador };
  if (pend[0]) {
    await conn.query(
      "UPDATE dual_empresa_cambios SET payload = ?, fecha_solicitud = NOW(), motivo = NULL WHERE id_cambio = ?",
      [JSON.stringify({ proposed, snapshot: previo.snapshot || {} }), pend[0].id_cambio],
    );
  } else {
    const live = await empresaDatos.loadEmpresaDatos(conn, idSolicitud);
    await conn.query(
      `INSERT INTO dual_empresa_cambios (id_solicitud_empresa, id_empresa, id_usuario_solicitante, payload, estado)
       VALUES (?, ?, ?, ?, ?)`,
      [idSolicitud, idEmpresa, user.id, JSON.stringify({ proposed, snapshot: empresaDatos.pickSnapshot(live) }), empresaDatos.ESTADOS_CAMBIO.PENDIENTE],
    );
  }
  return tutor.nombre;
};

// Staff changed the coordinator themselves: a company request for it is
// settled. The rest of that request stays pending; an empty one goes.
exports.quitarCoordinadorPendiente = async function (conn, idSolicitud, user) {
  const [pend] = await conn.query(
    `SELECT id_cambio, payload FROM dual_empresa_cambios
      WHERE id_solicitud_empresa = ? AND estado = ? FOR UPDATE`,
    [idSolicitud, empresaDatos.ESTADOS_CAMBIO.PENDIENTE],
  );
  if (!pend[0]) return;
  const previo = empresaDatos.parsePayload(pend[0].payload) || {};
  if (!previo.proposed?.coordinador) return;
  const { coordinador: _quitado, ...resto } = previo.proposed;
  void _quitado;
  if (!Object.keys(resto).length) {
    await retirar(conn, pend[0].id_cambio, user);
    return;
  }
  await conn.query("UPDATE dual_empresa_cambios SET payload = ? WHERE id_cambio = ?", [JSON.stringify({ ...previo, proposed: resto }), pend[0].id_cambio]);
};
