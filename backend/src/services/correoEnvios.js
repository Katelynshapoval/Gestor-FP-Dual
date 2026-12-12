// Record of every automatic email (dual_correo_envios, migration 031).
//
// notificaciones.js writes a row for each email it composes and updates it
// after the attempt. This file only knows the table: writing rows, deciding
// whether an error is worth retrying, the list and the health summary that
// Configuración › Envíos and the Panel show, and the clean-up of old rows.
//
// Never throws into a send: if the table is missing (migration not applied)
// or the database fails, the email still goes and the problem is logged once.
const pool = require('../db/pool');

const ESTADOS = ['PENDIENTE', 'ENVIADO', 'FALLIDO', 'OMITIDO'];
// First attempt, then retries 1 min, 10 min and 1 h later.
const ESPERAS_MIN = [1, 10, 60];
const MAX_INTENTOS = ESPERAS_MIN.length + 1;
// A row left PENDIENTE without a next attempt this long ago was being sent
// when the server stopped: the worker picks it up again.
const ATASCADO_MIN = 10;
const MESES_CONSERVADOS = 12;
const POR_PAGINA = 50;

let avisado = false;
function avisarUnaVez(err) {
  if (avisado) return;
  avisado = true;
  console.error('[envíos] No se puede escribir el registro de correos (¿falta la migración 031?):', err.message);
}

const recortar = (texto, max) => (texto == null ? null : String(texto).slice(0, max));
const json = (valor) => (valor == null ? null : JSON.stringify(valor));
const leerJson = (valor) => {
  if (valor == null) return null;
  if (typeof valor === 'object') return valor;
  try {
    return JSON.parse(valor);
  } catch {
    return null;
  }
};

// ── Errors ──────────────────────────────────────────────────────────────────

// Permanent: the server refused this message or address (5xx on the envelope).
// Everything else (no connection, timeout, login refused, 4xx) may pass later,
// so it is retried. A refused login is retried too: it is the configuration,
// not the message, and the health alert tells the administrators.
function esPermanente(err) {
  const codigo = Number(err?.responseCode) || 0;
  if (err?.code === 'EAUTH' || codigo === 530 || codigo === 535) return false;
  if (err?.code === 'EENVELOPE') return true;
  return codigo >= 500 && codigo < 600;
}

// One sentence an administrator can act on, then the server's own words.
function explicar(err) {
  const codigo = Number(err?.responseCode) || 0;
  const crudo = String(err?.response || err?.message || err || '').trim();
  let frase;
  if (err?.code === 'EAUTH' || codigo === 530 || codigo === 535) frase = 'El servidor de correo no acepta el usuario o la contraseña.';
  else if (['ECONNECTION', 'ETIMEDOUT', 'ESOCKET', 'EDNS', 'ECONNREFUSED'].includes(err?.code)) frase = 'No se pudo conectar con el servidor de correo.';
  else if (err?.code === 'EENVELOPE' || (codigo >= 550 && codigo <= 553)) frase = 'El servidor rechazó la dirección del destinatario.';
  else if (codigo >= 400 && codigo < 500) frase = 'El servidor de correo pidió intentarlo más tarde.';
  else frase = 'El servidor de correo no aceptó el mensaje.';
  return recortar(crudo && crudo !== frase ? `${frase} (${crudo})` : frase, 500);
}

// ── Writing ─────────────────────────────────────────────────────────────────

