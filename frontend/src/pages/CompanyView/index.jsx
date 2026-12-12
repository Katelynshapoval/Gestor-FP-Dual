import { useEffect, useState, useCallback } from "react";
import ReadField, { DataList } from "../../components/ui/ReadField.jsx";

// «Calle Cobalto 14, 50016 Zaragoza (Zaragoza)»: the province only when it
// is not the same as the town.
// Splits a pending change request (backend presentCambio) into its data part
// (null when it has none) and whether it asks for more places / new ciclos.
export function partesCambio(pending) {
  if (!pending) return { datos: null, ciclos: false };
  const esCiclo = (d) => String(d.field).startsWith("ciclo:");
  const diff = pending.diff || [];
  const ciclos = Boolean(pending.proposed?.ciclos?.length);
  const datos = !ciclos || diff.some((d) => !esCiclo(d)) ? { ...pending, diff: diff.filter((d) => !esCiclo(d)) } : null;
  return { datos, ciclos };
}

export function direccionEnUnaLinea(calle, cp, municipio, provincia) {
  const ciudad = [cp, municipio].filter(Boolean).join(" ");
  const prov = provincia && provincia !== municipio ? `(${provincia})` : null;
  return [calle, [ciudad, prov].filter(Boolean).join(" ")].filter(Boolean).join(", ") || null;
}
import { useUser } from "../../context/UserContext";
import { useNavigate } from "react-router-dom";
import { getJSON, postJSON } from "../../utils/api.js";
import { MENSAJE_TELEFONO, normalizarTelefono, telefonoLegible, telefonoValido } from "../../utils/formatValidation.js";
import { TextField } from "../../components/forms/StepForm.jsx";
import MisReservas from "./MisReservas.jsx";
import MisDocumentos from "./MisDocumentos.jsx";
import SpecialitySelector from "../AddCompanyRequest/SpecialitySelector.jsx";
import TransportSelector from "../AddCompanyRequest/TransportSelector.jsx";
import PageHeader from "../../components/ui/PageHeader.jsx";
import CompanyEditForm, {
  COMPANY_SECTIONS,
  applyProposed,
  datosToForm,
} from "./CompanyEditForm.jsx";
import EditDialog, { countChanges } from "../../components/forms/EditDialog.jsx";
import CambioDiff from "./CambioDiff.jsx";
import EspecialidadCuposEditor from "./EspecialidadCuposEditor.jsx";
import TutoresEmpresa from "./TutoresEmpresa.jsx";
import { useToast } from "../../components/feedback/ToastProvider.jsx";
import InlineNotice from "../../components/ui/InlineNotice.jsx";
import Tabs from "../../components/ui/Tabs.jsx";
import Pendientes from "../../components/portal/Pendientes.jsx";
import { progresoEmpresa } from "../../components/portal/progreso.js";
import ReservaDetalle from "../../components/reservas/ReservaDetalle.jsx";
import { anexoNombre, label } from "../../utils/labels.js";
import { SkeletonPortal } from "../../components/ui/Loading.jsx";
import Invitacion from "../../recorrido/Invitacion.jsx";
import { FirmarTodoBoton, useFirmarDocumentos } from "../../components/firma/FirmarDocumentos.jsx";

const pendienteDeEmpresa = (doc) =>
  doc &&
  ((doc.firmas_pendientes || []).some((r) => String(r).toUpperCase() === "EMPRESA") ||
    ["PENDIENTE_SUBIDA", "RECHAZADO"].includes(doc.estado_operativo));

