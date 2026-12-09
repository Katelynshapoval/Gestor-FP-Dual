// Document types (migration 025; docs/tecnica/logica-de-negocio/documentos-y-firmas.md § 1.1).
//
// dual_tipos_documento holds every type. Each one is tied to a step of the
// process (its rules live in documentCatalogue.CATALOGUE), so the page only
// lists them; what changes is their template (Documentos › Plantillas).
// Creating and editing types from the page was removed: a new document needs
// code that knows when it is asked for, generated, signed and checked.
//
// The catalogue still reads any row with es_sistema = 0 (none exist; they
// could be added before) into memory when the server starts.
const pool = require("../db/pool");
const { allDefs, setCustomTypes, CONTEXTO_LABEL } = require("./documentCatalogue");
const { variablesPorAmbito } = require("./documentGenerationConfig");

const AMBITOS = ["solicitud_alumno", "solicitud_empresa", "reserva"];

// Loads the custom types into the catalogue. Before migration 025 the columns
// do not exist: the app keeps working with the system types only.
async function cargar(conn = pool) {
  try {
    const [rows] = await conn.query("SELECT * FROM dual_tipos_documento");
    setCustomTypes(rows);
    return rows.filter((r) => !Number(r.es_sistema)).length;
  } catch (err) {
    if (err.code === "ER_BAD_FIELD_ERROR") {
      console.warn("[documentos] Sin migración 025: solo los tipos de documento del sistema.");
      setCustomTypes([]);
      return 0;
    }
    throw err;
  }
}

// GET /tipos-documento — every active type plus the custom ones switched off,
// with its template, its document count and the data its template can use.
exports.list = async function (req, res) {
  const [rows] = await pool.query(
    `SELECT td.id_tipo_documento, td.nombre, td.nombre_mostrar, td.ambito, td.generado,
            td.firma_empresa, td.firma_centro, td.firma_alumno, td.requerido, td.familia_contrato,
            td.activo, td.es_sistema, td.orden, td.creado_en,
            (SELECT COUNT(*) FROM dual_documentos d WHERE d.id_tipo_documento = td.id_tipo_documento) AS documentos,
            p.version AS plantilla_version, p.nombre_archivo AS plantilla_nombre
       FROM dual_tipos_documento td
       LEFT JOIN dual_documento_plantillas p ON p.id_tipo_documento = td.id_tipo_documento AND p.es_activa = 1
      ORDER BY td.orden, td.nombre_mostrar`,
  );
  const tipos = rows
    .filter((r) => Number(r.activo) || !Number(r.es_sistema))
    .map((r) => ({
      clave: r.nombre,
      nombre: r.nombre_mostrar,
      ambito: r.ambito,
      ambito_label: CONTEXTO_LABEL[r.ambito] || "Sin ámbito",
      generado: Boolean(Number(r.generado)),
      firma_empresa: Boolean(Number(r.firma_empresa)),
      firma_centro: Boolean(Number(r.firma_centro)),
      firma_alumno: Boolean(Number(r.firma_alumno)),
      requerido: Boolean(Number(r.requerido)),
      familia_contrato: r.familia_contrato || null,
      activo: Boolean(Number(r.activo)),
      es_sistema: Boolean(Number(r.es_sistema)),
      documentos: Number(r.documentos),
      plantilla: r.plantilla_version ? { version: r.plantilla_version, nombre_archivo: r.plantilla_nombre } : null,
    }));
  return res.json({
    tipos,
    ambitos: AMBITOS.map((a) => ({ ambito: a, label: CONTEXTO_LABEL[a], variables: variablesPorAmbito(a) })),
  });
};

exports.cargar = cargar;
exports.allDefs = allDefs;
