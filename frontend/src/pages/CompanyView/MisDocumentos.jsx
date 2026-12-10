import { useMemo, useState } from "react";
import { PiCaretDownBold, PiMagnifyingGlassBold } from "react-icons/pi";
import DocumentoItem from "../../components/DocumentoItem.jsx";

// Company portal › Documentos. The company's own documents first (convenio,
// Anexo XIV…), then one group per reservation, named after the student.
// Whatever needs the company comes first, everywhere; chips filter by whose
// turn it is, and a search box appears once there are many students.

const HECHOS = new Set(["VALIDADO", "COMPLETO"]);

export function tipoDe(doc) {
  if (doc.requiere_accion_actual) return "tuyo";
  if (HECHOS.has(doc.estado_operativo)) return "hecho";
  return "espera";
}

const FILTROS = [
  { id: "todos", label: "Todos" },
  { id: "tuyo", label: "Os toca" },
  { id: "espera", label: "En espera" },
  { id: "hecho", label: "Completados" },
];

const primeroLoTuyo = (a, b) => Number(tipoDe(b) === "tuyo") - Number(tipoDe(a) === "tuyo");

// { empresa: [docs], reservas: [{ id, alumno, especialidad, docs }] }
export function agruparDocumentos(items) {
  const empresa = [];
  const porReserva = new Map();
  for (const doc of items) {
    if (!doc.id_reserva) {
      empresa.push(doc);
      continue;
    }
    if (!porReserva.has(doc.id_reserva)) {
      porReserva.set(doc.id_reserva, { id: doc.id_reserva, alumno: doc.alumno || "Alumno", especialidad: doc.especialidad, docs: [] });
    }
    porReserva.get(doc.id_reserva).docs.push(doc);
  }
  const reservas = [...porReserva.values()];
  for (const g of reservas) g.docs.sort(primeroLoTuyo);
  const pendientes = (g) => g.docs.filter((d) => tipoDe(d) === "tuyo").length;
  reservas.sort((a, b) => pendientes(b) - pendientes(a) || a.alumno.localeCompare(b.alumno, "es"));
  return { empresa: empresa.sort(primeroLoTuyo), reservas };
}

