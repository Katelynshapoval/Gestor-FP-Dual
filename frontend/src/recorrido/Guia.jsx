import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { PiCompassBold } from "react-icons/pi";
import { useUser } from "../context/UserContext";
import { PASOS } from "./pasos.js";
import { irAPaso, mostrarGuia, RECORRIDOS, terminarRecorrido } from "./estado.js";

// What the guided tour adds on top of the real pages (audit point 6): a band
// saying the data are samples, and the step-by-step guide, which dims the page
// and leaves a window over the element it explains.

const FOCUSABLE = 'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';
const MARGEN = 16;
const HUECO = 6;

const reducirMovimiento = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function primerVisible(selector) {
  if (!selector) return null;
  return [...document.querySelectorAll(selector)].find((el) => el.getClientRects().length > 0) || null;
}

export default function RecorridoCapa() {
  const { recorrido } = useUser();
  const navigate = useNavigate();
  if (!recorrido) return null;
  const salir = () => navigate(terminarRecorrido());
  return (
    <>
      <Cinta recorrido={recorrido} onSalir={salir} />
      {recorrido.guia && <Foco recorrido={recorrido} onSalir={salir} />}
    </>
  );
}

// Sticky on a computer; on a phone it scrolls away (the menu also has
// «Salir del recorrido») so it never covers what the guide points at.
function Cinta({ recorrido, onSalir }) {
  return (
    <div
      role="region"
      aria-label="Recorrido guiado"
      className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-950 md:sticky md:top-16 md:z-20 md:px-6"
    >
      <p className="m-0 flex min-w-0 items-center gap-2">
        <PiCompassBold aria-hidden="true" className="h-[18px] w-[18px] shrink-0" />
        <span>
          <span className="font-semibold">Recorrido · {RECORRIDOS[recorrido.id].titulo}</span>
          <span className="text-amber-900"> — datos de ejemplo; no se guarda nada.</span>
        </span>
      </p>
      <div className="flex shrink-0 gap-2">
        {!recorrido.guia && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => mostrarGuia(true)}>
            Ver la guía
          </button>
        )}
        <button type="button" className="btn btn-secondary btn-sm" onClick={onSalir}>
          Salir del recorrido
        </button>
      </div>
    </div>
  );
}

