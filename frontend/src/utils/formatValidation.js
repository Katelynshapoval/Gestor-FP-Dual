// Utility functions for validating DNI/NIE and CIF formats. They give the same
// answer as the server (backend/src/helpers/dbHelpers.js): spaces and lower
// case are accepted, the format and the control character are both checked.

export function dniNieValido(valor) {
  const dniNie = String(valor ?? "").trim().toUpperCase();
  const dniRegex = /^[0-9]{8}[A-Z]$/;
  const nieRegex = /^[XYZ][0-9]{7}[A-Z]$/;
  const letras = "TRWAGMYFPDXBNJZSQVHLCKE";

  if (dniRegex.test(dniNie)) {
    const numero = parseInt(dniNie.substring(0, 8), 10);
    const letraEsperada = letras[numero % 23];
    return dniNie[8] === letraEsperada;
  }

  if (nieRegex.test(dniNie)) {
    let primerDigito;
    switch (dniNie[0]) {
      case "X":
        primerDigito = "0";
        break;
      case "Y":
        primerDigito = "1";
        break;
      case "Z":
        primerDigito = "2";
        break;
      default:
        return false;
    }
    const numero = parseInt(primerDigito + dniNie.substring(1, 8), 10);
    const letraEsperada = letras[numero % 23];
    return dniNie[8] === letraEsperada;
  }

  return false;
}

export function nSSValido(nss) {
  const numero = nss.slice(0, -2);
  const control = parseInt(nss.slice(-2), 10);
  const numeroCompleto = parseInt(numero, 10);
  const calculado = numeroCompleto % 97;
  return calculado === control;
}

export function cifValido(valor) {
  const cif = String(valor ?? "").trim().toUpperCase();
  if (!/^[ABCDEFGHJNPQRSUVW][0-9]{7}[0-9A-J]$/.test(cif)) return false;
  let sumaPar = 0;
  let sumaImpar = 0;
  const numero = cif.substring(1, 8);

  for (let i = 0; i < numero.length; i++) {
    const n = parseInt(numero[i]);
    if (i % 2 === 0) {
      let doble = n * 2;
      if (doble > 9) doble -= 9;
      sumaImpar += doble;
    } else {
      sumaPar += n;
    }
  }

  const total = sumaPar + sumaImpar;
  const letras = "JABCDEFGHI";
  const letra = cif[0];
  const valorControl = cif[8];
  const valorCalculado = (10 - (total % 10)) % 10;

  if ("PQRSNW".includes(letra)) {
    return valorControl === letras[valorCalculado];
  }
  if ("ABEH".includes(letra)) {
    return valorControl === String(valorCalculado);
  }

  return (
    valorControl === String(valorCalculado) ||
    valorControl === letras[valorCalculado]
  );
}

// ── Forgiving input (what people actually type) ────────────────────────────

// The server refuses uploads above this size (backend/src/middleware/pdfUpload.js).
export const MAX_PDF_BYTES = 10 * 1024 * 1024;

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes)) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}

// Why a picked file cannot be uploaded as a PDF, or null when it can.
export function problemaPdf(file) {
  if (!file) return null;
  const esPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name || "");
  if (!esPdf) return "El archivo debe ser un PDF.";
  if (file.size > MAX_PDF_BYTES) {
    return `El PDF pesa ${formatBytes(file.size)} y el máximo es ${formatBytes(MAX_PDF_BYTES)}. Comprímelo (por ejemplo con ilovepdf.com) o escanéalo con menos calidad.`;
  }
  if (file.size === 0) return "El archivo está vacío.";
  return null;
}

// Phones are Spanish: 9 digits starting with 6 or 7 (mobile) or 8 or 9
// (landline). "+34 634 89 71 39", "634-897-139" or "0034634897139" are all
// "634897139": anything that is not a digit goes, and so does the 34 prefix.
// The same rules as the backend (backend/src/utils/telefono.js).
export function normalizarTelefono(valor) {
  let t = String(valor ?? "").replace(/\D/g, "");
  if (t.startsWith("0034")) t = t.slice(4);
  else if (t.length > 9 && t.startsWith("34")) t = t.slice(2);
  return t;
}

export const TELEFONO_RE = /^[6789][0-9]{8}$/;
export const MENSAJE_TELEFONO = "Escribe un teléfono de 9 cifras que empiece por 6, 7, 8 o 9.";
export const telefonoValido = (valor) => TELEFONO_RE.test(normalizarTelefono(valor));

// As it is shown and typed: "634 897 139".
export const formatearTelefono = (valor) => normalizarTelefono(valor).replace(/(\d{3})(?=\d)/g, "$1 ");

// A saved phone, for reading: grouped when it is a valid one, otherwise as it
// was typed (an old value saved before these rules).
export const telefonoLegible = (valor) => (telefonoValido(valor) ? formatearTelefono(valor) : String(valor ?? "").trim());

// Emails are case-insensitive: compare and store them trimmed and in lower case.
export const normalizarEmail = (valor) => String(valor ?? "").trim().toLowerCase();

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const emailValido = (valor) => EMAIL_RE.test(normalizarEmail(valor));

// Under 18 today. A plain date is read at local noon (see utils/fechas.js).
export function esMenor(fecha, hoy = new Date()) {
  if (!fecha) return false;
  const nacimiento = new Date(`${String(fecha).slice(0, 10)}T12:00:00`);
  if (Number.isNaN(nacimiento.getTime())) return false;
  const limite = new Date(hoy);
  limite.setFullYear(limite.getFullYear() - 18);
  return nacimiento > limite;
}

// A typed year like 0200 or 2206 is a typo, not a birth date.
export function fechaNacimientoProblema(fecha, hoy = new Date()) {
  const d = new Date(`${fecha}T12:00:00`);
  if (Number.isNaN(d.getTime())) return "Escribe una fecha válida.";
  const edad = (hoy - d) / (365.25 * 24 * 3600 * 1000);
  if (edad < 14) return "Revisa la fecha: tendrías menos de 14 años.";
  if (edad > 80) return "Revisa el año de la fecha de nacimiento.";
  return null;
}
