import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useUser } from "../../../context/UserContext";
import { useToast } from "../../../components/feedback/ToastProvider.jsx";
import { datosGuardados, esConflicto, getJSON, mensajeConflicto, postJSON } from "../../../utils/api.js";
import { useUrlFilters } from "../../../hooks/useUrlFilters.js";
import { useConvocatoriaEstado } from "../../../hooks/useConvocatoriaEstado.js";
import { coincide } from "../../../utils/busqueda.js";
import { isCancelledReserva, isConfirmedReserva } from "../../../utils/reservaEstados.js";
import { cancelarConDeshacer } from "../../../utils/cancelarReserva.js";
import { rechazoConDeshacer } from "../../../utils/diferido.js";

export const CONVOCATORIA_ACTIVA = "activa";
export const CONVOCATORIA_TODAS = "todas";
const FILTER_DEFAULTS = { q: "", convocatoria: CONVOCATORIA_ACTIVA, especialidad: "", estado: "", reserva: "", cambios: "" };

// Reservation situation of one application, for the "Reserva" filter.
export function situacionReserva(r) {
  const activas = (r.reservas || []).filter((x) => !isCancelledReserva(x.estado_reserva));
  if (activas.some((x) => isConfirmedReserva(x.estado_reserva))) return "CONFIRMADA";
  if (activas.length) return "PENDIENTE";
  return "SIN_RESERVA";
}

