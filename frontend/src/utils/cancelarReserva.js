import { enviarConDeshacer, esperando } from "./diferido.js";

// Cancelling a reservation with «Deshacer» (phase F). The toast says it is
// cancelled; a cancelled reservation is final in the database (decision D2),
// so nothing is sent until the toast
// ends, and with it the emails to the student and the company (diferido.js).

export const cancelandoReserva = (idReserva) => Boolean(esperando(`reserva:${Number(idReserva)}`));

export function cancelarConDeshacer(toast, { idReserva, via = "cancelar", motivo, alumno = null, onHecho = null }) {
  const id = Number(idReserva);
  return enviarConDeshacer(toast, {
    clave: `reserva:${id}`,
    url: `/reservas/${id}/${via}`,
    body: { motivo },
    hecho: `${alumno ? `Reserva de ${alumno}` : "Reserva"} cancelada correctamente.`,
    etiqueta: "Cancelada.",
    deshecho: "Cancelación deshecha: la reserva sigue como estaba.",
    fallo: "No se pudo cancelar la reserva.",
    onHecho,
  });
}
