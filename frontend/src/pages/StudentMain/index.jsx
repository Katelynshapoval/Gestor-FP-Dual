import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useUser } from "../../context/UserContext";
import { datosGuardados, getJSON } from "../../utils/api.js";
import PageHeader from "../../components/ui/PageHeader.jsx";
import MisDatos from "./MisDatos.jsx";
import MisReservas from "./MisReservas.jsx";
import MisDocumentos from "./MisDocumentos.jsx";
import Tabs from "../../components/ui/Tabs.jsx";
import Pendientes from "../../components/portal/Pendientes.jsx";
import { progresoAlumno } from "../../components/portal/progreso.js";
import ReservaDetalle from "../../components/reservas/ReservaDetalle.jsx";
import { anexoNombre, label } from "../../utils/labels.js";
import { SkeletonPortal } from "../../components/ui/Loading.jsx";
import Invitacion from "../../recorrido/Invitacion.jsx";
import { FirmarTodoBoton, useFirmarDocumentos } from "../../components/firma/FirmarDocumentos.jsx";

const firmaPendienteDe = (resumenDoc, rol) =>
  (resumenDoc?.firmas_pendientes || []).some((r) => String(r).toUpperCase() === rol);

// What the student must do, or is waiting for, from the data the portal loads.
// `firmar(ids)` opens the signature flow for those documents.
export function pendientesAlumno({ solicitud, reservas, documentos, irA, abrirReserva, firmar = null }) {
  const items = [];
  if (!solicitud) {
    items.push({
      key: "sin-solicitud",
      tone: "info",
      title: "No tienes ninguna solicitud de FP Dual.",
      text: "Si el plazo está abierto, puedes presentarla desde la página de inicio.",
    });
    return items;
  }
  const estado = solicitud.estado_validacion;
  if (estado === "RECHAZADO") {
    items.push({
      key: "rechazada",
      tone: "action",
      title: "Tu solicitud ha sido rechazada.",
      text: solicitud.motivo ? `Motivo: ${solicitud.motivo}. Ponte en contacto con el centro.` : "Ponte en contacto con el centro.",
    });
  }
  // A reservation's annex waiting for the student's signature is listed once,
  // with its reservation, below.
  const anexoDeReserva = new Set(
    reservas
      .filter((r) => r.estado_reserva !== "CANCELADA" && firmaPendienteDe(r.documentos_resumen?.anexo, "ALUMNO"))
      .map((r) => `${r.id_reserva}:${r.documentos_resumen.anexo.clave}`),
  );
  for (const d of documentos) {
    if (d.id_reserva && anexoDeReserva.has(`${d.id_reserva}:${d.clave}`)) continue;
    if ((d.accion_pendiente_de || []).includes("ALUMNO")) {
      const rechazado = d.estado_operativo === "RECHAZADO";
      items.push({
        key: `doc-${d.clave}-${d.id_reserva || 0}`,
        tone: "action",
        title: rechazado
          ? `${d.nombre}: rechazado, sube una versión corregida.`
          : d.estado_operativo === "PENDIENTE_FIRMA"
            ? `Firma el ${d.nombre}.`
            : d.estado_operativo === "PENDIENTE_SUBIDA"
              ? `Sube el ${d.nombre}.`
              : `${d.nombre}: ${label("documento", d.estado_operativo).toLowerCase()}.`,
        text: rechazado && d.motivo ? `Motivo: ${d.motivo}` : null,
        action: { label: "Ir a mis documentos", onClick: () => irA("documentos") },
      });
    }
  }
  const activas = reservas.filter((r) => r.estado_reserva !== "CANCELADA");
  for (const r of activas) {
    const anexo = r.documentos_resumen?.anexo;
    if (anexo && firmaPendienteDe(anexo, "ALUMNO")) {
      items.push({
        key: `firma-${r.id_reserva}`,
        tone: "action",
        title: `Firma el ${anexoNombre(anexo.clave)} de ${r.empresa}${/\.$/.test(r.empresa || "") ? "" : "."}`, // "S.L." already ends the sentence
        text: "Revísalo y fírmalo. Después el centro confirma tu plaza.",
        action:
          firmar && anexo.id_documento
            ? { label: `Firmar el ${anexoNombre(anexo.clave)}`, onClick: () => firmar([anexo.id_documento]) }
            : { label: "Abrir reserva", onClick: () => abrirReserva(r.id_reserva) },
      });
    }
  }
  const confirmada = activas.find((r) => r.estado_reserva === "CONFIRMADA");
  if (confirmada) {
    items.push({ key: "confirmada", tone: "done", title: `Tu plaza en ${confirmada.empresa} está confirmada.` });
  } else if (estado === "PENDIENTE") {
    items.push({
      key: "revision",
      tone: "waiting",
      title: "El centro está revisando tu solicitud.",
      text: "Te avisaremos por email cuando se resuelva.",
    });
  } else if (estado === "VALIDADO" && activas.length === 0) {
    items.push({
      key: "esperando",
      tone: "waiting",
      title: "Tu solicitud está validada.",
      text: "Las empresas ya pueden reservar tu candidatura. Te avisaremos por email cuando lo hagan.",
    });
  } else if (activas.length) {
    items.push({
      key: "reservas",
      tone: "waiting",
      title:
        activas.length === 1
          ? "Tienes una reserva pendiente de confirmación."
          : `Tienes ${activas.length} reservas pendientes de confirmación.`,
      text: "El centro confirma la plaza cuando el Anexo II o III está firmado por todos y validado.",
    });
  }
  return items;
}