// What the company must do, or is waiting for, from the data the portal loads.
// `firmar(ids)` opens the signature flow for those documents.
export function pendientesEmpresa({ solicitud, cambio, reservations, documentos, irA, abrirReserva, irAlumnos, firmar = null }) {
  const items = [];
  if (!solicitud) {
    items.push({
      key: "sin-solicitud",
      tone: "info",
      title: "Vuestra empresa no tiene ninguna solicitud registrada.",
      text: "Si creéis que es un error, contactad con el centro.",
    });
    return items;
  }
  if (solicitud.puede_reaplicar) {
    items.push({
      key: "reaplicar",
      tone: "action",
      title: `Participad en la convocatoria ${solicitud.convocatoria_abierta?.nombre || "abierta"}.`,
      text: "Vuestra última solicitud es de una convocatoria anterior.",
      action: { label: "Participar", onClick: () => irA("datos") },
    });
  }
  const activa = Boolean(solicitud.convocatoria_activa);
  if (activa && solicitud.estado_validacion === "RECHAZADO") {
    items.push({
      key: "rechazada",
      tone: "action",
      title: "Vuestra solicitud ha sido rechazada.",
      text: solicitud.motivo ? `Motivo: ${solicitud.motivo}. Contactad con el centro.` : "Contactad con el centro.",
    });
  }
  for (const d of documentos) {
    if (d.id_reserva) continue; // reservation documents are listed per reservation below
    if ((d.accion_pendiente_de || []).includes("EMPRESA")) {
      items.push({
        key: `doc-${d.clave}-${d.id_solicitud_empresa || 0}`,
        tone: "action",
        title:
          d.estado_operativo === "PENDIENTE_SUBIDA"
            ? `Subid el ${d.nombre}.`
            : d.estado_operativo === "PENDIENTE_FIRMA"
              ? `Firmad el ${d.nombre}.`
              : d.estado_operativo === "RECHAZADO"
                ? `${d.nombre}: rechazado, subid una versión corregida.`
                : `${d.nombre}: ${label("documento", d.estado_operativo).toLowerCase()}.`,
        text: d.estado_operativo === "RECHAZADO" && d.motivo ? `Motivo: ${d.motivo}` : null,
        action:
          firmar && d.estado_operativo === "PENDIENTE_FIRMA" && d.id_documento
            ? { label: `Firmar el ${d.nombre}`, onClick: () => firmar([d.id_documento]) }
            : { label: "Ir a documentos", onClick: () => irA("documentos") },
      });
    }
  }
  for (const r of reservations.filter((x) => x.estado_reserva !== "CANCELADA")) {
    const resumen = r.documentos_resumen || {};
    const tareas = [];
    if (pendienteDeEmpresa(resumen.anexo)) {
      const firmar = (resumen.anexo.firmas_pendientes || []).some((x) => String(x).toUpperCase() === "EMPRESA") && resumen.anexo.id_documento;
      tareas.push(`${firmar ? "firmar" : resumen.anexo.estado_operativo === "RECHAZADO" ? "subir de nuevo" : "subir"} el ${anexoNombre(resumen.anexo.clave)}`);
    }
    if (pendienteDeEmpresa(resumen.calendario)) tareas.push(resumen.calendario.estado_operativo === "RECHAZADO" ? "subir de nuevo el Calendario" : "subir el Calendario");
    if (tareas.length) {
      const soloFirmar = tareas.length === 1 && tareas[0].startsWith("firmar") && resumen.anexo?.id_documento;
      items.push({
        key: `reserva-${r.id_reserva}`,
        tone: "action",
        title: `Reserva de ${r.alumno}: ${tareas.join(" y ")}.`,
        action:
          firmar && soloFirmar
            ? { label: `Firmar el ${anexoNombre(resumen.anexo.clave)}`, onClick: () => firmar([resumen.anexo.id_documento]) }
            : { label: "Abrir reserva", onClick: () => abrirReserva(r.id_reserva) },
      });
    }
  }
  // Migration 026: the convenio has to be renewed (ciclos changed or the centre replaced it).
  if (solicitud.renovacion_convenio) {
    items.push({
      key: "renovar-convenio",
      tone: "action",
      title: "Tenéis que firmar un convenio nuevo.",
      text: `Motivo: ${solicitud.renovacion_convenio.detalle}. Cuando el centro lo genere lo encontraréis en «Mis documentos». Vuestra solicitud sigue validada mientras tanto.`,
      action: { label: "Ir a documentos", onClick: () => irA("documentos") },
    });
  }
  if (cambio?.pending) {
    const { datos, ciclos } = partesCambio(cambio.pending);
    items.push({
      key: "cambio",
      tone: "waiting",
      title: datos && ciclos
        ? "Vuestros cambios de datos y la petición de plazas están pendientes del centro."
        : datos
          ? "Vuestros cambios de datos están pendientes de aprobación por el centro."
          : "Vuestra petición de plazas o ciclos está pendiente del centro.",
      text: datos ? "Mientras tanto se muestran los datos aprobados." : "Mientras tanto seguís con las plazas de ahora.",
    });
  }
  if (activa && solicitud.estado_validacion === "PENDIENTE") {
    items.push({
      key: "revision",
      tone: "waiting",
      title: "El centro validará vuestra solicitud cuando el convenio esté firmado.",
      text: "Hasta entonces no podéis reservar alumnos.",
    });
  }
  if (activa && solicitud.estado_validacion === "VALIDADO") {
    const activas = reservations.filter((x) => x.estado_reserva !== "CANCELADA").length;
    items.push({
      key: "reservar",
      tone: "info",
      title: activas
        ? `Tenéis ${activas} ${activas === 1 ? "reserva activa" : "reservas activas"}.`
        : "Vuestra solicitud está validada: ya podéis reservar alumnos.",
      action: { label: "Ver alumnos disponibles", onClick: irAlumnos },
    });
  }
  return items;
}

