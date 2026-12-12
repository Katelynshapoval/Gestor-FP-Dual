import { useCallback, useEffect, useId, useRef, useState } from "react";
import { PiArrowClockwiseBold, PiEnvelopeOpenBold, PiPaperPlaneTiltBold, PiPaperclipBold } from "react-icons/pi";
import { getJSON, postJSON } from "../../utils/api.js";
import { SeccionIntro } from "../Configuracion/Configuracion.jsx";
import FilterBar, { FilterSelect, SearchField, countLabel } from "../../components/ui/FilterBar.jsx";
import StatusBadge from "../../components/ui/StatusBadge.jsx";
import InlineNotice from "../../components/ui/InlineNotice.jsx";
import Modal from "../../components/ui/Modal.jsx";
import { SkeletonCards } from "../../components/ui/Loading.jsx";
import { useUrlFilters } from "../../hooks/useUrlFilters.js";
import { useToast } from "../../components/feedback/ToastProvider.jsx";
import SaludCorreo from "./SaludCorreo.jsx";

// Configuración › Envíos (migration 031): every automatic email, newest first,
// with what happened to it. Each one can be opened as it went out (033). A
// failed one can be sent again, to a corrected address if that was the problem.

const ESTADO = {
  ENVIADO: { label: "Enviado", variant: "success" },
  PENDIENTE: { label: "Reintentando", variant: "warning" },
  FALLIDO: { label: "Fallido", variant: "danger" },
  OMITIDO: { label: "No enviado", variant: "neutral" },
};

// Several emails share a name across groups («Solicitud recibida» for students
// and for companies): the filter says whose it is.
const GRUPO = { SOLICITUD_ALUMNO: "Alumno", SOLICITUD_EMPRESA: "Empresa", RESERVAS: "Reserva", DOCUMENTOS: "Documento", CUENTA: "Cuenta" };
export const etiquetaCorreo = (c) => (GRUPO[c.grupo] ? `${GRUPO[c.grupo]} · ${c.nombre}` : c.nombre);

const FILTROS = { estado: "", clave: "", q: "", desde: "", hasta: "", pagina: "1" };

export function fechaHora(valor) {
  if (!valor) return "—";
  const d = new Date(valor);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function Estado({ envio }) {
  if (envio.estado === "ENVIADO" && envio.modo === "log") {
    return <StatusBadge variant="neutral">Simulado</StatusBadge>;
  }
  const e = ESTADO[envio.estado] || ESTADO.OMITIDO;
  return <StatusBadge variant={e.variant}>{e.label}</StatusBadge>;
}

function FilaEnvio({ envio, onReenviar, onVer }) {
  const puede = envio.reenviable && (envio.estado === "FALLIDO" || envio.estado === "OMITIDO") && !envio.id_reenvio;
  return (
    <li className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-start sm:justify-between sm:gap-4 sm:px-6">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="m-0 break-words font-semibold text-charcoal-900">{envio.correo || envio.clave_plantilla}</p>
          <Estado envio={envio} />
        </div>
        <p className="m-0 break-words text-sm text-charcoal-800">
          {envio.destinatario || <span className="text-muted">Sin dirección</span>}
          {envio.asunto && <span className="text-muted"> · «{envio.asunto}»</span>}
        </p>
        <p className="m-0 text-xs text-muted tabular-nums">
          {fechaHora(envio.creado_en)}
          {envio.intentos > 1 && ` · ${envio.intentos} intentos`}
          {envio.estado === "PENDIENTE" && envio.siguiente_intento && ` · próximo intento ${fechaHora(envio.siguiente_intento)}`}
          {envio.id_envio_origen && ` · reenvío${envio.reenviado_por ? ` de ${envio.reenviado_por}` : ""}`}
          {envio.id_reenvio && " · ya se reenvió"}
        </p>
        {envio.error && envio.estado !== "ENVIADO" && (
          <p className={`m-0 break-words text-sm ${envio.estado === "OMITIDO" ? "text-muted" : "text-red-700"}`}>{envio.error}</p>
        )}
        {!envio.reenviable && envio.estado === "FALLIDO" && (
          <p className="m-0 text-xs text-muted">No se puede reenviar: el enlace de contraseña es secreto. La persona puede pedir otro.</p>
        )}
      </div>
      <div className="flex shrink-0 flex-wrap gap-2 self-start">
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => onVer(envio)}>
          <PiEnvelopeOpenBold aria-hidden="true" /> Ver correo
        </button>
        {puede && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => onReenviar(envio)}>
            <PiPaperPlaneTiltBold aria-hidden="true" /> Reenviar
          </button>
        )}
      </div>
    </li>
  );
}

