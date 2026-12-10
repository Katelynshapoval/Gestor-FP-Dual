import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PiArrowClockwiseBold, PiArrowRightBold, PiArrowsClockwiseBold, PiBuildingsBold, PiCheckCircleBold, PiClipboardTextBold, PiFileTextBold, PiNotePencilBold, PiStudentBold } from "react-icons/pi";
import PageHeader from "../../components/ui/PageHeader";
import { FilterSelect } from "../../components/ui/FilterBar.jsx";
import { datosGuardados, getJSON } from "../../utils/api.js";
import { useUser } from "../../context/UserContext";
import { useUrlFilters } from "../../hooks/useUrlFilters.js";
import { formatFecha } from "../../utils/fechas.js";
import Invitacion from "../../recorrido/Invitacion.jsx";
import SaludCorreo from "../Envios/SaludCorreo.jsx";

// Staff dashboard (Phase 4): what needs the centre's attention in one
// convocatoria, each card opening the list already filtered. Counts come from
// GET /panel/resumen; nothing is computed or invented in the browser.

const qs = (params) => new URLSearchParams(params).toString();

function tareas(c, conv) {
  const id = String(conv.id_convocatoria);
  const nombre = conv.nombre;
  return [
    {
      key: "alumnos",
      n: c.solicitudes_alumno_pendientes,
      singular: "solicitud de alumno por revisar",
      plural: "solicitudes de alumnos por revisar",
      hint: "Revisa CV y Anexo DGA y valida o rechaza la solicitud.",
      to: `/alumnos?${qs({ convocatoria: nombre, estado: "PENDIENTE" })}`,
      Icon: PiStudentBold,
    },
    {
      key: "empresas",
      n: c.solicitudes_empresa_pendientes,
      singular: "solicitud de empresa por revisar",
      plural: "solicitudes de empresas por revisar",
      hint: "Se valida al validar su convenio firmado, o con «Validar solicitud» si conserva el convenio de otro año.",
      to: `/empresas?${qs({ curso: nombre, estado: "PENDIENTE" })}`,
      Icon: PiBuildingsBold,
    },
    {
      key: "renovar",
      n: c.convenios_por_renovar ?? 0,
      singular: "convenio por renovar",
      plural: "convenios por renovar",
      hint: "Una empresa cambió sus ciclos o se sustituyó su convenio: generar el nuevo, esperar la firma y validarlo.",
      to: `/empresas?${qs({ curso: nombre, convenio: "renovar" })}`,
      Icon: PiArrowsClockwiseBold,
    },
    {
      key: "documentos",
      n: c.documentos_accion_centro,
      singular: "documento espera al centro",
      plural: "documentos esperan al centro",
      hint: "Generar, firmar como centro, validar o rechazar.",
      to: `/documentos?${qs({ convocatoria: id, accionPendiente: "CENTRO" })}`,
      Icon: PiFileTextBold,
    },
    {
      key: "cambios",
      n: c.cambios_empresa_pendientes,
      singular: "cambio de datos de empresa por aprobar",
      plural: "cambios de datos de empresa por aprobar",
      hint: "Las empresas proponen cambios; se aplican cuando el centro los aprueba.",
      to: `/empresas?${qs({ curso: nombre, cambios: "pendiente" })}`,
      Icon: PiNotePencilBold,
    },
    {
      key: "cambiosAlumno",
      n: c.cambios_alumno_pendientes ?? 0,
      singular: "cambio de datos de alumno por aprobar",
      plural: "cambios de datos de alumnos por aprobar",
      hint: "Los alumnos corrigen sus datos; se aplican cuando el centro los aprueba.",
      to: `/alumnos?${qs({ convocatoria: nombre, cambios: "pendiente" })}`,
      Icon: PiNotePencilBold,
    },
  ];
}