// Read-only field styled to match the rest of the form layout

// Company data panel with optional re-apply form
const MisDatos = ({
  solicitud,
  specialities,
  transports,
  cambio,
  onReapplySuccess,
  onCambioChange,
  onCupoChange,
}) => {
  const toast = useToast();
  const [showReapply, setShowReapply] = useState(!!solicitud?.puede_reaplicar);
  const [reapplyDone, setReapplyDone] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(() => datosToForm(solicitud));
  // What the dialog opened with (the pending request, if any), to count changes.
  const [base, setBase] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  if (!solicitud) {
    return (
      <div className="form-card">
        <p className="py-8 text-center text-muted">
          Tu empresa todavía no tiene ninguna solicitud registrada. Contacta con el centro si crees que es un error.
        </p>
      </div>
    );
  }
  const esAnterior = !solicitud.convocatoria_activa;

  const esps = solicitud.especialidades || [];
  const transporteNombres = (solicitud.transportes || [])
    .map((t) => {
      const catalogo = transports.find(
        (tr) => Number(tr.id_transporte) === Number(t.id_transporte),
      );

      return (
        catalogo?.nombre_mostrar ||
        t.nombre_mostrar ||
        catalogo?.nombre ||
        t.nombre
      );
    })
    .filter(Boolean);
  // A pending request may hold data changes, a request for more places
  // (shown in «Ciclos y plazas»), or both: this part is about the data.
  const pendienteTodo = cambio?.pending;
  const pending = partesCambio(pendienteTodo).datos;
  const rejected =
    !pending && cambio?.ultimo?.estado === "RECHAZADO" ? cambio.ultimo : null;

  const startEdit = () => {
    const f = pending
      ? applyProposed(solicitud, pending.proposed)
      : datosToForm(solicitud);
    setBase(f);
    setForm(f);
    setEditing(true);
  };

  const handleSubmitCambio = async (body) => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const data = await postJSON(
        `/solicitudes/empresa/${solicitud.id_solicitud_empresa}/cambios`,
        body,
      );
      setEditing(false);
      toast.success(data.message || "Cambios enviados para revisión");
      if (onCambioChange) await onCambioChange();
    } catch (err) {
      toast.error(err.message || "Error al enviar los cambios.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {esAnterior && (
        <InlineNotice
          tone={solicitud.puede_reaplicar ? "warning" : "info"}
          className="mb-5"
        >
          {solicitud.puede_reaplicar
            ? `Tu empresa todavía no participa en la convocatoria ${solicitud.convocatoria_abierta?.nombre || "abierta"}. Se muestran los datos de tu última solicitud (${solicitud.convocatoria || "convocatoria anterior"}). Usa «Participar en la nueva convocatoria» para presentarte.`
            : `No hay ninguna convocatoria abierta. Se muestran los datos de tu última solicitud (${solicitud.convocatoria || "convocatoria anterior"}).`}
        </InlineNotice>
      )}

      <div className="form-card flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="form-section-title mb-1">Datos vigentes</h2>
          <p className="text-sm text-muted">
            Estos son los datos aprobados actualmente. Las modificaciones se
            envían al centro para revisión.
          </p>
        </div>
        {solicitud.convocatoria_activa && !editing && (
          <button type="button" className="btn btn-primary" onClick={startEdit}>
            {pending ? "Modificar solicitud pendiente" : "Editar datos"}
          </button>
        )}
      </div>

      {pending && (
        <div className="form-card border-amber-200 bg-amber-50">
          <h2 className="form-section-title text-amber-900">
            Cambios enviados para revisión
          </h2>
          <p className="mb-3 text-sm text-amber-800">
            La solicitud está pendiente de aprobación. Los datos vigentes no
            cambian hasta que el centro la revise.
          </p>
          <CambioDiff diff={pending.diff} />
        </div>
      )}

      {rejected && (
        <div className="form-card border-red-200 bg-red-50">
          <h2 className="form-section-title text-red-900">
            Solicitud de cambios rechazada
          </h2>
          <p className="text-sm text-red-800">
            {rejected.motivo || "Sin motivo indicado."}
          </p>
        </div>
      )}

      <EditDialog
        open={editing}
        onClose={() => setEditing(false)}
        title={pending ? "Modificar solicitud de cambios" : "Editar datos"}
        subject={solicitud.empresa || solicitud.razonSocial}
        mode="review"
        sections={COMPANY_SECTIONS}
        notice={
          <InlineNotice tone={pending ? "warning" : "info"}>
            {pending
              ? "Estás modificando vuestra solicitud pendiente. Se sustituirá por la nueva."
              : "Los datos vigentes no cambian hasta que el centro apruebe la solicitud."}
          </InlineNotice>
        }
        formId="editar-datos-empresa"
        submitLabel={pending ? "Actualizar solicitud de cambios" : "Enviar para revisión"}
        submitting={submitting}
        changes={countChanges(base, form)}
      >
        {editing && (
          <CompanyEditForm
            key={pending?.id_cambio || "new"}
            formId="editar-datos-empresa"
            values={form}
            onChange={setForm}
            transports={transports}
            onSubmit={handleSubmitCambio}
          />
        )}
      </EditDialog>

      {/* The approved data as one panel of label / value lists (D.2). */}
      <div className="form-card space-y-8">
        <section aria-labelledby="dat-coord">
          <h2 id="dat-coord" className="form-section-title mb-1">Coordinador principal</h2>
          <p className="field-hint mb-3">
            Recibe los avisos y documentos y entra al portal con el CIF. Los tutores de los alumnos están en «Tutores».
          </p>
          <DataList>
            <ReadField label="Nombre" value={solicitud.nombreCoordinador || solicitud.coordinador_nombre} />
            <ReadField label="Correo" value={solicitud.emailCoordinador || solicitud.coordinador_email} copiar />
            <ReadField label="Teléfono" value={telefonoLegible(solicitud.telefonoCoordinador || solicitud.coordinador_telefono)} copiar />
          </DataList>
        </section>

        <section aria-labelledby="dat-empresa">
          <h2 id="dat-empresa" className="form-section-title mb-3">Datos de la empresa</h2>
          <DataList>
            <ReadField label="Razón social" value={solicitud.razonSocial || solicitud.empresa} />
            <ReadField label="CIF" value={solicitud.cif} copiar />
            <ReadField label="Teléfono" value={telefonoLegible(solicitud.telEmpresa || solicitud.telefono)} copiar />
            <ReadField
              label="Dirección fiscal"
              value={direccionEnUnaLinea(
                solicitud.dirRazSocial || solicitud.domicilio_legal,
                solicitud.cpRazSoc || solicitud.cp_legal,
                solicitud.municipio || solicitud.localidad_legal,
                solicitud.provincia || solicitud.provincia_legal,
              )}
            />
          </DataList>
        </section>

        <section aria-labelledby="dat-legal">
          <h2 id="dat-legal" className="form-section-title mb-3">Responsable legal</h2>
          <DataList>
            <ReadField label="Nombre" value={solicitud.responsableLegal || solicitud.representante_nombre} />
            <ReadField label="DNI / NIE" value={solicitud.dniRl || solicitud.representante_dni} />
            <ReadField label="Cargo" value={solicitud.cargo || solicitud.representante_cargo} />
          </DataList>
        </section>

        <section aria-labelledby="dat-puesto">
          <h2 id="dat-puesto" className="form-section-title mb-3">Puesto de trabajo</h2>
          <DataList>
            <ReadField
              label="Descripción"
              value={
                (solicitud.descripcionPuesto || solicitud.descripcion_puesto) && (
                  <span className="whitespace-pre-wrap font-normal">{solicitud.descripcionPuesto || solicitud.descripcion_puesto}</span>
                )
              }
            />
            <ReadField label="Lugar de trabajo" value={solicitud.direccionLugarTrabajo || solicitud.domicilio_trabajo} />
          </DataList>
        </section>
      </div>

      {/* Requested specialities and student counts */}
      <div className="form-card">
        <EspecialidadCuposEditor
          titulo="Ciclos y plazas solicitados"
          solicitudId={solicitud.id_solicitud_empresa}
          especialidades={esps}
          catalogo={specialities}
          onUpdated={onCupoChange}
          canEdit={!!solicitud.convocatoria_activa}
          validada={solicitud.estado_validacion === "VALIDADO"}
          peticion={pendienteTodo?.proposed?.ciclos || []}
          avisoConvenio={
            solicitud.tiene_convenio
              ? solicitud.estado_validacion === "VALIDADO"
                ? "Si el centro acepta el ciclo nuevo, tendréis que firmar un convenio nuevo que lo incluya. Mientras tanto seguís validados con los ciclos de ahora."
                : "Vuestro convenio cubre los ciclos que pedís ahora. Si añadís uno, tendréis que firmar un convenio nuevo que lo incluya."
              : null
          }
        />
      </div>

      {/* Transport options */}
      <div className="form-card">
        <h2 className="form-section-title">Transporte para llegar al puesto</h2>
        <p className="field-hint">
          Medios de transporte con los que el alumno puede acceder al puesto.
        </p>
        {transporteNombres.length > 0 ? (
          <ul className="flex flex-wrap gap-2">
            {transporteNombres.map((name, i) => (
              <li key={i} className="rounded-md border border-surface-200 bg-surface-50 px-3 py-1.5 text-sm text-charcoal-800">
                {name}
              </li>
            ))}
          </ul>
        ) : solicitud.transportes_conocidos === false ? (
          <p className="text-muted text-sm">
            No registrado: los datos de transporte de esta convocatoria no se conservaron.
          </p>
        ) : (
          <p className="text-muted text-sm">Sin datos</p>
        )}
      </div>

      {/* Re-apply section: only when a convocatoria is open and the company is not in it yet */}
      {solicitud.puede_reaplicar && (
      <div className="form-card">
        <div
          className="flex items-center justify-between cursor-pointer"
          onClick={() => setShowReapply((v) => !v)}
        >
          <h2 className="form-section-title mb-0">
            Participar en la nueva convocatoria
          </h2>
          <span
            className={`text-muted text-lg transition-transform ${showReapply ? "rotate-180" : ""}`}
          >
            ▾
          </span>
        </div>

        {showReapply && (
          <div className="mt-5">
            {reapplyDone ? (
              <p className="bg-green-50 border border-green-200 rounded-lg px-4 py-3 text-sm text-green-800">
                {typeof reapplyDone === "string" ? reapplyDone : "Tu reaplicación ha sido enviada correctamente."}
              </p>
            ) : (
              <ReapplyForm
                solicitud={solicitud}
                specialities={specialities}
                transports={transports}
                onSuccess={(data) => {
                  setReapplyDone(data?.message || true);
                  toast.success("Tu solicitud para la nueva convocatoria se ha enviado. El centro la revisará.");
                  if (onReapplySuccess) onReapplySuccess();
                }}
              />
            )}
          </div>
        )}
      </div>
      )}
    </>
  );
};

