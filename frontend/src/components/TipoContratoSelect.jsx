import { useEffect, useId, useState } from "react";
import { PiArrowRightBold, PiPencilSimpleBold } from "react-icons/pi";
import { esConflicto, getJSON, mensajeConflicto, postJSON } from "../utils/api.js";
import { useToast } from "./feedback/ToastProvider.jsx";
import Modal from "./ui/Modal.jsx";
import InlineNotice from "./ui/InlineNotice.jsx";

// One request per page load for the contract-type catalogue.
let tiposPromise = null;
export function loadTiposContrato() {
  if (!tiposPromise) {
    tiposPromise = getJSON("/tiposContrato")
      .then((rows) => (Array.isArray(rows) ? rows : []))
      .catch((err) => {
        tiposPromise = null;
        throw err;
      });
  }
  return tiposPromise;
}

// Annex family of a contract type: Beca → Anexo III, any other → Anexo II.
export const familiaAnexo = (t) => (/beca/i.test(`${t.nombre || ""} ${t.nombre_mostrar || ""}`) ? "ANEXO_III" : "ANEXO_II");
// «Otro» needs the text of which contract it is (migration 030).
export const esOtro = (t) => /^otro$/i.test(String(t?.nombre || ""));
export const MAX_OTRO = 120;
const ANEXO = { ANEXO_II: "Anexo II", ANEXO_III: "Anexo III" };
const nombreTipo = (t) => (t ? t.nombre_mostrar || t.nombre : "Sin indicar");

// «¿Qué tipo de contrato?»: the text that goes with «Otro».
export function CampoOtro({ value, onChange, disabled, autoFocus = false }) {
  const id = useId();
  const restantes = MAX_OTRO - value.length;
  return (
    <div className="field">
      <label htmlFor={id}>¿Qué tipo de contrato?</label>
      <input
        id={id}
        className="input w-full text-sm"
        value={value}
        maxLength={MAX_OTRO}
        disabled={disabled}
        aria-required="true"
        autoFocus={autoFocus}
        placeholder="Por ejemplo: contrato en prácticas"
        aria-describedby={`${id}-ayuda`}
        onChange={(e) => onChange(e.target.value)}
      />
      <p id={`${id}-ayuda`} className="mt-1.5 flex justify-between gap-3 text-xs text-muted">
        <span>Aparecerá en la reserva y en el Anexo II.</span>
        {restantes < 30 && <span className="tabular-nums">{restantes}</span>}
      </p>
    </div>
  );
}

/**
 * Contract-type selector for a pending reservation (WF-1), staff only.
 * Choosing a type never saves at once: a dialog shows the change and what it
 * means (which annex, whether signatures are redone) and asks for the text
 * when the type is «Otro». Saving uses POST /reservas/:id/tipo-contrato.
 *
 * `familiaFija` (D2): once an annex of one family is under review or validated,
 * types of the other family are shown disabled (the backend refuses them too),
 * unless `permitirForzar` (the annex is withdrawn and everyone signs again).
 * `bare` drops the grey box when the caller already frames it (ReservaDetalle).
 */
