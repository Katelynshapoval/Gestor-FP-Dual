import { useEffect, useState } from "react";
import { esConflicto, getJSON, mensajeConflicto, postJSON, putJSON } from "../../../../utils/api.js";
import AlumnoEditForm, { ALUMNO_SECTIONS, datosToAlumnoForm, payload as alumnoPayload } from "../../../StudentMain/AlumnoEditForm.jsx";
import { avisoDatosCambiados, fusionarConActual } from "../../../../utils/edicion.js";
import CambioDiff from "../../../CompanyView/CambioDiff.jsx";
import EditDialog, { countChanges } from "../../../../components/forms/EditDialog.jsx";
import MotivoDialog from "../../../../components/ui/MotivoDialog.jsx";
import InlineNotice from "../../../../components/ui/InlineNotice.jsx";
import { useConfirm, useToast } from "../../../../components/feedback/ToastProvider.jsx";
import { label } from "../../../../utils/labels.js";
import { cancelarConDeshacer } from "../../../../utils/cancelarReserva.js";
import { rechazoConDeshacer, useEsperando } from "../../../../utils/diferido.js";

// Administración, on a student card (same layout as EmpresaDatosActions):
// - the student's pending change request, with Aprobar / Rechazar;
// - the direct edit (no approval), in a dialog. The ciclo is locked while the application
//   has pending or confirmed reservations, which can be cancelled from here.
const AlumnoDatosActions = ({ r, onUpdated, editSignal = 0, onEditHandled, onEditingChange, mostrarPendiente = true }) => {
  const toast = useToast();
  const confirm = useConfirm();
  const id = r.id_solicitud_alumno;
  const [cambio, setCambio] = useState(null);
  const [info, setInfo] = useState(null);
  const [form, setForm] = useState(null);
  const [inicial, setInicial] = useState(null);
  const [errores, setErrores] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [motivoError, setMotivoError] = useState("");
  const [conflict, setConflict] = useState(null);
  // A rejection waiting behind its «Deshacer» toast.
  const rechazoEnEspera = useEsperando(cambio?.pending ? `cambio-alumno:${cambio.pending.id_cambio}` : null);
  const [cancelando, setCancelando] = useState(null);
  const editing = Boolean(form);

  const loadCambio = async () => {
    try {
      setCambio(await getJSON(`/solicitudes/alumno/${id}/cambios`));
    } catch {
      setCambio({ pending: null, ultimo: null });
    }
  };

  useEffect(() => {
    if (r.id_cambio_pendiente && mostrarPendiente) loadCambio();
    else setCambio({ pending: null, ultimo: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, r.id_cambio_pendiente, mostrarPendiente]);

  const pending = cambio?.pending;

  const setEditing = (value) => {
    if (!value) {
      setForm(null);
      setErrores({});
    }
    onEditingChange?.(value);
  };

  const loadDatos = async () => {
    const data = await getJSON(`/solicitudes/alumno/${id}/datos`);
    setInfo(data);
    return data;
  };

  const startEdit = async () => {
    try {
      const data = await loadDatos();
      if (!data.editable) {
        toast.error(data.motivo_no_editable);
        return;
      }
      const f = datosToAlumnoForm(data.datos);
      setInicial(f);
      setForm(f);
      setErrores({});
      setEditing(true);
    } catch (err) {
      toast.error(err.message || "No se pudieron cargar los datos.");
    }
  };

  useEffect(() => {
    if (!editSignal) return;
    startEdit();
    onEditHandled?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editSignal]);

  const handleDirectSave = async (body) => {
    if (submitting) return;
    if (body.id_especialidad && String(body.id_especialidad) !== inicial.id_especialidad) {
      const ok = await confirm({
        title: "Cambiar el ciclo",
        message: "Se cambiará el ciclo de la solicitud y se avisará al alumno por correo.",
        confirmLabel: "Cambiar ciclo",
        tone: "primary",
      });
      if (!ok) return;
    }
    setSubmitting(true);
    try {
      // esperado: what the form was opened with, so a stale form never puts back
      // values someone else corrected meanwhile (409 DATOS_CAMBIADOS instead).
      await putJSON(`/solicitudes/alumno/${id}/datos`, { ...body, esperado: alumnoPayload(inicial) });
      setEditing(false);
      toast.success("Datos actualizados.");
      onUpdated?.();
      await loadCambio();
    } catch (err) {
      if (err.code === "DATOS_CAMBIADOS") {
        toast.warning(avisoDatosCambiados(err));
        try {
          const data = await loadDatos();
          const actual = datosToAlumnoForm(data.datos);
          setForm((prev) => fusionarConActual(prev, inicial, actual));
          setInicial(actual);
        } catch {
          // The warning is enough; the next save is compared again.
        }
        onUpdated?.();
        return;
      }
      if (err.body?.errores) setErrores(err.body.errores);
      if (err.body?.reservas) setInfo((i) => ({ ...i, reservas_activas: err.body.reservas }));
      toast.error(err.message || "Error al guardar.");
    } finally {
      setSubmitting(false);
    }
  };

  const aprobar = async (confirmar = false) => {
    if (!pending || submitting) return;
    setSubmitting(true);
    try {
      await postJSON(`/solicitudes/alumno/${id}/cambios/${pending.id_cambio}/aprobar`, {
        confirmar_conflicto: confirmar,
      });
      setConflict(null);
      toast.success("Cambios aprobados y aplicados.");
      onUpdated?.();
      await loadCambio();
    } catch (err) {
      if (err.status === 409 && err.body?.requires_confirm) setConflict(err.body);
      else if (esConflicto(err)) {
        // Another admin resolved it meanwhile.
        setConflict(null);
        toast.warning(mensajeConflicto(err));
        onUpdated?.();
        await loadCambio();
      } else toast.error(err.message || "Error al aprobar.");
    } finally {
      setSubmitting(false);
    }
  };

  // Sent once the «Deshacer» toast ends (utils/diferido.js).
  const rechazar = () => {
    if (!pending) return;
    if (!motivo.trim()) {
      setMotivoError("Indica el motivo del rechazo.");
      return;
    }
    setMotivoError("");
    const enviada = rechazoConDeshacer(toast, {
      clave: `cambio-alumno:${pending.id_cambio}`,
      url: `/solicitudes/alumno/${id}/cambios/${pending.id_cambio}/rechazar`,
      motivo: motivo.trim(),
      que: `Petición de cambio de ${r.nombre}`,
      deshecho: "Rechazo deshecho: la petición de cambio sigue pendiente.",
      hecho: "Petición de cambio rechazada.",
      onHecho: async () => {
        setMotivo("");
        setConflict(null);
        onUpdated?.();
        await loadCambio();
      },
    });
    if (enviada) setMotivo("");
  };

  // Sent after the «Deshacer» toast ends (utils/cancelarReserva.js).
  const cancelarReserva = async (motivoCancelacion) => {
    cancelarConDeshacer(toast, {
      idReserva: cancelando.id_reserva, via: "cancelar-admin", motivo: motivoCancelacion,
      alumno: r.nombre || null,
      onHecho: async () => {
        await loadDatos();
        onUpdated?.();
      },
    });
    setCancelando(null);
  };

  const reservas = info?.reservas_activas || [];

  return (
    <div className="space-y-4">
      {mostrarPendiente && pending && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 space-y-3">
          <p className="text-sm font-semibold text-amber-900">El alumno ha pedido corregir sus datos</p>
          <p className="text-xs text-amber-800">Actual → Solicitado</p>
          <CambioDiff diff={pending.diff} />

          {conflict && (
            <div className="rounded-md border border-red-200 bg-white p-3 space-y-2">
              <p className="text-sm font-semibold text-red-800">{conflict.error}</p>
              <p className="text-xs text-muted">
                Alguien del centro ha cambiado estos datos desde que el alumno envió la petición. Si apruebas, se
                aplicarán los valores solicitados sobre los datos actuales.
              </p>
              <ul className="text-xs text-charcoal-700 list-disc pl-4">
                {(conflict.conflictos || []).map((c) => (
                  <li key={c.field}>
                    {c.label}: original «{c.original}» → ahora «{c.actual}» (solicita «{c.solicitado}»)
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                disabled={submitting}
                onClick={() => aprobar(true)}
              >
                Aplicar igualmente
              </button>
            </div>
          )}

          {rechazoEnEspera && <p className="m-0 text-sm text-muted">{rechazoEnEspera}</p>}
          <div hidden={Boolean(rechazoEnEspera)} className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={submitting}
              onClick={() => aprobar(false)}
            >
              Aprobar
            </button>
            <div className="flex-1">
              <label htmlFor={`motivo-cambio-alumno-${id}`} className="text-xs font-semibold text-muted">
                Motivo del rechazo
              </label>
              <input
                id={`motivo-cambio-alumno-${id}`}
                className="input mt-1"
                value={motivo}
                onChange={(e) => {
                  setMotivo(e.target.value);
                  if (motivoError) setMotivoError("");
                }}
                placeholder="Obligatorio para rechazar"
              />
              <InlineNotice tone="error" className="mt-2">{motivoError}</InlineNotice>
            </div>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              disabled={submitting}
              onClick={rechazar}
            >
              Rechazar
            </button>
          </div>
        </div>
      )}

      <EditDialog
        open={editing && Boolean(info)}
        onClose={() => setEditing(false)}
        subject={r.nombre}
        mode="direct"
        sections={ALUMNO_SECTIONS}
        notice={
          <InlineNotice tone="info">
            Los documentos ya generados (convenio, anexos) conservan los datos anteriores. Si alguno depende de estos
            datos, vuelve a generarlo.
          </InlineNotice>
        }
        formId={`editar-alumno-${id}`}
        submitLabel="Guardar cambios"
        submitting={submitting}
        changes={countChanges(inicial, form)}
      >
        {editing && info && (
          <AlumnoEditForm
            key={`admin-${id}`}
            formId={`editar-alumno-${id}`}
            values={form}
            onChange={setForm}
            inicial={inicial}
            dni={info.dni}
            errores={errores}
            cicloActualNombre={r.especialidad}
            cicloBloqueado={reservas.length > 0}
            cicloAviso={
              reservas.length > 0 && (
                <div className="mt-4 overflow-hidden rounded-lg border border-amber-200 text-sm">
                  <p className="m-0 bg-amber-50 px-4 py-3 font-medium text-amber-950">
                    El ciclo no se puede cambiar mientras el alumno tenga reservas pendientes o confirmadas.
                  </p>
                  <ul className="m-0 list-none divide-y divide-surface-200 p-0">
                    {reservas.map((rv) => (
                      <li key={rv.id_reserva} className="flex flex-wrap items-center justify-between gap-2 bg-white px-4 py-2.5">
                        <span className="min-w-0">
                          <span className="font-medium text-charcoal-900">{rv.empresa}</span>
                          <span className="text-muted">
                            {" "}· {rv.especialidad} · {label("reserva", rv.estado_reserva)}
                          </span>
                        </span>
                        <button type="button" className="btn btn-danger btn-sm" onClick={() => setCancelando(rv)}>
                          Cancelar reserva
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            }
            onSubmit={handleDirectSave}
          />
        )}
      </EditDialog>

      <MotivoDialog
        open={Boolean(cancelando)}
        onClose={() => setCancelando(null)}
        onConfirm={cancelarReserva}
        title="Cancelar reserva"
        description={cancelando ? `Se cancelará la reserva con ${cancelando.empresa}. Se avisará al alumno y a la empresa.` : ""}
        label="Motivo de la cancelación"
        confirmLabel="Cancelar reserva"
        busyLabel="Cancelando…"
      />
    </div>
  );
};

export default AlumnoDatosActions;