// Returns the new row id, or null when the record cannot be written.
async function crear({
  clave, destinatario, asunto = null, estado = 'PENDIENTE', modo, error = null,
  valores = null, documentos = null, reenviable = true, idOrigen = null, idUsuario = null,
}) {
  try {
    const [r] = await pool.query(
      `INSERT INTO dual_correo_envios
         (clave_plantilla, destinatario, asunto, estado, modo, error, valores, documentos, reenviable, id_envio_origen, id_usuario)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        clave, recortar(destinatario, 254), recortar(asunto, 255), estado, modo || 'log', recortar(error, 500),
        reenviable ? json(valores) : null, reenviable ? json(documentos) : null, reenviable ? 1 : 0, idOrigen, idUsuario,
      ],
    );
    return r.insertId;
  } catch (err) {
    avisarUnaVez(err);
    return null;
  }
}

async function actualizar(id, sql, params) {
  if (!id) return;
  try {
    await pool.query(`UPDATE dual_correo_envios SET ${sql} WHERE id_envio = ?`, [...params, id]);
  } catch (err) {
    avisarUnaVez(err);
  }
}

const marcarEnviado = (id, { asunto, messageId } = {}) => actualizar(
  id,
  `estado = 'ENVIADO', intentos = intentos + 1, error = NULL, siguiente_intento = NULL,
   asunto = COALESCE(?, asunto), message_id = ?, enviado_en = NOW()`,
  [recortar(asunto, 255), recortar(messageId, 255)],
);

// `intentos`: attempts made before this one. Returns the new state.
async function marcarError(id, err, { intentos = 0, reintentable = true, asunto = null } = {}) {
  const hechos = intentos + 1;
  const reintentar = reintentable && !esPermanente(err) && hechos < MAX_INTENTOS;
  const estado = reintentar ? 'PENDIENTE' : 'FALLIDO';
  await actualizar(
    id,
    `estado = ?, intentos = ?, error = ?, asunto = COALESCE(?, asunto),
     siguiente_intento = ${reintentar ? 'NOW() + INTERVAL ? MINUTE' : 'NULL'}`,
    reintentar
      ? [estado, hechos, explicar(err), recortar(asunto, 255), ESPERAS_MIN[hechos - 1]]
      : [estado, hechos, explicar(err), recortar(asunto, 255)],
  );
  return estado;
}

// What the email looked like (033): { asunto, html, adjuntos }. Kept apart
// from the state update, so a database without the column still records the
// send (the copy is simply missing).
let sinContenido = false;
async function guardarContenido(id, correo) {
  if (!id || !correo || sinContenido) return;
  const contenido = {
    asunto: correo.asunto || '',
    html: correo.html || '',
    adjuntos: (correo.attachments || []).map((a) => a.filename).filter(Boolean),
  };
  try {
    await pool.query('UPDATE dual_correo_envios SET contenido = ? WHERE id_envio = ?', [JSON.stringify(contenido), id]);
  } catch (err) {
    if (err?.code === 'ER_BAD_FIELD_ERROR') {
      sinContenido = true;
      console.warn('[envíos] Falta la columna dual_correo_envios.contenido (migración 033): no se guarda el contenido de los correos.');
      return;
    }
    avisarUnaVez(err);
  }
}

// The stored copy of one email, or null when there is none (an email from
// before 033, or one that is never kept).
async function contenidoDe(id) {
  try {
    const [[fila]] = await pool.query('SELECT contenido FROM dual_correo_envios WHERE id_envio = ?', [id]);
    return leerJson(fila?.contenido);
  } catch (err) {
    if (err?.code === 'ER_BAD_FIELD_ERROR') return null;
    throw err;
  }
}

const marcarOmitido = (id, motivo) => actualizar(
  id, `estado = 'OMITIDO', error = ?, siguiente_intento = NULL`, [recortar(motivo, 500)],
);

// ── Worker ──────────────────────────────────────────────────────────────────

// Rows whose next attempt is due, or that were left half-sent.
async function vencidos(limite = 20) {
  try {
    const [filas] = await pool.query(
      `SELECT id_envio, clave_plantilla, destinatario, intentos, valores, documentos, reenviable, siguiente_intento
         FROM dual_correo_envios
        WHERE estado = 'PENDIENTE'
          AND ((siguiente_intento IS NOT NULL AND siguiente_intento <= NOW())
            OR (siguiente_intento IS NULL AND actualizado_en < NOW() - INTERVAL ? MINUTE))
        ORDER BY id_envio
        LIMIT ?`,
      [ATASCADO_MIN, limite],
    );
    return filas.map((f) => ({ ...f, valores: leerJson(f.valores), documentos: leerJson(f.documentos) }));
  } catch (err) {
    avisarUnaVez(err);
    return [];
  }
}

// Takes a due row for this process: two servers never send it twice.
async function reclamar(fila) {
  try {
    const [r] = await pool.query(
      `UPDATE dual_correo_envios SET siguiente_intento = NULL
        WHERE id_envio = ? AND estado = 'PENDIENTE' AND intentos = ?
          AND (siguiente_intento IS NULL OR siguiente_intento <= NOW())`,
      [fila.id_envio, fila.intentos],
    );
    return r.affectedRows === 1;
  } catch (err) {
    avisarUnaVez(err);
    return false;
  }
}

async function purgar() {
  try {
    const [r] = await pool.query(
      'DELETE FROM dual_correo_envios WHERE creado_en < NOW() - INTERVAL ? MONTH',
      [MESES_CONSERVADOS],
    );
    if (r.affectedRows) console.log(`[envíos] ${r.affectedRows} registros de correo de hace más de ${MESES_CONSERVADOS} meses borrados.`);
    return r.affectedRows;
  } catch (err) {
    avisarUnaVez(err);
    return 0;
  }
}

// ── Reading ─────────────────────────────────────────────────────────────────

const FECHA = /^\d{4}-\d{2}-\d{2}$/;

// Filters: estado, clave, desde / hasta (AAAA-MM-DD, inclusive), q (part of
// the address), pagina (from 1).
async function listar({ estado, clave, desde, hasta, q, pagina } = {}) {
  const donde = [];
  const params = [];
  if (ESTADOS.includes(estado)) {
    donde.push('e.estado = ?');
    params.push(estado);
  }
  if (clave && /^[a-z][a-z0-9_]{0,59}$/.test(clave)) {
    donde.push('e.clave_plantilla = ?');
    params.push(clave);
  }
  if (FECHA.test(desde || '')) {
    donde.push('e.creado_en >= ?');
    params.push(desde);
  }
  if (FECHA.test(hasta || '')) {
    donde.push('e.creado_en < ? + INTERVAL 1 DAY');
    params.push(hasta);
  }
  const buscado = String(q || '').trim().slice(0, 100);
  if (buscado) {
    donde.push('e.destinatario LIKE ?');
    params.push(`%${buscado.replace(/[\\%_]/g, '\\$&')}%`);
  }
  const where = donde.length ? `WHERE ${donde.join(' AND ')}` : '';
  const pag = Math.max(1, Math.min(1000, Number.parseInt(pagina, 10) || 1));
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM dual_correo_envios e ${where}`, params);
  const [filas] = await pool.query(
    `SELECT e.id_envio, e.clave_plantilla, p.nombre AS correo, e.destinatario, e.asunto, e.estado, e.modo,
            e.intentos, e.error, e.reenviable, e.siguiente_intento, e.creado_en, e.enviado_en,
            e.id_envio_origen, u.nombre_mostrar AS reenviado_por,
            (SELECT MAX(h.id_envio) FROM dual_correo_envios h WHERE h.id_envio_origen = e.id_envio) AS id_reenvio
       FROM dual_correo_envios e
       LEFT JOIN dual_correo_plantillas p ON p.clave = e.clave_plantilla
       LEFT JOIN dual_usuarios u ON u.id_usuario = e.id_usuario
       ${where}
      ORDER BY e.id_envio DESC
      LIMIT ? OFFSET ?`,
    [...params, POR_PAGINA, (pag - 1) * POR_PAGINA],
  );
  return {
    envios: filas.map((f) => ({ ...f, reenviable: Number(f.reenviable) === 1 })),
    total: Number(total),
    pagina: pag,
    por_pagina: POR_PAGINA,
  };
}

async function obtener(id) {
  const [[fila]] = await pool.query(
    `SELECT id_envio, clave_plantilla, destinatario, asunto, estado, reenviable, valores, documentos, creado_en, enviado_en
       FROM dual_correo_envios WHERE id_envio = ?`,
    [id],
  );
  if (!fila) return null;
  return { ...fila, reenviable: Number(fila.reenviable) === 1, valores: leerJson(fila.valores), documentos: leerJson(fila.documentos) };
}

// What the Panel and the Envíos page show at the top. `smtp` is the last
// connection check ({ ok, error, comprobado_en }), kept by notificaciones.
async function salud(smtp = null, modo = 'log') {
  const [[r]] = await pool.query(
    `SELECT
       (SELECT MAX(enviado_en) FROM dual_correo_envios WHERE estado = 'ENVIADO') AS ultimo_envio,
       (SELECT COUNT(*) FROM dual_correo_envios WHERE estado = 'FALLIDO' AND actualizado_en >= NOW() - INTERVAL 1 DAY) AS fallidos_24h,
       (SELECT COUNT(*) FROM dual_correo_envios WHERE estado = 'PENDIENTE' AND intentos > 0) AS reintentando,
       (SELECT COUNT(*) FROM dual_correo_envios WHERE estado = 'ENVIADO' AND enviado_en >= NOW() - INTERVAL 1 DAY) AS enviados_24h`,
  );
  // The last three attempts (sent or not): all three failing means sending is broken.
  const [ultimos] = await pool.query(
    `SELECT estado FROM dual_correo_envios
      WHERE intentos > 0 AND estado IN ('ENVIADO', 'FALLIDO', 'PENDIENTE')
      ORDER BY actualizado_en DESC, id_envio DESC
      LIMIT 3`,
  );
  const racha = ultimos.length === 3 && ultimos.every((u) => u.estado !== 'ENVIADO');
  let alerta = null;
  if (smtp && smtp.ok === false) {
    alerta = `El servidor de correo no responde o no acepta el acceso: ${smtp.error || 'sin detalle'}. Los correos se guardan y se reintentan.`;
  } else if (racha) {
    alerta = 'Los tres últimos intentos de envío han fallado. Revisa los errores en Configuración › Envíos.';
  }
  return {
    modo,
    ultimo_envio: r.ultimo_envio || null,
    enviados_24h: Number(r.enviados_24h) || 0,
    fallidos_24h: Number(r.fallidos_24h) || 0,
    reintentando: Number(r.reintentando) || 0,
    smtp: smtp || null,
    alerta,
  };
}

module.exports = {
  ESTADOS,
  MAX_INTENTOS,
  ESPERAS_MIN,
  esPermanente,
  explicar,
  crear,
  marcarEnviado,
  marcarError,
  marcarOmitido,
  guardarContenido,
  contenidoDe,
  vencidos,
  reclamar,
  purgar,
  listar,
  obtener,
  salud,
};
