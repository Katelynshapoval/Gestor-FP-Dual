import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { PiArrowLeftBold, PiArrowRightBold, PiCaretDownBold, PiCompassBold, PiXBold } from "react-icons/pi";
import { useUser } from "../context/UserContext";
import { pageTitle } from "../navigation.js";
import { precargar } from "../paginas.js";
import { PASOS } from "./pasos.js";
import { irAPaso, RECORRIDOS, terminarRecorrido } from "./estado.js";

// What the guided tour adds on top of the real pages (audit point 6): a band
// saying the data are samples, and the step-by-step guide, which dims the page
// and leaves a window over the element it explains.
//
// Calm by design: the guide never disappears between steps. Its text changes
// at once and, once the next element is on screen, the window and the text
// glide there (300 ms; nothing moves under reduced motion). When a step opens
// another page, the window closes in place while that page loads and opens
// over the new element: the page under it never flashes undimmed.
//
// The tour is closed on purpose: while it runs the page cannot be clicked,
// and leaving it (✕, Esc, «Salir del recorrido», «Terminar recorrido») goes
// straight back to the real app; nothing of the samples stays on screen.

const FOCUSABLE = 'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';
const MARGEN = 16;
const HUECO = 6; // space between the element and the window's edge
const SEPARACION = 14; // between the window and the text
const DESLIZAR_MS = 300;
const SIN_PASOS = [];

const reducirMovimiento = () => typeof window !== "undefined" && Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
const esMovil = () => typeof window !== "undefined" && window.innerWidth < 640;
const limitar = (v, min, max) => Math.min(Math.max(v, min), Math.max(min, max));

function primerVisible(selector) {
  if (!selector) return null;
  return [...document.querySelectorAll(selector)].find((el) => el.getClientRects().length > 0) || null;
}

// The top bar and the tour's band stay on top of everything: the guide never
// goes under them.
function techo() {
  const banda = document.querySelector('[role="region"][aria-label="Recorrido guiado"]');
  return Math.max(0, banda ? banda.getBoundingClientRect().bottom : 0) + MARGEN;
}

// Where the text goes: under the element, above it, beside it, or in the
// corner when the element fills the window. `flecha` points at the element.
function colocar(r, ancho, alto) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const arriba0 = techo();
  if (!r) return { top: Math.max(arriba0, (vh - alto) / 2), left: Math.max(MARGEN, (vw - ancho) / 2), lado: "centro" };
  const centroX = r.left + r.width / 2;
  const centroY = r.top + r.height / 2;
  // A wide element: the text starts where it starts, as one reads it.
  const x = limitar(r.width > ancho ? r.left : centroX - ancho / 2, MARGEN, vw - ancho - MARGEN);
  const y = limitar(centroY - alto / 2, arriba0, vh - alto - MARGEN);
  const hueco = HUECO + SEPARACION;
  if (r.top + r.height + hueco + alto <= vh - MARGEN) return { top: r.top + r.height + hueco, left: x, lado: "abajo", flecha: centroX - x };
  if (r.top - hueco - alto >= arriba0) return { top: r.top - hueco - alto, left: x, lado: "arriba", flecha: centroX - x };
  if (r.left + r.width + hueco + ancho <= vw - MARGEN) return { top: y, left: r.left + r.width + hueco, lado: "derecha", flecha: centroY - y };
  if (r.left - hueco - ancho >= MARGEN) return { top: y, left: r.left - hueco - ancho, lado: "izquierda", flecha: centroY - y };
  return { top: Math.max(arriba0, vh - alto - MARGEN), left: vw - ancho - MARGEN, lado: "pie" };
}

export default function RecorridoCapa() {
  const { recorrido } = useUser();
  const navigate = useNavigate();
  if (!recorrido) return null;
  const salir = () => navigate(terminarRecorrido());
  return (
    <>
      <Cinta recorrido={recorrido} onSalir={salir} />
      <Foco recorrido={recorrido} onSalir={salir} />
    </>
  );
}

