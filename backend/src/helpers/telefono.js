// Phones are Spanish: 9 digits starting with 6 or 7 (mobile) or 8 or 9
// (landline). "+34 634 89 71 39", "634-897-139" or "0034634897139" are all
// "634897139": anything that is not a digit goes, and so does the 34 prefix.
// The same rules as the frontend (frontend/src/utils/formatValidation.js).

function normalizarTelefono(valor) {
  let t = String(valor ?? '').replace(/\D/g, '');
  if (t.startsWith('0034')) t = t.slice(4);
  else if (t.length > 9 && t.startsWith('34')) t = t.slice(2);
  return t;
}

const TELEFONO_RE = /^[6789][0-9]{8}$/;
const MENSAJE_TELEFONO = 'Escribe un teléfono de 9 cifras que empiece por 6, 7, 8 o 9.';
const telefonoValido = (valor) => TELEFONO_RE.test(normalizarTelefono(valor));

module.exports = { MENSAJE_TELEFONO, TELEFONO_RE, normalizarTelefono, telefonoValido };