function Foco({ recorrido, onSalir }) {
  const pasos = PASOS[recorrido.id] || [];
  const n = pasos.length;
  const i = Math.min(Math.max(recorrido.paso || 0, 0), n - 1);
  const paso = pasos[i];
  const ultimo = i === n - 1;
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [objetivo, setObjetivo] = useState(null);
  const [listo, setListo] = useState(false);
  const [rect, setRect] = useState(null);
  const [pos, setPos] = useState(null);
  const [movil, setMovil] = useState(() => window.innerWidth < 640);
  const dialogo = useRef(null);
  const tituloId = useId();

  // A step without `ruta` stays on the page where the previous one was.
  const enRuta = !paso.ruta || pathname === paso.ruta;

  // 1. The step's page.
  useEffect(() => {
    if (!enRuta) navigate(paso.ruta);
  }, [enRuta, paso.ruta, navigate]);

  // 2. Its tab, then the element, once the page has loaded it (up to 4 s).
  useEffect(() => {
    if (!enRuta) return undefined;
    let cancelado = false;
    let pulsada = !paso.pestana;
    const inicio = Date.now();
    setListo(false);
    setObjetivo(null);
    const buscar = () => {
      if (cancelado) return;
      if (!pulsada) {
        const tab = [...document.querySelectorAll('[role="tab"]')].find((t) => t.textContent.trim().startsWith(paso.pestana));
        if (tab) {
          if (tab.getAttribute("aria-selected") !== "true") tab.click();
          pulsada = true;
        }
      }
      const el = pulsada ? primerVisible(paso.destino) : null;
      if (el || (pulsada && !paso.destino) || Date.now() - inicio > 4000) {
        if (el) {
          const behavior = reducirMovimiento() ? "auto" : "smooth";
          // On a phone the text sits at the bottom: the element goes near the top.
          if (window.innerWidth < 640) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 140, behavior });
          else el.scrollIntoView?.({ block: "center", behavior });
        }
        setObjetivo(el);
        setListo(true);
        return;
      }
      setTimeout(buscar, 100);
    };
    // After the tab's own transition.
    const t = setTimeout(buscar, paso.pestana ? 50 : 0);
    return () => {
      cancelado = true;
      clearTimeout(t);
    };
  }, [enRuta, i, paso.pestana, paso.destino]);

  // 3. Follow the element while the page scrolls, resizes or settles.
  useEffect(() => {
    if (!objetivo) {
      setRect(null);
      return undefined;
    }
    let frame;
    let previo = "";
    const medir = () => {
      const r = objetivo.isConnected ? objetivo.getBoundingClientRect() : null;
      const clave = r ? `${r.top}|${r.left}|${r.width}|${r.height}` : "";
      if (clave !== previo) {
        previo = clave;
        setRect(r ? { top: r.top, left: r.left, width: r.width, height: r.height } : null);
      }
      frame = requestAnimationFrame(medir);
    };
    medir();
    return () => cancelAnimationFrame(frame);
  }, [objetivo]);

  useEffect(() => {
    const onResize = () => setMovil(window.innerWidth < 640);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // 4. Where the text goes: under the element, above it, or at the foot of
  //    the window when neither fits; docked at the bottom on a phone.
  useLayoutEffect(() => {
    const el = dialogo.current;
    if (!el || movil) {
      setPos(null);
      return;
    }
    const alto = el.offsetHeight;
    const ancho = el.offsetWidth;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (!rect) {
      setPos({ top: Math.max(MARGEN, (vh - alto) / 2), left: Math.max(MARGEN, (vw - ancho) / 2) });
      return;
    }
    const left = Math.min(Math.max(rect.left, MARGEN), vw - ancho - MARGEN);
    const abajo = rect.top + rect.height + HUECO + 12;
    const arriba = rect.top - HUECO - 12 - alto;
    const top = abajo + alto <= vh - MARGEN ? abajo : arriba >= MARGEN ? arriba : vh - alto - MARGEN;
    setPos({ top, left });
  }, [rect, movil, i, listo]);

  // Focus goes to the text on each step; Tab stays inside; Esc closes the
  // guide (the sample data stay); arrows move between steps.
  useEffect(() => {
    if (listo) dialogo.current?.focus({ preventScroll: true });
  }, [listo, i]);

  const siguiente = useCallback(() => (ultimo ? onSalir() : irAPaso(i + 1)), [ultimo, onSalir, i]);
  const atras = useCallback(() => i > 0 && irAPaso(i - 1), [i]);

  const onKeyDown = (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      mostrarGuia(false);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      siguiente();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      atras();
    } else if (e.key === "Tab") {
      const nodos = [...dialogo.current.querySelectorAll(FOCUSABLE)];
      if (!nodos.length) return;
      const primero = nodos[0];
      const ultimoNodo = nodos[nodos.length - 1];
      if (e.shiftKey && (document.activeElement === primero || document.activeElement === dialogo.current)) {
        e.preventDefault();
        ultimoNodo.focus();
      } else if (!e.shiftKey && document.activeElement === ultimoNodo) {
        e.preventDefault();
        primero.focus();
      }
    }
  };

  const conFoco = Boolean(rect) && listo;
  return (
    <>
      {/* Catches clicks so the page is looked at, not used, while the guide is open. */}
      <div aria-hidden="true" className={`fixed inset-0 z-[80] ${conFoco ? "" : "bg-black/55"}`} />
      {conFoco && (
        <div
          aria-hidden="true"
          data-testid="foco"
          className="pointer-events-none fixed z-[81] rounded-lg ring-2 ring-white motion-safe:transition-[top,left,width,height] motion-safe:duration-200 motion-safe:ease-out"
          style={{
            top: rect.top - HUECO,
            left: rect.left - HUECO,
            width: rect.width + HUECO * 2,
            height: rect.height + HUECO * 2,
            boxShadow: "0 0 0 9999px rgb(15 17 20 / 0.55)",
          }}
        />
      )}
      <div
        ref={dialogo}
        role="dialog"
        aria-modal="true"
        aria-labelledby={tituloId}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className={`fixed z-[82] bg-white p-5 text-charcoal-950 shadow-2xl outline-none ${
          movil ? "inset-x-0 bottom-0 rounded-t-xl border-t border-surface-200" : "w-[min(24rem,calc(100vw-2rem))] rounded-lg border border-surface-200"
        } ${listo ? "visible" : "invisible"}`}
        style={movil ? undefined : pos || { top: -9999, left: -9999 }}
      >
        <p className="m-0 text-xs font-semibold text-muted">
          Paso {i + 1} de {n}
        </p>
        <h2 id={tituloId} className="m-0 mt-1 text-base font-semibold">
          {paso.titulo}
        </h2>
        <p className="m-0 mt-2 text-sm leading-6 text-charcoal-800">{paso.texto}</p>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          {ultimo ? (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => mostrarGuia(false)}>
              Seguir mirando
            </button>
          ) : (
            <button type="button" className="btn btn-ghost btn-sm" onClick={onSalir}>
              Salir
            </button>
          )}
          <div className="flex gap-2">
            {i > 0 && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={atras}>
                Atrás
              </button>
            )}
            <button type="button" className="btn btn-primary btn-sm" onClick={siguiente}>
              {ultimo ? "Terminar" : "Siguiente"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