const TipoContratoSelect = ({
  idReserva,
  idTipoContrato,
  tipoContratoOtro = null,
  onSaved,
  familiaFija = null,
  permitirForzar = false,
  labelOculto = false,
  bare = false,
  className = "",
}) => {
  const toast = useToast();
  const [tipos, setTipos] = useState([]);
  const actual = idTipoContrato != null ? String(idTipoContrato) : "";
  // The change being confirmed: { id, otro } (null when no dialog is open).
  const [cambio, setCambio] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    loadTiposContrato()
      .then((rows) => {
        if (!cancelled) setTipos(rows);
      })
      .catch(() => {
        if (!cancelled) setTipos([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => setCambio(null), [idReserva]);

  const tipoDe = (id) => tipos.find((t) => String(t.id_tipo_contrato) === String(id));
  const tipoActual = tipoDe(actual);
  const tipoNuevo = cambio ? tipoDe(cambio.id) : null;
  const forzar = Boolean(familiaFija) && permitirForzar && tipoNuevo && familiaAnexo(tipoNuevo) !== familiaFija;
  const pideOtro = Boolean(tipoNuevo && esOtro(tipoNuevo));
  const otroLimpio = (cambio?.otro || "").replace(/\s+/g, " ").trim();
  const sinCambios = cambio && cambio.id === actual && (!pideOtro || otroLimpio === (tipoContratoOtro || ""));
  const puedeGuardar = cambio && !saving && !sinCambios && (!pideOtro || otroLimpio.length > 0);

  const abrir = (id) => {
    if (!id) return;
    setError("");
    setCambio({ id, otro: id === actual ? tipoContratoOtro || "" : "" });
  };
  const cerrar = () => {
    if (!saving) setCambio(null);
  };

  const guardar = async (event) => {
    event?.preventDefault();
    if (!puedeGuardar) return;
    setSaving(true);
    setError("");
    try {
      await postJSON(`/reservas/${idReserva}/tipo-contrato`, {
        id_tipo_contrato: Number(cambio.id),
        ...(pideOtro ? { tipo_contrato_otro: otroLimpio } : {}),
        ...(forzar ? { forzar: true } : {}),
      });
      // Saved: the dialog closes and the selector is free while the panel reloads.
      setSaving(false);
      setCambio(null);
      toast.success(
        cambio.id === actual
          ? "Tipo de contrato actualizado."
          : `Tipo de contrato guardado: ya puede generarse o subirse el ${ANEXO[familiaAnexo(tipoNuevo)]}.`,
      );
      if (onSaved) await onSaved();
    } catch (err) {
      setSaving(false);
      if (esConflicto(err)) {
        // Confirmed, cancelled or its annex changed meanwhile: show the current state.
        setCambio(null);
        toast.warning(mensajeConflicto(err));
        if (onSaved) await onSaved();
      } else {
        setError(err.message || "No se pudo guardar el tipo de contrato.");
      }
    }
  };

  // What the change means, in one or two sentences.
  const consecuencias = () => {
    if (!tipoNuevo) return null;
    const anexoNuevo = ANEXO[familiaAnexo(tipoNuevo)];
    if (forzar) {
      return `El ${ANEXO[familiaFija]} actual se retira, con sus firmas, y se guarda en el historial. Habrá que generar el ${anexoNuevo} y volver a firmarlo todas las partes: empresa, centro y alumno.`;
    }
    if (!tipoActual) return `Se activará el ${anexoNuevo} de esta reserva.`;
    if (familiaAnexo(tipoActual) !== familiaAnexo(tipoNuevo)) return `La reserva pasará a usar el ${anexoNuevo} en lugar del ${ANEXO[familiaAnexo(tipoActual)]}.`;
    return `La reserva sigue usando el ${anexoNuevo}.`;
  };

  const selectId = `tipo-contrato-${idReserva}`;
  const formId = `${selectId}-cambio`;
  const textoActual = tipoActual
    ? esOtro(tipoActual) && tipoContratoOtro
      ? `Otro: ${tipoContratoOtro}`
      : nombreTipo(tipoActual)
    : "Sin indicar";

  return (
    <div className={bare ? className : `rounded-lg border border-surface-200 bg-surface-50 px-3 py-2.5 ${className}`}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <label
          htmlFor={selectId}
          className={labelOculto ? "sr-only" : "shrink-0 text-xs font-semibold uppercase tracking-widest text-muted"}
        >
          Tipo de contrato
        </label>
        {/* Always shows the saved type: a new choice only opens the dialog. */}
        <select
          id={selectId}
          className="select-input w-full py-2 text-sm sm:flex-1"
          value={actual}
          disabled={saving}
          onChange={(e) => abrir(e.target.value)}
        >
          <option value="" disabled>
            Sin indicar
          </option>
          {tipos.map((t) => {
            const bloqueado = Boolean(familiaFija) && !permitirForzar && familiaAnexo(t) !== familiaFija;
            const rehace = Boolean(familiaFija) && permitirForzar && familiaAnexo(t) !== familiaFija;
            return (
              <option key={t.id_tipo_contrato} value={t.id_tipo_contrato} disabled={bloqueado}>
                {t.nombre_mostrar || t.nombre}
                {bloqueado ? " (no disponible)" : rehace ? " (rehace las firmas)" : ""}
              </option>
            );
          })}
        </select>
      </div>
      {tipoActual && esOtro(tipoActual) ? (
        <p className="mb-0 mt-1.5 flex flex-wrap items-center gap-x-2 text-xs text-muted">
          <span className="min-w-0 break-words">
            {tipoContratoOtro ? (
              <>
                Contrato: <span className="font-medium text-charcoal-800">{tipoContratoOtro}</span>
              </>
            ) : (
              "Falta indicar qué contrato es."
            )}
          </span>
          <button type="button" className="inline-flex items-center gap-1 font-medium text-charcoal-950 underline underline-offset-2 decoration-charcoal-300 hover:decoration-charcoal-950" onClick={() => abrir(actual)}>
            <PiPencilSimpleBold aria-hidden="true" className="h-3 w-3" />
            {tipoContratoOtro ? "Cambiar" : "Indicarlo"}
          </button>
        </p>
      ) : (
        <p className="mb-0 mt-1.5 text-xs text-muted">
          {actual ? "Beca activa el Anexo III; el resto, el Anexo II." : "Indica el tipo de contrato para activar el Anexo II o III."}
        </p>
      )}

      <Modal
        open={Boolean(cambio)}
        onClose={cerrar}
        title={cambio?.id === actual ? "Qué contrato es" : "Cambiar el tipo de contrato"}
        size="sm"
        busy={saving}
        footer={
          <>
            <button type="button" className="btn btn-secondary btn-sm" onClick={cerrar} disabled={saving}>
              Cancelar
            </button>
            <button type="submit" form={formId} className={`btn btn-sm ${forzar ? "btn-danger btn-danger-fill" : "btn-primary"}`} disabled={!puedeGuardar}>
              {saving ? "Guardando…" : forzar ? "Cambiar y rehacer firmas" : "Guardar"}
            </button>
          </>
        }
      >
        <form id={formId} className="space-y-4" onSubmit={guardar}>
          {cambio && cambio.id !== actual && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="rounded-md border border-surface-200 bg-surface-50 px-2 py-1 text-charcoal-700">{textoActual}</span>
              <PiArrowRightBold aria-label="a" className="h-3.5 w-3.5 text-muted" />
              <span className="rounded-md border border-charcoal-300 bg-white px-2 py-1 font-semibold text-charcoal-950">{nombreTipo(tipoNuevo)}</span>
            </div>
          )}
          {cambio && cambio.id !== actual && (
            <p className={`m-0 text-sm leading-6 ${forzar ? "text-red-800" : "text-charcoal-800"}`}>{consecuencias()}</p>
          )}
          {pideOtro && <CampoOtro value={cambio.otro} onChange={(otro) => setCambio((c) => ({ ...c, otro }))} disabled={saving} autoFocus />}
          <InlineNotice tone="error">{error}</InlineNotice>
        </form>
      </Modal>
    </div>
  );
};

export default TipoContratoSelect;
