import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useConvocatoriaEstado } from "../../hooks/useConvocatoriaEstado.js";
import { PiBankBold, PiFileTextBold, PiHourglassMediumBold } from "react-icons/pi";
import PageHeader from "../../components/ui/PageHeader.jsx";
import Tabs from "../../components/ui/Tabs.jsx";
import Seguimiento from "./Seguimiento.jsx";
import Plantillas from "./Plantillas.jsx";
import { SkeletonCards } from "../../components/ui/Loading.jsx";
import FilterChips, { plural } from "../../components/ui/FilterChips.jsx";

// Chip per document state (and, for signatures, whose): colour, the same
// reading as the state badges, and wording. «Por firmar» is the centre's own.
const CHIP_ESTADO = {
  "PENDIENTE_SUBIDA|": { kind: "wait", uno: "por subir" },
  "PENDIENTE_GENERACION|": { kind: "wait", uno: "por generar" },
  "PENDIENTE_VALIDACION|": { kind: "wait", uno: "por validar" },
  "PENDIENTE_FIRMA|CENTRO": { kind: "info", uno: "por firmar" },
  "PENDIENTE_FIRMA|OTROS": { kind: "others", uno: "espera la firma de otros", varios: "esperan la firma de otros" },
  "RECHAZADO|": { kind: "bad", uno: "rechazado", varios: "rechazados" },
  "VALIDADO|": { kind: "ok", uno: "validado", varios: "validados" },
  "COMPLETO|": { kind: "ok", uno: "completo", varios: "completos" },
};

export default function AdminDocumentsView() {
  // ?vista=plantillas opens the Plantillas tab (link from the panel warning).
  const [tab, setTab] = useState(() =>
    new URLSearchParams(window.location.search).get("vista") === "plantillas" ? "plantillas" : "seguimiento",
  );
  const [summary, setSummary] = useState(null);
  const [estados, setEstados] = useState(null);

  // Like every other staff list, Seguimiento starts on the active convocatoria
  // (a link or bookmark with ?convocatoria= keeps its own choice). Seguimiento
  // reads its filters from the URL once, when it mounts, so it is shown only
  // when the URL already carries the default: React Router applies the
  // navigation as a transition, after this render. Once done, a convocatoria
  // the user removes from the filter is not put back.
  const [params, setParams] = useSearchParams();
  const estado = useConvocatoriaEstado();
  const [defaultReady, setDefaultReady] = useState(() => params.has("convocatoria"));
  useEffect(() => {
    if (defaultReady) return;
    if (params.has("convocatoria")) {
      setDefaultReady(true);
      return;
    }
    if (estado.status === "loading") return;
    const activa = estado.data?.activa?.id_convocatoria;
    if (!activa) {
      setDefaultReady(true);
      return;
    }
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("convocatoria", String(activa));
      return next;
    }, { replace: true });
  }, [defaultReady, params, estado.status, estado.data, setParams]);


  return (
    <div className="flex-1 bg-surface-100">
      <div className="page-container space-y-6">
        <PageHeader
          title="Documentos"
          subtitle="Consulta, valida y controla los documentos del proceso Dual."
          espacio="ninguno"
          actions={
            tab === "seguimiento" && estados ? (
              <FilterChips
                chips={estados.opciones.map(({ estado, accionPendiente, count }) => {
                  const value = `${estado}|${accionPendiente}`;
                  const chip = CHIP_ESTADO[value] || { kind: "none", uno: estado.toLowerCase() };
                  return { key: "chip", value, kind: chip.kind, text: plural(count, chip.uno, chip.varios || chip.uno) };
                })}
                filters={{ chip: `${estados.actual.estado}|${estados.actual.accionPendiente}` }}
                onFilter={(_, value) => {
                  const [estado = "", accionPendiente = ""] = value.split("|");
                  estados.elegir(estado, accionPendiente);
                }}
              />
            ) : null
          }
        />

        {tab === "seguimiento" && <SummaryCards summary={summary} />}

        <Tabs
          label="Vista de documentos"
          tabs={[
            { id: "seguimiento", label: "Seguimiento" },
            { id: "plantillas", label: "Plantillas" },
          ]}
          value={tab}
          onChange={setTab}
        >
        {tab === "seguimiento" ? (
          defaultReady ? (
            <Seguimiento onSummary={setSummary} onEstados={setEstados} onOpenTemplates={() => setTab("plantillas")} />
          ) : (
            <SkeletonCards count={4} lines={2} label="Cargando documentos…" />
          )
        ) : (
          <Plantillas />
        )}
        </Tabs>
      </div>
    </div>
  );
}

// Totals for the current filters. "Total" also shows how many are already
// complete (total minus pendientes). Phones: three compact tiles in one row
// (number and label only), so the list starts on the first screen.
function SummaryCards({ summary }) {
  const total = summary?.total;
  const pendientes = summary?.pendientes;
  const alDia = total == null || pendientes == null ? null : Math.max(total - pendientes, 0);
  const pct = alDia == null || !total ? 0 : Math.round((alDia / total) * 100);
  const cards = [
    {
      label: "Documentos",
      value: total,
      hint: alDia == null ? "En seguimiento" : `${alDia} completados · ${pct}%`,
      Icon: PiFileTextBold,
      tone: "bg-surface-100 text-charcoal-700",
      progress: pct,
    },
    {
      label: "Pendientes",
      value: pendientes,
      hint: "Por generar, subir, firmar o validar",
      Icon: PiHourglassMediumBold,
      tone: "bg-amber-50 text-amber-700",
    },
    {
      label: "Acción del centro",
      value: summary?.accionCentro,
      hint: "Esperan a que el centro actúe",
      Icon: PiBankBold,
      tone: "bg-surface-100 text-charcoal-950",
    },
  ];
  return (
    <div className="grid grid-cols-3 gap-2 sm:gap-3" aria-live="polite">
      {cards.map(({ label, value, hint, Icon, tone, progress }) => (
        <div key={label} className="min-w-0 rounded-lg border border-surface-200 bg-white p-3 shadow-card sm:p-4">
          <div className="flex items-start gap-3">
            <span className={`hidden h-10 w-10 shrink-0 items-center justify-center rounded-lg sm:flex ${tone}`}>
              <Icon aria-hidden="true" className="h-[18px] w-[18px]" />
            </span>
            <div className="min-w-0">
              <p className="m-0 text-xs font-medium leading-tight text-charcoal-700 sm:text-sm">{label}</p>
              <p className="m-0 mt-1 text-xl font-semibold leading-tight tabular-nums text-charcoal-950 sm:mt-0.5 sm:text-2xl">{value == null ? "—" : value}</p>
            </div>
          </div>
          {progress != null && (
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-100 sm:mt-3" aria-hidden="true">
              <div className="h-full rounded-full bg-green-600 transition-[width] duration-[250ms] ease-out" style={{ width: `${progress}%` }} />
            </div>
          )}
          <p className={`m-0 hidden text-xs text-muted sm:block ${progress != null ? "mt-2" : "mt-3"}`}>{hint}</p>
        </div>
      ))}
    </div>
  );
}
