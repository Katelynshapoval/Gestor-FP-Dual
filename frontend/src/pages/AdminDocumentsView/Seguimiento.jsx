import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { PiMagnifyingGlassBold, PiPenNibBold } from "react-icons/pi";
import { esConflicto, getJSON, mensajeConflicto, postJSON } from "../../utils/api.js";
import { avisoRegenerar, formatDocumentDate } from "../../utils/documentos.js";
import { useConfirm, useToast } from "../../components/feedback/ToastProvider.jsx";
import EstadoBadge from "../../components/ui/EstadoBadge.jsx";
import PdfViewer from "../../components/ui/PdfViewer.jsx";
import RevisarDocumentos from "./RevisarDocumentos.jsx";
import MotivoDialog from "../../components/ui/MotivoDialog.jsx";
import ReservaDetalle from "../../components/reservas/ReservaDetalle.jsx";
import { ACTOR, tipoContratoLabel } from "../../utils/labels.js";
import PaginationBar from "../../components/ui/PaginationBar";
import StateCard from "../../components/ui/StateCard.jsx";
import { SkeletonCards } from "../../components/ui/Loading.jsx";
import { listPanelClass } from "../../components/ui/cardStyles";
import { TONOS } from "../../components/reservas/ReservaResumenBadges.jsx";
import { useFirmarDocumentos, usePendientesFirma } from "../../components/firma/FirmarDocumentos.jsx";
import { claveDocumento, rechazarConDeshacer, retirarValidacion, validarConDeshacer } from "../../utils/validarDocumento.js";
import { useEsperando } from "../../utils/diferido.js";

const FILTER_SELECT_CLASS =
  "rounded-lg border border-surface-200 bg-white px-3 py-2 text-sm text-charcoal-900 outline-none transition-colors duration-150 focus:outline-none focus-visible:border-charcoal-500 focus-visible:ring-2 focus-visible:ring-charcoal-400/25";
const FILTER_LABEL_CLASS = "text-xs font-semibold whitespace-nowrap text-charcoal-700";

const EMPTY_FILTERS = {
  convocatoria: "",
  documento: "",
  estado: "",
  accionPendiente: "",
  alumno: "",
  empresa: "",
  especialidad: "",
  contexto: "",
};

const CONTROL_CLASS = `${FILTER_SELECT_CLASS} h-10 w-full`;

function filtersKeyOf(query) {
  return JSON.stringify({
    search: query.search,
    pageSize: query.pageSize,
    filters: query.filters,
  });
}

function toQuery(query) {
  const params = new URLSearchParams();
  params.set("page", String(query.page));
  params.set("pageSize", String(query.pageSize));
  if (query.search) params.set("search", query.search);
  Object.entries(query.filters).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  return params.toString();
}

function itemKey(item) {
  return [item.clave, item.id_solicitud_alumno || 0, item.id_solicitud_empresa || 0, item.id_reserva || 0].join("-");
}

function shortDate(value) {
  const formatted = formatDocumentDate(value);
  if (!formatted) return null;
  return formatted.split(",")[0].trim();
}

function personLines(item) {
  if (item.contexto === "reserva") {
    const company = [item.empresa, item.especialidad].filter(Boolean).join(" · ");
    return {
      title: item.alumno || item.empresa || "Sin persona asociada",
      detail: item.alumno ? company : item.especialidad || null,
      context: [item.contexto_label, item.convocatoria, tipoContratoLabel(item.tipo_contrato)].filter(Boolean).join(" · "),
    };
  }
  if (item.contexto === "solicitud_empresa") {
    return {
      title: item.empresa || "Empresa",
      detail: item.especialidad || null,
      context: [item.contexto_label, item.convocatoria].filter(Boolean).join(" · "),
    };
  }
  return {
    title: [item.alumno, item.especialidad].filter(Boolean).join(" · ") || "Sin persona asociada",
    detail: null,
    context: [item.contexto_label, item.convocatoria].filter(Boolean).join(" · "),
  };
}

