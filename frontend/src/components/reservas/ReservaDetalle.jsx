import { useCallback, useEffect, useState } from "react";
import { PiBuildingsBold, PiCalendarDotsBold, PiClockCounterClockwiseBold, PiGitBranchBold, PiGraduationCapBold, PiScrollBold, PiSignatureBold, PiStudentBold, PiUserBold } from "react-icons/pi";
import Modal from "../ui/Modal.jsx";
import MotivoDialog from "../ui/MotivoDialog.jsx";
import EstadoBadge from "../ui/EstadoBadge.jsx";
import PdfViewer from "../ui/PdfViewer.jsx";
import DocumentoItem from "../DocumentoItem.jsx";
import TipoContratoSelect from "../TipoContratoSelect.jsx";
import TutorAssignSelect from "../TutorAssignSelect.jsx";
import { useConfirm, useToast } from "../feedback/ToastProvider.jsx";
import { esConflicto, getJSON, mensajeConflicto, postJSON } from "../../utils/api.js";
import { tipoContratoLabel } from "../../utils/labels.js";
import { formatDocumentDate } from "../../utils/documentos.js";
import LongText from "../ui/LongText.jsx";
import { Bar, InlineLoading, useAparecer } from "../ui/Loading.jsx";
import StateCard from "../ui/StateCard.jsx";
import { cancelarConDeshacer } from "../../utils/cancelarReserva.js";

