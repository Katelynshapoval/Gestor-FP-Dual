import { enviarAlSalir, esConflicto, mensajeConflicto, postJSON } from "./api.js";

// Cancelling a reservation with «Deshacer» (phase F). A cancelled reservation
// is final in the database (decision D2), so nothing is sent at first: a toast
// says it will be cancelled and offers «Deshacer». The request (and with it the
// emails to the student and the company) goes when the toast ends: after 8
// seconds, when it is closed, or when the page closes (keepalive request).
// «Deshacer» simply never sends it.

const enEspera = new Set();

export function cancelandoReserva(idReserva) {
  return enEspera.has(Number(idReserva));
}

export function cancelarConDeshacer(toast, { idReserva, via = "cancelar", motivo, alumno = null, onHecho = null }) {
  const id = Number(idReserva);
  if (enEspera.has(id)) {
    toast.info("Esta reserva ya se está cancelando.");
    return;
  }
  enEspera.add(id);
  const url = `/reservas/${id}/${via}`;
  toast.conDeshacer(`${alumno ? `Reserva de ${alumno}` : "La reserva"}: se cancela en unos segundos.`, {
    onDeshacer: () => {
      enEspera.delete(id);
      toast.success("Cancelación deshecha: la reserva sigue como estaba.");
    },
    onFin: async ({ alSalir }) => {
      enEspera.delete(id);
      if (alSalir) {
        enviarAlSalir(url, { motivo });
        return;
      }
      try {
        const res = await postJSON(url, { motivo });
        toast.success(res?.message || "Reserva cancelada.");
      } catch (err) {
        if (esConflicto(err)) toast.warning(mensajeConflicto(err));
        else toast.error(err.message || "No se pudo cancelar la reserva.");
      }
      if (onHecho) await onHecho();
    },
  });
}
