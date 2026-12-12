// Email templates stored in the database (migrations 022 and 023).
//
// The code owns only the CONTRATO: which emails it can send, which values it
// supplies to each and which generated documents always go with it
// (ADJUNTOS_FIJOS). Subject, body, labels, examples and the extra PDFs of each
// email live in dual_correo_plantillas / dual_correo_variables /
// dual_correo_adjuntos and are edited by the administrators (correosService).
// The lleva_adjuntos column is no longer read: attachments always go.
const pool = require('../db/pool');
const plantilla = require('../mail/plantilla');
const { defByClave } = require('./documentCatalogue');

const PIE = 'pie';

// Values the code always supplies, whatever the stored row says: the editor
// offers them as plain values, never as «si hay …».
const SIEMPRE = new Set(['enlace_portal']);

// clave → variables the code supplies when it sends that email.
const ALUMNO_SOL = ['alumno', 'convocatoria', 'enlace_portal'];
const EMPRESA_SOL = ['coordinador', 'empresa', 'convocatoria', 'enlace_portal'];
const RESERVA = ['alumno', 'coordinador', 'empresa', 'ciclo', 'convocatoria', 'enlace_portal'];
const CONTRATO = {
  solicitud_alumno_recibida: ALUMNO_SOL,
  solicitud_alumno_validada: [...ALUMNO_SOL, 'ciclo'],
  solicitud_alumno_rechazada: [...ALUMNO_SOL, 'ciclo', 'motivo'],
  ciclo_corregido: [...ALUMNO_SOL, 'ciclo'],
  cambio_datos_aprobado: ALUMNO_SOL,
  cambio_datos_rechazado: [...ALUMNO_SOL, 'motivo'],
  solicitud_empresa_recibida: [...EMPRESA_SOL, 'convenio_adjunto', 'convenio_generado', 'convenio_vigente'],
  convenio_disponible: [...EMPRESA_SOL, 'convenio_adjunto'],
  // Migration 026: a convenio renewal (ciclos changed or replaced by the centre).
  convenio_renovar_empresa: [...EMPRESA_SOL, 'motivo', 'convenio_adjunto', 'convenio_generado'],
  convenio_renovar_centro: ['empresa', 'convocatoria', 'motivo', 'ciclos_anteriores', 'ciclos_nuevos', 'pasos', 'enlace_portal'],
  solicitud_empresa_validada: EMPRESA_SOL,
  solicitud_empresa_rechazada: [...EMPRESA_SOL, 'motivo'],
  // Migration 032: a withdrawn validation put the application back to review.
  solicitud_empresa_a_revision: [...EMPRESA_SOL, 'documento'],
  documento_rechazado_alumno: [...ALUMNO_SOL, 'documento', 'motivo'],
  documento_rechazado_empresa: [...EMPRESA_SOL, 'documento', 'motivo'],
  documento_rechazado_reserva: [...RESERVA, 'documento', 'motivo'],
  // Migration 033: a withdrawn validation put the document back to review.
  documento_a_revision_alumno: [...ALUMNO_SOL, 'ciclo', 'documento'],
  documento_a_revision_empresa: [...EMPRESA_SOL, 'documento'],
  documento_a_revision_reserva: [...RESERVA, 'documento'],
  reserva_creada_alumno: RESERVA,
  reserva_creada_empresa: RESERVA,
  reserva_cancelada_alumno: RESERVA,
  reserva_cancelada_empresa: RESERVA,
  reserva_confirmada_alumno: RESERVA,
  reserva_confirmada_empresa: RESERVA,
  reserva_desconfirmada_alumno: [...RESERVA, 'motivo'],
  reserva_desconfirmada_empresa: [...RESERVA, 'motivo'],
  cupo_reducido_empresa: ['empresa', 'ciclo', 'plazas_antes', 'plazas_despues', 'reservas_canceladas'],
  restablecer_contrasena: ['nombre', 'enlace'],
  [PIE]: [],
};

// clave → generated documents (dual_tipos_documento.nombre) an administrator
// may attach to that email as DOCUMENTO. Each one must belong to the request
// the email is about: the convenio of the company application, the Anexo II or
// III of the reservation (only the one its contract needs exists). When the
// email is sent, the request's current document is attached: the one generated
// with the active template of that type, or the signed copy that replaced it.
// Fixed PDFs (ARCHIVO) can go on any email except the footer. For each
// document the email receives `<documento>_adjunto` («sí» when it went).
const DOC_EMPRESA = ['CONVENIO'];
const DOC_RESERVA = ['ANEXO_II', 'ANEXO_III'];
const DOCUMENTOS = {
  solicitud_empresa_recibida: DOC_EMPRESA,
  convenio_disponible: DOC_EMPRESA,
  convenio_renovar_empresa: DOC_EMPRESA,
  solicitud_empresa_validada: DOC_EMPRESA,
  documento_rechazado_empresa: DOC_EMPRESA,
  reserva_creada_alumno: DOC_RESERVA,
  reserva_creada_empresa: DOC_RESERVA,
  reserva_confirmada_alumno: DOC_RESERVA,
  reserva_confirmada_empresa: DOC_RESERVA,
  documento_rechazado_reserva: DOC_RESERVA,
};

