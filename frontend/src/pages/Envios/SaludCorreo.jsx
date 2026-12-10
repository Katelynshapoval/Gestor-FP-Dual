import { Link } from "react-router-dom";
import { PiCheckCircleBold, PiWarningCircleBold, PiWarningOctagonBold } from "react-icons/pi";

// How email delivery is doing (GET /envios-correo/salud): a quiet line while
// it works, amber when something failed or waits for a retry, a red alert when
// the mail server fails its check or the last three attempts failed. At the top
// of Configuración › Envíos it always shows; on the Panel (`soloProblemas`)
// only amber or red: a line there when all is well reads as a warning.

export function haceCuanto(valor, ahora = Date.now()) {
  if (!valor) return null;
  const t = new Date(valor).getTime();
  if (Number.isNaN(t)) return null;
  const min = Math.max(0, Math.round((ahora - t) / 60000));
  if (min < 1) return "hace un momento";
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  if (h < 48) return `hace ${h} h`;
  return `hace ${Math.round(h / 24)} días`;
}

export function resumenSalud(s) {
  const partes = [];
  const ultimo = haceCuanto(s.ultimo_envio);
  partes.push(ultimo ? `Último correo enviado ${ultimo}` : "Todavía no se ha enviado ningún correo");
  partes.push(`${s.fallidos_24h} ${s.fallidos_24h === 1 ? "fallo" : "fallos"} en 24 h`);
  if (s.reintentando) partes.push(`${s.reintentando} ${s.reintentando === 1 ? "correo pendiente de reintento" : "correos pendientes de reintento"}`);
  return partes.join(" · ");
}

export default function SaludCorreo({ salud, enlace = false, soloProblemas = false, className = "" }) {
  if (!salud) return null;
  const aviso = salud.fallidos_24h > 0 || salud.reintentando > 0;
  if (soloProblemas && !salud.alerta && !aviso) return null;
  const simulado = salud.modo === "log";
  const ir = enlace ? (
    <Link to="/configuracion/envios" className="btn btn-secondary btn-sm shrink-0">
      Ver envíos
    </Link>
  ) : null;

  if (salud.alerta) {
    return (
      <div role="alert" className={`flex flex-col gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between ${className}`}>
        <span className="flex items-start gap-2">
          <PiWarningOctagonBold aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            <strong className="font-semibold">El envío de correos tiene un problema.</strong> {salud.alerta}
          </span>
        </span>
        {ir}
      </div>
    );
  }
  const Icono = aviso ? PiWarningCircleBold : PiCheckCircleBold;
  return (
    <div
      role="status"
      className={`flex flex-col gap-2 rounded-lg border px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between ${
        aviso ? "border-amber-200 bg-amber-50 text-amber-900" : "border-surface-200 bg-white text-charcoal-800 shadow-card"
      } ${className}`}
    >
      <span className="flex items-start gap-2">
        <Icono aria-hidden="true" className={`mt-0.5 h-4 w-4 shrink-0 ${aviso ? "" : "text-green-700"}`} />
        <span>
          <strong className="font-semibold">Correo:</strong> {resumenSalud(salud)}
          {simulado && " · modo de registro: los correos no salen del servidor"}
        </span>
      </span>
      {ir}
    </div>
  );
}