// The email as the person received it: the same header as the template
// preview (Correos.jsx), then the body in a frame without scripts.
function DialogoVer({ envio, onClose }) {
  const [vista, setVista] = useState({ status: "loading" });
  const frameRef = useRef(null);
  const [alto, setAlto] = useState(320);
  const id = envio?.id_envio;

  useEffect(() => {
    if (!id) return undefined;
    let activo = true;
    setVista({ status: "loading" });
    setAlto(320);
    getJSON(`/envios-correo/${id}`)
      .then((v) => activo && setVista({ status: "ready", ...v }))
      .catch((err) => activo && setVista({ status: "error", error: err.message || "No se pudo abrir el correo." }));
    return () => {
      activo = false;
    };
  }, [id]);

  const medir = () => {
    const body = frameRef.current?.contentDocument?.body;
    if (body) setAlto(Math.max(240, body.scrollHeight + 4));
  };

  const doc = vista.html
    ? `<!doctype html><html><head><meta charset="utf-8"><base target="_blank"></head><body style="margin:0;padding:24px;background:#fff">${vista.html}</body></html>`
    : "";

  return (
    <Modal
      open={Boolean(envio)}
      onClose={onClose}
      size="lg"
      title={envio?.correo || "Correo enviado"}
      footer={
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Cerrar
        </button>
      }
    >
      {vista.status === "loading" ? (
        <p role="status" className="m-0 py-10 text-center text-sm text-muted">Abriendo el correo…</p>
      ) : vista.status === "error" ? (
        <InlineNotice>{vista.error}</InlineNotice>
      ) : (
        <div className="overflow-hidden rounded-lg border border-surface-200">
          <dl className="m-0 grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-3 gap-y-1.5 border-b border-surface-200 bg-surface-50 px-5 py-3.5 text-sm">
            <dt className="text-muted">Para</dt>
            <dd className="m-0 break-words text-charcoal-900">{vista.destinatario || "Sin dirección"}</dd>
            <dt className="text-muted">Fecha</dt>
            <dd className="m-0 tabular-nums text-charcoal-900">{fechaHora(vista.enviado_en || vista.creado_en)}</dd>
            <dt className="text-muted">Asunto</dt>
            <dd className="m-0 break-words font-semibold text-charcoal-950">{vista.asunto || "—"}</dd>
            {vista.adjuntos?.length > 0 && (
              <>
                <dt className="text-muted">Adjuntos</dt>
                <dd className="m-0 flex flex-wrap gap-1.5">
                  {vista.adjuntos.map((nombre) => (
                    <span key={nombre} className="inline-flex items-center gap-1 rounded border border-surface-200 bg-white px-2 py-0.5 text-xs text-charcoal-800">
                      <PiPaperclipBold aria-hidden="true" className="h-3 w-3" />
                      {nombre}
                    </span>
                  ))}
                </dd>
              </>
            )}
          </dl>
          {vista.aviso && <p className="m-0 border-b border-surface-200 px-5 py-3 text-sm text-muted">{vista.aviso}</p>}
          {doc && (
            <iframe
              ref={frameRef}
              title={`Contenido del correo «${vista.asunto || ""}»`}
              sandbox="allow-same-origin allow-popups"
              srcDoc={doc}
              onLoad={medir}
              style={{ height: alto }}
              className="block w-full border-0"
            />
          )}
        </div>
      )}
    </Modal>
  );
}

