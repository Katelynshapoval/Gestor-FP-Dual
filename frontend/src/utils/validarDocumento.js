import { esConflicto, mensajeConflicto, postJSON } from "./api.js";
import { enviarConDeshacer } from "./diferido.js";

// Phase F. Validating or rejecting a document waits behind a «Deshacer» toast
// (diferido.js): the request, and the emails it sends (the company validated
// by its convenio, the rejection notice), go only once the toast has ended.

export const claveDocumento = (idDocumento) => (idDocumento ? `doc:${idDocumento}` : null);

export function validarConDeshacer(toast, { idDocumento, nombre = "El documento", hecho = "Documento validado.", onHecho = null }) {
  return enviarConDeshacer(toast, {
    clave: claveDocumento(idDocumento),
    url: `/documentos/${idDocumento}/validar`,
    aviso: `${nombre}: se valida en unos segundos.`,
    etiqueta: "Se valida en unos segundos…",
    deshecho: "Validación deshecha: el documento sigue pendiente de validar.",
    hecho,
    fallo: "No se pudo validar el documento.",
    onHecho,
  });
}

export function rechazarConDeshacer(toast, { idDocumento, nombre = "El documento", motivo, hecho = "Documento rechazado.", onHecho = null }) {
  return enviarConDeshacer(toast, {
    clave: claveDocumento(idDocumento),
    url: `/documentos/${idDocumento}/rechazar`,
    body: { motivo },
    aviso: `${nombre}: se rechaza en unos segundos.`,
    etiqueta: "Se rechaza en unos segundos…",
    deshecho: "Rechazo deshecho: el documento sigue pendiente de validar.",
    hecho,
    fallo: "No se pudo rechazar el documento.",
    onHecho,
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
