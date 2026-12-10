import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { PiCompassBold, PiXBold } from "react-icons/pi";
import { useUser } from "../context/UserContext";
import { recorridoDeRol } from "./estado.js";

const clave = (id) => `fpdual_recorrido_invitacion_${id}`;

// A one-time invitation on each role's home page. Gone for good once the
// tour is started or the card is dismissed; the tour stays in the menu.
export default function Invitacion() {
  const { usuarioReal, recorrido } = useUser();
  const { pathname } = useLocation();
  const [cerrada, setCerrada] = useState(() => {
    try {
      return !usuarioReal || Boolean(localStorage.getItem(clave(usuarioReal.id)));
    } catch {
      return true;
    }
  });
  const propio = recorridoDeRol(usuarioReal?.rol);
  if (cerrada || recorrido || !propio) return null;

  const cerrar = () => {
    try {
      localStorage.setItem(clave(usuarioReal.id), "1");
    } catch {
      /* it shows again next time */
    }
    setCerrada(true);
  };

  return (
    <section aria-label="Recorrido guiado" className="mb-6 flex flex-col gap-3 rounded-lg border border-surface-200 bg-white px-5 py-4 sm:flex-row sm:items-center">
      <PiCompassBold aria-hidden="true" className="hidden h-6 w-6 shrink-0 text-charcoal-700 sm:block" />
      <p className="m-0 min-w-0 flex-1 text-sm text-charcoal-800">
        <span className="font-semibold text-charcoal-950">¿Es tu primera vez?</span> Haz el recorrido guiado: unos minutos, con datos de
        ejemplo y sin que se guarde nada. Lo tienes siempre en el menú.
      </p>
      <div className="flex shrink-0 items-center gap-2">
        <Link to={`/recorrido/${propio}`} state={{ desde: pathname }} onClick={cerrar} className="btn btn-secondary btn-sm">
          Hacer el recorrido
        </Link>
        <button type="button" onClick={cerrar} className="btn btn-ghost btn-sm" aria-label="No mostrar más esta invitación">
          <PiXBold aria-hidden="true" /> Ahora no
        </button>
      </div>
    </section>
  );
}