function originText(item) {
  if (!item.id_documento) return null;
  if (item.origen_documento === "GENERADO") {
    const who = item.origen_nombre ? `Generado por ${item.origen_nombre}` : "Generado";
    return item.plantilla_version ? `${who} · v${item.plantilla_version}` : who;
  }
  if (item.origen_nombre) return `Subido por ${item.origen_nombre}`;
  return item.puede_ver ? "No registrado" : null;
}

// Filters arrive from the URL (dashboard links such as
// /documentos?accionPendiente=CENTRO&convocatoria=2) and are written back to
// it, so the back button and bookmarks keep them (Phase 4).
function queryFromParams(params) {
  const filters = { ...EMPTY_FILTERS };
  for (const key of Object.keys(EMPTY_FILTERS)) filters[key] = params.get(key) || "";
  return { page: 1, pageSize: 10, search: params.get("search") || "", filters };
}

export default function Seguimiento({ onOpenTemplates, onSummary, onEstados }) {
  const toast = useToast();
  const confirm = useConfirm();
  const [params, setParams] = useSearchParams();
  const [initialQuery] = useState(() => queryFromParams(params));
  const [searchInput, setSearchInput] = useState(initialQuery.search);
  const [moreOpen, setMoreOpen] = useState(false);
  const [query, setQuery] = useState(initialQuery);

  // Writes the filters into the URL only when they differ from it. On mount
  // they were read from the URL, so nothing is written: the page may still be
  // adding the default convocatoria (a navigation React Router runs as a
  // transition), and a write from a stale URL here would drop it.
  useEffect(() => {
    const conFiltros = (base) => {
      const next = new URLSearchParams(base);
      for (const key of [...Object.keys(EMPTY_FILTERS), "search"]) next.delete(key);
      if (query.search) next.set("search", query.search);
      for (const [key, value] of Object.entries(query.filters)) if (value) next.set(key, value);
      return next;
    };
    if (conFiltros(params).toString() === params.toString()) return;
    setParams(conFiltros, { replace: true });
  }, [query.search, query.filters, params, setParams]);
  const [payload, setPayload] = useState(null);
  const [appliedKey, setAppliedKey] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);
  // Signing anywhere (a row, the viewer, "Firmar documentos") reloads the list.
  const { abrirFirma, version: firmasVersion } = useFirmarDocumentos();
  const firmasVistas = useRef(firmasVersion);
  useEffect(() => {
    if (firmasVistas.current === firmasVersion) return;
    firmasVistas.current = firmasVersion;
    setReloadToken((value) => value + 1);
  }, [firmasVersion]);
  const [rejecting, setRejecting] = useState(null);
  const [viewing, setViewing] = useState(null);
  // «Revisar uno a uno»; /documentos?revisar=1 (from the Panel) opens it at once.
  const [revisando, setRevisando] = useState(() => params.get("revisar") === "1");
  useEffect(() => {
    if (!params.has("revisar")) return;
    setParams(
      (p) => {
        const next = new URLSearchParams(p);
        next.delete("revisar");
        return next;
      },
      { replace: true },
    );
  }, [params, setParams]);
  const [reservaAbierta, setReservaAbierta] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const requestRef = useRef(0);
  const skipRef = useRef("");
  const appliedKeyRef = useRef("");

  const hasActiveFilters = Boolean(
    searchInput.trim() || query.search || Object.values(query.filters).some(Boolean),
  );
  const secondaryActive = Boolean(
    query.filters.alumno || query.filters.empresa || query.filters.especialidad || query.filters.contexto,
  );
  const showMore = moreOpen || secondaryActive;

  useEffect(() => {
    const handle = setTimeout(() => {
      const next = searchInput.trim();
      setQuery((current) => (current.search === next ? current : { ...current, search: next, page: 1 }));
    }, 300);
    return () => clearTimeout(handle);
  }, [searchInput]);

  useEffect(() => {
    const key = JSON.stringify(query);
    if (skipRef.current === key) {
      skipRef.current = "";
      return undefined;
    }

    const requestId = ++requestRef.current;
    let active = true;
    if (appliedKeyRef.current && appliedKeyRef.current !== filtersKeyOf(query)) {
      onSummary?.(null);
    }
    setLoading(true);
    setError("");
    getJSON(`/documentos/seguimiento?${toQuery(query)}`)
      .then((data) => {
        if (!active || requestId !== requestRef.current) return;
        const nextKey = filtersKeyOf(query);
        appliedKeyRef.current = nextKey;
        setPayload(data);
        setAppliedKey(nextKey);
        if (onSummary) onSummary(data.summary || null);
        const nextPage = data?.pagination?.page;
        if (nextPage && nextPage !== query.page) {
          const nextQuery = { ...query, page: nextPage };
          skipRef.current = JSON.stringify(nextQuery);
          setQuery(nextQuery);
        }
      })
      .catch((err) => {
        if (!active || requestId !== requestRef.current) return;
        const message = err.message || "No se pudieron cargar los documentos.";
        setError(message);
        toast.error(message);
      })
      .finally(() => {
        if (active && requestId === requestRef.current) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [query, reloadToken, onSummary, toast]);

  useEffect(() => () => onSummary?.(null), [onSummary]);

  // The state chips' counts (backend: filtros.chips) and a way to set the
  // state and «pendiente de» filters they stand for, for the page header.
  const estadosOpciones = payload?.filtros?.chips || null;
  const estadoActual = query.filters.estado;
  const accionActual = query.filters.accionPendiente;
  useEffect(() => {
    if (!onEstados || !estadosOpciones) return;
    onEstados({
      opciones: estadosOpciones,
      actual: { estado: estadoActual, accionPendiente: accionActual },
      elegir: (estado, accionPendiente) =>
        setQuery((current) => ({ ...current, page: 1, filters: { ...current.filters, estado, accionPendiente } })),
    });
  }, [onEstados, estadosOpciones, estadoActual, accionActual]);
  useEffect(() => () => onEstados?.(null), [onEstados]);

  const setFilter = (key, value) => {
    setQuery((current) => ({
      ...current,
      page: 1,
      filters: { ...current.filters, [key]: value },
    }));
  };

  const clearFilters = () => {
    setSearchInput("");
    setQuery((current) => ({ ...current, page: 1, search: "", filters: EMPTY_FILTERS }));
  };

  const reload = () => setReloadToken((value) => value + 1);

  // One action at a time: a second click while one runs is ignored.
  const runningRef = useRef(false);
  const run = async (key, action) => {
    if (runningRef.current) return;
    runningRef.current = true;
    setBusyId(key);
    try {
      const result = await action();
      if (result !== false) reload();
    } catch (err) {
      if (esConflicto(err)) {
        // Another reviewer got there first: show the list as it is now.
        toast.warning(mensajeConflicto(err));
        setViewing(null);
        reload();
      } else {
        toast.error(err.message || "No se pudo completar la acción.");
      }
    } finally {
      runningRef.current = false;
      setBusyId(null);
    }
  };

  const generar = (item, regenerar) =>
    run(itemKey(item), async () => {
      if (regenerar) {
        const accepted = await confirm({
          title: `Regenerar ${item.nombre}`,
          message: avisoRegenerar(item.firmas),
          confirmLabel: "Regenerar",
        });
        if (!accepted) return false;
      }
      const data = await postJSON("/documentos/generar", {
        clave: item.clave,
        id_solicitud_empresa: item.id_solicitud_empresa,
        id_solicitud_alumno: (item.ambito || item.contexto) === "solicitud_alumno" ? item.id_solicitud_alumno : undefined,
        id_reserva: item.id_reserva,
        regenerar,
      });
      toast.success(data.message || `${item.nombre} generado correctamente.`);
    });

  const filtros = payload?.filtros || {};
  const pagination = payload?.pagination;
  const items = payload?.items || [];
  const filtersMatch = appliedKey === filtersKeyOf(query);
  const showInitialSkeleton = loading && !payload;
  const totalItems = pagination?.totalItems ?? 0;
  const emptyFiltered = !loading && !error && filtersMatch && totalItems === 0 && hasActiveFilters;
  const emptySystem = !loading && !error && filtersMatch && totalItems === 0 && !hasActiveFilters;
  const porRevisar = filtersMatch ? payload?.summary?.porRevisar || 0 : 0;
  const porFirmar = usePendientesFirma();

  return (
    <div className="space-y-4">
      <FilterPanel
        searchInput={searchInput}
        onSearch={setSearchInput}
        filters={query.filters}
        onFilter={setFilter}
        filtros={filtros}
        showMore={showMore}
        onToggleMore={() => setMoreOpen((open) => !open)}
        hasActiveFilters={hasActiveFilters}
        onClear={clearFilters}
      />

      {!error && <TeToca porFirmar={porFirmar} porRevisar={porRevisar} onFirmar={() => abrirFirma()} onRevisar={() => setRevisando(true)} />}

      {error ? (
        <StateCard>
          <p className="font-semibold text-charcoal-950">No se pudieron cargar los documentos.</p>
          <p className="mt-2 text-sm text-muted">{error}</p>
          <button type="button" className="btn btn-secondary btn-sm mt-4" onClick={reload}>
            Reintentar
          </button>
        </StateCard>
      ) : showInitialSkeleton || (loading && !filtersMatch) ? (
        <SkeletonCards count={4} lines={2} label="Cargando documentos…" />
      ) : emptyFiltered ? (
        <StateCard>
          <p className="font-semibold text-charcoal-950">No se han encontrado documentos con estos filtros.</p>
          <button type="button" className="btn btn-secondary btn-sm mt-4" onClick={clearFilters}>
            Limpiar filtros
          </button>
        </StateCard>
      ) : emptySystem ? (
        <StateCard>
          <p className="font-semibold text-charcoal-950">No hay documentos para esta convocatoria.</p>
        </StateCard>
      ) : (
        <>
          <h2 className="sr-only">Documentos encontrados</h2>
          <div className={loading ? "space-y-3" : listPanelClass} aria-busy={loading} data-tour="lista">
            {loading ? (
              <SkeletonCards count={4} lines={2} label="Cargando documentos…" />
            ) : (
              items.map((item) => (
                <DocumentRow
                  key={itemKey(item)}
                  item={item}
                  busy={busyId === itemKey(item)}
                  onView={() => setViewing(item)}
                  onOpenReserva={item.id_reserva ? () => setReservaAbierta(item.id_reserva) : null}
                  onValidate={() => validarConDeshacer(toast, { idDocumento: item.id_documento, nombre: item.nombre, onHecho: reload })}
                  onRetirarValidacion={() =>
                    run(itemKey(item), () => retirarValidacion(toast, item.id_documento))
                  }
                  onReject={() => setRejecting(item)}
                  onGenerate={() => generar(item, false)}
                  onRegenerate={() => generar(item, true)}
                  onSign={() => abrirFirma({ ids: [item.id_documento] })}
                  onOpenTemplates={onOpenTemplates}
                />
              ))
            )}
          </div>
          {pagination && filtersMatch && totalItems > 0 && (
            <PaginationBar
              pagination={pagination}
              page={query.page}
              disabled={loading}
              noun="documento"
              onPage={(nextPage) => setQuery((current) => ({ ...current, page: nextPage }))}
              onPageSize={(nextSize) => setQuery((current) => ({ ...current, pageSize: nextSize, page: 1 }))}
            />
          )}
        </>
      )}

      <MotivoDialog
        open={Boolean(rejecting)}
        onClose={() => setRejecting(null)}
        onConfirm={(motivo) => {
          rechazarConDeshacer(toast, { idDocumento: rejecting.id_documento, nombre: rejecting.nombre, motivo, onHecho: reload });
          setRejecting(null);
          setViewing(null);
        }}
        title={rejecting ? `Rechazar ${rejecting.nombre}` : "Rechazar documento"}
        description="El motivo se muestra a quien tiene que sustituir el documento."
        label="Motivo del rechazo"
        confirmLabel="Rechazar documento"
        busyLabel="Rechazando…"
      />

      <PdfViewer
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        idDocumento={viewing?.id_documento}
        title={viewing ? [viewing.nombre, personLines(viewing).title].filter(Boolean).join(" · ") : ""}
        description={viewing ? personLines(viewing).context : undefined}
        estado={viewing ? { kind: "documento", value: viewing.estado_operativo, labelOverride: viewing.estado_operativo_label } : undefined}
        firmas={viewing?.firmas || []}
        motivo={viewing?.estado_operativo === "RECHAZADO" ? viewing.motivo : null}
        busy={viewing ? busyId === itemKey(viewing) : false}
        actions={
          viewing && (viewing.puede_firmar || viewing.puede_revisar || viewing.puede_retirar_validacion || viewing.puede_retirar_firma) ? (
            <>
              {viewing.puede_retirar_firma && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={busyId !== null}
                  onClick={() =>
                    run(itemKey(viewing), async () => {
                      const accepted = await confirm({
                        title: `Retirar tu firma de ${viewing.nombre}`,
                        message: "El documento vuelve a estar como antes de que firmaras. Después puedes volver a firmarlo.",
                        confirmLabel: "Retirar mi firma",
                      });
                      if (!accepted) return false;
                      const res = await postJSON(`/documentos/${viewing.id_documento}/retirar-firma`, {});
                      toast.success(res?.message || "Firma retirada.");
                      setViewing(null);
                      return true;
                    })
                  }
                >
                  Retirar mi firma
                </button>
              )}
              {viewing.puede_retirar_validacion && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={busyId !== null}
                  onClick={() =>
                    run(itemKey(viewing), async () => {
                      await retirarValidacion(toast, viewing.id_documento);
                      setViewing(null);
                    })
                  }
                >
                  Retirar validación
                </button>
              )}
              {viewing.puede_firmar && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    const id = viewing.id_documento;
                    setViewing(null);
                    abrirFirma({ ids: [id] });
                  }}
                >
                  Firmar
                </button>
              )}
              {viewing.puede_revisar && (
                <>
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => setRejecting(viewing)} disabled={busyId !== null}>
                    Rechazar
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={busyId !== null}
                    onClick={() => {
                      validarConDeshacer(toast, { idDocumento: viewing.id_documento, nombre: viewing.nombre, onHecho: reload });
                      setViewing(null);
                    }}
                  >
                    Validar
                  </button>
                </>
              )}
            </>
          ) : null
        }
      />

      <RevisarDocumentos
        open={revisando}
        onClose={() => {
          setRevisando(false);
          reload();
        }}
        filtros={{ search: query.search, ...query.filters }}
        onCambio={reload}
      />

      <ReservaDetalle
        idReserva={reservaAbierta}
        open={Boolean(reservaAbierta)}
        onClose={() => setReservaAbierta(null)}
        onChanged={async () => reload()}
      />
    </div>
  );
}