// One line under the top bar, above the dimmed page, so «Salir del
// recorrido» is always within reach.
function Cinta({ recorrido, onSalir }) {
  return (
    <div
      role="region"
      aria-label="Recorrido guiado"
      className="sticky top-16 z-[83] flex min-h-11 items-center justify-between gap-3 border-b border-amber-200 bg-amber-50 px-4 py-1.5 text-sm text-amber-950 md:px-6"
    >
      <p className="m-0 flex min-w-0 items-center gap-2">
        <PiCompassBold aria-hidden="true" className="h-[18px] w-[18px] shrink-0" />
        <span className="min-w-0 truncate">
          <span className="font-semibold">Recorrido · {RECORRIDOS[recorrido.id].titulo}</span>
          <span className="hidden text-amber-900 sm:inline"> — datos de ejemplo; no se guarda nada.</span>
        </span>
      </p>
      <div className="flex shrink-0 gap-2">
        <button type="button" className="btn btn-secondary btn-sm" onClick={onSalir}>
          <span className="sm:hidden">Salir</span>
          <span className="hidden sm:inline">Salir del recorrido</span>
        </button>
      </div>
    </div>
  );
}

function Foco({ recorrido, onSalir }) {
  const pasos = PASOS[recorrido.id] || SIN_PASOS;
  const n = pasos.length;
  const i = limitar(recorrido.paso || 0, 0, n - 1);
  const paso = pasos[i];
  const ultimo = i === n - 1;
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user } = useUser();
  const [objetivo, setObjetivo] = useState(null);
  const [buscando, setBuscando] = useState(true);
  const [rect, setRect] = useState(null);
  const [colocacion, setColocacion] = useState(null);
  const [deslizando, setDeslizando] = useState(false);
  const [movil, setMovil] = useState(esMovil);
  const [indice, setIndice] = useState(false);
  const dialogo = useRef(null);
  const siguienteRef = useRef(null);
  const ultimoRect = useRef(null);
  const tituloId = useId();
  const textoId = useId();
  const quieto = reducirMovimiento();

  const enRuta = !paso.ruta || pathname === paso.ruta;

  // The next pages download while this step is read, so moving on is quick.
  useEffect(() => {
    pasos.slice(i + 1, i + 3).forEach((p) => p.ruta && precargar(p.ruta));
  }, [pasos, i]);

  // A step change glides; scrolling afterwards follows at once.
  useEffect(() => {
    setDeslizando(true);
    const t = setTimeout(() => setDeslizando(false), DESLIZAR_MS + 450);
    return () => clearTimeout(t);
  }, [i, objetivo]);

  // 1. The step's page.
  useEffect(() => {
    if (!enRuta) navigate(paso.ruta);
  }, [enRuta, paso.ruta, navigate]);

  // 2. Its tab, then the element, once the page has drawn it (up to 4 s).
  //    The previous element stays framed until then (it closes by itself if
  //    its page goes away).
  useEffect(() => {
    if (!enRuta) return undefined;
    let cancelado = false;
    let pulsada = !paso.pestana;
    const inicio = Date.now();
    setBuscando(true);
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
          const behavior = quieto ? "auto" : "smooth";
          // On a phone the text sits at the bottom: the element goes near the top.
          if (esMovil()) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 140, behavior });
          else el.scrollIntoView?.({ block: "center", behavior });
        }
        setObjetivo(el);
        setBuscando(false);
        return;
      }
      setTimeout(buscar, 60);
    };
    const t = setTimeout(buscar, paso.pestana ? 40 : 0);
    return () => {
      cancelado = true;
      clearTimeout(t);
    };
  }, [enRuta, i, paso.pestana, paso.destino, quieto]);

  // 3. Follow the element while the page scrolls, resizes or settles.
  useEffect(() => {
    let frame;
    let previo = "";
    const medir = () => {
      const r = objetivo?.isConnected ? objetivo.getBoundingClientRect() : null;
      const clave = r ? `${r.top}|${r.left}|${r.width}|${r.height}` : "";
      if (clave !== previo) {
        previo = clave;
        const nuevo = r ? { top: r.top, left: r.left, width: r.width, height: r.height } : null;
        if (nuevo) ultimoRect.current = nuevo;
        setRect(nuevo);
      }
      frame = requestAnimationFrame(medir);
    };
    medir();
    return () => cancelAnimationFrame(frame);
  }, [objetivo]);

  useEffect(() => {
    const onResize = () => setMovil(esMovil());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // 4. Place the text; while the next element is being looked for it stays
  //    where it is.
  useLayoutEffect(() => {
    const el = dialogo.current;
    // Opening the list of steps does not move it either: the list scrolls.
    if (!el || movil || (buscando && colocacion) || (indice && colocacion)) return;
    setColocacion(colocar(rect, el.offsetWidth, el.offsetHeight));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rect, movil, buscando, i, indice]);

  // Focus stays on «Siguiente», so Enter keeps going; the page under it may
  // take the focus when it changes, so it is brought back.
  useEffect(() => {
    if (buscando || indice) return;
    if (!dialogo.current?.contains(document.activeElement)) siguienteRef.current?.focus({ preventScroll: true });
  }, [buscando, indice, i]);

  const ir = useCallback(
    (k) => {
      setIndice(false);
      if (k >= 0 && k < n && k !== i) irAPaso(k);
    },
    [i, n],
  );
  const siguiente = useCallback(() => (ultimo ? onSalir() : ir(i + 1)), [ultimo, onSalir, ir, i]);
  const atras = useCallback(() => ir(i - 1), [ir, i]);

  // Arrows move between steps and Esc leaves the tour, from anywhere on the
  // page; Tab stays inside the guide.
  useEffect(() => {
    const onKey = (e) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || "")) return;
      if (e.key === "Escape") {
        e.preventDefault();
        if (indice) setIndice(false);
        else onSalir();
      } else if (e.key === "ArrowRight" && !indice) {
        e.preventDefault();
        siguiente();
      } else if (e.key === "ArrowLeft" && !indice) {
        e.preventDefault();
        atras();
      } else if (e.key === "Tab" && dialogo.current) {
        const nodos = [...dialogo.current.querySelectorAll(FOCUSABLE)];
        if (!nodos.length) return;
        const primero = nodos[0];
        const fin = nodos[nodos.length - 1];
        const dentro = dialogo.current.contains(document.activeElement);
        if (!dentro) {
          e.preventDefault();
          primero.focus();
        } else if (e.shiftKey && document.activeElement === primero) {
          e.preventDefault();
          fin.focus();
        } else if (!e.shiftKey && document.activeElement === fin) {
          e.preventDefault();
          primero.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [siguiente, atras, indice, onSalir]);

  // The window: around the element, or closed to a point (all dimmed) where
  // the last one was, so it opens again from there.
  const base = rect || ultimoRect.current;
  const abierta = Boolean(rect);
  const ventana = abierta
    ? { top: rect.top - HUECO, left: rect.left - HUECO, width: rect.width + HUECO * 2, height: rect.height + HUECO * 2 }
    : base
      ? { top: base.top + base.height / 2, left: base.left + base.width / 2, width: 0, height: 0 }
      : { top: window.innerHeight / 2, left: window.innerWidth / 2, width: 0, height: 0 };
  const transicion = deslizando && !quieto;
  const deslizar = transicion ? `top ${DESLIZAR_MS}ms var(--ease-out, ease-out), left ${DESLIZAR_MS}ms var(--ease-out, ease-out)` : "none";

  const lado = colocacion?.lado;
  const conFlecha = !movil && abierta && !buscando && ["abajo", "arriba", "derecha", "izquierda"].includes(lado);
  const posFlecha = (largo) => limitar(colocacion?.flecha ?? 0, 20, largo - 20);

  return (
    <>
      {/* The page is looked at, not used, while the guide is open: a click on
          it brings the focus back to the guide. */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-[80]"
        onMouseDown={(e) => {
          e.preventDefault();
          siguienteRef.current?.focus({ preventScroll: true });
        }}
      />
      <div
        aria-hidden="true"
        data-testid="foco"
        data-abierta={abierta ? "si" : "no"}
        className="pointer-events-none fixed z-[81] rounded-lg"
        style={{
          ...ventana,
          boxShadow: "0 0 0 9999px rgb(15 17 20 / 0.5)",
          outline: `2px solid ${abierta ? "rgb(255 255 255 / 0.9)" : "rgb(255 255 255 / 0)"}`,
          outlineOffset: 0,
          transition: transicion
            ? `top ${DESLIZAR_MS}ms var(--ease-out, ease-out), left ${DESLIZAR_MS}ms var(--ease-out, ease-out), width ${DESLIZAR_MS}ms var(--ease-out, ease-out), height ${DESLIZAR_MS}ms var(--ease-out, ease-out), outline-color 200ms ease-out`
            : "outline-color 200ms ease-out",
        }}
      />
      <div
        ref={dialogo}
        role="dialog"
        aria-modal="true"
        aria-labelledby={tituloId}
        aria-describedby={textoId}
        className={`fixed z-[82] bg-white text-charcoal-950 shadow-2xl ${
          movil
            ? "inset-x-0 bottom-0 max-h-[min(70vh,calc(100vh-8.5rem))] overflow-y-auto rounded-t-xl border-t border-surface-200 pb-[max(1rem,env(safe-area-inset-bottom))]"
            : "flex w-[min(24rem,calc(100vw-2rem))] flex-col rounded-lg border border-surface-200"
        } ${!movil && !colocacion ? "opacity-0" : "opacity-100"}`}
        style={
          movil
            ? undefined
            : {
                top: colocacion?.top ?? -9999,
                left: colocacion?.left ?? -9999,
                maxHeight: colocacion ? window.innerHeight - colocacion.top - MARGEN : undefined,
                transition: deslizar,
              }
        }
      >
        {conFlecha && (
          <span
            aria-hidden="true"
            className="absolute h-3 w-3 rotate-45 border-surface-200 bg-white"
            style={{
              ...(lado === "abajo" && { top: -6.5, left: posFlecha(dialogo.current?.offsetWidth || 384) - 6, borderLeftWidth: 1, borderTopWidth: 1 }),
              ...(lado === "arriba" && { bottom: -6.5, left: posFlecha(dialogo.current?.offsetWidth || 384) - 6, borderRightWidth: 1, borderBottomWidth: 1 }),
              ...(lado === "derecha" && { left: -6.5, top: posFlecha(dialogo.current?.offsetHeight || 200) - 6, borderLeftWidth: 1, borderBottomWidth: 1 }),
              ...(lado === "izquierda" && { right: -6.5, top: posFlecha(dialogo.current?.offsetHeight || 200) - 6, borderRightWidth: 1, borderTopWidth: 1 }),
            }}
          />
        )}

        <div className="flex items-center justify-between gap-2 px-5 pt-4">
          <button
            type="button"
            className="-ml-1.5 inline-flex min-h-8 items-center gap-1.5 rounded-md px-1.5 text-xs font-semibold text-muted outline-none hover:bg-surface-100 hover:text-charcoal-900 focus-visible:ring-2 focus-visible:ring-charcoal-900/25"
            aria-expanded={indice}
            aria-controls={`${tituloId}-indice`}
            onClick={() => setIndice((v) => !v)}
          >
            Paso {i + 1} de {n}
            <span className="sr-only"> · ver todos los pasos</span>
            <PiCaretDownBold aria-hidden="true" className={`h-3 w-3 transition-transform duration-150 motion-reduce:transition-none ${indice ? "rotate-180" : ""}`} />
          </button>
          <button
            type="button"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted outline-none hover:bg-surface-100 hover:text-charcoal-900 focus-visible:ring-2 focus-visible:ring-charcoal-900/25"
            aria-label="Salir del recorrido"
            title="Salir del recorrido"
            onClick={onSalir}
          >
            <PiXBold aria-hidden="true" />
          </button>
        </div>

        {indice ? (
          <>
            <h2 id={tituloId} className="m-0 px-5 pt-1 text-base font-semibold">
              Ir a un paso
            </h2>
            <Indice id={`${tituloId}-indice`} pasos={pasos} actual={i} user={user} onIr={ir} />
          </>
        ) : (
          <div key={i} className="animate-fade-in px-5 pt-1">
            <h2 id={tituloId} className="m-0 text-base font-semibold leading-snug">
              {paso.titulo}
            </h2>
            <p id={textoId} className="m-0 mt-1.5 text-sm leading-6 text-charcoal-800">
              {paso.texto}
            </p>
          </div>
        )}

        {/* Progress: one dot per step; each one jumps to its step. */}
        <ol className="m-0 mt-3 flex list-none flex-wrap items-center gap-0 px-4 py-0" aria-label="Pasos del recorrido">
          {pasos.map((p, k) => (
            <li key={k}>
              <button
                type="button"
                className="group inline-flex h-6 w-6 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-charcoal-900/25"
                aria-label={`Paso ${k + 1}: ${p.titulo}`}
                aria-current={k === i ? "step" : undefined}
                title={p.titulo}
                onClick={() => ir(k)}
              >
                <span
                  aria-hidden="true"
                  className={`block rounded-full transition-[width,background-color] duration-200 motion-reduce:transition-none ${
                    k === i ? "h-2 w-4 bg-charcoal-900" : k < i ? "h-2 w-2 bg-charcoal-500 group-hover:bg-charcoal-700" : "h-2 w-2 bg-surface-300 group-hover:bg-charcoal-400"
                  }`}
                />
              </button>
            </li>
          ))}
        </ol>

        <div className="flex items-center justify-between gap-2 px-5 pb-4 pt-2">
          <p className="m-0 hidden items-center gap-1 text-xs text-muted sm:flex" aria-hidden="true">
            <kbd className="rounded border border-surface-200 bg-surface-50 px-1 font-sans">
              <PiArrowLeftBold className="inline h-3 w-3" />
            </kbd>
            <kbd className="rounded border border-surface-200 bg-surface-50 px-1 font-sans">
              <PiArrowRightBold className="inline h-3 w-3" />
            </kbd>
            para moverte
          </p>
          <div className="ml-auto flex gap-2">
            {i > 0 && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={atras}>
                Atrás
              </button>
            )}
            <button ref={siguienteRef} type="button" className="btn btn-primary btn-sm" onClick={siguiente}>
              {ultimo ? "Terminar recorrido" : "Siguiente"}
            </button>
          </div>
        </div>

        {/* Focus stays on «Siguiente»: each new step is read out from here. */}
        <p className="sr-only" aria-live="polite">
          {`Paso ${i + 1} de ${n}. ${paso.titulo}. ${paso.texto}`}
        </p>
      </div>
    </>
  );
}

// Every step by name, with the page it is on, to jump straight to one.
function Indice({ id, pasos, actual, user, onIr }) {
  const lista = useRef(null);
  useEffect(() => {
    lista.current?.querySelector('[aria-current="step"]')?.focus();
  }, []);
  let pagina = null;
  return (
    <ol id={id} ref={lista} className="m-0 mt-1 max-h-72 min-h-24 flex-1 list-none overflow-y-auto px-3 py-0" aria-label="Todos los pasos">
      {pasos.map((p, k) => {
        const ruta = p.ruta || pagina;
        pagina = ruta;
        return (
          <li key={k}>
            <button
              type="button"
              aria-current={k === actual ? "step" : undefined}
              onClick={() => onIr(k)}
              className={`flex w-full items-start gap-3 rounded-md px-2 py-1.5 text-left text-sm outline-none hover:bg-surface-100 focus-visible:ring-2 focus-visible:ring-charcoal-900/25 ${
                k === actual ? "bg-surface-100 font-semibold text-charcoal-950" : "text-charcoal-800"
              }`}
            >
              <span className="w-5 shrink-0 text-right tabular-nums text-muted">{k + 1}</span>
              <span className="min-w-0">
                <span className="block">{p.titulo}</span>
                {ruta && <span className="block text-xs font-normal text-muted">{pageTitle(ruta, user)}</span>}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
