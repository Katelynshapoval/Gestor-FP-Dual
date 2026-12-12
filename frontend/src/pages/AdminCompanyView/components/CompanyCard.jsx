import { useState } from "react";
import { PiBuildingsBold, PiCheckBold, PiCheckCircleBold, PiFileTextBold, PiHourglassMediumBold, PiPencilSimpleBold, PiPlusBold, PiXBold, PiXCircleBold } from "react-icons/pi";
import { formatDate, InfoRow } from "../helpers";

import {
  cardBodyClass,
  cardClass,
  cardEspClass,
  cardNameClass,
  sectionLabelClass,
  sectionLabelBaseClass,
  signedBadgeClass,
} from "../../../components/ui/cardStyles";
import ReservaDetalle from "../../../components/reservas/ReservaDetalle.jsx";
import ReservaResumenBadges from "../../../components/reservas/ReservaResumenBadges.jsx";
import EmpresaDatosActions from "./EmpresaDatosActions.jsx";
import AsignarAlumnoModal from "./AsignarAlumnoModal.jsx";
import EstadoSolicitudEmpresa from "./EstadoSolicitudEmpresa.jsx";
import CardActions, { cardHeaderActions, cardHeaderBadges, cardHeaderGrid, cardHeaderName } from "../../../components/ui/CardActions.jsx";
import RenovacionConvenio from "./RenovacionConvenio.jsx";
import CuentaPanel from "../../../components/CuentaPanel.jsx";
import TutoresEmpresa from "../../CompanyView/TutoresEmpresa.jsx";
import CupoReductionDialog from "../../../components/CupoReductionDialog.jsx";
import { postJSON, putJSON } from "../../../utils/api.js";
import { cicloLabel, countChanged, espId } from "../../../utils/especialidades.js";
import { useToast } from "../../../components/feedback/ToastProvider.jsx";
import InlineNotice from "../../../components/ui/InlineNotice.jsx";
import { tipoContratoLabel } from "../../../utils/labels.js";
import LongText from "../../../components/ui/LongText.jsx";
import { telefonoLegible } from "../../../utils/formatValidation.js";