function FilterPanel({
  searchInput,
  onSearch,
  filters,
  onFilter,
  filtros,
  showMore,
  onToggleMore,
  hasActiveFilters,
  onClear,
}) {
  // Phones: search and convocatoria only; the rest opens with «Filtros».
  const [mobileOpen, setMobileOpen] = useState(false);
  return (
    <div className="space-y-3 rounded-lg border border-surface-200 bg-white p-3 shadow-card sm:p-4">
      <div className="grid gap-3 md:grid-cols-[minmax(0,1.7fr)_minmax(12rem,0.8fr)]">
        <Field label="Buscar">
          <span className="relative block">
            <PiMagnifyingGlassBold aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              className={`${CONTROL_CLASS} pl-9`}
              placeholder="Alumno, empresa, DNI o CIF"
              value={searchInput}
              onChange={(event) => onSearch(event.target.value)}
            />
          </span>
        </Field>
        <Field label="Convocatoria">
          <Select
            value={filters.convocatoria}
            onChange={(value) => onFilter("convocatoria", value)}
            placeholder="Todas"
            options={filtros.convocatorias}
          />
        </Field>
      </div>

      <button
        type="button"
        className="btn btn-secondary btn-sm w-full sm:hidden"
        aria-expanded={mobileOpen}
        onClick={() => setMobileOpen((v) => !v)}
      >
        {mobileOpen ? "Ocultar filtros" : "Más filtros"}
        {hasActiveFilters && !mobileOpen && <span className="h-2 w-2 rounded-full bg-charcoal-900" aria-label="(hay filtros aplicados)" />}
      </button>
      <div className={`${mobileOpen ? "grid animate-slide-down" : "hidden"} gap-3 sm:grid sm:grid-cols-2 xl:grid-cols-4`}>
        <Field label="Documento">
          <Select
            value={filters.documento}
            onChange={(value) => onFilter("documento", value)}
            placeholder="Todos"
            options={filtros.documentos}
          />
        </Field>
        <Field label="Estado">
          <Select
            value={filters.estado}
            onChange={(value) => onFilter("estado", value)}
            placeholder="Todos"
            options={filtros.estados}
            withCount
          />
        </Field>
        <Field label="Acción pendiente de">
          <Select
            value={filters.accionPendiente}
            onChange={(value) => onFilter("accionPendiente", value)}
            placeholder="Todas"
            options={filtros.acciones || [
              { value: "CENTRO", label: "Centro" },
              { value: "ALUMNO", label: "Alumno" },
              { value: "EMPRESA", label: "Empresa" },
              { value: "OTROS", label: "Alumno o empresa" },
              { value: "NINGUNA", label: "Ninguna" },
            ]}
          />
        </Field>
        <div className="flex min-w-0 flex-col gap-1">
          <span className={`${FILTER_LABEL_CLASS} invisible`} aria-hidden="true">
            Acciones
          </span>
          <div className="flex h-10 items-center gap-2">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              aria-expanded={showMore}
              onClick={onToggleMore}
            >
              {showMore ? "Menos filtros" : "Más filtros"}
            </button>
            {hasActiveFilters && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={onClear}>
                Limpiar filtros
              </button>
            )}
          </div>
        </div>
      </div>

      {showMore && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Field label="Alumno">
            <Select
              value={filters.alumno}
              onChange={(value) => onFilter("alumno", value)}
              placeholder="Todos"
              options={filtros.alumnos}
            />
          </Field>
          <Field label="Empresa">
            <Select
              value={filters.empresa}
              onChange={(value) => onFilter("empresa", value)}
              placeholder="Todas"
              options={filtros.empresas}
            />
          </Field>
          <Field label="Especialidad">
            <Select
              value={filters.especialidad}
              onChange={(value) => onFilter("especialidad", value)}
              placeholder="Todas"
              options={filtros.especialidades}
            />
          </Field>
          <Field label="Contexto">
            <Select
              value={filters.contexto}
              onChange={(value) => onFilter("contexto", value)}
              placeholder="Todos"
              options={filtros.contextos || [
                { value: "solicitud_alumno", label: "Solicitud alumno" },
                { value: "solicitud_empresa", label: "Solicitud empresa" },
                { value: "reserva", label: "Reserva" },
              ]}
            />
          </Field>
        </div>
      )}
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="flex min-w-0 flex-col gap-1">
      <span className={FILTER_LABEL_CLASS}>{label}</span>
      {children}
    </label>
  );
}