// Same groups and order as the Reservas page.
function reservas(r, conv) {
  const to = (grupo) => `/reservas?${qs({ convocatoria: conv.nombre, grupo })}`;
  return [
    { key: "revisar", n: r.revisar, label: "Anexo pendiente de validar", to: to("revisar"), centro: true },
    { key: "listas", n: r.listas, label: "Listas para confirmar", to: to("listas"), centro: true },
    { key: "sinTipo", n: r.sinTipo, label: "Sin tipo de contrato", to: to("sinTipo"), centro: true },
    { key: "firmas", n: r.firmas, label: "Anexo pendiente de firmas", to: to("firmas") },
    { key: "documento", n: r.documento, label: "Falta el anexo o fue rechazado", to: to("documento") },
  ];
}

const TareaCard = ({ t }) => {
  const done = t.n === 0;
  const text = `${t.n} ${t.n === 1 ? t.singular : t.plural}`;
  return (
    <li className="flex min-w-0 flex-[1_1_15rem]">
      <Link
        to={t.to}
        // One border for all cards: the amber «Pendiente» badge alone says
        // which ones need the centre (design direction, phase D).
        className="group flex h-full w-full flex-col gap-3 rounded-lg border border-surface-200 bg-white px-4 py-3 shadow-card outline-none transition-[border-color,box-shadow,transform] duration-200 ease-out hover:-translate-y-0.5 hover:border-surface-300 motion-reduce:hover:translate-y-0 hover:shadow-card-hover focus-visible:ring-2 focus-visible:ring-charcoal-900/25 sm:p-5"
      >
        {/* Phones: one compact row — number, what it is, and an arrow. */}
        <div className="flex items-center gap-3 sm:hidden">
          <span
            className={`w-10 shrink-0 text-2xl font-semibold leading-none tabular-nums ${done ? "text-charcoal-500" : "text-charcoal-950"}`}
          >
            {t.n}
          </span>
          <span className="min-w-0 flex-1 text-sm font-semibold leading-snug text-charcoal-900">
            {t.n === 1 ? t.singular : t.plural}
          </span>
          {done ? (
            <PiCheckCircleBold aria-label="Al día" className="shrink-0 text-green-700" />
          ) : (
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-amber-500" aria-label="Pendiente" role="img" />
          )}
          <PiArrowRightBold aria-hidden="true" className="shrink-0 text-charcoal-950" />
        </div>
        <div className="hidden items-start justify-between gap-3 sm:flex">
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${
              done ? "border-surface-200 bg-surface-50 text-muted" : "border-surface-200 bg-surface-100 text-charcoal-900"
            }`}
          >
            <t.Icon aria-hidden="true" className="h-5 w-5" />
          </span>
          {done ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-green-800">
              <PiCheckCircleBold aria-hidden="true" /> Al día
            </span>
          ) : (
            <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-900">
              Pendiente
            </span>
          )}
        </div>
        <p className="m-0 hidden sm:block">
          <span className={`block text-3xl font-semibold leading-none tabular-nums ${done ? "text-charcoal-700" : "text-charcoal-950"}`}>
            {t.n}
          </span>
          <span className="mt-1.5 block text-sm font-semibold text-charcoal-900">{t.n === 1 ? t.singular : t.plural}</span>
        </p>
        <p className="m-0 hidden text-xs leading-5 text-muted sm:block">{t.hint}</p>
        <span className="mt-auto hidden items-center gap-2 text-sm font-semibold text-charcoal-950 sm:inline-flex">
          <span className="sr-only">{text}: </span>Ver lista
          <PiArrowRightBold aria-hidden="true" className="transition-transform duration-150 group-hover:translate-x-1 motion-reduce:transition-none" />
        </span>
      </Link>
    </li>
  );
};

const Skeleton = () => (
  <div aria-hidden="true" className="space-y-6">
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="h-48 motion-safe:animate-pulse rounded-lg border border-surface-200 bg-white p-5 shadow-card">
          <div className="h-10 w-10 rounded-lg bg-surface-100" />
          <div className="mt-4 h-7 w-12 rounded bg-surface-200" />
          <div className="mt-3 h-3 w-40 rounded bg-surface-100" />
        </div>
      ))}
    </div>
    <div className="h-40 motion-safe:animate-pulse rounded-lg border border-surface-200 bg-white shadow-card" />
  </div>
);

const Panel = () => {
  const { user } = useUser();
  const { filters, setFilter } = useUrlFilters({ convocatoria: "" });
  // Opened again, it shows the last figures at once and refreshes them quietly.
  const [state, setState] = useState(() => {
    const url = `/panel/resumen${filters.convocatoria ? `?${qs({ convocatoria: filters.convocatoria })}` : ""}`;
    const data = datosGuardados(url);
    return data ? { status: "refreshing", data, error: null } : { status: "loading", data: null, error: null };
  });
  // Administrators also see how email delivery is doing (migration 031).
  const [salud, setSalud] = useState(() => datosGuardados("/envios-correo/salud") || null);
  const esAdmin = user?.rol === "ADMINISTRADOR";

  const load = useCallback(() => {
    setState((s) => ({ ...s, status: s.data ? "refreshing" : "loading", error: null }));
    if (esAdmin) {
      getJSON("/envios-correo/salud")
        .then(setSalud)
        .catch(() => setSalud(null));
    }
    const query = filters.convocatoria ? `?${qs({ convocatoria: filters.convocatoria })}` : "";
    return getJSON(`/panel/resumen${query}`)
      .then((data) => setState({ status: "ready", data, error: null }))
      .catch((error) => setState((s) => ({ status: s.data ? "ready" : "error", data: s.data, error })));
  }, [filters.convocatoria, esAdmin]);

  useEffect(() => {
    load();
  }, [load]);

  const { status, data, error } = state;
  const conv = data?.convocatoria;
  const c = data?.contadores;

  const lista = conv && c ? tareas(c, conv) : [];
  // Groups with reservations come first; empty ones stay listed but quiet.
  const grupos = conv && c ? [...reservas(c.reservas, conv)].sort((a, b) => (b.n > 0) - (a.n > 0)) : [];
  const nadaPendiente = lista.every((t) => t.n === 0) && grupos.filter((g) => g.centro).every((g) => g.n === 0);

  return (
    <div className="page-container space-y-6">
      <PageHeader
        title="Panel"
        subtitle={
          conv
            ? `Convocatoria ${conv.nombre}${conv.activa ? " (activa)" : ""} · del ${formatFecha(conv.fecha_inicio)} al ${formatFecha(conv.fecha_fin)}`
            : "Lo que necesita la atención del centro."
        }
        className="mb-0"
        actions={
          data?.convocatorias?.length ? (
            <div className="flex flex-wrap items-end gap-2">
              <FilterSelect
                label="Convocatoria"
                value={filters.convocatoria || String(conv?.id_convocatoria || "")}
                onChange={(v) => setFilter("convocatoria", v)}
                options={data.convocatorias.map((o) => ({
                  value: String(o.id_convocatoria),
                  label: `${o.nombre}${o.activa ? " (activa)" : ""}`,
                }))}
                className="min-w-48"
              />
              <button type="button" className="btn btn-secondary" onClick={load} disabled={status === "refreshing"}>
                <PiArrowClockwiseBold aria-hidden="true" className={status === "refreshing" ? "animate-spin" : ""} />
                Actualizar
              </button>
            </div>
          ) : null
        }
      />

      {status === "loading" ? (
        <>
          <p className="sr-only" role="status">
            Cargando el panel…
          </p>
          <Skeleton />
        </>
      ) : status === "error" ? (
        <div role="alert" className="rounded-lg border border-surface-200 bg-white px-6 py-12 text-center shadow-card">
          <p className="font-semibold text-charcoal-950">No se pudo cargar el panel.</p>
          <p className="mt-2 text-sm text-muted">{error?.message}</p>
          <button type="button" className="btn btn-secondary btn-sm mt-4" onClick={load}>
            Reintentar
          </button>
        </div>
      ) : !conv ? (
        <div role="status" className="rounded-lg border border-surface-200 bg-white px-6 py-12 text-center shadow-card">
          <p className="font-semibold text-charcoal-950">Todavía no hay ninguna convocatoria.</p>
          {user?.rol === "ADMINISTRADOR" ? (
            <Link to="/configuracion/convocatorias" className="btn btn-primary btn-sm mt-4">
              Ir a Convocatorias
            </Link>
          ) : (
            <p className="mt-2 text-sm text-muted">Un administrador tiene que crearla.</p>
          )}
        </div>
      ) : (
        <div className="space-y-8" aria-busy={status === "refreshing"}>
          {error && (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-800">
              No se pudo actualizar: {error.message}. Se muestran los últimos datos cargados.
            </p>
          )}
          {esAdmin && <SaludCorreo salud={salud} enlace soloProblemas />}
          {c.convenio && !c.convenio.plantilla_activa && (
            <p role="status" className="m-0 flex flex-col gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between">
              <span>
                No hay plantilla activa de Convenio.{" "}
                {c.convenio.solicitudes_sin_convenio > 0
                  ? `${c.convenio.solicitudes_sin_convenio} ${
                      c.convenio.solicitudes_sin_convenio === 1 ? "solicitud de empresa espera" : "solicitudes de empresa esperan"
                    } su convenio.`
                  : "Las empresas no recibirán su convenio hasta que se suba."}
              </span>
              <Link to="/documentos?vista=plantillas" className="btn btn-secondary btn-sm shrink-0">
                Ir a Plantillas
              </Link>
            </p>
          )}
          {/* No grand total: an annex awaiting validation is both a document and a reservation task. */}
          {nadaPendiente && (
            <p role="status" className="m-0 flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-900">
              <PiCheckCircleBold aria-hidden="true" /> No hay nada pendiente para el centro en esta convocatoria.
            </p>
          )}

          <Invitacion />
          <section aria-labelledby="panel-solicitudes">
            <h2 id="panel-solicitudes" className="form-section-title mb-4">
              Solicitudes y documentos
            </h2>
            {/* Rows fill the width whatever the number of cards (no lonely last card). */}
            <ul className="flex flex-wrap gap-4">
              {lista.map((t) => (
                <TareaCard key={t.key} t={t} />
              ))}
            </ul>
          </section>

          <section aria-labelledby="panel-reservas">
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="panel-reservas" className="form-section-title mb-0">
                Reservas pendientes ({c.reservas.pendientes})
              </h2>
              <Link
                to={`/reservas?${qs({ convocatoria: conv.nombre })}`}
                className="text-sm font-semibold text-charcoal-950 underline underline-offset-2 decoration-charcoal-300 hover:decoration-charcoal-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-charcoal-900/25"
              >
                Ver todas las reservas
              </Link>
            </div>
            {grupos.every((g) => g.n === 0) && (
              <p className="m-0 rounded-lg border border-surface-200 bg-white px-5 py-4 text-sm text-muted shadow-card">
                No hay reservas pendientes en esta convocatoria.
              </p>
            )}
            {/* Only the groups that have something: rows of zeros were noise. */}
            <ul className="overflow-hidden rounded-lg border border-surface-200 bg-white shadow-card empty:hidden">
              {grupos.filter((g) => g.n > 0).map((g) => (
                <li key={g.key} className="border-b border-surface-200 last:border-b-0">
                  <Link
                    to={g.to}
                    className={`flex items-center justify-between gap-4 px-5 outline-none transition-colors duration-150 hover:bg-surface-50 focus-visible:bg-surface-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-charcoal-900/25 ${
                      g.n > 0 ? "py-3.5" : "bg-surface-50/60 py-2.5"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <PiClipboardTextBold aria-hidden="true" className={`h-[18px] w-[18px] shrink-0 ${g.n > 0 ? "text-muted" : "text-charcoal-300"}`} />
                      <span className="min-w-0">
                        <span className={`block text-sm ${g.n > 0 ? "font-semibold text-charcoal-950" : "font-medium text-muted"}`}>{g.label}</span>
                        <span className="block text-xs text-muted">
                          {g.centro ? "Acción del centro" : "Esperando a la empresa o al alumno"}
                        </span>
                      </span>
                    </span>
                    <span
                      className={`inline-flex min-w-10 items-center justify-center rounded-md border px-2.5 py-1 text-sm font-semibold ${
                        g.n > 0 && g.centro
                          ? "border-amber-200 bg-amber-50 text-amber-900"
                          : g.n > 0
                          ? "border-surface-200 bg-surface-50 text-charcoal-700"
                          : "border-transparent text-charcoal-400"
                      }`}
                    >
                      {g.n}
                      <span className="sr-only"> reservas</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
};

export default Panel;