const normalizar = (t) => (t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

function Lista({ docs, onRefresh }) {
  return (
    <div className="divide-y divide-surface-200 overflow-hidden rounded-lg border border-surface-200 bg-white">
      {docs.map((doc) => (
        <DocumentoItem
          key={`${doc.clave}-${doc.id_solicitud_empresa || 0}-${doc.id_reserva || 0}-${doc.id_documento || 0}`}
          doc={doc}
          onRefresh={onRefresh}
          sinContexto
        />
      ))}
    </div>
  );
}

function resumen(docs) {
  const tuyos = docs.filter((d) => tipoDe(d) === "tuyo").length;
  const hechos = docs.filter((d) => tipoDe(d) === "hecho").length;
  if (tuyos) return { texto: tuyos === 1 ? "1 os toca" : `${tuyos} os tocan`, tono: "text-amber-800" };
  if (hechos === docs.length) return { texto: "Al día", tono: "text-green-700" };
  return { texto: `${hechos} de ${docs.length} completados`, tono: "text-muted" };
}

function GrupoReserva({ grupo, abierto, onRefresh }) {
  const r = resumen(grupo.docs);
  return (
    <details open={abierto} className="group rounded-lg border border-surface-200 bg-white">
      <summary className="flex cursor-pointer list-none items-start gap-3 rounded-lg px-3 py-3 sm:px-4 outline-none hover:bg-surface-50 focus-visible:ring-2 focus-visible:ring-charcoal-900/25 [&::-webkit-details-marker]:hidden">
        <PiCaretDownBold aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 -rotate-90 text-charcoal-500 transition-transform duration-150 group-open:rotate-0 motion-reduce:transition-none" />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-charcoal-950">{grupo.alumno}</span>
          {grupo.especialidad && <span className="block text-xs leading-5 text-muted">{grupo.especialidad}</span>}
        </span>
        <span className={`shrink-0 text-sm font-medium ${r.tono}`}>{r.texto}</span>
      </summary>
      <div className="px-3 pb-3 sm:px-4 sm:pb-4">
        <Lista docs={grupo.docs} onRefresh={onRefresh} />
      </div>
    </details>
  );
}

const MisDocumentos = ({ documentos, onRefresh }) => {
  const items = useMemo(() => documentos?.items || [], [documentos]);
  const [filtro, setFiltro] = useState("todos");
  const [busqueda, setBusqueda] = useState("");

  const cuenta = useMemo(() => {
    const c = { todos: items.length, tuyo: 0, espera: 0, hecho: 0 };
    for (const d of items) c[tipoDe(d)] += 1;
    return c;
  }, [items]);

  const { empresa, reservas } = useMemo(() => {
    const q = normalizar(busqueda.trim());
    const visibles = items.filter(
      (d) => (filtro === "todos" || tipoDe(d) === filtro) && (!q || !d.id_reserva || normalizar(d.alumno).includes(q)),
    );
    return agruparDocumentos(visibles);
  }, [items, filtro, busqueda]);

  const totalReservas = useMemo(() => new Set(items.filter((d) => d.id_reserva).map((d) => d.id_reserva)).size, [items]);
  const conBuscador = totalReservas > 5;
  const conFiltros = items.length > 3;
  const nada = empresa.length === 0 && reservas.length === 0;

  return (
    <div className="form-card">
      <h2 className="form-section-title">Documentos</h2>
      <p className="mb-4 text-sm text-muted">
        Los de la empresa y, debajo, los de cada alumno reservado. El anexo II o III aparece cuando el centro indica el tipo de contrato.
      </p>

      {items.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted">Todavía no hay documentos asociados a tu empresa.</p>
      ) : (
        <>
          {(conFiltros || conBuscador) && (
            <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-3">
              {conFiltros && (
                <div role="group" aria-label="Mostrar" className="flex flex-wrap gap-1.5">
                  {FILTROS.filter((f) => f.id === "todos" || filtro === f.id || cuenta[f.id] > 0).map((f) => {
                    const activo = filtro === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        aria-pressed={activo}
                        onClick={() => setFiltro(f.id)}
                        className={`inline-flex min-h-8 items-center gap-1.5 rounded-full border px-3 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-charcoal-900/25 ${
                          activo
                            ? "border-charcoal-900 bg-charcoal-900 text-white"
                            : "border-surface-300 bg-white text-charcoal-800 hover:border-charcoal-400"
                        }`}
                      >
                        {f.label}
                        <span className={activo ? "text-white/70" : "text-muted"}>{cuenta[f.id]}</span>
                      </button>
                    );
                  })}
                </div>
              )}
              {conBuscador && (
                <label className="relative ml-auto w-full sm:w-64">
                  <span className="sr-only">Buscar alumno</span>
                  <PiMagnifyingGlassBold aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-400" />
                  <input
                    type="search"
                    className="input pl-9"
                    placeholder="Buscar alumno"
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                  />
                </label>
              )}
            </div>
          )}

          {nada && <p className="py-8 text-center text-sm text-muted">Ningún documento coincide.</p>}

          {empresa.length > 0 && (
            <section aria-labelledby="docs-empresa" className="mb-6">
              <h3 id="docs-empresa" className="mb-2 text-sm font-semibold text-charcoal-900">
                Documentos de la empresa
              </h3>
              <Lista docs={empresa} onRefresh={onRefresh} />
            </section>
          )}

          {reservas.length > 0 && (
            <section aria-labelledby="docs-reservas">
              <h3 id="docs-reservas" className="mb-2 text-sm font-semibold text-charcoal-900">
                Documentos de cada alumno · {reservas.length}
              </h3>
              <div className="space-y-2">
                {reservas.map((g) => (
                  <GrupoReserva
                    key={`${g.id}-${filtro}-${busqueda ? 1 : 0}`}
                    grupo={g}
                    abierto={reservas.length <= 3 || filtro !== "todos" || Boolean(busqueda) || g.docs.some((d) => tipoDe(d) === "tuyo")}
                    onRefresh={onRefresh}
                  />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
};

export default MisDocumentos;