function StudentMain() {
  const { user } = useUser();
  const navigate = useNavigate();
  const [view, setView] = useState("datos");
  // Opened again, it shows what it showed last and refreshes it quietly.
  const [guardado] = useState(() => {
    const sol = datosGuardados("/solicitudes/alumno/mia");
    const resv = datosGuardados("/reservas/alumno");
    const docs = datosGuardados("/documentos/alumno/mios");
    return sol && resv && docs ? { sol, resv, docs } : null;
  });
  const [solicitud, setSolicitud] = useState(guardado?.sol ?? null);
  const [reservas, setReservas] = useState(Array.isArray(guardado?.resv) ? guardado.resv : []);
  const [documentos, setDocumentos] = useState(Array.isArray(guardado?.docs?.items) ? guardado.docs.items : []);
  const [loading, setLoading] = useState(!guardado);
  const [error, setError] = useState(null);
  const [reservaAbierta, setReservaAbierta] = useState(null);
  const { abrirFirma } = useFirmarDocumentos();

  // WF-17: "no application" is recognised by status and code, not by message text.
  const load = useCallback(({ silencioso = false } = {}) => {
    if (!silencioso) setLoading(true);
    setError(null);
    return Promise.all([
      getJSON("/solicitudes/alumno/mia").catch((err) => {
        if (err.status === 404 && err.code === "SIN_SOLICITUD") return null;
        throw err;
      }),
      getJSON("/reservas/alumno"),
      getJSON("/documentos/alumno/mios"),
    ])
      .then(([sol, resv, docs]) => {
        setSolicitud(sol);
        setReservas(Array.isArray(resv) ? resv : []);
        setDocumentos(Array.isArray(docs?.items) ? docs.items : []);
      })
      .catch((err) => setError(err.message || "No se pudo cargar tu proceso Dual."))
      .finally(() => setLoading(false));
  }, []);

  // Refresh after an action inside a reservation (e.g. signing), without the loading screen.
  const refresh = useCallback(async () => {
    try {
      const [resv, docs] = await Promise.all([getJSON("/reservas/alumno"), getJSON("/documentos/alumno/mios")]);
      setReservas(Array.isArray(resv) ? resv : []);
      setDocumentos(Array.isArray(docs?.items) ? docs.items : []);
    } catch {
      /* the panel already reported the error */
    }
  }, []);

  useEffect(() => {
    if (!user || user.rol !== "ALUMNO") {
      navigate("/login");
      return;
    }
    load({ silencioso: Boolean(guardado) });
  }, [user, navigate, load, guardado]);

  if (!user || user.rol !== "ALUMNO") return null;

  const accionesDocs = documentos.filter((d) => (d.accion_pendiente_de || []).includes("ALUMNO")).length;
  const activas = reservas.filter((r) => r.estado_reserva !== "CANCELADA").length;

  return (
    <div className="page-container">
      <PageHeader
        title={user.nombre || "Portal del alumno"}
        subtitle={
          solicitud
            ? [solicitud.especialidad, solicitud.convocatoria && `Convocatoria ${solicitud.convocatoria}`].filter(Boolean).join(" · ")
            : "Portal del alumno"
        }
        actions={<FirmarTodoBoton onDone={refresh} minimo={2} />}
      />

      {loading ? (
        <SkeletonPortal label="Cargando tu proceso Dual…" />
      ) : error ? (
        <div role="alert" className="form-card text-center">
          <p className="font-semibold text-charcoal-950">No se pudo cargar tu proceso Dual.</p>
          <p className="mt-2 text-sm text-muted">{error}</p>
          <button type="button" className="btn btn-secondary btn-sm mt-4" onClick={load}>
            Reintentar
          </button>
        </div>
      ) : (
        <>
          <Invitacion />
          <Pendientes
            items={pendientesAlumno({
              solicitud,
              reservas,
              documentos,
              irA: setView,
              abrirReserva: setReservaAbierta,
              firmar: (ids) => abrirFirma({ ids, onDone: refresh }),
            })}
            progreso={progresoAlumno({ solicitud, reservas })}
          />
          <Tabs
            label="Secciones del portal"
            value={view}
            onChange={setView}
            tabs={[
              { id: "datos", label: "Mi solicitud" },
              { id: "reservas", label: "Mis reservas", badge: activas || null, badgeLabel: "activas" },
              { id: "documentos", label: "Mis documentos", badge: accionesDocs || null, badgeTone: "action", badgeLabel: "pendientes" },
            ]}
          >
            {view === "datos" ? (
              <MisDatos solicitud={solicitud} />
            ) : view === "reservas" ? (
              <MisReservas reservas={reservas} onChanged={refresh} />
            ) : (
              <MisDocumentos documentos={documentos} onChange={setDocumentos} />
            )}
          </Tabs>
          <ReservaDetalle
            idReserva={reservaAbierta}
            open={Boolean(reservaAbierta)}
            onClose={() => setReservaAbierta(null)}
            onChanged={refresh}
          />
        </>
      )}
    </div>
  );
}

export default StudentMain;
