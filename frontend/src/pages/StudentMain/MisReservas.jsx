import { useState } from "react";
import { PiEnvelopeSimpleBold, PiPhoneBold } from "react-icons/pi";
import EstadoBadge from "../../components/ui/EstadoBadge.jsx";
import ReservaDetalle from "../../components/reservas/ReservaDetalle.jsx";
import ReservaResumenBadges from "../../components/reservas/ReservaResumenBadges.jsx";
import { isCancelledReserva, isConfirmedReserva, isPendingReserva } from "../../utils/reservaEstados.js";
import { tipoContratoLabel } from "../../utils/labels.js";
import { normalizarTelefono, telefonoLegible, telefonoValido } from "../../utils/formatValidation.js";

// Student portal › Mis reservas. One card per company, the company's name as
// its title and one badge for the state; the place first, then pending
// bookings, then the history. The tutor's email and phone open the mail app
// and the dialler, which is what a student does with them.

const ESTADO = {
  CONFIRMADA: { value: "CONFIRMADA", label: "Plaza confirmada" },
  PENDIENTE: { value: "PENDIENTE", label: "Reserva pendiente" },
  CANCELADA: { value: "CANCELADA", label: "Reserva cancelada" },
};

function Tutor({ reserva }) {
  if (!reserva.tutor_nombre) return null;
  const tel = String(reserva.tutor_telefono || "").replace(/[^\d+]/g, "");
  // A Spanish number dials with its prefix from anywhere.
  const enlace = telefonoValido(tel) ? `+34${normalizarTelefono(tel)}` : tel;
  return (
    <div className="mt-3 rounded-md border border-surface-200 bg-surface-50 px-3 py-2.5">
      <p className="m-0 text-xs font-medium text-muted">Tutor de empresa</p>
      <p className="m-0 mt-0.5 text-sm font-semibold text-charcoal-950">{reserva.tutor_nombre}</p>
      {(reserva.tutor_email || tel) && (
        <p className="m-0 mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {reserva.tutor_email && (
            <a href={`mailto:${reserva.tutor_email}`} className="inline-flex min-w-0 items-center gap-1.5 break-all text-charcoal-800 underline-offset-2 hover:underline">
              <PiEnvelopeSimpleBold aria-hidden="true" className="h-4 w-4 shrink-0 text-charcoal-500" />
              {reserva.tutor_email}
            </a>
          )}
          {tel && (
            <a href={`tel:${enlace}`} className="inline-flex items-center gap-1.5 text-charcoal-800 underline-offset-2 hover:underline">
              <PiPhoneBold aria-hidden="true" className="h-4 w-4 shrink-0 text-charcoal-500" />
              {telefonoLegible(reserva.tutor_telefono)}
            </a>
          )}
        </p>
      )}
    </div>
  );
}

function TarjetaReserva({ reserva, tipo, nota, onOpen }) {
  const cancelada = tipo === "CANCELADA";
  const detalle = [reserva.especialidad, reserva.tipo_contrato && `Contrato: ${tipoContratoLabel(reserva.tipo_contrato)}`].filter(Boolean);
  return (
    <article
      className={`rounded-lg border bg-white px-4 py-4 ${tipo === "CONFIRMADA" ? "border-green-300" : "border-surface-200"}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-[1_1_14rem]">
          <h4 className={`m-0 text-base font-semibold ${cancelada ? "text-charcoal-800" : "text-charcoal-950"}`}>{reserva.empresa}</h4>
          {detalle.map((d) => (
            <p key={d} className="m-0 mt-0.5 text-xs leading-5 text-muted">{d}</p>
          ))}
        </div>
        <EstadoBadge kind="reserva" value={ESTADO[tipo].value} labelOverride={ESTADO[tipo].label} className="w-fit shrink-0" />
      </div>

      {nota && <p className="m-0 mt-2 text-sm text-charcoal-800">{nota}</p>}

      {!cancelada && <Tutor reserva={reserva} />}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        {!cancelada ? (
          <ReservaResumenBadges compact viewer="ALUMNO" estado={reserva.estado_reserva} resumen={reserva.documentos_resumen} showEstado={false} />
        ) : (
          <span />
        )}
        <button
          type="button"
          className="btn btn-secondary btn-sm ml-auto"
          onClick={() => onOpen(reserva.id_reserva)}
          aria-label={`Ver detalle y documentos de la reserva de ${reserva.empresa}`}
        >
          Ver detalle y documentos
        </button>
      </div>
    </article>
  );
}

// With one group only, its heading would repeat the card's badge: it stays
// for screen readers and is hidden on screen.
function Grupo({ id, titulo, solo, children }) {
  return (
    <section aria-labelledby={id} className="mt-5 first:mt-0">
      <h3 id={id} className={solo ? "sr-only" : "mb-2 text-sm font-semibold text-charcoal-900"}>{titulo}</h3>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

export default function MisReservas({ reservas = [], onChanged }) {
  const [abierta, setAbierta] = useState(null);
  const confirmed = reservas.filter((r) => isConfirmedReserva(r.estado_reserva));
  const pending = reservas.filter((r) => isPendingReserva(r.estado_reserva));
  const cancelled = reservas.filter((r) => isCancelledReserva(r.estado_reserva));
  const hasDefinitive = confirmed.length > 0;
  const solo = [confirmed, pending, cancelled].filter((g) => g.length > 0).length === 1;

  return (
    <div className="form-card">
      <h2 className="form-section-title">Mis reservas</h2>
      <p className="mb-5 text-sm text-muted">
        Aquí aparecen las empresas que han reservado tu candidatura. Tú no eliges empresa: ellas eligen candidatos.
      </p>

      {reservas.length === 0 && (
        <p className="py-8 text-center text-sm text-muted">Actualmente ninguna empresa ha reservado tu candidatura.</p>
      )}

      {hasDefinitive && (
        <Grupo id="reservas-plaza" titulo="Tu plaza" solo={solo}>
          {confirmed.map((r) => (
            <TarjetaReserva key={r.id_reserva} reserva={r} tipo="CONFIRMADA" nota="Es tu plaza definitiva." onOpen={setAbierta} />
          ))}
        </Grupo>
      )}

      {pending.length > 0 && (
        <Grupo id="reservas-pendientes" titulo={pending.length === 1 ? "Reserva pendiente" : `Reservas pendientes · ${pending.length}`} solo={solo}>
          {pending.map((r) => (
            <TarjetaReserva
              key={r.id_reserva}
              reserva={r}
              tipo="PENDIENTE"
              nota={hasDefinitive
                ? "Esta reserva no es la plaza definitiva."
                : "Te ha reservado. Será tu plaza cuando se completen los documentos y el centro la confirme."}
              onOpen={setAbierta}
            />
          ))}
        </Grupo>
      )}

      {cancelled.length > 0 && (
        <Grupo id="reservas-historial" titulo="Historial" solo={solo}>
          {cancelled.map((r) => (
            <TarjetaReserva
              key={r.id_reserva}
              reserva={r}
              tipo="CANCELADA"
              nota={hasDefinitive
                ? "Esta reserva ya no está activa."
                : "Esta reserva ya no está activa. Tu solicitud sigue abierta para otras empresas."}
              onOpen={setAbierta}
            />
          ))}
        </Grupo>
      )}

      <ReservaDetalle
        idReserva={abierta}
        open={Boolean(abierta)}
        onClose={() => setAbierta(null)}
        onChanged={onChanged}
      />
    </div>
  );
}
