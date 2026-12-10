// Progress lines for the portals: a list of [label, done] becomes steps where
// the first one not done is the current one.
export function marcarPasos(pasos) {
  let actualPuesto = false;
  return pasos.map(([label, hecho]) => {
    if (hecho) return { label, estado: "hecho" };
    if (!actualPuesto) {
      actualPuesto = true;
      return { label, estado: "actual" };
    }
    return { label, estado: "pendiente" };
  });
}

const FIRMADO = ["VALIDADO", "COMPLETO"];
export const anexoListo = (anexo) => Boolean(anexo && FIRMADO.includes(anexo.estado_operativo));

// Student: application → validated → a company reserves → annex signed → place confirmed.
export function progresoAlumno({ solicitud, reservas }) {
  if (!solicitud || solicitud.estado_validacion === "RECHAZADO") return null;
  const activas = (reservas || []).filter((r) => r.estado_reserva !== "CANCELADA");
  const confirmada = activas.find((r) => r.estado_reserva === "CONFIRMADA");
  const principal = confirmada || activas.find((r) => anexoListo(r.documentos_resumen?.anexo)) || activas[0];
  return marcarPasos([
    ["Solicitud enviada", true],
    ["Solicitud validada", solicitud.estado_validacion === "VALIDADO"],
    ["Reserva de una empresa", activas.length > 0],
    ["Anexo firmado", Boolean(confirmada) || anexoListo(principal?.documentos_resumen?.anexo)],
    ["Plaza confirmada", Boolean(confirmada)],
  ]);
}

// Company: validated (convenio signed) → students reserved → annexes signed → places confirmed.
export function progresoEmpresa({ solicitud, reservations }) {
  if (!solicitud || !solicitud.convocatoria_activa || solicitud.estado_validacion === "RECHAZADO") return null;
  const activas = (reservations || []).filter((r) => r.estado_reserva !== "CANCELADA");
  const todas = (fn) => activas.length > 0 && activas.every(fn);
  return marcarPasos([
    ["Solicitud validada", solicitud.estado_validacion === "VALIDADO"],
    ["Alumnos reservados", activas.length > 0],
    ["Anexos firmados", todas((r) => r.estado_reserva === "CONFIRMADA" || anexoListo(r.documentos_resumen?.anexo))],
    ["Plazas confirmadas", todas((r) => r.estado_reserva === "CONFIRMADA")],
  ]);
}