function Select({ value, onChange, placeholder, options = [], withCount = false }) {
  return (
    <select className={CONTROL_CLASS} value={value} onChange={(event) => onChange(event.target.value)}>
      <option value="">{placeholder}</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {withCount && option.count != null ? `${option.label} (${option.count})` : option.label}
        </option>
      ))}
    </select>
  );
}

// The status of a document as staff see it: amber «Te toca: validar» when the
// centre has to act, blue «Esperando a la empresa» when someone else does;
// otherwise (complete, rejected…) the usual state badge.
const VERBO = { PENDIENTE_GENERACION: "generar", PENDIENTE_VALIDACION: "validar", PENDIENTE_FIRMA: "firmar", PENDIENTE_SUBIDA: "subir" };
const A_QUIEN = { EMPRESA: "a la empresa", ALUMNO: "al alumno", CENTRO: "al centro" };
function EstadoParaCentro({ item }) {
  const de = item.accion_pendiente_de || [];
  const verbo = VERBO[item.estado_operativo];
  if (item.estado_operativo !== "RECHAZADO" && verbo && de.length) {
    const mio = de.includes("CENTRO");
    const otros = de.filter((a) => a !== "CENTRO").map((a) => A_QUIEN[a] || a.toLowerCase());
    const texto = mio ? `Te toca: ${verbo}` : `Esperando ${otros.join(" y ")}`;
    return <span className={`inline-flex max-w-full items-center rounded-md border px-2 py-0.5 text-xs font-medium ${TONOS[mio ? "act" : "wait"]}`}>{texto}</span>;
  }
  return <EstadoBadge kind="documento" value={item.estado_operativo} labelOverride={item.estado_operativo_label} />;
}

