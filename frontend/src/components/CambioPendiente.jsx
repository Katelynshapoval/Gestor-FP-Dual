import { useState } from "react";
import CambioDiff from "../pages/CompanyView/CambioDiff.jsx";
import MotivoDialog from "./ui/MotivoDialog.jsx";

// A change request (alumno or empresa) waiting for staff: what changes, and
// «Rechazar» / «Aprobar» as two equal buttons. The reason is asked only when
// rejecting, in the same dialog as every other rejection in the app.
//   conflicto     409 body when the data changed since the request was sent
//   explicacion   sentence shown above the list of conflicting fields
//   enEspera      label while a rejection waits behind its «Deshacer» toast
export default function CambioPendiente({
  titulo,
  diff,
  conflicto,
  explicacion,
  enEspera,
  submitting,
  onAprobar,
  onRechazar,
  rechazoTitulo = "Rechazar la petición de cambio",
  rechazoDescripcion,
}) {
  const [rechazando, setRechazando] = useState(false);

  return (
    <div className="space-y-3 rounded-lg border border-amber-200 bg-amber-50 p-4">
      <p className="m-0 text-sm font-semibold text-amber-900">{titulo}</p>
      <p className="m-0 text-xs text-amber-800">Actual → Solicitado</p>
      <CambioDiff diff={diff} />

      {conflicto && (
        <div className="space-y-2 rounded-md border border-red-200 bg-white p-3">
          <p className="m-0 text-sm font-semibold text-red-800">{conflicto.error}</p>
          <p className="m-0 text-xs text-muted">{explicacion}</p>
          <ul className="list-disc pl-4 text-xs text-charcoal-700">
            {(conflicto.conflictos || []).map((c) => (
              <li key={c.field}>
                {c.label}: original «{c.original || "—"}» → ahora «{c.actual || "—"}» (solicita «{c.solicitado || "—"}»)
              </li>
            ))}
          </ul>
          <button type="button" className="btn btn-danger btn-sm" disabled={submitting} onClick={() => onAprobar(true)}>
            Aplicar igualmente
          </button>
        </div>
      )}

      {enEspera ? (
        <p className="m-0 text-sm text-muted">{enEspera}</p>
      ) : (
        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
          <button type="button" className="btn btn-danger btn-sm" disabled={submitting} onClick={() => setRechazando(true)}>
            Rechazar
          </button>
          <button type="button" className="btn btn-primary btn-sm" disabled={submitting} onClick={() => onAprobar(false)}>
            Aprobar
          </button>
        </div>
      )}

      <MotivoDialog
        open={rechazando}
        onClose={() => setRechazando(false)}
        onConfirm={(motivo) => {
          onRechazar(motivo);
          setRechazando(false);
        }}
        title={rechazoTitulo}
        description={rechazoDescripcion}
        label="Motivo del rechazo"
        placeholder="Lo recibirá por correo"
        confirmLabel="Rechazar cambios"
        busyLabel="Rechazando…"
      />
    </div>
  );
}
