import { useCallback, useEffect, useRef, useState } from "react";
import { PiWifiSlashBold } from "react-icons/pi";
import { pedir, SERVIDOR_CAIDO_EVENT } from "../../utils/api.js";

// A thin bar under the top bar when the browser is offline or the server
// stops answering. It checks again on its own (every 10 s, and as soon as the
// browser is back online) and never touches the page underneath, so a form
// half filled in stays as it is.
const CADA_MS = 10_000;

async function servidorResponde() {
  try {
    const r = await pedir("/convocatorias/estado", { headers: { "X-Requested-With": "fpdual" }, cache: "no-store" });
    return r.status < 500;
  } catch {
    return false;
  }
}

export default function AvisoConexion() {
  const [estado, setEstado] = useState(() => (typeof navigator !== "undefined" && navigator.onLine === false ? "offline" : "ok"));
  const [vuelta, setVuelta] = useState(false);
  const temporizador = useRef(null);

  const comprobar = useCallback(async () => {
    if (navigator.onLine === false) return setEstado("offline");
    if (await servidorResponde()) {
      setEstado((antes) => {
        if (antes !== "ok") setVuelta(true);
        return "ok";
      });
    } else setEstado("servidor");
  }, []);

  useEffect(() => {
    const offline = () => setEstado("offline");
    const online = () => comprobar();
    const caido = () => setEstado((e) => (e === "ok" ? "servidor" : e));
    window.addEventListener("offline", offline);
    window.addEventListener("online", online);
    window.addEventListener(SERVIDOR_CAIDO_EVENT, caido);
    return () => {
      window.removeEventListener("offline", offline);
      window.removeEventListener("online", online);
      window.removeEventListener(SERVIDOR_CAIDO_EVENT, caido);
    };
  }, [comprobar]);

  useEffect(() => {
    clearInterval(temporizador.current);
    if (estado !== "ok") temporizador.current = setInterval(comprobar, CADA_MS);
    return () => clearInterval(temporizador.current);
  }, [estado, comprobar]);

  useEffect(() => {
    if (!vuelta) return undefined;
    const t = setTimeout(() => setVuelta(false), 4000);
    return () => clearTimeout(t);
  }, [vuelta]);

  if (estado === "ok" && !vuelta) return null;
  if (estado === "ok") {
    return (
      <p role="status" className="aviso-conexion aviso-conexion-ok">
        Conexión recuperada. Ya puedes seguir.
      </p>
    );
  }
  return (
    <div role="status" className="aviso-conexion">
      <PiWifiSlashBold aria-hidden="true" className="h-4 w-4 shrink-0" />
      <p className="m-0 min-w-0 flex-1">
        <strong className="font-semibold">{estado === "offline" ? "Sin conexión a internet." : "El servidor no responde."}</strong>{" "}
        Lo que estás haciendo no se pierde; lo intentamos de nuevo solos.
      </p>
      <button type="button" className="shrink-0 font-semibold underline underline-offset-2" onClick={comprobar}>
        Reintentar ahora
      </button>
    </div>
  );
}