// Generated documents that are part of what an email is for: always attached
// (when the request has one), shown as fixed in the editor and never removed.
// Administrators cannot attach generated documents to other emails; they can
// only add their own uploaded PDFs (dual_correo_adjuntos, tipo ARCHIVO).
// DOCUMENTO rows in dual_correo_adjuntos are no longer read.
const ADJUNTOS_FIJOS = {
  solicitud_empresa_recibida: DOC_EMPRESA,
  convenio_disponible: DOC_EMPRESA,
  convenio_renovar_empresa: DOC_EMPRESA,
};
const fijosDe = (clave) => ADJUNTOS_FIJOS[clave] || [];

// Fixed PDFs uploaded by administrators.
const MAX_ARCHIVO = 5 * 1024 * 1024;
const MAX_ARCHIVOS = 5;

const variableDocumento = (documento) => `${String(documento).toLowerCase()}_adjunto`;
const nombreDocumento = (documento) => defByClave(documento)?.nombre || documento;

// Every email that may carry a document also receives its `<documento>_adjunto`.
for (const [clave, docs] of Object.entries(DOCUMENTOS)) {
  CONTRATO[clave] = [...new Set([...CONTRATO[clave], ...docs.map(variableDocumento)])];
}

class PlantillaError extends Error {}

async function cargar(clave, conn = pool) {
  const [filas] = await conn.query(
    `SELECT clave, asunto, cuerpo, activa, lleva_adjuntos
       FROM dual_correo_plantillas
      WHERE clave IN (?, ?)`,
    [clave, PIE],
  );
  const [variables] = await conn.query(
    `SELECT variable, tipo, etiqueta, obligatoria, ejemplo
       FROM dual_correo_variables
      WHERE clave_plantilla = ?
      ORDER BY orden`,
    [clave],
  );
  return {
    fila: filas.find((f) => f.clave === clave) || null,
    pie: filas.find((f) => f.clave === PIE) || null,
    variables,
  };
}

// Attachments of an email; `conArchivo` also reads the stored PDFs.
async function cargarAdjuntos(clave, conn = pool, { conArchivo = false } = {}) {
  const [filas] = await conn.query(
    `SELECT a.id_adjunto, a.tipo, td.nombre AS documento, a.nombre_archivo, a.mime_type, a.tamano,
            a.creado_en, u.nombre_mostrar AS subido_por${conArchivo ? ', a.archivo' : ''}
       FROM dual_correo_adjuntos a
       LEFT JOIN dual_tipos_documento td ON td.id_tipo_documento = a.id_tipo_documento
       LEFT JOIN dual_usuarios u ON u.id_usuario = a.id_usuario_subida
      WHERE a.clave_plantilla = ?
      ORDER BY a.orden, a.id_adjunto`,
    [clave],
  );
  return filas;
}

// Name shown to administrators and written in the history.
function nombreAdjunto(a) {
  return a.tipo === 'DOCUMENTO' ? nombreDocumento(a.documento) : a.nombre_archivo;
}

function resumenAdjuntos(adjuntos) {
  const texto = adjuntos.map(nombreAdjunto).join(', ');
  return texto ? texto.slice(0, 1000) : null;
}

// Renders a footer; a broken footer is left out rather than stopping the email.
function renderPie(pie) {
  if (!pie || !String(pie.cuerpo || '').trim()) return '';
  if (plantilla.validar(pie, []).length) {
    console.error('[correo] el pie de los correos no es válido: se envía sin pie.');
    return '';
  }
  return plantilla.renderCuerpo(pie.cuerpo, {}, []);
}

// The attachments an email really carries, as nodemailer attachments.
// obtenerDocumento(documento) → { filename, content } | null: the request's
//   current document of that type (notificaciones.js reads it). A configured
//   document the request does not have (not generated yet, or Anexo II when
//   the contract needs the III) is left out; the email still goes, with
//   `<documento>_adjunto` empty.
// The fixed documents go first, then the uploaded PDFs.
async function resolverAdjuntos(clave, adjuntos, obtenerDocumento = null) {
  const attachments = [];
  const adjuntados = new Set();
  for (const documento of fijosDe(clave)) {
    const doc = obtenerDocumento ? await obtenerDocumento(documento) : null;
    if (!doc?.content) {
      console.log(`[correo] ${clave}: «${documento}» no existe para esta solicitud; se envía sin él.`);
      continue;
    }
    attachments.push({ filename: doc.filename, content: doc.content, contentType: 'application/pdf' });
    adjuntados.add(documento);
  }
  for (const a of adjuntos) {
    if (a.tipo !== 'ARCHIVO') continue;
    attachments.push({ filename: a.nombre_archivo, content: a.archivo, contentType: a.mime_type || 'application/pdf' });
  }
  return { attachments, adjuntados };
}