function DocumentRow({
  item,
  busy,
  onView,
  onOpenReserva,
  onValidate,
  onRetirarValidacion,
  onReject,
  onGenerate,
  onRegenerate,
  onSign,
  onOpenTemplates,
}) {
  const lines = personLines(item);
  const pending = (item.accion_pendiente_de || []).map((actor) => ACTOR[actor] || actor);
  const origin = originText(item);
  const date = shortDate(item.fecha);
  const firmas = item.firmas || [];

  // When the responsible party is also the one the document waits on, the
  // badge already says it.
  const responsable = item.responsable_label;
  const mismoActor = responsable && pending.length === 1 && pending[0].toLowerCase() === responsable.toLowerCase();
  const meta = [
    responsable && !mismoActor && `Responsable: ${responsable}`,
    origin,
    date,
  ].filter(Boolean);

  return (
    <article className="px-4 py-3">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between md:gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <h3 className="font-display text-base font-semibold text-charcoal-950">{item.nombre}</h3>
            <EstadoParaCentro item={item} />
          </div>
          <p className="mt-0.5 break-words text-sm text-charcoal-800">
            {[lines.title, lines.detail].filter(Boolean).join(" · ")}
          </p>
          {/* Who acts is in the badge; here the context in one quiet line. */}
          <p className="mt-0.5 break-words text-xs text-muted">{[lines.context, ...meta].filter(Boolean).join(" · ")}</p>
          {firmas.length > 0 && (
            <p className="mt-1 text-xs text-muted">
              {firmas.map((firma) => `${firma.rol_label}: ${firma.estado_label}`).join(" · ")}
            </p>
          )}
          {item.estado_operativo === "RECHAZADO" && item.motivo && (
            <p className="mt-1 text-xs text-red-700">Motivo: {item.motivo}</p>
          )}
          {item.falta_plantilla && <p className="mt-1 text-xs font-medium text-amber-800">No hay plantilla activa</p>}
        </div>

        <DocumentActions
          item={item}
          busy={busy}
          onView={onView}
          onOpenReserva={onOpenReserva}
          onValidate={onValidate}
          onRetirarValidacion={onRetirarValidacion}
          onReject={onReject}
          onGenerate={onGenerate}
          onRegenerate={onRegenerate}
          onSign={onSign}
          onOpenTemplates={onOpenTemplates}
        />
      </div>
    </article>
  );
}

