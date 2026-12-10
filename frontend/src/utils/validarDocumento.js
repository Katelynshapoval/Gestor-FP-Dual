import { esConflicto, mensajeConflicto, postJSON } from "./api.js";

// Phase F. Validating a document still happens at once; the success toast
// offers «Deshacer», which takes the validation back (the document returns to
// review with its file and signatures). The same request backs the
// «Retirar validación» button of a validated document.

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

// Shows the result of a validation with «Deshacer».
export function avisarValidado(toast, { idDocumento, mensaje, onHecho = null }) {
  toast.conDeshacer(mensaje || "Documento validado.", {
    duracion: 10000,
    onDeshacer: () => retirarValidacion(toast, idDocumento, onHecho),
  });
}