function DialogoReenviar({ envio, onClose, onDone }) {
  const formId = useId();
  const campoId = useId();
  const [destinatario, setDestinatario] = useState(envio?.destinatario || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const toast = useToast();

  useEffect(() => {
    setDestinatario(envio?.destinatario || "");
    setError("");
  }, [envio]);

  const enviar = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const r = await postJSON(`/envios-correo/${envio.id_envio}/reenviar`, { destinatario: destinatario.trim() });
      setSaving(false);
      if (r?.enviado) toast.success(r.message || "Correo reenviado.");
      else toast.warning(r?.message || "No se ha podido enviar.");
      onDone();
    } catch (err) {
      setSaving(false);
      setError(err.message || "No se ha podido reenviar.");
    }
  };

  return (
    <Modal
      open={Boolean(envio)}
      onClose={onClose}
      busy={saving}
      title="Reenviar el correo"
      description={envio ? `«${envio.correo || envio.clave_plantilla}» se compone otra vez con su texto actual y los documentos de ahora.` : undefined}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </button>
          <button type="submit" form={formId} className="btn btn-primary" disabled={saving || !destinatario.trim()}>
            {saving ? "Enviando…" : "Reenviar"}
          </button>
        </>
      }
    >
      <form id={formId} onSubmit={enviar} className="space-y-3">
        <div className="flex flex-col gap-1">
          <label htmlFor={campoId} className="text-sm font-semibold text-charcoal-800">
            Enviar a
          </label>
          <input
            id={campoId}
            type="email"
            className="input"
            value={destinatario}
            maxLength={254}
            onChange={(e) => setDestinatario(e.target.value)}
            autoComplete="off"
            required
          />
          <p className="m-0 text-xs text-muted">Si la dirección estaba mal, corrígela aquí. Solo cambia este envío, no los datos guardados.</p>
        </div>
        <InlineNotice>{error}</InlineNotice>
      </form>
    </Modal>
  );
}

