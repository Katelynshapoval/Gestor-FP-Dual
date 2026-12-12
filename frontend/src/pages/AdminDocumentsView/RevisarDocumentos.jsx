import { useCallback, useEffect, useRef, useState } from "react";
import { PiArrowLeftBold, PiArrowRightBold, PiArrowSquareOutBold, PiCheckBold, PiCheckCircleBold, PiXBold, PiXCircleBold } from "react-icons/pi";
import Modal from "../../components/ui/Modal.jsx";
import EstadoBadge from "../../components/ui/EstadoBadge.jsx";
import { InlineLoading } from "../../components/ui/Loading.jsx";
import { useToast } from "../../components/feedback/ToastProvider.jsx";
import { getBlob, getJSON } from "../../utils/api.js";
import { formatFecha } from "../../utils/fechas.js";
import { FIRMA, tipoContratoLabel } from "../../utils/labels.js";
import { rechazarConDeshacer, validarConDeshacer } from "../../utils/validarDocumento.js";

// «Revisar uno a uno»: every document waiting for the centre's validation, one
// after another in one window. The PDF on the left; on the right whose it is,
// its signatures and Validar / Rechazar. A decision moves on to the next one;
// the arrows (or ← →) move freely. Each decision is sent like the list's
// buttons, with «Deshacer» in its notice; undoing puts it back in the queue.

export const MOTIVOS_RAPIDOS = ["No se lee bien", "Falta una firma", "No es el documento que se pide", "Los datos no coinciden"];
const MAX_MOTIVO = 255;
const MAX_PAGINAS = 20;

// Every document this reviewer can validate, with the list's filters.
export async function cargarCola(filtros = {}) {
  const items = [];
  for (let page = 1, total = 1; page <= total && page <= MAX_PAGINAS; page += 1) {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(filtros)) if (v && k !== "estado") params.set(k, v);
    params.set("estado", "PENDIENTE_VALIDACION");
    params.set("page", String(page));
    params.set("pageSize", "50");
    const data = await getJSON(`/documentos/seguimiento?${params}`);
    items.push(...(data.items || []).filter((i) => i.puede_revisar && i.id_documento));
    total = data.pagination?.totalPages || 1;
  }
  return items;
}

// PDFs downloaded once and kept while the window is open; the next one is
// fetched ahead so moving on is instant.
function usePdfs() {
  const cache = useRef(new Map());
  const obtener = useCallback((id) => {
    if (!cache.current.has(id)) {
      const promesa = getBlob(`/documentos/${id}/descargar`).then((blob) => URL.createObjectURL(blob));
      promesa.catch(() => cache.current.delete(id));
      cache.current.set(id, promesa);
    }
    return cache.current.get(id);
  }, []);
  useEffect(() => {
    const mapa = cache.current;
    return () => {
      for (const p of mapa.values()) p.then((u) => URL.revokeObjectURL(u)).catch(() => {});
      mapa.clear();
    };
  }, []);
  return obtener;
}

const esEstrecho = () => typeof window !== "undefined" && window.matchMedia?.("(max-width: 1023px)").matches;
const escribiendo = (el) => el && (el.tagName === "TEXTAREA" || el.tagName === "INPUT" || el.tagName === "SELECT" || el.isContentEditable);

function quien(item) {
  const persona = item.contexto === "solicitud_empresa" ? item.empresa : item.alumno || item.empresa;
  const detalle =
    item.contexto === "reserva" ? [item.alumno ? item.empresa : null, item.especialidad].filter(Boolean).join(" · ") : item.especialidad;
  const contexto = [item.contexto_label, item.convocatoria, item.contexto === "reserva" ? tipoContratoLabel(item.tipo_contrato) : null]
    .filter(Boolean)
    .join(" · ");
  return { persona: persona || "Sin persona asociada", detalle, contexto };
}