// The whole lifecycle of one reservation in one place (Phase 3, D.1):
// state, contract type, Anexo II/III and calendar (upload, generate, sign,
// validate, reject), tutor, confirmation checklist, cancellation and
// reassignment. Used from Enlazar, Empresas colaboradoras, Documentos ›
// Seguimiento and the company and student portals.
//
// Everything shown comes from GET /reservas/:id/detalle, which projects the
// document catalogue and the Phase 2 rules for the caller's role, so a role
// never sees an action it cannot take. The endpoints check the rules again.
//
// Since migration 018 every booking attempt is its own reservation: a cancelled
// one stays as history and a reassignment creates a new one linked to it. The
// panel lists those linked attempts and can switch to them.
export default function ReservaDetalle({ idReserva: idInicial, open, onClose, onChanged }) {
  const toast = useToast();
  const confirm = useConfirm();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState(null); // "cancelar" | "reasignar" | "desconfirmar"
  const [viewingHist, setViewingHist] = useState(null);
  const [idReserva, setIdReserva] = useState(idInicial);

  useEffect(() => {
    setIdReserva(idInicial);
  }, [idInicial, open]);

  const load = useCallback(async () => {
    if (!idReserva) return;
    setLoading(true);
    setError(null);
    try {
      setData(await getJSON(`/reservas/${idReserva}/detalle`));
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [idReserva]);

  useEffect(() => {
    if (open) load();
    else {
      setData(null);
      setDialog(null);
    }
  }, [open, load]);

  // After any change: reload this panel and tell the screen behind it.
  const changed = useCallback(async () => {
    await load();
    if (onChanged) await onChanged();
  }, [load, onChanged]);

  const r = data?.reserva;
  const acciones = data?.acciones || {};

  const confirmar = async () => {
    const accepted = await confirm({
      title: "Confirmar reserva",
      message: `${r.alumno} quedará asignado definitivamente a ${r.empresa}. Sus otras reservas pendientes se cancelarán.`,
      confirmLabel: "Confirmar reserva",
      tone: "primary",
    });
    if (!accepted) return;
    setBusy(true);
    try {
      // The stored contract type is used (D2): no type is sent.
      const res = await postJSON(`/reservas/${r.id_reserva}/confirmar`, {});
      toast.success(res.message || "Reserva confirmada.");
      await changed();
    } catch (err) {
      if (esConflicto(err)) {
        // Cancelled or confirmed by someone else meanwhile: show what is true now.
        toast.warning(mensajeConflicto(err));
        await changed();
      } else {
        toast.error(err.message || "No se pudo confirmar la reserva.");
      }
    } finally {
      setBusy(false);
    }
  };

  // Phase F (032): back to pending, with a reason the student and the company
  // receive by email. A stale screen closes the dialog and shows what is true now;
  // any other error stays inside the dialog (MotivoDialog shows it).
  const desconfirmar = async (motivo) => {
    try {
      const res = await postJSON(`/reservas/${r.id_reserva}/desconfirmar`, { motivo });
      toast.success(res.message || "Confirmación deshecha.");
    } catch (err) {
      if (!esConflicto(err)) throw err;
      toast.warning(mensajeConflicto(err));
    }
    setDialog(null);
    await changed();
  };

  // Sent after the «Deshacer» toast ends (utils/cancelarReserva.js).
  const cancelar = async (motivo) => {
    cancelarConDeshacer(toast, {
      idReserva: r.id_reserva, via: acciones.cancelar?.via || "cancelar-admin", motivo, alumno: r.alumno, onHecho: changed,
    });
    setDialog(null);
  };

  const title = r ? `${r.alumno} · ${r.empresa}` : "Reserva";
  const description = r ? [r.especialidad, r.convocatoria].filter(Boolean).join(" · ") : undefined;

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={title}
        description={description}
        size="xl"
        busy={busy}
        footer={
          r && (
            <>
              <button type="button" className="btn btn-secondary btn-sm" onClick={onClose} disabled={busy}>
                Cerrar
              </button>
              {acciones.reasignar?.permitido && (
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setDialog("reasignar")} disabled={busy}>
                  Reasignar
                </button>
              )}
              {acciones.desconfirmar?.permitido && (
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setDialog("desconfirmar")} disabled={busy}>
                  Deshacer confirmación
                </button>
              )}
              {acciones.cancelar?.permitido && (
                <button type="button" className="btn btn-danger btn-sm" onClick={() => setDialog("cancelar")} disabled={busy}>
                  Cancelar reserva
                </button>
              )}
              {r.estado_reserva === "PENDIENTE" && acciones.confirmar?.permitido && (
                <button type="button" className="btn btn-primary btn-sm" onClick={confirmar} disabled={busy}>
                  Confirmar reserva
                </button>
              )}
            </>
          )
        }
      >
        {loading && !data ? (
          <SkeletonReserva />
        ) : error ? (
          <StateCard plano>
            <p className="font-semibold text-charcoal-950">
              {error.status === 403 ? "No tienes acceso a esta reserva." : "No se pudo cargar la reserva."}
            </p>
            <p className="mt-1 text-sm text-muted">{error.message}</p>
            {error.status !== 403 && error.status !== 404 && (
              <button type="button" className="btn btn-secondary btn-sm mt-4" onClick={load}>
                Reintentar
              </button>
            )}
          </StateCard>
        ) : r ? (
          <div className="space-y-6" aria-busy={loading}>
            <Resumen r={r} />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
              {/* Main column: the documents of the reservation */}
              <div className="min-w-0 space-y-6">
                <Section title="Documentos de la reserva" Icon={PiSignatureBold}>
                  {r.estado_reserva === "CANCELADA" ? (
                    <Hint>La reserva está cancelada: sus documentos solo se pueden consultar.</Hint>
                  ) : (
                    !r.anexo_clave && <Hint>El Anexo II o III aparece cuando se indica el tipo de contrato.</Hint>
                  )}
                  {data.documentos.length === 0 ? (
                    <p className="m-0 text-sm text-muted">No hay documentos visibles para tu perfil.</p>
                  ) : (
                    <div className="divide-y divide-surface-200 overflow-hidden rounded-lg border border-surface-200">
                      {data.documentos.map((doc) => (
                        <div key={doc.clave} className="px-4">
                          <DocumentoItem doc={doc} onRefresh={changed} compact />
                        </div>
                      ))}
                    </div>
                  )}
                </Section>

                {data.historial.length > 0 && (
                  <Section title="Historial de documentos" Icon={PiClockCounterClockwiseBold}>
                    <ul className="m-0 list-none divide-y divide-surface-200 overflow-hidden rounded-lg border border-surface-200 p-0">
                      {data.historial.map((h) => (
                        <li key={h.id_documento} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0 text-sm">
                            <p className="m-0 font-medium text-charcoal-950">{h.nombre}</p>
                            <p className="m-0 mt-0.5 text-xs text-muted">
                              {h.motivo_historial === "LEGACY" ? "Documento del procedimiento anterior" : "Versión anterior, ya no vigente"}
                              {h.registrado_en ? ` · ${formatDocumentDate(h.registrado_en)}` : ""}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <EstadoBadge kind="validacion" value={h.estado_validacion} />
                            {h.tiene_archivo && (
                              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setViewingHist(h)}>
                                Ver
                              </button>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </Section>
                )}
              </div>

              {/* Side column: contract type and tutor */}
              <aside className="space-y-4" aria-label="Tipo de contrato y tutor">
                <Card title="Tipo de contrato" Icon={PiScrollBold}>
                  {acciones.cambiar_tipo?.permitido ? (
                    <>
                      <TipoContratoSelect
                        idReserva={r.id_reserva}
                        idTipoContrato={r.id_tipo_contrato}
                        tipoContratoOtro={r.tipo_contrato_otro || null}
                        onSaved={changed}
                        labelOculto
                        bare
                        permitirForzar={Boolean(acciones.cambio_familia_forzado?.permitido)}
                        familiaFija={r.anexo_clave && acciones.cambio_familia && !acciones.cambio_familia.permitido ? r.anexo_clave : null}
                      />
                      {r.anexo_clave && !acciones.cambio_familia?.permitido && (
                        <p className="mb-0 mt-2 text-xs leading-5 text-amber-800">
                          {acciones.cambio_familia.motivo}
                          {acciones.cambio_familia_forzado?.permitido && " Si te has equivocado, elige el otro tipo: el documento se retira y todos tendrán que firmar el nuevo."}
                        </p>
                      )}
                    </>
                  ) : (
                    <>
                      <p className="m-0 text-sm font-medium text-charcoal-950">{tipoContratoLabel(r.tipo_contrato) || "Sin indicar"}</p>
                      {!r.tipo_contrato && r.estado_reserva === "PENDIENTE" && (
                        <p className="mb-0 mt-1 text-xs leading-5 text-muted">
                          El centro indicará el tipo de contrato; entonces aparecerá el Anexo II o III.
                        </p>
                      )}
                    </>
                  )}
                </Card>

                {data.relacionadas?.length > 0 && (
                  <Card title="Intentos relacionados" Icon={PiGitBranchBold}>
                    <ul className="m-0 list-none space-y-2 p-0">
                      {data.relacionadas.map((x) => (
                        <li key={x.id_reserva} className="flex items-start justify-between gap-2">
                          <div className="min-w-0 text-sm">
                            <p className="m-0 text-xs font-semibold text-muted">{RELACION_LABEL[x.relacion] || "Otro intento"}</p>
                            <p className="m-0 break-words font-medium text-charcoal-950">{x.empresa}</p>
                            <div className="mt-1">
                              <EstadoBadge kind="reserva" value={x.estado_reserva} />
                            </div>
                          </div>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm shrink-0"
                            onClick={() => setIdReserva(x.id_reserva)}
                            aria-label={`Ver la reserva de ${x.empresa} (${RELACION_LABEL[x.relacion] || "otro intento"})`}
                          >
                            Ver
                          </button>
                        </li>
                      ))}
                    </ul>
                  </Card>
                )}

                <Card title="Tutor de empresa" Icon={PiUserBold}>
                  {acciones.asignar_tutor?.permitido ? (
                    <TutorAssignSelect
                      idReserva={r.id_reserva}
                      idEmpresa={r.id_empresa}
                      idEmpresaTutor={r.id_empresa_tutor}
                      tutorNombre={r.tutor_nombre}
                      onAssigned={changed}
                      bare
                    />
                  ) : (
                    <>
                      <p className="m-0 text-sm font-medium text-charcoal-950">{r.tutor_nombre || "Sin tutor asignado"}</p>
                      {r.tutor_email && <p className="mb-0 mt-0.5 text-xs text-muted">{r.tutor_email}</p>}
                    </>
                  )}
                </Card>
              </aside>
            </div>
          </div>
        ) : null}
      </Modal>

      <MotivoDialog
        open={dialog === "cancelar"}
        onClose={() => setDialog(null)}
        onConfirm={cancelar}
        title="Cancelar reserva"
        description={r ? `${r.alumno} en ${r.empresa}. La reserva y sus documentos quedan en el historial.` : undefined}
        label="Motivo de la cancelación"
        confirmLabel="Cancelar reserva"
        busyLabel="Cancelando…"
      />

      <MotivoDialog
        open={dialog === "desconfirmar"}
        onClose={() => setDialog(null)}
        onConfirm={desconfirmar}
        title="Deshacer la confirmación"
        description={
          r
            ? `La reserva de ${r.alumno} en ${r.empresa} vuelve a estar pendiente: conserva la plaza, el tipo de contrato y los documentos. Las otras reservas que se cancelaron al confirmar siguen canceladas. Se avisa por correo al alumno y a la empresa con este motivo.`
            : undefined
        }
        label="Motivo (lo reciben el alumno y la empresa)"
        placeholder="Ej.: el anexo validado no era la versión definitiva."
        confirmLabel="Deshacer confirmación"
        busyLabel="Deshaciendo…"
        tone="primary"
        maxLength={500}
      />

      {r && (
        <ReasignarDialog
          open={dialog === "reasignar"}
          reserva={r}
          onClose={() => setDialog(null)}
          onDone={async (idNueva) => {
            setDialog(null);
            if (idNueva) setIdReserva(idNueva); // show the new attempt; the effect reloads it
            else await load();
            if (onChanged) await onChanged();
          }}
        />
      )}

      <PdfViewer
        open={Boolean(viewingHist)}
        onClose={() => setViewingHist(null)}
        idDocumento={viewingHist?.id_documento}
        title={viewingHist ? `${viewingHist.nombre} (histórico)` : ""}
        estado={viewingHist ? { kind: "validacion", value: viewingHist.estado_validacion } : undefined}
        motivo={viewingHist?.estado_validacion === "RECHAZADO" ? viewingHist.motivo : null}
      />
    </>
  );
}

// WF-8: reassignment is offered for pending AND confirmed reservations; the
// backend lists destinations with free places and creates a new PENDIENTE
// reservation there (sp_reasignar_reserva).
function ReasignarDialog({ open, reserva, onClose, onDone }) {
  const toast = useToast();
  const [ofertas, setOfertas] = useState(null);
  const [error, setError] = useState(null);
  const [idOferta, setIdOferta] = useState("");

  useEffect(() => {
    if (!open) return;
    setOfertas(null);
    setError(null);
    setIdOferta("");
    getJSON(`/reservas/ofertas-elegibles?id_solicitud_alumno=${reserva.id_solicitud_alumno}&reasignar_desde=${reserva.id_reserva}`)
      .then((rows) => {
        const list = Array.isArray(rows) ? rows : [];
        setOfertas(list);
        setIdOferta(list[0] ? String(list[0].id_solicitud_empresa_especialidad) : "");
      })
      .catch((err) => setError(err.message || "No se pudieron cargar las ofertas."));
  }, [open, reserva.id_solicitud_alumno, reserva.id_reserva]);

  const submit = async (motivo) => {
    let res;
    try {
      res = await postJSON(`/reservas/${reserva.id_reserva}/reasignar`, {
        id_solicitud_empresa_especialidad: Number(idOferta),
        motivo,
      });
    } catch (err) {
      if (!esConflicto(err)) throw err;
      // The reservation or the destination changed: close and show the current state.
      toast.warning(mensajeConflicto(err));
      await onDone(null);
      return;
    }
    toast.success(res.message || "Alumno reasignado.");
    await onDone(res.id_reserva);
  };

  const confirmed = reserva.estado_reserva === "CONFIRMADA";

  return (
    <MotivoDialog
      open={open}
      onClose={onClose}
      onConfirm={submit}
      title="Reasignar alumno"
      description={
        confirmed
          ? "La plaza confirmada se cancelará y se creará una reserva pendiente en la nueva empresa, que tendrá que completar su documentación y confirmarse de nuevo."
          : "Esta reserva se cancelará y se creará una reserva pendiente en la empresa elegida. Si no puede crearse, se mantiene la actual."
      }
      label="Motivo de la reasignación"
      confirmLabel="Reasignar"
      busyLabel="Reasignando…"
      tone="primary"
      canConfirm={Boolean(idOferta)}
    >
      <div className="field">
        <label htmlFor="reasignar-oferta">Nueva oferta</label>
        {error ? (
          <p className="text-sm text-red-700">{error}</p>
        ) : ofertas === null ? (
          <InlineLoading>Cargando ofertas…</InlineLoading>
        ) : ofertas.length === 0 ? (
          <p className="text-sm text-muted">No hay otras ofertas de la misma especialidad y convocatoria con plazas libres.</p>
        ) : (
          <select
            id="reasignar-oferta"
            className="select-input w-full py-2 text-sm"
            value={idOferta}
            onChange={(e) => setIdOferta(e.target.value)}
          >
            {ofertas.map((o) => (
              <option key={o.id_solicitud_empresa_especialidad} value={o.id_solicitud_empresa_especialidad}>
                {o.empresa} · {o.especialidad} ({o.plazas_disponibles} {o.plazas_disponibles === 1 ? "plaza" : "plazas"})
              </option>
            ))}
          </select>
        )}
      </div>
    </MotivoDialog>
  );
}

const RELACION_LABEL = {
  REASIGNADA_DESDE: "Reasignada desde",
  REASIGNADA_A: "Reasignada a",
  INTENTO_ANTERIOR: "Intento anterior con esta oferta",
  INTENTO_POSTERIOR: "Intento posterior con esta oferta",
};

// Header strip: who and where, with the reservation state on the right.
function Resumen({ r }) {
  const items = [
    { Icon: PiStudentBold, term: "Alumno", value: r.alumno, extra: r.dni },
    { Icon: PiBuildingsBold, term: "Empresa", value: r.empresa },
    { Icon: PiGraduationCapBold, term: "Especialidad", value: r.especialidad },
    {
      Icon: PiCalendarDotsBold,
      term: "Convocatoria",
      value: r.convocatoria,
      extra: r.convocatoria_activa ? "Activa" : null,
    },
  ];
  return (
    <div className="rounded-lg border border-surface-200 bg-surface-50 p-4 sm:p-5">
      <div className="flex flex-col gap-4 lg:flex-row-reverse lg:items-start">
        <div className="shrink-0">
          <EstadoBadge kind="reserva" value={r.estado_reserva} />
        </div>
        <dl className="m-0 grid min-w-0 flex-1 grid-cols-2 gap-4 lg:grid-cols-4">
          {items.map(({ Icon, term, value, extra }) => (
            <div key={term} className="flex min-w-0 items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-surface-200 bg-white text-charcoal-600">
                <Icon aria-hidden="true" className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <dt className="text-xs font-medium text-muted">{term}</dt>
                <dd className="m-0 min-w-0 break-words text-sm font-medium text-charcoal-950">
                  {value ? <LongText>{value}</LongText> : "—"}
                </dd>
                {extra && <dd className="m-0 text-xs text-muted">{extra}</dd>}
              </div>
            </div>
          ))}
        </dl>
      </div>
      {r.estado_reserva === "CANCELADA" && r.motivo && (
        <p className="mb-0 mt-4 border-t border-surface-200 pt-3 text-xs leading-5 text-charcoal-700">
          <span className="font-semibold">Motivo de la cancelación:</span> {r.motivo}
        </p>
      )}
    </div>
  );
}

// Main-column section: a heading with an icon, then its content.
function Section({ title, Icon, children }) {
  return (
    <section>
      <h3 className="mb-3 mt-0 flex items-center gap-2 text-sm font-semibold text-charcoal-950">
        {Icon && <Icon aria-hidden="true" className="h-4 w-4 text-charcoal-950" />}
        {title}
      </h3>
      {children}
    </section>
  );
}

// Side-column card.
function Card({ title, Icon, children }) {
  return (
    <section className="rounded-lg border border-surface-200 bg-white p-4">
      <h3 className="text-sm font-semibold text-charcoal-900 mb-3 mt-0 flex items-center gap-2">
        {Icon && <Icon aria-hidden="true" className="h-3.5 w-3.5 text-charcoal-950" />}
        {title}
      </h3>
      {children}
    </section>
  );
}

function Hint({ children }) {
  return <p className="mb-3 mt-0 text-xs leading-5 text-muted">{children}</p>;
}

// Loading: summary, documents and side column of a reservation.
function SkeletonReserva() {
  const visible = useAparecer();
  return (
    <div>
      <span role="status" className="sr-only">Cargando la reserva…</span>
      {visible && (
        <div className="grid gap-6 motion-safe:animate-pulse lg:grid-cols-[minmax(0,1fr)_18rem]" aria-hidden="true">
          <div className="space-y-4">
            <Bar w="w-48" h="h-5" tono="bg-surface-200" />
            <Bar w="w-72" className="max-w-full" />
            {[0, 1].map((i) => (
              <div key={i} className="space-y-2 rounded-lg border border-surface-200 p-4">
                <Bar w="w-32" h="h-4" tono="bg-surface-200" />
                <Bar w="w-full" />
                <Bar w="w-2/3" />
              </div>
            ))}
          </div>
          <div className="space-y-3 rounded-lg border border-surface-200 p-4">
            <Bar w="w-28" h="h-3" tono="bg-surface-200" />
            <Bar w="w-full" h="h-9" className="rounded-lg" />
            <Bar w="w-28" h="h-3" tono="bg-surface-200" />
            <Bar w="w-full" h="h-9" className="rounded-lg" />
          </div>
        </div>
      )}
    </div>
  );
}