// Data, filters and actions for the student-linking module.
//
// WF-14: loading, errors and "empty" are separate states, and for companies
// the application status is its own request, so a failed call is shown as an
// error (with retry) and never as "your company is not validated".
//   status:      "loading" | "ready" | "error"
//   companyState (EMPRESA): "loading" | "SIN_SOLICITUD" | "PENDIENTE" |
//                "VALIDADO" | "RECHAZADO" | "error"
export const useLinkStudents = () => {
  const { user } = useUser();
  const navigate = useNavigate();
  const toast = useToast();

  // Staff sees all student applications; empresa sees available students for its specialities
  // Staff: opened again, the last list shows at once and refreshes quietly.
  const [guardada] = useState(() => (user?.rol !== "EMPRESA" ? datosGuardados("/solicitudes/alumno?include=full") : undefined));
  const [linkRequests, setLinkRequests] = useState(() => (Array.isArray(guardada) ? guardada : []));
  // Quota offers for the authenticated empresa (empresa role only)
  const [companyOffers, setCompanyOffers] = useState([]);
  const [companyState, setCompanyState] = useState("loading");
  const [status, setStatus] = useState(() => (Array.isArray(guardada) ? "ready" : "loading"));
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const [expandedCards, setExpandedCards] = useState(new Set());
  const { filters, setFilter, reset: resetFilters, active: filtersActive } = useUrlFilters(FILTER_DEFAULTS);
  const convocatoriaEstado = useConvocatoriaEstado();
  const activaNombre = convocatoriaEstado.data?.activa?.nombre || null;

  const isEmpresa = user?.rol === "EMPRESA";
  const loadedRef = useRef(Array.isArray(guardada));
  const requestRef = useRef(0);

  useEffect(() => {
    setExpandedCards(new Set());
  }, [filters.q, filters.convocatoria, filters.especialidad, filters.estado, filters.reserva, filters.cambios]);

  // First load shows the loading state; later refreshes keep the list on
  // screen so cards do not collapse after every action.
  const fetchLinkRequests = useCallback(async () => {
    const requestId = ++requestRef.current;
    const first = !loadedRef.current;
    if (first) setStatus("loading");
    else setRefreshing(true);
    setError(null);
    try {
      if (isEmpresa) {
        let estado;
        try {
          const solicitud = await getJSON("/solicitudes/empresa/mia");
          estado = solicitud?.estado_validacion || "PENDIENTE";
        } catch (err) {
          if (err.status === 404 && err.code === "SIN_SOLICITUD") estado = "SIN_SOLICITUD";
          else throw err;
        }
        if (requestId !== requestRef.current) return;
        setCompanyState(estado);
        if (estado === "VALIDADO") {
          const [alumnos, cupos] = await Promise.all([getJSON("/alumnos/disponibles"), getJSON("/cupos/empresa")]);
          if (requestId !== requestRef.current) return;
          setLinkRequests(Array.isArray(alumnos) ? alumnos : []);
          setCompanyOffers(Array.isArray(cupos) ? cupos : []);
        } else {
          setLinkRequests([]);
          setCompanyOffers([]);
        }
      } else {
        const data = await getJSON("/solicitudes/alumno?include=full");
        if (requestId !== requestRef.current) return;
        setLinkRequests(Array.isArray(data) ? data : []);
      }
      loadedRef.current = true;
      setStatus("ready");
    } catch (err) {
      if (requestId !== requestRef.current) return;
      if (isEmpresa && !loadedRef.current) setCompanyState("error");
      setError(err);
      if (first) setStatus("error");
      else toast.error(err.message || "No se pudieron actualizar los datos.");
    } finally {
      if (requestId === requestRef.current) setRefreshing(false);
    }
  }, [isEmpresa, toast]);

  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }
    fetchLinkRequests();
  }, [user, navigate, fetchLinkRequests]);

  // A 409 means someone else changed this student or reservation since the
  // list loaded (another company, another reviewer, another tab): say what
  // happened, reload the list and resolve with { conflicto: true } so the
  // caller closes its dialog instead of announcing a success. Other errors are
  // thrown as before.
  const siConflicto = useCallback(
    async (err) => {
      if (!esConflicto(err)) throw err;
      toast.warning(mensajeConflicto(err));
      await fetchLinkRequests();
      return { conflicto: true };
    },
    [toast, fetchLinkRequests],
  );

  const validateAlumno = useCallback(
    async (idSolicitudAlumno) => {
      try {
        await postJSON(`/solicitudes/alumno/${idSolicitudAlumno}/validar`, {});
      } catch (err) {
        return siConflicto(err);
      }
      await fetchLinkRequests();
      return { ok: true };
    },
    [fetchLinkRequests, siConflicto],
  );

  // Sent once the «Deshacer» toast ends, and with it the email to the student
  // (utils/diferido.js).
  const rejectSolicitud = useCallback(
    (idSolicitudAlumno, motivo, nombre) =>
      rechazoConDeshacer(toast, {
        clave: `solicitud-alumno:${idSolicitudAlumno}`,
        url: `/solicitudes/alumno/${idSolicitudAlumno}/rechazar`,
        motivo,
        que: nombre ? `Solicitud de ${nombre}` : "La solicitud del alumno",
        deshecho: "Rechazo deshecho: la solicitud sigue pendiente de revisión.",
        hecho: "Solicitud rechazada.",
        onHecho: fetchLinkRequests,
      }),
    [toast, fetchLinkRequests],
  );

  // D7: staff reopen a rejected application (active convocatoria only).
  const reopenSolicitud = useCallback(
    async (idSolicitudAlumno, motivo) => {
      try {
        await postJSON(`/solicitudes/alumno/${idSolicitudAlumno}/reabrir`, motivo ? { motivo } : {});
      } catch (err) {
        return siConflicto(err);
      }
      await fetchLinkRequests();
      return { ok: true };
    },
    [fetchLinkRequests, siConflicto],
  );

  const toggleCard = (id) =>
    setExpandedCards((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  // Company booking with its contract type (beca → Anexo III, other → Anexo II).
  // Errors are thrown so the booking dialog can show them and stay open; a
  // conflict (the last place was just taken, the student was just confirmed
  // with another company…) is announced and the list reloaded instead.
  const reserveStudent = async (
    idSolicitudAlumno,
    idSolicitudEmpresaEspecialidad,
    idTipoContrato,
    tipoContratoOtro = null,
  ) => {
    try {
      await postJSON("/reservas", {
        id_solicitud_alumno: idSolicitudAlumno,
        id_solicitud_empresa_especialidad: idSolicitudEmpresaEspecialidad,
        id_tipo_contrato: idTipoContrato,
        ...(tipoContratoOtro ? { tipo_contrato_otro: tipoContratoOtro } : {}),
      });
    } catch (err) {
      return siConflicto(err);
    }
    toast.success("Reserva creada.");
    await fetchLinkRequests();
    return { ok: true };
  };

  // Company cancels its own pending reservation, sent after the «Deshacer»
  // toast ends (utils/cancelarReserva.js).
  const cancelReservation = async (idReserva, motivo, alumno = null) => {
    cancelarConDeshacer(toast, { idReserva, via: "cancelar", motivo, alumno, onHecho: fetchLinkRequests });
    return { ok: true };
  };

  const adminReserve = async (
    idSolicitudAlumno,
    idSolicitudEmpresaEspecialidad,
  ) => {
    try {
      await postJSON("/reservas/admin", {
        id_solicitud_alumno: idSolicitudAlumno,
        id_solicitud_empresa_especialidad: idSolicitudEmpresaEspecialidad,
      });
      toast.success("Reserva creada.");
      await fetchLinkRequests();
    } catch (err) {
      if (esConflicto(err)) {
        toast.warning(mensajeConflicto(err));
        await fetchLinkRequests();
      } else {
        toast.error(err.message || "Error al reservar el alumno.");
      }
    }
  };

  const specialities = [
    ...new Set(linkRequests.filter((r) => r.especialidad).map((r) => r.especialidad)),
  ].sort((a, b) => a.localeCompare(b, "es"));

  const convocatorias = [
    ...new Set(linkRequests.filter((r) => r.convocatoria).map((r) => r.convocatoria)),
  ].sort((a, b) => b.localeCompare(a));

  // "activa" resolves to the active convocatoria; with none active, all are shown.
  const convocatoriaFiltro =
    filters.convocatoria === CONVOCATORIA_TODAS
      ? ""
      : filters.convocatoria === CONVOCATORIA_ACTIVA
        ? activaNombre || ""
        : filters.convocatoria;

  const filtered = linkRequests.filter((r) => {
    if (filters.especialidad && r.especialidad !== filters.especialidad) return false;
    if (isEmpresa) {
      return coincide(filters.q, [r.nombre], [r.dni]);
    }
    if (convocatoriaFiltro && r.convocatoria !== convocatoriaFiltro) return false;
    if (filters.estado && r.estado_validacion !== filters.estado) return false;
    if (filters.reserva && situacionReserva(r) !== filters.reserva) return false;
    if (filters.cambios === "pendiente" && !r.id_cambio_pendiente) return false;
    // The ciclo has its own filter: searching it too made «d» find every
    // student of «Desarrollo de…».
    return coincide(filters.q, [r.nombre, ...(r.reservas || []).map((x) => x.empresa)], [r.dni, r.email]);
  });

  return {
    user,
    status,
    error,
    refreshing,
    linkRequests,
    companyOffers,
    companyState,
    expandedCards,
    filters,
    setFilter,
    resetFilters,
    filtersActive,
    activaNombre,
    filtered,
    specialities,
    convocatorias,
    isEmpresa,
    toggleCard,
    validateAlumno,
    rejectSolicitud,
    reopenSolicitud,
    reserveStudent,
    cancelReservation,
    adminReserve,
    fetchLinkRequests,
  };
};