// Migration 026: one convenio per company. Asking for the same ciclos as the
// convenio in force keeps it; any other selection means signing a new one.
export function AvisoConvenioReaplicar({ vigente, seleccion }) {
  if (!vigente?.ciclos?.length) return null;
  const elegidos = Object.keys(seleccion || {}).map(Number).sort((a, b) => a - b).join(",");
  const cubiertos = vigente.ciclos.map((c) => Number(c.id)).sort((a, b) => a - b).join(",");
  if (!elegidos) return null;
  if (elegidos === cubiertos) {
    return (
      <InlineNotice tone="success">
        Pedís los mismos ciclos que cubre vuestro convenio ({vigente.convocatoria}): sigue vigente y no tendréis que firmar otro.
      </InlineNotice>
    );
  }
  return (
    <InlineNotice tone="warning">
      Habéis cambiado los ciclos respecto a vuestro convenio vigente ({vigente.ciclos.map((c) => c.nombre).join(", ")}).
      Si enviáis la solicitud así, tendréis que firmar un convenio nuevo.
    </InlineNotice>
  );
}

// Re-apply form — lets the empresa re-submit with updated coordinator data and speciality picks
const ReapplyForm = ({ solicitud, specialities, transports, onSuccess }) => {
  const toast = useToast();
  // { [id_especialidad]: plazas }, starting from the last application.
  const initEsps = () =>
    Object.fromEntries((solicitud?.especialidades || []).map((e) => [e.id_especialidad, Number(e.cantidad_alumnos) || 1]));
  const initTransports = () =>
    (solicitud?.transportes || []).map((t) => t.id_transporte);

  const [nombreCoordinador, setNombreCoordinador] = useState(
    solicitud?.nombreCoordinador || solicitud?.coordinador_nombre || "",
  );
  const [emailCoordinador, setEmailCoordinador] = useState(
    solicitud?.emailCoordinador || solicitud?.coordinador_email || "",
  );
  const [telefonoCoordinador, setTelefonoCoordinador] = useState(
    solicitud?.telefonoCoordinador || solicitud?.coordinador_telefono || "",
  );
  const [descripcionPuesto, setDescripcionPuesto] = useState(
    solicitud?.descripcion_puesto || solicitud?.descripcionPuesto || "",
  );
  const [selectedEsps, setSelectedEsps] = useState(initEsps);
  const [selectedTransps, setSelectedTransps] = useState(initTransports);
  const [submitting, setSubmitting] = useState(false);
  const [fieldError, setFieldError] = useState("");

  const handleEspToggle = (id) =>
    setSelectedEsps((prev) => {
      const next = { ...prev };
      if (id in next) delete next[id];
      else next[id] = 1;
      return next;
    });

  const handleAmountChange = (id, val) => setSelectedEsps((prev) => ({ ...prev, [id]: val }));

  const handleTranspToggle = (id) => {
    const n = Number(id);
    setSelectedTransps((prev) =>
      prev.includes(n) ? prev.filter((t) => t !== n) : [...prev, n],
    );
  };

  const handleSubmit = async () => {
    if (submitting) return;
    const plazas = Object.values(selectedEsps);
    if (plazas.length === 0) {
      setFieldError("Selecciona al menos un ciclo.");
      return;
    }
    if (plazas.some((a) => !(a >= 1))) {
      setFieldError("Indica al menos un alumno por ciclo.");
      return;
    }
    if (telefonoCoordinador.trim() && !telefonoValido(telefonoCoordinador)) {
      setFieldError(`Teléfono del coordinador: ${MENSAJE_TELEFONO.charAt(0).toLowerCase()}${MENSAJE_TELEFONO.slice(1)}`);
      return;
    }
    setSubmitting(true);
    setFieldError("");
    try {
      const data = await postJSON("/solicitudes/empresa/reapply", {
        nombreCoordinador,
        emailCoordinador,
        telefonoCoordinador: normalizarTelefono(telefonoCoordinador),
        descripcion_puesto: descripcionPuesto,
        especialidades: Object.entries(selectedEsps).map(([id, n]) => ({
          idEspecialidad: Number(id),
          cantidadAlumnos: n,
        })),
        transportes: selectedTransps,
      });
      if (onSuccess) onSuccess(data);
    } catch (err) {
      toast.error(
        err.code === "SOLICITUD_EXISTENTE"
          ? "Ya existe una solicitud para la convocatoria activa."
          : err.code === "SIN_CONVOCATORIA"
            ? "No hay ninguna convocatoria abierta en este momento."
            : err.message || "Error al enviar.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <p className="text-sm text-muted">
        Puedes modificar los datos del coordinador principal, el puesto y los ciclos. Los datos de la empresa se mantienen.
        La nueva solicitud queda pendiente hasta que el centro la valide.
      </p>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="field">
          <label htmlFor="reapply-nombre">Nombre coordinador principal</label>
          <input
            id="reapply-nombre"
            className="input"
            value={nombreCoordinador}
            onChange={(e) => setNombreCoordinador(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="reapply-email">Email coordinador principal</label>
          <input
            id="reapply-email"
            className="input"
            type="email"
            value={emailCoordinador}
            onChange={(e) => setEmailCoordinador(e.target.value)}
          />
        </div>
        <TextField
          idPrefix="reapply"
          name="tel"
          label="Teléfono coordinador principal"
          type="tel"
          value={telefonoCoordinador}
          onChange={(_, v) => setTelefonoCoordinador(v)}
        />
      </div>

      <div className="field">
        <label htmlFor="reapply-puesto">Descripción del puesto</label>
        <textarea
          id="reapply-puesto"
          className="textarea"
          value={descripcionPuesto}
          onChange={(e) => setDescripcionPuesto(e.target.value)}
          maxLength={500}
        />
      </div>

      <SpecialitySelector
        dataSpecialities={specialities}
        selected={selectedEsps}
        onToggle={handleEspToggle}
        onAmountChange={handleAmountChange}
      />
      <AvisoConvenioReaplicar vigente={solicitud?.convenio_vigente} seleccion={selectedEsps} />
      <TransportSelector
        dataTransports={transports}
        metodosTransporte={selectedTransps}
        onToggle={handleTranspToggle}
      />

      <button
        type="button"
        onClick={handleSubmit}
        disabled={submitting}
        className={`btn btn-primary`}
      >
        {submitting ? "Enviando…" : "Enviar reaplicación"}
      </button>

      <InlineNotice tone="error">{fieldError}</InlineNotice>
    </div>
  );
};

// Main empresa portal: Mis datos / Mis reservas / Mis documentos
const CompanyView = () => {
  const { user } = useUser();
  const navigate = useNavigate();
  const [view, setView] = useState("datos");
  const [reservaAbierta, setReservaAbierta] = useState(null);

  const [solicitud, setSolicitud] = useState(null);
  const [cambio, setCambio] = useState({ pending: null, ultimo: null });
  const [reservations, setReservations] = useState([]);
  const [documentos, setDocumentos] = useState({
    solicitudes: [],
    reservas: [],
  });
  const [specialities, setSpecialities] = useState([]);
  const [transports, setTransports] = useState([]);
  const [loading, setLoading] = useState(true);
  // Per-tab load errors: a failed request is never shown as "no data".
  const [loadErrors, setLoadErrors] = useState({});
  const setLoadError = (key, err) =>
    setLoadErrors((prev) => ({ ...prev, [key]: err ? err.message || "Error al cargar." : null }));

  const fetchSolicitud = useCallback(async () => {
    try {
      const basic = await getJSON("/solicitudes/empresa/mia?incluir_anteriores=1");
      const idSol = basic.id_solicitud_empresa;
      const [full, docs, esps, cambios] = await Promise.all([
        getJSON(`/solicitudes/empresa/${idSol}`),
        getJSON(`/solicitudes/empresa/${idSol}/documentos`),
        getJSON(`/solicitudes/empresa/${idSol}/especialidades`),
        getJSON(`/solicitudes/empresa/${idSol}/cambios`),
      ]);
      setSolicitud({
        ...basic,
        ...full,
        convocatoria_activa: basic.convocatoria_activa,
        documentos: docs,
        especialidades: esps,
      });
      setCambio(cambios || { pending: null, ultimo: null });
      setLoadError("solicitud", null);
    } catch (err) {
      setSolicitud(null);
      // 404 SIN_SOLICITUD = the company has no application at all (not an error).
      setLoadError("solicitud", err.status === 404 && err.code === "SIN_SOLICITUD" ? null : err);
    }
  }, []);

  const fetchReservations = useCallback(async () => {
    try {
      const data = await getJSON("/reservas/empresa");
      setReservations(Array.isArray(data) ? data : []);
      setLoadError("reservas", null);
    } catch (err) {
      setLoadError("reservas", err);
    }
  }, []);

  const fetchDocumentos = useCallback(async () => {
    try {
      const data = await getJSON("/documentos/empresa");
      setDocumentos({
        items: Array.isArray(data?.items) ? data.items : [],
      });
      setLoadError("documentos", null);
    } catch (err) {
      setLoadError("documentos", err);
    }
  }, []);

  const { abrirFirma } = useFirmarDocumentos();
  const refreshReservasYDocumentos = useCallback(async () => {
    await Promise.all([fetchReservations(), fetchDocumentos()]);
  }, [fetchReservations, fetchDocumentos]);

  useEffect(() => {
    if (!user || user.rol !== "EMPRESA") {
      navigate("/login");
      return;
    }
    Promise.all([getJSON("/especialidades"), getJSON("/transportes")])
      .then(([s, t]) => {
        setSpecialities(s);
        setTransports(t);
      })
      .catch(console.error);
    Promise.all([
      fetchSolicitud(),
      fetchReservations(),
      fetchDocumentos(),
    ]).finally(() => setLoading(false));
  }, [user, navigate, fetchSolicitud, fetchReservations, fetchDocumentos]);

  if (!user || user.rol !== "EMPRESA") return null;

  const docItems = documentos.items || [];
  const accionesDocs = docItems.filter((d) => !d.id_reserva && (d.accion_pendiente_de || []).includes("EMPRESA")).length;
  const activas = reservations.filter((r) => r.estado_reserva !== "CANCELADA").length;
  const empresaNombre = solicitud?.empresa || solicitud?.razonSocial || user.nombre;

  return (
    <div className="page-container">
      <PageHeader
        title={empresaNombre}
        subtitle={[solicitud?.cif || user.cif, solicitud?.convocatoria && `Convocatoria ${solicitud.convocatoria}`].filter(Boolean).join(" · ")}
        actions={<FirmarTodoBoton onDone={refreshReservasYDocumentos} minimo={2} />}
      />

      {loading ? (
        <SkeletonPortal label="Cargando el portal de tu empresa…" />
      ) : (
        <>
          <Invitacion />
          <Pendientes
            items={pendientesEmpresa({
              solicitud,
              cambio,
              reservations,
              documentos: docItems,
              irA: setView,
              abrirReserva: setReservaAbierta,
              irAlumnos: () => navigate("/alumnos"),
              firmar: (ids) => abrirFirma({ ids, onDone: refreshReservasYDocumentos }),
            })}
            progreso={progresoEmpresa({ solicitud, reservations })}
          />
          <Tabs
            label="Secciones del portal"
            value={view}
            onChange={setView}
            tabs={[
              { id: "datos", label: "Datos de la empresa" },
              { id: "tutores", label: "Tutores" },
              { id: "reservas", label: "Reservas", badge: activas || null, badgeLabel: "activas" },
              { id: "documentos", label: "Documentos", badge: accionesDocs || null, badgeTone: "action", badgeLabel: "pendientes" },
            ]}
          >
            {loadErrors[{ datos: "solicitud", reservas: "reservas", documentos: "documentos" }[view]] ? (
              <div role="alert" className="form-card text-center">
                <p className="font-semibold text-charcoal-950">No se pudieron cargar los datos.</p>
                <p className="mt-2 text-sm text-muted">
                  {loadErrors[{ datos: "solicitud", reservas: "reservas", documentos: "documentos" }[view]]}
                </p>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm mt-4"
                  onClick={() =>
                    view === "datos" ? fetchSolicitud() : view === "reservas" ? fetchReservations() : fetchDocumentos()
                  }
                >
                  Reintentar
                </button>
              </div>
            ) : view === "datos" ? (
              <MisDatos
                solicitud={solicitud}
                specialities={specialities}
                transports={transports}
                cambio={cambio}
                onReapplySuccess={fetchSolicitud}
                onCambioChange={fetchSolicitud}
                onCupoChange={async () => {
                  await fetchSolicitud();
                  await fetchReservations();
                }}
              />
            ) : view === "tutores" ? (
              <TutoresEmpresa />
            ) : view === "reservas" ? (
              <div className="form-card">
                <h2 className="form-section-title">Reservas</h2>
                <MisReservas reservations={reservations} onChanged={refreshReservasYDocumentos} />
              </div>
            ) : (
              <MisDocumentos documentos={documentos} onRefresh={refreshReservasYDocumentos} />
            )}
          </Tabs>
          <ReservaDetalle
            idReserva={reservaAbierta}
            open={Boolean(reservaAbierta)}
            onClose={() => setReservaAbierta(null)}
            onChanged={refreshReservasYDocumentos}
          />
        </>
      )}
    </div>
  );
};

export default CompanyView;