// `<documento>_adjunto` for every document this email may carry.
function valoresDocumentos(clave, adjuntados) {
  return Object.fromEntries((DOCUMENTOS[clave] || []).map((d) => [variableDocumento(d), adjuntados.has(d) ? 'sí' : '']));
}

// Builds { asunto, html, attachments } for an email (null only for a row
// switched off before switching off was removed). Throws PlantillaError when the template is
// missing or invalid: nothing is sent, the caller logs it.
async function componer(clave, valores = {}, obtenerDocumento = null) {
  if (!CONTRATO[clave]) throw new PlantillaError(`Correo desconocido: ${clave}`);
  const { fila, pie, variables } = await cargar(clave);
  if (!fila) throw new PlantillaError(`Falta la plantilla de correo «${clave}» en la base de datos (migración 022).`);
  if (Number(fila.activa) !== 1) return null;
  const errores = plantilla.validar(fila, variables);
  if (errores.length) throw new PlantillaError(`La plantilla «${clave}» no es válida: ${errores.join(' ')}`);
  const adjuntos = clave === PIE ? [] : await cargarAdjuntos(clave, pool, { conArchivo: true });
  const { attachments, adjuntados } = await resolverAdjuntos(clave, adjuntos, obtenerDocumento);
  const todos = { ...valores, ...valoresDocumentos(clave, adjuntados) };
  return {
    asunto: plantilla.renderAsunto(fila.asunto, todos, variables),
    html: plantilla.envolver(plantilla.renderCuerpo(fila.cuerpo, todos, variables), renderPie(pie)),
    attachments,
  };
}

// Renders an unsaved draft with the example values (preview and test email).
// The fixed documents count as attached, as in a real send.
async function componerBorrador(clave, { asunto, cuerpo }, conn = pool) {
  const { fila, pie, variables } = await cargar(clave, conn);
  if (!fila) return null;
  const errores = plantilla.validar({ asunto, cuerpo }, variables);
  if (errores.length) return { errores };
  const esPie = clave === PIE;
  const adjuntos = esPie ? [] : (await cargarAdjuntos(clave, conn)).filter((a) => a.tipo === 'ARCHIVO');
  const valores = { ...plantilla.ejemplos(variables), ...valoresDocumentos(clave, new Set(fijosDe(clave))) };
  const cuerpoHtml = plantilla.renderCuerpo(cuerpo, valores, variables);
  return {
    errores: [],
    asunto: plantilla.renderAsunto(asunto, valores, variables),
    html: esPie
      ? plantilla.envolver('<p style="margin:0 0 14px;color:#87877a">(Texto del correo)</p>', cuerpoHtml)
      : plantilla.envolver(cuerpoHtml, renderPie(pie)),
    adjuntos: [
      ...fijosDe(clave).map((d) => ({ id: `fijo-${d}`, tipo: 'DOCUMENTO', nombre: nombreDocumento(d), fijo: true })),
      ...adjuntos.map((a) => ({ id: a.id_adjunto, tipo: a.tipo, nombre: nombreAdjunto(a) })),
    ],
  };
}

// Problems an administrator must fix, for one template (stored text and the
// variables of the database compared with what the code supplies).
function problemas(clave, fila, variables) {
  const out = [];
  const contrato = CONTRATO[clave];
  if (!contrato) return out;
  const extra = variables.filter((v) => !contrato.includes(v.variable)).map((v) => v.variable);
  if (extra.length) out.push(`La aplicación no envía estas variables: ${extra.join(', ')}.`);
  out.push(...plantilla.validar(fila, variables));
  return out;
}

// Startup check: every email the code can send has a valid template.
async function verificar() {
  try {
    const [filas] = await pool.query('SELECT clave, asunto, cuerpo FROM dual_correo_plantillas');
    const [vars] = await pool.query('SELECT clave_plantilla, variable, tipo, etiqueta, obligatoria FROM dual_correo_variables');
    const avisos = [];
    for (const clave of Object.keys(CONTRATO)) {
      const fila = filas.find((f) => f.clave === clave);
      if (!fila) {
        avisos.push(`falta «${clave}»`);
        continue;
      }
      const p = problemas(clave, fila, vars.filter((v) => v.clave_plantilla === clave));
      if (p.length) avisos.push(`«${clave}»: ${p.join(' ')}`);
    }
    if (avisos.length) console.error(`[correo] plantillas con problemas (no se enviarán): ${avisos.join(' | ')}`);
    else console.log(`[correo] ${Object.keys(CONTRATO).length} plantillas de correo correctas.`);
    return avisos;
  } catch (err) {
    console.error('[correo] no se pudieron comprobar las plantillas de correo:', err.code || err.message);
    return [err.message];
  }
}

module.exports = {
  CONTRATO,
  DOCUMENTOS,
  ADJUNTOS_FIJOS,
  fijosDe,
  PIE,
  SIEMPRE,
  MAX_ARCHIVO,
  MAX_ARCHIVOS,
  PlantillaError,
  cargar,
  cargarAdjuntos,
  nombreAdjunto,
  nombreDocumento,
  resumenAdjuntos,
  resolverAdjuntos,
  componer,
  componerBorrador,
  problemas,
  verificar,
};
