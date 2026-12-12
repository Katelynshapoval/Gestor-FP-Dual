import { useMemo } from "react";
import { getJSON } from "../../utils/api.js";
import DocumentoItem from "../../components/DocumentoItem.jsx";
import { tipoDe } from "../CompanyView/MisDocumentos.jsx";
import { tipoContratoLabel } from "../../utils/labels.js";

// Student portal › Mis documentos. The same order as the company's tab: the
// application's own documents (CV, Anexo DGA) and then one group per
// reservation, named after the company; inside each, whatever the student
// has to do first. The student's name, ciclo and year are already in the
// page header, so the rows leave them out.

const ORDEN = { tuyo: 0, espera: 1, hecho: 2 };
const porTurno = (a, b) => ORDEN[tipoDe(a)] - ORDEN[tipoDe(b)];

// { solicitud: [docs], reservas: [{ id, empresa, detalle, docs }] }
export function agruparDocumentosAlumno(items) {
  const solicitud = [];
  const porReserva = new Map();
  for (const doc of items) {
    if (!doc.id_reserva) {
      solicitud.push(doc);
      continue;
    }
    if (!porReserva.has(doc.id_reserva)) {
      porReserva.set(doc.id_reserva, {
        id: doc.id_reserva,
        empresa: doc.empresa || "Empresa",
        detalle: tipoContratoLabel(doc.tipo_contrato) || "",
        docs: [],
      });
    }
    porReserva.get(doc.id_reserva).docs.push(doc);
  }
  const reservas = [...porReserva.values()];
  for (const g of reservas) g.docs.sort(porTurno);
  const tuyos = (g) => g.docs.filter((d) => tipoDe(d) === "tuyo").length;
  reservas.sort((a, b) => tuyos(b) - tuyos(a) || a.empresa.localeCompare(b.empresa, "es"));
  return { solicitud: solicitud.sort(porTurno), reservas };
}

function resumen(docs) {
  const tuyos = docs.filter((d) => tipoDe(d) === "tuyo").length;
  const hechos = docs.filter((d) => tipoDe(d) === "hecho").length;
  if (tuyos) return { texto: tuyos === 1 ? "1 te toca" : `${tuyos} te tocan`, tono: "text-amber-800" };
  if (hechos === docs.length) return { texto: "Al día", tono: "text-green-700" };
  return { texto: `${hechos} de ${docs.length} completados`, tono: "text-muted" };
}

function Grupo({ id, titulo, detalle, docs, onRefresh }) {
  const r = resumen(docs);
  return (
    <section aria-labelledby={id}>
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 id={id} className="m-0 text-sm font-semibold text-charcoal-900">
          {titulo}
          {detalle && <span className="font-normal text-muted"> · {detalle}</span>}
        </h3>
        <span className={`text-sm font-medium ${r.tono}`}>{r.texto}</span>
      </div>
      <div className="divide-y divide-surface-200 overflow-hidden rounded-lg border border-surface-200 bg-white">
        {docs.map((doc) => (
          <DocumentoItem
            key={`${doc.clave}-${doc.id_reserva || 0}-${doc.id_solicitud_empresa || 0}-${doc.id_solicitud_alumno || 0}`}
            doc={doc}
            onRefresh={onRefresh}
            sinContexto
          />
        ))}
      </div>
    </section>
  );
}

export default function MisDocumentos({ documentos = [], onChange }) {
  const { solicitud, reservas } = useMemo(() => agruparDocumentosAlumno(documentos), [documentos]);
  const onRefresh = async () => {
    const data = await getJSON("/documentos/alumno/mios");
    onChange(Array.isArray(data?.items) ? data.items : []);
  };

  return (
    <div className="form-card">
      <h2 className="form-section-title">Mis documentos</h2>
      <p className="mb-5 text-sm text-muted">
        Los de tu solicitud y, debajo, los de cada empresa que te ha reservado. Lo que te toca hacer sale primero.
      </p>
      {documentos.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted">No hay documentos para mostrar.</p>
      ) : (
        <div className="space-y-6">
          {solicitud.length > 0 && (
            <Grupo id="docs-solicitud" titulo="Tu solicitud" docs={solicitud} onRefresh={onRefresh} />
          )}
          {reservas.map((g) => (
            <Grupo key={g.id} id={`docs-reserva-${g.id}`} titulo={g.empresa} detalle={g.detalle} docs={g.docs} onRefresh={onRefresh} />
          ))}
        </div>
      )}
    </div>
  );
}
