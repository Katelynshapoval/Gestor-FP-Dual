// «Otro» contract type with the text of which contract it is (migration 030).
const MAX_OTRO = 120;

const esOtro = (clave) => String(clave || '').toUpperCase() === 'OTRO';

// What the screens show: «Otro: contrato en prácticas», or the type itself.
function tipoMostrado(clave, nombreMostrar, otro) {
  const texto = String(otro || '').trim();
  if (esOtro(clave) && texto) return `${nombreMostrar || 'Otro'}: ${texto}`;
  return nombreMostrar || clave || null;
}

// The same, for SQL selects that alias dual_tipos_contrato as `tc` and
// dual_reservas as `r`.
const SQL_TIPO_MOSTRADO =
  "CASE WHEN tc.nombre = 'OTRO' AND COALESCE(r.tipo_contrato_otro, '') <> '' " +
  "THEN CONCAT(tc.nombre_mostrar, ': ', r.tipo_contrato_otro) ELSE tc.nombre_mostrar END";

// The text sent with a contract type: required for OTRO (null + message when
// missing or too long), dropped for any other type.
function validarOtro(clave, valor) {
  if (!esOtro(clave)) return { otro: null };
  const otro = String(valor ?? '').replace(/\s+/g, ' ').trim();
  if (!otro) return { error: 'Indica qué tipo de contrato es («Otro»).' };
  if (otro.length > MAX_OTRO) return { error: `El tipo de contrato admite como máximo ${MAX_OTRO} caracteres.` };
  if (/[<>{}\u0000-\u001f]/.test(otro)) return { error: 'El tipo de contrato contiene caracteres no permitidos.' };
  return { otro };
}

module.exports = { MAX_OTRO, esOtro, tipoMostrado, validarOtro, SQL_TIPO_MOSTRADO };
