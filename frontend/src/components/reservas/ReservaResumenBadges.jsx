import EstadoBadge from "../ui/EstadoBadge.jsx";
import { anexoNombre, badge } from "../../utils/labels.js";

// Step colours by who has to act (design direction, phase D): amber when it is
// the viewer's turn, blue when it waits on someone else, red when rejected,
// grey when there is nothing to do, green when everything is done.
export const TONOS = {
  act: "border-amber-200 bg-amber-50 text-amber-900",
  wait: "border-blue-200 bg-blue-50 text-blue-800",
  no: "border-red-200 bg-red-50 text-red-800",
  na: "border-surface-200 bg-surface-100 text-charcoal-700",
  ok: "border-green-200 bg-green-50 text-green-800",
};

const CENTRO = new Set(["CENTRO", "GESTOR", "ADMINISTRADOR", "COORDINADOR"]);
const norm = (actor) => (CENTRO.has(String(actor).toUpperCase()) ? "CENTRO" : String(actor).toUpperCase());
const QUIEN = { CENTRO: "el centro", EMPRESA: "la empresa", ALUMNO: "el alumno" };
const DE = { CENTRO: "del centro", EMPRESA: "de la empresa", ALUMNO: "del alumno" };
const quienEs = (actor) => QUIEN[actor] || String(actor).toLowerCase();
const deQuien = (actor) => DE[actor] || `de ${String(actor).toLowerCase()}`;
const lista = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} y ${xs[xs.length - 1]}` : xs[0] || "");

// Who acts on a document step. `pendiente_de` comes from the API; older
// answers lack it, so it is derived from the state (the calendar is uploaded
// by the company; annexes are generated and checked by the centre).
function actores(doc, esCalendario) {
  if (Array.isArray(doc.pendiente_de) && doc.pendiente_de.length) return [...new Set(doc.pendiente_de.map(norm))];
  switch (doc.estado_operativo) {
    case "PENDIENTE_FIRMA":
      return [...new Set((doc.firmas_pendientes || []).map(norm))];
    case "PENDIENTE_SUBIDA":
    case "RECHAZADO":
      return [esCalendario ? "EMPRESA" : "CENTRO"];
    case "PENDIENTE_GENERACION":
    case "PENDIENTE_VALIDACION":
      return ["CENTRO"];
    default:
      return [];
  }
}

// One step of a reservation in words, or null when it is done.
export function pasoDocumento(doc, nombre, viewer = "CENTRO", esCalendario = false) {
  const estado = doc.estado_operativo;
  if (!estado || ["COMPLETO", "VALIDADO", "NO_REQUERIDO"].includes(estado)) return null;
  const quienes = actores(doc, esCalendario);
  const mio = quienes.includes(viewer);
  const resto = quienes.filter((q) => q !== viewer);
  const otros = lista(resto.map(quienEs));
  if (estado === "RECHAZADO") return { texto: mio ? `${nombre}: rechazado, sustituir` : `${nombre}: rechazado, lo sustituye ${otros}`, tono: "no" };
  const verbo = { PENDIENTE_GENERACION: "generar", PENDIENTE_VALIDACION: "validar", PENDIENTE_SUBIDA: "subir", PENDIENTE_FIRMA: "firmar" }[estado];
  if (!verbo) return { texto: `${nombre}: ${(doc.estado_operativo_label || estado).toLowerCase()}`, tono: "na" };
  if (mio) return { texto: `${nombre}: ${verbo}`, tono: "act" };
  if (estado === "PENDIENTE_FIRMA") return { texto: `${nombre}: falta la firma ${lista(resto.map(deQuien))}`, tono: "wait" };
  return { texto: `${nombre}: falta ${otros || "otra persona"}`, tono: "wait" };
}

// Reservation state plus the REAL state of its annex and calendar (WF-15):
// a CONFIRMADA reservation does not imply its documents exist or are signed.
// `resumen` is `documentos_resumen` from the list endpoints.
// `compact` (staff lists) shows only the missing steps, in words, coloured by
// whose turn it is (`viewer`, the centre by default).
// `enLinea` (compact only): the steps join the parent's row of badges instead
// of forming their own block, so they wrap together with them.
export default function ReservaResumenBadges({ estado, resumen, showEstado = true, compact = false, viewer = "CENTRO", enLinea = false, className = "" }) {
  const anexo = resumen?.anexo || null;
  const calendario = resumen?.calendario || null;
  const reserva = badge("reserva", estado);

  const items = [];
  if (showEstado) {
    items.push({
      key: "reserva",
      kind: "reserva",
      value: estado,
      text: /^reserva/i.test(reserva.label) ? reserva.label : `Reserva ${reserva.label.toLowerCase()}`,
      label: reserva.label,
    });
  }
  if (anexo) {
    items.push({
      key: "anexo",
      kind: "documento",
      value: anexo.estado_operativo,
      text: `${anexoNombre(anexo.clave)}: ${anexo.estado_operativo_label?.toLowerCase() || ""}`,
    });
  } else if (estado !== "CANCELADA") {
    items.push({
      key: "anexo",
      kind: "documento",
      value: "NO_APLICA",
      text: "Anexo: falta tipo de contrato",
    });
  }
  if (calendario && estado !== "CANCELADA") {
    items.push({
      key: "calendario",
      kind: "documento",
      value: calendario.estado_operativo,
      text: `Calendario: ${calendario.estado_operativo_label?.toLowerCase() || ""}`,
    });
  }

  if (compact) {
    // Staff lists: only what is still missing, in words, coloured by whose
    // turn it is. A cancelled reservation just says so. The reservation's own
    // state is not repeated: the list groups or the other badges say it.
    const pasos = [];
    if (estado === "CANCELADA") pasos.push({ texto: "Cancelada", tono: "na" });
    else {
      if (anexo) {
        const p = pasoDocumento(anexo, anexoNombre(anexo.clave), viewer);
        if (p) pasos.push(p);
      } else pasos.push({ texto: "Falta el tipo de contrato", tono: viewer === "CENTRO" ? "act" : "wait" });
      if (calendario) {
        const p = pasoDocumento(calendario, "Calendario", viewer, true);
        if (p) pasos.push(p);
      }
      if (!pasos.length) pasos.push({ texto: "Al día", tono: "ok" });
    }
    return (
      <ul
        className={`m-0 list-none p-0 ${enLinea ? "contents" : "flex min-w-0 flex-wrap items-center gap-1.5"} ${className}`}
        aria-label="Situación de la reserva"
      >
        {pasos.map((p) => (
          <li key={p.texto} className={`inline-flex max-w-full items-center rounded-md border px-2 py-0.5 text-xs font-medium [overflow-wrap:anywhere] ${TONOS[p.tono]}`}>
            {p.texto}
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`}>
      {items.map(({ key, kind, value, text, label }) => (
        <EstadoBadge key={key} kind={kind} value={value} labelOverride={key === "reserva" ? label : text} />
      ))}
    </div>
  );
}