export default function Envios() {
  const { filters, setFilter, setFilters, reset, active } = useUrlFilters(FILTROS);
  const [data, setData] = useState(null);
  const [salud, setSalud] = useState(null);
  const [correos, setCorreos] = useState([]);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const [reenviando, setReenviando] = useState(null);
  const [viendo, setViendo] = useState(null);

  const consulta = new URLSearchParams(
    Object.entries(filters).filter(([k, v]) => v && !(k === "pagina" && v === "1")),
  ).toString();

  const cargar = useCallback(async () => {
    setStatus((s) => (s === "loading" ? s : "refreshing"));
    setError("");
    try {
      const [lista, s] = await Promise.all([
        getJSON(`/envios-correo${consulta ? `?${consulta}` : ""}`),
        getJSON("/envios-correo/salud"),
      ]);
      setData(lista);
      setSalud(s);
      setStatus("ready");
    } catch (err) {
      setError(err.message || "No se pudo cargar la lista de envíos.");
      setStatus("error");
    }
  }, [consulta]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  useEffect(() => {
    getJSON("/correos")
      .then((r) => setCorreos(r?.correos || []))
      .catch(() => setCorreos([]));
  }, []);

  const filtrar = (key) => (value) => setFilters({ [key]: value, pagina: "1" });
  const pagina = data?.pagina || 1;
  const paginas = data ? Math.max(1, Math.ceil(data.total / data.por_pagina)) : 1;

  return (
    <div>
      <SeccionIntro>
        Cada correo automático que envía el portal: a quién, cuándo, qué pasó y, con «Ver correo», cómo le llegó. Si un envío falla por un problema pasajero se
        reintenta solo (al minuto, a los 10 minutos y a la hora). Los que fallan del todo se pueden reenviar. Se guardan 12 meses.
      </SeccionIntro>

      <SaludCorreo salud={salud} className="mb-4" />

      <FilterBar count={data ? countLabel(data.total, "envío", "envíos") : ""} onReset={reset} active={active} label="Filtros de envíos">
        <SearchField label="Destinatario" value={filters.q} onChange={filtrar("q")} placeholder="Correo electrónico" />
        <FilterSelect
          label="Estado"
          value={filters.estado}
          onChange={filtrar("estado")}
          allLabel="Todos"
          options={Object.entries(ESTADO).map(([value, e]) => ({ value, label: e.label }))}
        />
        <FilterSelect
          label="Correo"
          value={filters.clave}
          onChange={filtrar("clave")}
          allLabel="Todos"
          options={correos.map((c) => ({ value: c.clave, label: etiquetaCorreo(c) }))}
        />
        <FechaFiltro label="Desde" value={filters.desde} onChange={filtrar("desde")} />
        <FechaFiltro label="Hasta" value={filters.hasta} onChange={filtrar("hasta")} />
      </FilterBar>

      <div className="mt-4">
        {status === "loading" ? (
          <SkeletonCards />
        ) : status === "error" ? (
          <div role="alert" className="rounded-lg border border-surface-200 bg-white px-6 py-10 text-center shadow-card">
            <p className="m-0 font-semibold text-charcoal-950">No se pudo cargar la lista de envíos.</p>
            <p className="mt-2 text-sm text-muted">{error}</p>
            <button type="button" className="btn btn-secondary btn-sm mt-4" onClick={cargar}>
              Reintentar
            </button>
          </div>
        ) : !data.envios.length ? (
          <p role="status" className="m-0 rounded-lg border border-surface-200 bg-white px-6 py-10 text-center text-sm text-muted shadow-card">
            {active ? "Ningún envío coincide con los filtros." : "Todavía no se ha enviado ningún correo."}
          </p>
        ) : (
          <>
            <div className="mb-2 flex justify-end">
              <button type="button" className="btn btn-secondary btn-sm" onClick={cargar} disabled={status === "refreshing"}>
                <PiArrowClockwiseBold aria-hidden="true" className={status === "refreshing" ? "animate-spin" : ""} /> Actualizar
              </button>
            </div>
            <ul className="divide-y divide-surface-200 overflow-hidden rounded-lg border border-surface-200 bg-white shadow-card" aria-busy={status === "refreshing"}>
              {data.envios.map((e) => (
                <FilaEnvio key={e.id_envio} envio={e} onReenviar={setReenviando} onVer={setViendo} />
              ))}
            </ul>
            {paginas > 1 && (
              <nav aria-label="Paginación" className="mt-3 flex items-center justify-between gap-2 text-sm text-muted">
                <button type="button" className="btn btn-secondary btn-sm" disabled={pagina <= 1} onClick={() => setFilter("pagina", String(pagina - 1))}>
                  Anteriores
                </button>
                <span className="tabular-nums">
                  Página {pagina} de {paginas}
                </span>
                <button type="button" className="btn btn-secondary btn-sm" disabled={pagina >= paginas} onClick={() => setFilter("pagina", String(pagina + 1))}>
                  Más antiguos
                </button>
              </nav>
            )}
          </>
        )}
      </div>

      <DialogoVer envio={viendo} onClose={() => setViendo(null)} />

      <DialogoReenviar
        envio={reenviando}
        onClose={() => setReenviando(null)}
        onDone={() => {
          setReenviando(null);
          cargar();
        }}
      />
    </div>
  );
}

function FechaFiltro({ label, value, onChange }) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={id} className="text-xs font-semibold text-charcoal-700">
        {label}
      </label>
      <input
        id={id}
        type="date"
        max="9999-12-31"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-full rounded-lg border border-surface-200 bg-white px-3 text-sm text-charcoal-900 outline-none transition-colors duration-150 hover:border-surface-300 focus-visible:border-charcoal-500 focus-visible:ring-2 focus-visible:ring-charcoal-400/25"
      />
    </div>
  );
}
