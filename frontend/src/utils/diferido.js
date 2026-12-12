import { useSyncExternalStore } from "react";
import { enviarAlSalir, esConflicto, mensajeConflicto, postJSON } from "./api.js";

// Actions with «Deshacer» (phase F). For the person it is done at once: a
// success toast says so («CV validado correctamente.») and offers «Deshacer».
// The request, and with it any email it triggers, goes only when the toast
// ends: when its time is up, when it is closed, or when the page closes
// (keepalive request). «Deshacer» simply never sends it, so nobody is ever
// told about something that was taken back. While it waits, the screen shows
// `etiqueta` in place of the action's buttons. A second toast appears only if
// the request then fails.

const enEspera = new Map(); // clave → etiqueta
const avisos = new Set();
const avisar = () => avisos.forEach((fn) => fn());
const suscribir = (fn) => {
  avisos.add(fn);
  return () => avisos.delete(fn);
};

export const esperando = (clave) => (clave == null ? null : enEspera.get(clave) ?? null);
export const useEsperando = (clave) => useSyncExternalStore(suscribir, () => esperando(clave));

export function enviarConDeshacer(toast, { clave, url, body = {}, hecho, etiqueta, deshecho, fallo, onHecho = null, onDeshecho = null, duracion = 8000 }) {
  if (enEspera.has(clave)) {
    toast.info("Ya está hecho. Si quieres revertirlo, pulsa «Deshacer» en el aviso.");
    return false;
  }
  enEspera.set(clave, etiqueta);
  avisar();
  const soltar = () => {
    enEspera.delete(clave);
    avisar();
  };
  toast.conDeshacer(hecho, {
    duracion,
    onDeshacer: () => {
      soltar();
      toast.success(deshecho);
      if (onDeshecho) onDeshecho();
    },
    onFin: async ({ alSalir }) => {
      if (alSalir) {
        soltar();
        enviarAlSalir(url, body);
        return;
      }
      try {
        await postJSON(url, body);
      } catch (err) {
        if (esConflicto(err)) toast.warning(mensajeConflicto(err));
        else toast.error(err.message || fallo);
      }
      soltar();
      if (onHecho) await onHecho();
    },
  });
  return true;
}

// Rejecting an application or a change request: the same wording everywhere.
export function rechazoConDeshacer(toast, { clave, url, motivo, que, deshecho, hecho, onHecho = null }) {
  return enviarConDeshacer(toast, {
    clave,
    url,
    body: { motivo },
    hecho: hecho || `${que} rechazada correctamente.`,
    etiqueta: "Rechazada.",
    deshecho,
    fallo: "No se pudo rechazar.",
    onHecho,
  });
}