export default function RevisarDocumentos({ open, onClose, filtros, onCambio }) {
  const toast = useToast();
  const obtenerPdf = usePdfs();
  const [items, setItems] = useState(null);
  const [errorCarga, setErrorCarga] = useState("");
  const [indice, setIndice] = useState(0);
  const [fin, setFin] = useState(false);
  // id_documento → { tipo: "validado" | "rechazado", motivo }
  const [decisiones, setDecisiones] = useState({});
  const [pdf, setPdf] = useState({ url: null, cargando: false, error: "" });
  const [rechazando, setRechazando] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [intento, setIntento] = useState(0);
  const [pdfIntento, setPdfIntento] = useState(0);
  const motivoRef = useRef(null);
  const validarRef = useRef(null);
  const estrecho = esEstrecho();

  // The queue is read once when the window opens: what is decided stays in
  // place (marked), so the counter does not jump under the reviewer.
  useEffect(() => {
    if (!open) return undefined;
    let activo = true;
    setItems(null);
    setErrorCarga("");
    setIndice(0);
    setFin(false);
    setDecisiones({});
    cargarCola(filtros)
      .then((lista) => activo && setItems(lista))
      .catch((err) => activo && setErrorCarga(err.message || "No se pudieron cargar los documentos."));
    return () => {
      activo = false;
    };
    // The filters are read when the window opens, not followed while it is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, intento]);

  const actual = items && !fin ? items[indice] : null;
  const decision = actual ? decisiones[actual.id_documento] : null;
  const pendientes = items ? items.filter((i) => !decisiones[i.id_documento]) : [];

  // The current PDF, and the next one fetched ahead.
  useEffect(() => {
    if (!actual) return undefined;
    let activo = true;
    setPdf({ url: null, cargando: true, error: "" });
    obtenerPdf(actual.id_documento)
      .then((url) => activo && setPdf({ url, cargando: false, error: "" }))
      .catch((err) => activo && setPdf({ url: null, cargando: false, error: err.message || "No se pudo cargar el documento." }));
    const siguiente = items[indice + 1];
    if (siguiente) obtenerPdf(siguiente.id_documento).catch(() => {});
    return () => {
      activo = false;
    };
  }, [actual, items, indice, obtenerPdf, pdfIntento]);

  // A new document: the reject box closes and Validar takes the focus.
  useEffect(() => {
    setRechazando(false);
    setMotivo("");
    if (actual) requestAnimationFrame(() => validarRef.current?.focus());
  }, [actual]);

  const ir = useCallback(
    (n) => {
      if (!items?.length) return;
      setFin(false);
      setIndice(Math.min(Math.max(n, 0), items.length - 1));
    },
    [items],
  );

  // After a decision: the next undecided document, wrapping round; when none is
  // left, the summary.
  const avanzar = useCallback(
    (decididas) => {
      const libre = (i) => !decididas[items[i].id_documento];
      for (let paso = 1; paso <= items.length; paso += 1) {
        const n = (indice + paso) % items.length;
        if (libre(n)) {
          setIndice(n);
          return;
        }
      }
      setFin(true);
    },
    [items, indice],
  );

  const decidir = (tipo, extra = {}) => {
    const id = actual.id_documento;
    const deshacer = () =>
      setDecisiones((d) => {
        const resto = { ...d };
        delete resto[id];
        return resto;
      });
    const comun = { idDocumento: id, nombre: actual.nombre, onHecho: onCambio, onDeshecho: deshacer };
    const enviado = tipo === "validado" ? validarConDeshacer(toast, comun) : rechazarConDeshacer(toast, { ...comun, motivo: extra.motivo });
    if (enviado === false) return;
    const nuevas = { ...decisiones, [id]: { tipo, ...extra } };
    setDecisiones(nuevas);
    avanzar(nuevas);
  };

  const validar = () => decidir("validado");
  const rechazar = () => {
    const texto = motivo.trim();
    if (!texto) {
      motivoRef.current?.focus();
      return;
    }
    decidir("rechazado", { motivo: texto });
  };

  // ← → move, V validates, R opens the reason. Not while typing.
  useEffect(() => {
    if (!open || !items?.length) return undefined;
    const onKey = (e) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || escribiendo(e.target)) return;
      // Another dialog on top (the reason box of a reservation, a confirm): its keys.
      const abiertos = [...document.querySelectorAll('[role="dialog"][aria-modal="true"]')].filter((d) => d.getClientRects().length > 0);
      if (abiertos.length > 1) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        if (fin) return;
        if (indice < items.length - 1) ir(indice + 1);
        else setFin(true);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        if (fin) ir(items.length - 1);
        else ir(indice - 1);
      } else if (!fin && actual && !decision && (e.key === "v" || e.key === "V")) {
        e.preventDefault();
        validar();
      } else if (!fin && actual && !decision && (e.key === "r" || e.key === "R")) {
        e.preventDefault();
        setRechazando(true);
        requestAnimationFrame(() => motivoRef.current?.focus());
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  const total = items?.length || 0;
  const validados = Object.values(decisiones).filter((d) => d.tipo === "validado").length;
  const rechazados = Object.values(decisiones).filter((d) => d.tipo === "rechazado").length;

  const navegacion =
    total > 0 ? (
      <div className="flex items-center gap-1">
        <button type="button" className="btn btn-secondary btn-sm px-2" aria-label="Documento anterior" disabled={!fin && indice === 0} onClick={() => (fin ? ir(total - 1) : ir(indice - 1))}>
          <PiArrowLeftBold aria-hidden="true" />
        </button>
        <span className="min-w-[4.5rem] text-center text-sm tabular-nums text-charcoal-800" aria-live="polite">
          {fin ? "Resumen" : `${indice + 1} de ${total}`}
        </span>
        <button type="button" className="btn btn-secondary btn-sm px-2" aria-label="Documento siguiente" disabled={fin} onClick={() => (indice < total - 1 ? ir(indice + 1) : setFin(true))}>
          <PiArrowRightBold aria-hidden="true" />
        </button>
      </div>
    ) : null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Revisar documentos"
      description={items ? (pendientes.length ? `${pendientes.length} por decidir de ${total}` : `Los ${total} decididos`) : undefined}
      size="full"
      headerActions={navegacion}
    >
      {errorCarga ? (
        <Centrado>
          <p className="font-semibold text-charcoal-950">No se pudieron cargar los documentos.</p>
          <p className="mt-1 text-sm text-muted">{errorCarga}</p>
          <button type="button" className="btn btn-secondary btn-sm mt-4" onClick={() => setIntento((n) => n + 1)}>
            Reintentar
          </button>
        </Centrado>
      ) : !items ? (
        <Centrado>
          <InlineLoading>Cargando los documentos por validar…</InlineLoading>
        </Centrado>
      ) : total === 0 ? (
        <Centrado>
          <p className="font-semibold text-charcoal-950">No hay documentos pendientes de validar.</p>
          <p className="mt-1 text-sm text-muted">Con los filtros de la lista, ninguno espera tu revisión.</p>
          <button type="button" className="btn btn-secondary btn-sm mt-4" onClick={onClose}>
            Cerrar
          </button>
        </Centrado>
      ) : (
        <div className="flex h-full min-h-0 flex-col">
          <Progreso items={items} decisiones={decisiones} actual={fin ? -1 : indice} onIr={ir} />
          {fin ? (
            <Resumen
              validados={validados}
              rechazados={rechazados}
              quedan={pendientes.length}
              onSeguir={() => ir(items.indexOf(pendientes[0]))}
              onCerrar={onClose}
            />
          ) : (
            <div className="min-h-0 flex-1 overflow-y-auto lg:grid lg:grid-cols-[minmax(0,1fr)_23rem] lg:overflow-hidden">
              <div className="bg-surface-100 lg:min-h-0">
                <VisorPdf pdf={pdf} estrecho={estrecho} titulo={`${actual.nombre} · ${quien(actual).persona}`} onReintentar={() => setPdfIntento((n) => n + 1)}
                  onCargado={() => {
                    // Chrome's PDF viewer takes the focus when it loads: give it back, so the keys keep working.
                    if (!rechazando) validarRef.current?.focus();
                  }}
                />
              </div>
              <aside className="flex flex-col border-t border-surface-200 lg:min-h-0 lg:border-l lg:border-t-0" aria-label="Datos y decisión">
                <div className="flex-1 space-y-4 px-4 py-4 sm:px-5 lg:overflow-y-auto">
                  <Datos item={actual} decision={decision} />
                </div>
                <div className="border-t border-surface-200 bg-surface-50 px-4 py-4 sm:px-5">
                  {decision ? (
                    <Decidido decision={decision} onSiguiente={() => avanzar(decisiones)} quedan={pendientes.length} />
                  ) : rechazando ? (
                    <div className="space-y-3">
                      <label htmlFor="revisar-motivo" className="block text-sm font-semibold text-charcoal-800">
                        Motivo del rechazo
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {MOTIVOS_RAPIDOS.map((m) => (
                          <button
                            key={m}
                            type="button"
                            className="rounded-full border border-surface-200 bg-white px-2.5 py-1 text-xs text-charcoal-800 transition-colors hover:border-surface-300 hover:bg-surface-100"
                            onClick={() => {
                              setMotivo((t) => (t.trim() ? `${t.trim()} ${m}.` : `${m}.`).slice(0, MAX_MOTIVO));
                              motivoRef.current?.focus();
                            }}
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                      <textarea
                        id="revisar-motivo"
                        ref={motivoRef}
                        className="textarea min-h-[5.5rem]"
                        value={motivo}
                        maxLength={MAX_MOTIVO}
                        onChange={(e) => setMotivo(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                            e.preventDefault();
                            rechazar();
                          }
                        }}
                        aria-describedby="revisar-motivo-ayuda"
                      />
                      <p id="revisar-motivo-ayuda" className="text-xs text-muted">
                        Lo verá quien tiene que sustituir el documento. {motivo.length}/{MAX_MOTIVO}
                      </p>
                      <div className="flex gap-2">
                        <button type="button" className="btn btn-secondary btn-sm flex-1" onClick={() => setRechazando(false)}>
                          Cancelar
                        </button>
                        <button type="button" className="btn btn-danger btn-sm flex-1" disabled={!motivo.trim()} onClick={rechazar}>
                          Rechazar documento
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <button ref={validarRef} type="button" className="btn btn-primary w-full justify-center" onClick={validar}>
                        <PiCheckBold aria-hidden="true" /> Validar
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary w-full justify-center text-red-700"
                        onClick={() => {
                          setRechazando(true);
                          requestAnimationFrame(() => motivoRef.current?.focus());
                        }}
                      >
                        <PiXBold aria-hidden="true" /> Rechazar…
                      </button>
                      <button
                        type="button"
                        className="w-full rounded-lg py-1.5 text-sm text-muted underline-offset-2 hover:text-charcoal-900 hover:underline"
                        onClick={() => (indice < total - 1 ? ir(indice + 1) : setFin(true))}
                      >
                        Saltar por ahora
                      </button>
                      <p className="hidden pt-1 text-center text-xs text-muted lg:block">
                        <Tecla>V</Tecla> validar · <Tecla>R</Tecla> rechazar · <Tecla>←</Tecla> <Tecla>→</Tecla> moverte
                      </p>
                    </div>
                  )}
                </div>
              </aside>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

function Datos({ item, decision }) {
  const { persona, detalle, contexto } = quien(item);
  return (
    <>
      <div>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h3 className="m-0 text-lg font-semibold leading-snug text-charcoal-950">{item.nombre}</h3>
          {decision ? (
            <EstadoBadge kind="documento" value={decision.tipo === "validado" ? "VALIDADO" : "RECHAZADO"} />
          ) : (
            <EstadoBadge kind="documento" value={item.estado_operativo} labelOverride={item.estado_operativo_label} />
          )}
        </div>
        <p className="m-0 mt-2 font-medium text-charcoal-900">{persona}</p>
        {detalle && <p className="m-0 mt-0.5 text-sm text-charcoal-700">{detalle}</p>}
        {contexto && <p className="m-0 mt-0.5 text-sm text-muted">{contexto}</p>}
        {item.fecha && <p className="m-0 mt-2 text-sm text-muted">Subido el {formatFecha(item.fecha)}</p>}
      </div>
      {item.firmas?.length > 0 && (
        <div>
          <p className="m-0 mb-1.5 text-sm font-semibold text-charcoal-800">Firmas</p>
          <ul className="m-0 list-none space-y-1 p-0 text-sm">
            {item.firmas.map((f) => (
              <li key={f.rol} className="flex flex-wrap justify-between gap-x-3">
                <span className="text-charcoal-800">{f.rol_label || f.rol}</span>
                <span className={f.estado === "FIRMADO" ? "text-green-700" : "text-amber-800"}>{FIRMA[f.estado]?.label || f.estado_label || f.estado}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}

function Decidido({ decision, onSiguiente, quedan }) {
  const validado = decision.tipo === "validado";
  const Icono = validado ? PiCheckCircleBold : PiXCircleBold;
  return (
    <div className="space-y-3">
      <div className={`flex gap-2 rounded-lg border px-3 py-2.5 text-sm ${validado ? "border-green-200 bg-green-50 text-green-900" : "border-red-200 bg-red-50 text-red-900"}`}>
        <Icono aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
        <div className="min-w-0">
          <p className="m-0 font-semibold">{validado ? "Validado" : "Rechazado"}</p>
          {!validado && <p className="m-0 mt-0.5 break-words">{decision.motivo}</p>}
          <p className="m-0 mt-1 text-xs opacity-80">Mientras se vea su aviso, puedes deshacerlo desde allí.</p>
        </div>
      </div>
      {quedan > 0 && (
        <button type="button" className="btn btn-secondary w-full justify-center" onClick={onSiguiente}>
          Siguiente por decidir <PiArrowRightBold aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

function VisorPdf({ pdf, estrecho, titulo, onReintentar, onCargado }) {
  if (pdf.cargando) {
    return (
      <Centrado>
        <InlineLoading>Cargando documento…</InlineLoading>
      </Centrado>
    );
  }
  if (pdf.error) {
    return (
      <Centrado>
        <p className="font-semibold text-charcoal-950">No se pudo cargar el documento.</p>
        <p className="mt-1 text-sm text-muted">{pdf.error}</p>
        <button type="button" className="btn btn-secondary btn-sm mt-4" onClick={onReintentar}>
          Reintentar
        </button>
      </Centrado>
    );
  }
  if (!pdf.url) return null;
  if (estrecho) {
    return (
      <div className="flex items-center justify-between gap-3 px-4 py-3 text-sm text-charcoal-800 sm:px-5">
        <span>En el móvil el PDF se lee mejor en una pestaña nueva.</span>
        <a className="btn btn-secondary btn-sm shrink-0" href={pdf.url} target="_blank" rel="noopener noreferrer">
          <PiArrowSquareOutBold aria-hidden="true" /> Abrir PDF
        </a>
      </div>
    );
  }
  return <iframe src={pdf.url} title={titulo} className="block h-full w-full border-0" onLoad={onCargado} />;
}

// One segment per document: green validated, red rejected, grey still to
// decide; the current one is taller. Click to jump. Long queues show a bar.
function Progreso({ items, decisiones, actual, onIr }) {
  const hechos = items.filter((i) => decisiones[i.id_documento]).length;
  if (items.length > 60) {
    return (
      <div className="h-1.5 bg-surface-100" role="progressbar" aria-valuemin={0} aria-valuemax={items.length} aria-valuenow={hechos} aria-label="Documentos decididos">
        <div className="h-full bg-charcoal-900 transition-[width] duration-300" style={{ width: `${(hechos / items.length) * 100}%` }} />
      </div>
    );
  }
  return (
    <div className="flex gap-0.5 border-b border-surface-200 px-4 py-2 sm:px-5" aria-label={`${hechos} de ${items.length} decididos`}>
      {items.map((item, i) => {
        const d = decisiones[item.id_documento];
        const color = d?.tipo === "validado" ? "bg-green-600" : d?.tipo === "rechazado" ? "bg-red-600" : "bg-surface-300";
        return (
          <button
            key={item.id_documento}
            type="button"
            tabIndex={-1}
            title={`${i + 1}. ${item.nombre} · ${quien(item).persona}`}
            aria-label={`Ir al documento ${i + 1}`}
            className={`h-1.5 flex-1 rounded-full transition-colors duration-150 hover:opacity-80 ${color} ${i === actual ? "ring-2 ring-charcoal-900 ring-offset-1" : ""}`}
            onClick={() => onIr(i)}
          />
        );
      })}
    </div>
  );
}

function Resumen({ validados, rechazados, quedan, onSeguir, onCerrar }) {
  return (
    <Centrado>
      <p className="text-lg font-semibold text-charcoal-950">{quedan ? "Te quedan documentos por decidir" : "Revisión terminada"}</p>
      <dl className="mt-4 grid grid-cols-3 gap-6 text-center">
        <Cifra n={validados} etiqueta={validados === 1 ? "validado" : "validados"} tono="text-green-700" />
        <Cifra n={rechazados} etiqueta={rechazados === 1 ? "rechazado" : "rechazados"} tono="text-red-700" />
        <Cifra n={quedan} etiqueta="sin decidir" tono="text-charcoal-900" />
      </dl>
      <p className="mt-4 max-w-sm text-sm text-muted">Cada decisión se envía cuando desaparece su aviso; hasta entonces puedes deshacerla.</p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {quedan > 0 && (
          <button type="button" className="btn btn-primary btn-sm" onClick={onSeguir}>
            Revisar los que quedan ({quedan})
          </button>
        )}
        <button type="button" className={`btn btn-sm ${quedan > 0 ? "btn-secondary" : "btn-primary"}`} onClick={onCerrar}>
          Cerrar
        </button>
      </div>
    </Centrado>
  );
}

function Cifra({ n, etiqueta, tono }) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="text-xs text-muted">{etiqueta}</dt>
      <dd className={`m-0 text-3xl font-semibold tabular-nums ${tono}`}>{n}</dd>
    </div>
  );
}

function Tecla({ children }) {
  return <kbd className="rounded border border-surface-300 bg-white px-1 font-sans text-[0.6875rem] text-charcoal-800">{children}</kbd>;
}

function Centrado({ children }) {
  return <div className="flex h-full min-h-48 flex-1 flex-col items-center justify-center px-6 py-10 text-center text-sm text-muted">{children}</div>;
}