export const EspecialidadList = ({
  especialidades,
  catalogo = [],
  solicitudId,
  canEdit,
  onUpdated,
  avisoConvenio = null,
}) => {
  const toast = useToast();
  const [drafts, setDrafts] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [fieldError, setFieldError] = useState("");
  const [adding, setAdding] = useState(false);
  const [newEspId, setNewEspId] = useState("");
  const [newCantidad, setNewCantidad] = useState("1");
  const [picker, setPicker] = useState(null);
  const [editingId, setEditingId] = useState(null);

  // 0 places = the ciclo was taken out: not listed, and it can be added again.
  const conPlazas = (especialidades || []).filter((esp) => Number(esp.cantidad_alumnos) > 0);
  const owned = new Set(conPlazas.map((esp) => espId(esp)));
  const missing = catalogo.filter((esp) => !owned.has(espId(esp)));

  const save = async (e, ids) => {
    const idOferta = e.id_solicitud_empresa_especialidad;
    const cantidad = Number(drafts[idOferta] ?? e.cantidad_alumnos);
    if (!Number.isInteger(cantidad) || cantidad < 0) {
      setFieldError("La cantidad debe ser un entero mayor o igual que 0.");
      return;
    }
    setFieldError("");
    setSavingId(idOferta);
    try {
      const data = await putJSON(
        `/solicitudes/empresa/${solicitudId}/especialidades/${idOferta}/cantidad`,
        {
          cantidad,
          confirmar_cancelaciones: Boolean(ids),
          ids_reservas_cancelar: ids || [],
        },
      );
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[idOferta];
        return next;
      });
      setPicker(null);
      setEditingId(null);
      if (data.canceladas?.length) {
        toast.warning(data.message || "Se han cancelado las reservas pendientes seleccionadas.");
      } else {
        toast.success("Número de plazas actualizado.");
      }
      if (onUpdated) onUpdated();
    } catch (err) {
      if (err.status === 409 && err.body?.requires_selection) {
        setPicker({
          esp: e,
          desde: err.body.cantidad_actual,
          hasta: err.body.cantidad_nueva,
          pendientes: err.body.pendientes || [],
          requiredCount: err.body.cancelar_pendientes,
        });
      } else {
        toast.error(err.message || "Error al actualizar las plazas.");
      }
    } finally {
      setSavingId(null);
    }
  };

  const add = async () => {
    const id = Number(newEspId);
    const cantidad = Number(newCantidad);
    if (!missing.some((esp) => espId(esp) === id)) {
      setFieldError("Selecciona un ciclo que aún no esté en la solicitud.");
      return;
    }
    if (!Number.isInteger(cantidad) || cantidad < 1) {
      setFieldError("Indica al menos un alumno para añadir el ciclo.");
      return;
    }
    setSavingId("new");
    setFieldError("");
    try {
      const data = await postJSON(`/solicitudes/empresa/${solicitudId}/especialidades`, {
        id_especialidad: id,
        cantidad,
      });
      setAdding(false);
      setNewEspId("");
      setNewCantidad("1");
      toast.success(data?.convenio_renovado ? data.message : "Ciclo añadido correctamente.");
      if (onUpdated) onUpdated();
    } catch (err) {
      toast.error(err.message || "Error al añadir el ciclo.");
    } finally {
      setSavingId(null);
    }
  };

  const closeAdd = () => {
    setAdding(false);
    setNewEspId("");
    setNewCantidad("1");
    setFieldError("");
  };

  const stopEditing = (idOferta) => {
    setEditingId(null);
    setFieldError("");
    setDrafts((prev) => {
      const next = { ...prev };
      delete next[idOferta];
      return next;
    });
  };

  const list = conPlazas;

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className={sectionLabelBaseClass}>Especialidades solicitadas</p>
        {canEdit && missing.length > 0 && !adding && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAdding(true)}>
            <PiPlusBold aria-hidden="true" className="h-3.5 w-3.5" />
            Añadir ciclo
          </button>
        )}
      </div>
      <InlineNotice tone="error">{fieldError}</InlineNotice>
      {list.length === 0 && !adding && <p className="text-sm text-muted">Sin datos</p>}
      {list.length > 0 && (
        <ul className="m-0 list-none divide-y divide-surface-200 rounded-lg border border-surface-200 p-0">
          {list.map((e) => {
            const idOferta = e.id_solicitud_empresa_especialidad;
            const current = drafts[idOferta] ?? String(e.cantidad_alumnos);
            const changed = countChanged(current, e.cantidad_alumnos);
            const editing = editingId === idOferta;
            const saving = savingId === idOferta;
            return (
              <li key={idOferta || e.id_especialidad} className="px-3 py-1.5">
                <div className="flex min-h-8 items-center justify-between gap-3">
                <span className="min-w-0 flex-1 break-words text-sm text-charcoal-800">{cicloLabel(e)}</span>
                {editing ? (
                  <span className="flex shrink-0 items-center gap-1">
                    <input
                      type="number"
                      min="0"
                      step="1"
                      aria-label={`Plazas de ${cicloLabel(e)}`}
                      className="input w-16 px-2 py-1 text-sm"
                      value={current}
                      disabled={saving}
                      autoFocus
                      onChange={(ev) => setDrafts((prev) => ({ ...prev, [idOferta]: ev.target.value }))}
                      onKeyDown={(ev) => {
                        if (ev.key === "Enter" && changed) save(e);
                        if (ev.key === "Escape") stopEditing(idOferta);
                      }}
                    />
                    <button
                      type="button"
                      className={iconBtnClass}
                      disabled={saving || !changed}
                      onClick={() => save(e)}
                      aria-label={`Guardar plazas de ${cicloLabel(e)}`}
                      title="Guardar"
                    >
                      <PiCheckBold aria-hidden="true" className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      className={iconBtnClass}
                      disabled={saving}
                      onClick={() => stopEditing(idOferta)}
                      aria-label="Cancelar"
                      title="Cancelar"
                    >
                      <PiXBold aria-hidden="true" className="h-4 w-4" />
                    </button>
                  </span>
                ) : (
                  <span className="flex shrink-0 items-center gap-1">
                    <span className="text-sm text-muted">
                      {e.cantidad_alumnos} {Number(e.cantidad_alumnos) === 1 ? "plaza" : "plazas"}
                    </span>
                    {canEdit && idOferta && (
                      <button
                        type="button"
                        className={iconBtnClass}
                        onClick={() => setEditingId(idOferta)}
                        aria-label={`Cambiar plazas de ${cicloLabel(e)}`}
                        title="Cambiar plazas"
                      >
                        <PiPencilSimpleBold aria-hidden="true" className="h-[18px] w-[18px]" />
                      </button>
                    )}
                  </span>
                )}
                </div>
                {editing && String(current).trim() !== "" && Number(current) === 0 && (
                  <p role="note" className="m-0 pb-1 pt-1 text-xs leading-5 text-amber-900">
                    Con 0 plazas el ciclo se quita de la solicitud.
                    {avisoConvenio ? " Como cambian los ciclos, la empresa tendrá que firmar un convenio nuevo." : ""}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {adding && (
        <>
        {avisoConvenio && (
          <p className="m-0 mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-900">
            {avisoConvenio}
          </p>
        )}
        <AddRow
          missing={missing}
          newEspId={newEspId}
          newCantidad={newCantidad}
          setNewEspId={setNewEspId}
          setNewCantidad={setNewCantidad}
          saving={savingId === "new"}
          onAdd={add}
          onCancel={closeAdd}
        />
        </>
      )}
      <CupoReductionDialog
        open={Boolean(picker)}
        desde={picker?.desde}
        hasta={picker?.hasta}
        pendientes={picker?.pendientes || []}
        requiredCount={picker?.requiredCount || 0}
        busy={Boolean(savingId)}
        onCancel={() => setPicker(null)}
        onConfirm={(ids) => save(picker.esp, ids)}
      />
    </div>
  );
};

const iconBtnClass =
  "flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors duration-150 hover:bg-surface-100 hover:text-charcoal-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-charcoal-900/25 disabled:cursor-not-allowed disabled:opacity-40";

// One line: ciclo, places, confirm, cancel.
function AddRow({ missing, newEspId, newCantidad, setNewEspId, setNewCantidad, saving, onAdd, onCancel }) {
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg border border-dashed border-surface-300 bg-surface-50 p-2">
      <select
        className="select-input min-w-0 flex-1 py-1.5 text-sm"
        aria-label="Ciclo a añadir"
        value={newEspId}
        disabled={saving}
        autoFocus
        onChange={(event) => setNewEspId(event.target.value)}
      >
        <option value="">Selecciona un ciclo</option>
        {missing.map((esp) => (
          <option key={espId(esp)} value={espId(esp)}>{cicloLabel(esp)}</option>
        ))}
      </select>
      <input
        type="number"
        min="1"
        step="1"
        aria-label="Número de plazas"
        title="Número de plazas"
        className="input w-20 py-1.5 text-sm"
        value={newCantidad}
        disabled={saving}
        onChange={(event) => setNewCantidad(event.target.value)}
      />
      <span className="flex gap-1">
        <button type="button" className={iconBtnClass} disabled={saving || !newEspId} onClick={onAdd} aria-label="Añadir ciclo" title="Añadir">
          <PiCheckBold aria-hidden="true" className="h-4 w-4" />
        </button>
        <button type="button" className={iconBtnClass} disabled={saving} onClick={onCancel} aria-label="Cancelar" title="Cancelar">
          <PiXBold aria-hidden="true" className="h-4 w-4" />
        </button>
      </span>
    </div>
  );
}

// Reservations of THIS application (this convocatoria only, WF-9). Each one
// opens the shared ReservaDetalle panel.
const ESTADOS_RESERVA = [
  ["CONFIRMADA", "confirmada", "confirmadas"],
  ["PENDIENTE", "pendiente", "pendientes"],
  ["CANCELADA", "cancelada", "canceladas"],
];

// "4 reservas en esta convocatoria: 2 confirmadas, 1 pendiente, 1 cancelada."
function resumenReservas(reservations) {
  const total = reservations?.length || 0;
  if (!total) return "Ninguna reserva en esta convocatoria.";
  const partes = ESTADOS_RESERVA.map(([estado, uno, varios]) => {
    const n = reservations.filter((r) => r.estado_reserva === estado).length;
    return n ? `${n} ${n === 1 ? uno : varios}` : null;
  }).filter(Boolean);
  return `${total} ${total === 1 ? "reserva" : "reservas"} en esta convocatoria${partes.length ? `: ${partes.join(", ")}` : ""}.`;
}

const ReservasList = ({ reservations, onAssign, onUpdated }) => {
  const [abierta, setAbierta] = useState(null);
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 text-sm text-muted">{resumenReservas(reservations)}</p>
        <button type="button" className="btn btn-outline-brand btn-sm shrink-0" onClick={onAssign}>
          Asignar alumno
        </button>
      </div>
      {!reservations || reservations.length === 0 ? (
        <p className="py-4 text-center text-sm text-muted">Esta solicitud no tiene reservas.</p>
      ) : (
        <div className="space-y-2">
          {reservations.map((r) => (
            <div
              key={r.id_reserva}
              className="flex flex-col gap-2 rounded-lg border border-surface-200 bg-white px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold" title={r.alumno || undefined}>{r.alumno}</p>
                <p className="break-words text-xs text-muted">
                  {[r.especialidad, r.dni_alumno, tipoContratoLabel(r.tipo_contrato)].filter(Boolean).join(" · ")}
                </p>
              </div>
              <div className="flex flex-col gap-2 sm:items-end">
                <ReservaResumenBadges compact estado={r.estado_reserva} resumen={r.documentos_resumen} />
                <button type="button" className="btn btn-secondary btn-sm w-fit" onClick={() => setAbierta(r.id_reserva)}>
                  Gestionar reserva
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      <ReservaDetalle
        idReserva={abierta}
        open={Boolean(abierta)}
        onClose={() => setAbierta(null)}
        onChanged={onUpdated}
      />
    </div>
  );
};

// Admin company card with inner tabs for company info and their student reservations
const CompanyCard = ({
  empresa,
  reservations = [],
  transports = [],
  catalogo = [],
  isExpanded,
  onToggle,
  onViewConvenio,
  onUpdated,
  isAdmin = false,
}) => {
  const id = empresa.id_solicitud_empresa;
  const [innerTab, setInnerTab] = useState("info");
  const [editSignal, setEditSignal] = useState(0);
  const [editingCompany, setEditingCompany] = useState(false);
  const [assigning, setAssigning] = useState(false);

  const convenioStatus = !empresa.tieneConvenio
    ? "sin_convenio"
    : empresa.convenio_estado === "RECHAZADO"
      ? "rechazado"
      : empresa.convenio_validado
        ? "validado"
        : "pendiente";

  const statusConfig = {
    validado: {
      label: "Convenio validado",
      cls: "bg-green-500/10 text-green-800",
      Icon: PiCheckCircleBold,
    },
    rechazado: {
      label: "Convenio rechazado",
      cls: "bg-red-500/10 text-red-800",
      Icon: PiXCircleBold,
    },
    pendiente: {
      label: "Convenio pendiente de validar",
      cls: "bg-amber-100 text-amber-800",
      Icon: PiHourglassMediumBold,
    },
    sin_convenio: {
      label: "Sin convenio",
      cls: "bg-red-500/10 text-red-800",
      Icon: PiXCircleBold,
    },
  };
  const { label, cls, Icon } = statusConfig[convenioStatus];

  const razonSocial = empresa.empresa || empresa.razonSocial;
  const emailCoord = empresa.emailCoordinador;
  const nombreCoord = empresa.nombreCoordinador;
  const telCoord = telefonoLegible(empresa.telefonoCoordinador);
  const telEmpresa = telefonoLegible(empresa.telEmpresa);
  const dirRazSocial = empresa.dirRazSocial;
  const municipio = empresa.municipio;
  const provincia = empresa.provincia;
  const cp = empresa.cpRazSoc;
  const responsable = empresa.responsableLegal;
  const dniRl = empresa.dniRl;
  const cargo = empresa.cargo;
  const descripcion = empresa.descripcion_puesto || empresa.descripcionPuesto;

  const direccion = [dirRazSocial, municipio, provincia, cp]
    .filter(Boolean)
    .join(", ");

  const innerTabCls = (active) =>
    `shrink-0 whitespace-nowrap px-4 py-1.5 text-sm font-semibold border-b-2 transition ${
      active
        ? "border-brand-600 text-charcoal-950"
        : "border-transparent text-muted hover:text-charcoal-700"
    }`;

  return (
    <div className={cardClass}>
      {/* Card header */}
      <div className={cardHeaderGrid} onClick={() => onToggle(id)}>
        <div className={cardHeaderName}>
          <p className={`${cardNameClass} flex min-w-0 items-start gap-2`}>
            <PiBuildingsBold aria-hidden="true" className="mt-1 shrink-0 text-charcoal-400" />
            {/* CIF inline with the name, so it sits on the same baseline (like the DNI on student cards). */}
            <span className="min-w-0 break-words">
              {razonSocial}{" "}
              <span className="hidden whitespace-nowrap text-xs font-normal tabular-nums text-muted sm:inline">
                ({empresa.cif})
              </span>
            </span>
          </p>
          <p
            className={`${cardEspClass} hidden truncate text-sm text-muted sm:block`}
            title={[formatDate(empresa.fechaPeticion), emailCoord].filter(Boolean).join(" · ")}
          >
            {formatDate(empresa.fechaPeticion)} · {emailCoord}
          </p>
        </div>
        <div className={cardHeaderBadges}>
          {empresa.cambio_pendiente ? (
            <span
              className={`${signedBadgeClass} max-w-full bg-amber-100 text-amber-800`}
            >
              <PiHourglassMediumBold className="text-sm" />
              Cambios pendientes
            </span>
          ) : null}
          <span
            className={`${signedBadgeClass} ${cls} max-w-full`}
          >
            <Icon className="text-sm" />
            {label}
          </span>
          {reservations.length > 0 && (
            <span className="text-xs bg-surface-100 text-muted rounded-full px-2 py-0.5 shrink-0">
              {reservations.length} reserva
              {reservations.length !== 1 ? "s" : ""}
            </span>
          )}
        </div>
        <div className={cardHeaderActions}>
          <CardActions
            nombre={razonSocial}
            expanded={isExpanded}
            onToggle={() => onToggle(id)}
            onEdit={empresa.convocatoria_activa && !editingCompany ? () => setEditSignal((v) => v + 1) : null}
          />
        </div>
      </div>

      {/* Expandable body */}
      <div
        className={`grid transition-[grid-template-rows] duration-[250ms] ease-in-out motion-reduce:transition-none ${
          isExpanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <div className="overflow-hidden">
          <div className={cardBodyClass}>
            {/* Inner tabs */}
            <div className="no-scrollbar mb-5 flex gap-1 overflow-x-auto border-b border-surface-200">
              <button
                className={innerTabCls(innerTab === "info")}
                onClick={() => setInnerTab("info")}
              >
                Información
              </button>
              <button
                className={innerTabCls(innerTab === "reservas")}
                onClick={() => setInnerTab("reservas")}
              >
                Reservas
                {reservations.length > 0 && (
                  <span className="ml-1 rounded-full bg-surface-100 px-1.5 py-0.5 text-xs text-charcoal-700">
                    {reservations.length}
                  </span>
                )}
              </button>
              <button
                className={innerTabCls(innerTab === "tutores")}
                onClick={() => setInnerTab("tutores")}
              >
                Tutores
              </button>
              <button
                className={innerTabCls(innerTab === "cuenta")}
                onClick={() => setInnerTab("cuenta")}
              >
                Cuenta
              </button>
            </div>

            {/* Pending change request (Información tab) and the edit dialog, which
                the header pencil opens without expanding the card. */}
            {(empresa.cambio_pendiente || empresa.convocatoria_activa) && (
              <div className={innerTab === "info" && isExpanded && empresa.cambio_pendiente ? "mb-5" : ""}>
                <EmpresaDatosActions
                  empresa={empresa}
                  transports={transports}
                  onUpdated={onUpdated}
                  editSignal={editSignal}
                  onEditHandled={() => setEditSignal(0)}
                  onEditingChange={setEditingCompany}
                  mostrarPendiente={innerTab === "info" && isExpanded}
                />
              </div>
            )}

            {/* Information tab */}
            {innerTab === "info" && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                  {/* Left column: company and coordinator data */}
                  <div className="space-y-5">
                    <div>
                      <p className={sectionLabelClass}>Datos de la empresa</p>
                      <dl className="m-0 divide-y divide-surface-100">
                        <InfoRow label="Razón social" value={razonSocial} />
                        <InfoRow label="CIF" value={empresa.cif} />
                        <InfoRow label="Email" value={emailCoord} />
                        <InfoRow label="Coordinador" value={nombreCoord} />
                        <InfoRow label="Teléfono coord." value={telCoord} />
                        <InfoRow label="Tel. empresa" value={telEmpresa} />
                        <InfoRow label="Dirección" value={direccion} />
                        <InfoRow
                          label="Responsable legal"
                          value={`${responsable || "—"} · ${dniRl || "—"}`}
                        />
                        <InfoRow label="Cargo" value={cargo} />
                        <InfoRow
                          label="Registro"
                          value={formatDate(empresa.fechaPeticion)}
                        />
                      </dl>
                    </div>
                  </div>

                  {/* Right column: specialities, job description, and convenio */}
                  <div className="space-y-5">
                    <div>
                      <EspecialidadList
                        especialidades={empresa.especialidades}
                        catalogo={catalogo}
                        solicitudId={id}
                        canEdit={!!empresa.convocatoria_activa}
                        onUpdated={onUpdated}
                        avisoConvenio={
                          empresa.tieneConvenio
                            ? "El convenio cubre los ciclos actuales: si se añade uno (o se quita poniendo 0 plazas), la empresa tendrá que firmar un convenio nuevo y se avisará a Administración."
                            : null
                        }
                      />
                    </div>

                    {descripcion && (
                      <div>
                        <p className={sectionLabelClass}>
                          Descripción del puesto
                        </p>
                        <p className="break-words text-sm leading-6 text-charcoal-700">
                          <LongText>{descripcion}</LongText>
                        </p>
                      </div>
                    )}

                    {/* Convenio status and viewer button */}
                    <div>
                      <p className={sectionLabelClass}>Convenio</p>
                      <div
                        className={`rounded-lg border p-3 text-sm ${
                          convenioStatus === "validado"
                            ? "border-green-200 bg-green-50 text-green-700"
                            : convenioStatus === "pendiente"
                              ? "border-amber-200 bg-amber-50 text-amber-800"
                              : "border-red-200 bg-red-50 text-red-700"
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          <Icon className="mt-0.5 shrink-0" aria-hidden="true" />
                          <div className="min-w-0">
                            <p className="m-0 break-words">
                              {convenioStatus === "validado" && "Convenio validado."}
                              {convenioStatus === "pendiente" && "Convenio pendiente de validar."}
                              {convenioStatus === "rechazado" && "Convenio rechazado."}
                              {convenioStatus === "sin_convenio" && "Convenio pendiente de generar."}
                            </p>
                            {convenioStatus === "rechazado" && (
                              <p className="m-0 mt-1 break-words text-xs leading-5">
                                {empresa.convenio_motivo ? (
                                  <>
                                    Motivo: <LongText>{empresa.convenio_motivo}</LongText>
                                  </>
                                ) : (
                                  "Hay que subir un convenio nuevo antes de poder validarlo."
                                )}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                      {convenioStatus !== "sin_convenio" && (
                        <div className="mt-2 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => onViewConvenio(empresa)}
                            className="btn btn-secondary btn-sm"
                          >
                            <PiFileTextBold aria-hidden="true" className="text-charcoal-950" />
                            Ver convenio
                          </button>
                          {convenioStatus === "pendiente" && (
                            <button
                              type="button"
                              onClick={() => onViewConvenio(empresa)}
                              className="btn btn-primary btn-sm"
                            >
                              <PiCheckBold aria-hidden="true" />
                              Validar
                            </button>
                          )}
                        </div>
                      )}
                      <RenovacionConvenio empresa={empresa} convenioStatus={convenioStatus} onUpdated={onUpdated} />
                    </div>
                    <EstadoSolicitudEmpresa empresa={empresa} onUpdated={onUpdated} />
                  </div>
                </div>
              </div>
            )}

            {/* Account tab: portal access, password reset and baja */}
            {innerTab === "cuenta" && (
              <CuentaPanel
                tipo="empresa"
                idSolicitud={id}
                s={empresa}
                usuario={empresa.username || empresa.cif}
                idUsuario={empresa.id_usuario}
                cuentaActiva={empresa.cuenta_activa}
                nombre={razonSocial}
                isAdmin={isAdmin}
                onChanged={onUpdated}
              />
            )}

            {/* Tutors tab: the company's tutors (per company, not per year). Mounted
                only while open, so it loads fresh each time it is shown. */}
            {innerTab === "tutores" && <TutoresEmpresa idEmpresa={empresa.id_empresa} />}

            {/* Reservations tab */}
            {innerTab === "reservas" && (
              <ReservasList reservations={reservations} onAssign={() => setAssigning(true)} onUpdated={onUpdated} />
            )}
            {assigning && (
              <AsignarAlumnoModal
                solicitudId={id}
                onClose={() => setAssigning(false)}
                onAssigned={onUpdated}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CompanyCard;