function DocumentActions({ item, busy, onView, onOpenReserva, onValidate, onRetirarValidacion, onReject, onGenerate, onRegenerate, onSign, onOpenTemplates }) {
  // A validation or rejection waiting behind its «Deshacer» toast.
  const enEspera = useEsperando(claveDocumento(item.id_documento));
  const revisar = item.puede_revisar && !enEspera;
  const buttons = [];
  // Regenerar is rare and undoes signatures: first and quiet, away from Firmar.
  if (item.puede_regenerar) {
    buttons.push(
      <button key="regenerar" type="button" className="btn btn-ghost btn-sm text-muted" disabled={busy} onClick={onRegenerate}>
        Regenerar
      </button>,
    );
  }
  if (onOpenReserva) {
    buttons.push(
      <button key="reserva" type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={onOpenReserva}>
        Gestionar reserva
      </button>,
    );
  }
  if (item.puede_ver) {
    buttons.push(
      <button key="ver" type="button" className="btn btn-secondary btn-sm" disabled={busy} onClick={onView}>
        Ver
      </button>,
    );
  }
  if (item.falta_plantilla) {
    buttons.push(
      <button key="plantillas" type="button" className="btn btn-secondary btn-sm" onClick={onOpenTemplates}>
        Ir a plantillas
      </button>,
    );
  }
  if (item.puede_retirar_validacion && onRetirarValidacion) {
    buttons.push(
      <button key="retirar" type="button" className="btn btn-ghost btn-sm text-muted" disabled={busy} onClick={onRetirarValidacion}>
        Retirar validación
      </button>,
    );
  }
  if (revisar) {
    buttons.push(
      <button key="rechazar" type="button" className="btn btn-danger btn-sm" disabled={busy} onClick={onReject}>
        Rechazar
      </button>,
    );
  }
  if (item.puede_generar) {
    buttons.push(
      <button key="generar" type="button" className="btn btn-outline-brand btn-sm" disabled={busy} onClick={onGenerate}>
        Generar
      </button>,
    );
  }
  if (item.puede_firmar) {
    buttons.push(
      <button key="firmar" type="button" className="btn btn-outline-brand btn-sm" disabled={busy} onClick={onSign}>
        Firmar
      </button>,
    );
  }
  if (revisar) {
    buttons.push(
      <button key="validar" type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={onValidate}>
        Validar
      </button>,
    );
  }
  if (item.puede_revisar && enEspera) {
    buttons.push(
      <span key="espera" className="text-sm text-muted">
        {enEspera}
      </span>,
    );
  }
  if (!buttons.length) return null;
  return <div className="flex flex-wrap items-center gap-2 md:shrink-0 md:justify-end">{buttons}</div>;
}

