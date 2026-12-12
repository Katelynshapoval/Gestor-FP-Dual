import { esConflicto, mensajeConflicto, postJSON } from "./api.js";
import { enviarConDeshacer } from "./diferido.js";

// Phase F. Validating or rejecting a document shows a success toast with
// «Deshacer» at once
// (diferido.js): the request, and the emails it sends (the company validated
// by its convenio, the rejection notice), go only once the toast has ended.

export const claveDocumento = (idDocumento) => (idDocumento ? `doc:${idDocumento}` : null);

const documento = (nombre) => (nombre ? `Documento «${nombre}»` : "Documento");

export function validarConDeshacer(toast, { idDocumento, nombre = null, onHecho = null, onDeshecho = null }) {
  return enviarConDeshacer(toast, {
    clave: claveDocumento(idDocumento),
    url: `/documentos/${idDocumento}/validar`,
    hecho: `${documento(nombre)} validado correctamente.`,
    etiqueta: "Validado.",
    deshecho: "Validación deshecha: el documento sigue pendiente de validar.",
    fallo: "No se pudo validar el documento.",
    onHecho,
    onDeshecho,
  });
}

export function rechazarConDeshacer(toast, { idDocumento, nombre = null, motivo, hecho = null, onHecho = null, onDeshecho = null }) {
  return enviarConDeshacer(toast, {
    clave: claveDocumento(idDocumento),
    url: `/documentos/${idDocumento}/rechazar`,
    body: { motivo },
    hecho: hecho || `${documento(nombre)} rechazado correctamente.`,
    etiqueta: "Rechazado.",
    deshecho: "Rechazo deshecho: el documento sigue pendiente de validar.",
    fallo: "No se pudo rechazar el documento.",
    onHecho,
    onDeshecho,
  });
}

// «Retirar validación» on a validated document: back to review, file and
// signatures kept. Asked for on purpose, so it is sent at once.
export async function retirarValidacion(toast, idDocumento, onHecho = null) {
  try {
    const data = await postJSON(`/documentos/${idDocumento}/retirar-validacion`, {});
    toast.success(data?.message || "Validación retirada: el documento vuelve a revisión.");
  } catch (err) {
    if (esConflicto(err)) toast.warning(mensajeConflicto(err));
    else toast.error(err.message || "No se pudo retirar la validación.");
  }
  if (onHecho) await onHecho();
}
