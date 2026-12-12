import { useCallback, useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { PiArrowsClockwiseBold, PiCheckBold, PiDeviceMobileBold, PiSpinnerGapBold } from "react-icons/pi";
import { InlineLoading } from "../ui/Loading.jsx";
import InlineNotice from "../ui/InlineNotice.jsx";
import {
  cerrarSesionMovil, crearSesionMovil, dataUrlToBlob, direccionLocal, leerSesionMovil,
} from "../../utils/firma.js";

const reloj = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

// "Sign with the phone": this computer shows a QR; the phone opens a page with
// only the pad and sends one drawing; it appears here to accept or repeat.
// The code lasts 10 minutes and works once. Nothing is saved until the person
// accepts the drawing on this screen (onListo).
export default function FirmaConMovil({ onListo, textoAceptar = "Usar esta firma", ocupado = false }) {
  const [fase, setFase] = useState("creando"); // creando | esperando | recibida | caducada | error | local
  const [qr, setQr] = useState("");
  const [enlace, setEnlace] = useState("");
  const [segundos, setSegundos] = useState(0);
  const [total, setTotal] = useState(600);
  const [imagen, setImagen] = useState(null);
  const [error, setError] = useState("");
  const sesionRef = useRef(null);
  const [intento, setIntento] = useState(0);

  const cerrar = useCallback(() => {
    if (sesionRef.current) cerrarSesionMovil(sesionRef.current);
    sesionRef.current = null;
  }, []);

  useEffect(() => {
    if (direccionLocal()) {
      setFase("local");
      return undefined;
    }
    let vivo = true;
    let timer = null;
    setFase("creando");
    setImagen(null);
    setError("");

    const consultar = async () => {
      if (!vivo || !sesionRef.current) return;
      try {
        const data = await leerSesionMovil(sesionRef.current);
        if (!vivo) return;
        if (data.estado === "RECIBIDA") {
          setImagen(data.imagen);
          setFase("recibida");
          return;
        }
        if (data.estado !== "ABIERTA") {
          setFase("caducada");
          return;
        }
        setSegundos(data.segundos ?? 0);
      } catch (err) {
        if (!vivo) return;
        if (err.status === 404) {
          setFase("caducada");
          return;
        }
        // A network blip: keep asking.
      }
      timer = setTimeout(consultar, 2000);
    };

    (async () => {
      try {
        const sesion = await crearSesionMovil();
        if (!vivo) {
          cerrarSesionMovil(sesion);
          return;
        }
        sesionRef.current = sesion;
        // The secret travels in the fragment: browsers never send it to a server log.
        const url = `${window.location.origin}/firma-movil#${sesion.token}`;
        setEnlace(url);
        setQr(await QRCode.toDataURL(url, { margin: 1, width: 440, errorCorrectionLevel: "M", color: { dark: "#111110", light: "#ffffff" } }));
        setSegundos(sesion.minutos * 60);
        setTotal(sesion.minutos * 60);
        setFase("esperando");
        timer = setTimeout(consultar, 2000);
      } catch (err) {
        if (!vivo) return;
        setError(err.message || "No se pudo generar el código.");
        setFase("error");
      }
    })();

    return () => {
      vivo = false;
      clearTimeout(timer);
      cerrar();
    };
  }, [intento, cerrar]);

  // The countdown moves every second between two answers of the server.
  useEffect(() => {
    if (fase !== "esperando") return undefined;
    const id = setInterval(() => setSegundos((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [fase]);

  const repetir = () => setIntento((n) => n + 1);

  if (fase === "local") {
    return (
      <InlineNotice tone="warning">
        Has abierto la aplicación en <strong>localhost</strong>, una dirección que solo existe en este ordenador: el
        móvil no puede abrirla. Entra con la dirección de red del ordenador (por ejemplo http://192.168.1.20:3000) o
        dibuja la firma aquí.
      </InlineNotice>
    );
  }

  if (fase === "recibida") {
    return (
      <div className="animate-fade-in">
        <div className="flex items-center gap-2 text-sm font-semibold text-green-800">
          <PiCheckBold aria-hidden="true" className="h-4 w-4" /> Firma recibida del móvil
        </div>
        <div className="firma-papel mt-3 flex h-44 items-center justify-center rounded-xl border border-surface-200 p-4">
          <img src={imagen} alt="Firma recibida" className="max-h-full max-w-full object-contain" />
        </div>
        <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" className="btn btn-secondary" onClick={repetir} disabled={ocupado}>
            <PiArrowsClockwiseBold aria-hidden="true" className="h-4 w-4" /> Repetir
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={ocupado}
            onClick={() => onListo({ blob: dataUrlToBlob(imagen), origen: "MOVIL", url: imagen })}
          >
            {ocupado ? "Guardando…" : textoAceptar}
          </button>
        </div>
      </div>
    );
  }

  if (fase === "caducada" || fase === "error") {
    return (
      <div className="flex flex-col items-center gap-3 py-6 text-center">
        <p className="m-0 font-semibold text-charcoal-950">
          {fase === "error" ? "No se pudo generar el código." : "El código ha caducado."}
        </p>
        <p className="m-0 max-w-sm text-sm text-muted">
          {fase === "error" ? error : "Por seguridad cada código dura 10 minutos y sirve una sola vez."}
        </p>
        <button type="button" className="btn btn-secondary btn-sm" onClick={repetir}>
          <PiArrowsClockwiseBold aria-hidden="true" className="h-3.5 w-3.5" /> Generar otro código
        </button>
      </div>
    );
  }

  const poco = segundos <= 60;
  return (
    <div className="grid items-center gap-6 sm:grid-cols-[auto_minmax(0,1fr)]">
      <div className="mx-auto w-52 overflow-hidden rounded-xl border border-surface-200 bg-white shadow-card">
        <div className="flex h-52 w-52 items-center justify-center p-2">
          {fase === "creando" || !qr ? (
            <InlineLoading>Generando código…</InlineLoading>
          ) : (
            <img src={qr} alt="Código QR para firmar con el móvil" width={240} height={240} className="h-full w-full" />
          )}
        </div>
        {/* Time left: a bar that drains, and the minutes. */}
        <div className="border-t border-surface-200 px-3 pb-2.5 pt-2">
          <div className="h-1 overflow-hidden rounded-full bg-surface-200" aria-hidden="true">
            <div
              className={`h-full rounded-full transition-[width] duration-1000 ease-linear motion-reduce:transition-none ${poco ? "bg-amber-500" : "bg-charcoal-900"}`}
              style={{ width: `${fase === "esperando" ? Math.min(100, (segundos / total) * 100) : 100}%` }}
            />
          </div>
          <p className={`m-0 mt-1.5 text-center text-xs tabular-nums ${fase === "esperando" && poco ? "font-semibold text-amber-800" : "text-muted"}`}>
            {fase === "esperando" ? `El código caduca en ${reloj(segundos)}` : "Un solo uso · 10 minutos"}
          </p>
        </div>
      </div>
      <div className="min-w-0">
        <ol className="m-0 list-none space-y-3 p-0 text-sm text-charcoal-800">
          {["Abre la cámara del móvil y apunta al código.", "Dibuja tu firma con el dedo y pulsa Enviar.", "La firma aparece aquí para que la aceptes."].map((paso, i) => (
            <li key={paso} className="flex gap-3">
              <span aria-hidden="true" className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-charcoal-950 text-xs font-semibold text-white">
                {i + 1}
              </span>
              <span className="pt-0.5 leading-5">{paso}</span>
            </li>
          ))}
        </ol>
        {fase === "esperando" && (
          <p className="m-0 mt-5 flex items-center gap-2 border-t border-surface-200 pt-4 text-sm text-charcoal-700" role="status">
            <PiSpinnerGapBold aria-hidden="true" className="h-4 w-4 shrink-0 animate-spin text-charcoal-400 motion-reduce:animate-none" />
            Esperando al móvil…
          </p>
        )}
        {enlace && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(window.location.hostname) && (
          <p className="m-0 mt-3 flex items-center gap-1.5 text-xs text-muted">
            <PiDeviceMobileBold aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
            El móvil tiene que estar en la misma red que esta dirección.
          </p>
        )}
      </div>
    </div>
  );
}