// What waits for the centre, together: documents to sign and documents to
// validate. A document is signed before it can be validated, so signing comes
// first. Each half shows only when it has something.
const documentos = (n) => (n === 1 ? "1 documento espera" : `${n} documentos esperan`);
function TeToca({ porFirmar, porRevisar, onFirmar, onRevisar }) {
  if (!porFirmar && !porRevisar) return null;
  const titulo =
    porFirmar && porRevisar
      ? `${documentos(porFirmar)} tu firma y ${porRevisar} tu validación.`
      : porFirmar
        ? `${documentos(porFirmar)} tu firma.`
        : `${documentos(porRevisar)} tu validación.`;
  const ayuda =
    porFirmar && porRevisar
      ? "Firmar pone la firma del centro en todos a la vez; al revisar ves cada PDF y lo validas o lo rechazas."
      : porFirmar
        ? "Ves cada uno con la firma del centro donde irá y los firmas todos a la vez."
        : "Ábrelos seguidos: ves cada PDF, lo validas o lo rechazas y pasas al siguiente.";
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="m-0 text-sm text-amber-900">
        <strong className="font-semibold">{titulo}</strong> {ayuda}
      </p>
      <div className="flex shrink-0 flex-wrap gap-2">
        {porFirmar > 0 && (
          <button type="button" className={`btn btn-sm ${porRevisar ? "btn-secondary" : "btn-primary"}`} onClick={onFirmar}>
            <PiPenNibBold aria-hidden="true" className="h-4 w-4" />
            {porFirmar === 1 ? "Firmar 1 documento" : `Firmar ${porFirmar} documentos`}
          </button>
        )}
        {porRevisar > 0 && (
          <button type="button" className="btn btn-primary btn-sm" onClick={onRevisar}>
            Revisar uno a uno
          </button>
        )}
      </div>
    </div>
  );
}
