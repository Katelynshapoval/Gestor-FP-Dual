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
// Calm by design: the guide never disappears between steps. Its box stays;
// the old text fades out at once (so it never describes the wrong element)
// and the new one fades in when the window and the box have glided to the
// next element (300 ms; nothing moves under reduced motion). When a step opens
// another page, the window closes in place while that page loads and opens
// over the new element: the page under it never flashes undimmed.
//
// The tour is closed on purpose: while it runs the page cannot be clicked,
// and leaving it (✕, Esc, «Salir del recorrido», «Terminar recorrido») goes
// straight back to the real app; nothing of the samples stays on screen.
//
// Each step is one entry of the browser's history (its number in the
// entry's state), so the browser's back and forward arrows move between
// steps like «Atrás» and «Siguiente»; back from the first step leaves.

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

// How much of an element fits in `max` px without cutting through a card or
// a row: down to the last part (at any depth) that ends before the limit.
function alturaQueCabe(el, max, prof = 0) {
  const r = el.getBoundingClientRect();
  if (r.height <= max) return r.height;
  if (prof > 8) return 0;
  let fondo = 0;
  let cruza = null;
  for (const h of el.children) {
    const q = h.getBoundingClientRect();
    if (!q.height) continue;
    if (q.bottom - r.top <= max) fondo = Math.max(fondo, q.bottom - r.top);
    else {
      cruza = { el: h, top: q.top - r.top };
      break;
    }
  }
  // Inside the part that crosses the limit, maybe some of it fits too; a
  // card or a row (narrower than the whole, or short) is never split.
  const grande = cruza && (() => {
    const q = cruza.el.getBoundingClientRect();
    return q.width >= r.width * 0.75 && q.height > 260;
  })();
  const dentro = grande && cruza.top < max ? cruza.top + alturaQueCabe(cruza.el, max - cruza.top, prof + 1) : 0;
  const mejor = Math.max(fondo, dentro);
  // Inside, "nothing fits" is 0; for the element itself, with nothing whole
  // to show, the window simply ends at the limit.
  if (prof > 0) return mejor;
  return mejor > 40 ? mejor : max;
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
  const { pathname, search, state, key } = useLocation();
  const pasoHistoria = typeof state?.recorridoPaso === "number" ? state.recorridoPaso : null;
  const { user } = useUser();
  const [objetivo, setObjetivo] = useState(null);
  // When the element does not fit, the window frames only its top part.
  const [recorte, setRecorte] = useState(null);
  const [buscando, setBuscando] = useState(true);
  const [rect, setRect] = useState(null);
  const [colocacion, setColocacion] = useState(null);
  const [deslizando, setDeslizando] = useState(false);
  const [movil, setMovil] = useState(esMovil);
  const [indice, setIndice] = useState(false);
  // Bumped when the window settles at a new size: the element is framed
  // again, since how much of it fits has changed.
  const [tamano, setTamano] = useState(0);
  // A tall, wide element: the text goes above it, as wide as it and short,
  // so most of the element stays in view.
  const [amplio, setAmplio] = useState(false);
  const dialogo = useRef(null);
  const siguienteRef = useRef(null);
  const ultimoRect = useRef(null);
  const hueco = useRef(null);
  const tituloId = useId();
  const textoId = useId();
  const quieto = reducirMovimiento();

  const enRuta = !paso.ruta || pathname === paso.ruta;

  // The page does not scroll by hand while the guide is open: the guide
  // brings each element into view itself (that still works). The scrollbar's
  // space is kept, so nothing shifts sideways.
  useEffect(() => {
    const html = document.documentElement;
    const antes = [html.style.overflow, html.style.scrollbarGutter];
    html.style.scrollbarGutter = "stable";
    html.style.overflow = "hidden";
    // Room under the page, only on the steps whose element would not fit
    // otherwise (step 3 sizes it); 0 the rest of the time, so the page never
    // shows an empty strip below its footer.
    const div = document.createElement("div");
    div.setAttribute("aria-hidden", "true");
    div.style.height = "0px";
    document.body.appendChild(div);
    hueco.current = div;
    return () => {
      [html.style.overflow, html.style.scrollbarGutter] = antes;
      div.remove();
      hueco.current = null;
    };
  }, []);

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

  // 1. The browser's arrows: the entry says which step it was; one without
  //    a step is from before the tour, so the tour ends there.
  const saliendo = useRef(false);
  useEffect(() => {
    const onPop = () => {
      if (typeof window.history.state?.usr?.recorridoPaso === "number") return;
      saliendo.current = true;
      terminarRecorrido();
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  useEffect(() => {
    if (pasoHistoria !== null && pasoHistoria !== i && pasoHistoria >= 0 && pasoHistoria < n) irAPaso(pasoHistoria);
    // Only when the entry changes, not when the step does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pasoHistoria, key]);

  // 2. The step's page, in an entry that knows its step.
  const enEntrada = pasoHistoria === i;
  useEffect(() => {
    if (saliendo.current) return;
    if (enEntrada) {
      if (!enRuta && pasoHistoria === i) navigate(paso.ruta, { replace: true, state });
      return;
    }
    if (pasoHistoria !== null && pasoHistoria !== i) return; // step 1 above catches up first
    // A redirect or a reload without the step: mark this entry.
    navigate(enRuta ? pathname + search : paso.ruta, { replace: true, state: { recorridoPaso: i, debajo: state?.debajo } });
  }, [enEntrada, enRuta, pasoHistoria, i, paso.ruta, pathname, search, state, navigate]);

  // 3. Its tab, then the element, once the page has drawn it (up to 4 s).
  //    The previous element stays framed until then (it closes by itself if
  //    its page goes away).
  useEffect(() => {
    if (!enRuta) return undefined;
    let cancelado = false;
    let pulsada = !paso.pestana;
    let ultimaMedida = null;
    let quietas = 0;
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
      const agotado = Date.now() - inicio > 4000;
      // The element must stand still for a moment (its page or tab may
      // still be drawing), so every step lands in the same place.
      if (el && !agotado) {
        const r = el.getBoundingClientRect();
        const medida = `${r.top}|${r.height}|${document.documentElement.scrollHeight}`;
        // Three equal reads in a row (about 150 ms).
        if (medida !== ultimaMedida || quietas < 2) {
          quietas = medida === ultimaMedida ? quietas + 1 : 0;
          ultimaMedida = medida;
          setTimeout(buscar, 60);
          return;
        }
      }
      if (el || (pulsada && !paso.destino) || agotado) {
        if (!el) {
          setAmplio(false);
          setRecorte(null);
          setObjetivo(null);
          setBuscando(false);
          return;
        }
        // Clear of the edge case, so a pixel more or less never changes it.
        const r0 = el.getBoundingClientRect();
        setAmplio(!esMovil() && r0.width >= 560 && r0.height > 280);
        // Two frames: the text of this step, at its width, is drawn and can
        // be measured.
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            if (cancelado) return;
            const behavior = quieto ? "auto" : "smooth";
            const r = el.getBoundingClientRect();
            const arriba = techo();
            let destinoY;
            let alto;
            if (esMovil()) {
              // The text sits at the bottom: the element goes just under the band.
              const sitio = window.innerHeight - arriba - (dialogo.current?.offsetHeight || 260) - HUECO * 2 - 8;
              alto = alturaQueCabe(el, sitio);
              destinoY = r.top - arriba - HUECO - 4;
            } else {
              // The element and the text above it, as one block, centred under
              // the band; a block too tall starts at the band. The same place
              // whichever way the step is reached.
              const texto = (dialogo.current?.offsetHeight || 220) + HUECO + SEPARACION;
              const sitio = window.innerHeight - arriba - MARGEN;
              alto = alturaQueCabe(el, sitio - texto - HUECO);
              const bloque = texto + alto;
              destinoY = r.top - (arriba + Math.max(0, (sitio - bloque) / 2) + texto);
            }
            // Where the page can really go: the element may end up lower than
            // planned (near the end or the top of its page). Near the end it
            // sits as low as the page allows if it and its text still fit;
            // only otherwise is room added under the page, just enough.
            const texto = (dialogo.current?.offsetHeight || (esMovil() ? 260 : 220)) + HUECO + SEPARACION;
            const cabe = (top) => (esMovil()
              ? top + alto <= window.innerHeight - (dialogo.current?.offsetHeight || 260) - HUECO - 8
              : top - texto >= arriba - 1 && top + alto <= window.innerHeight - MARGEN);
            const div = hueco.current;
            const base = document.documentElement.scrollHeight - (div?.offsetHeight || 0);
            const maxBase = Math.max(0, base - window.innerHeight);
            const yIdeal = Math.max(0, window.scrollY + destinoY);
            const extra = yIdeal > maxBase && !cabe(r.top - (maxBase - window.scrollY)) ? Math.ceil(yIdeal - maxBase) : 0;
            if (div) {
              // Never shorter than where the page is now while it glides
              // there, so it does not jump; trimmed once it has arrived.
              const ahora = Math.max(0, Math.ceil(window.scrollY + window.innerHeight - base));
              div.style.height = `${Math.max(extra, ahora)}px`;
              if (ahora > extra) setTimeout(() => { if (hueco.current === div) div.style.height = `${extra}px`; }, quieto ? 0 : 1500);
            }
            const yFinal = limitar(yIdeal, 0, maxBase + extra);
            const topFinal = r.top - (yFinal - window.scrollY);
            if (esMovil()) {
              const pie = window.innerHeight - (dialogo.current?.offsetHeight || 260) - HUECO - 8;
              alto = Math.min(alto, alturaQueCabe(el, pie - topFinal));
            } else {
              // No room for the text above: it goes below, under the part shown.
              if (topFinal - texto < arriba - 1) alto = Math.min(alto, alturaQueCabe(el, window.innerHeight - MARGEN - texto - topFinal));
            }
            window.scrollTo({ top: yFinal, behavior });
            setRecorte(alto < r.height - 1 ? alto : null);
            setObjetivo(el);
            setBuscando(false);
          }),
        );
        return;
      }
      setTimeout(buscar, 60);
    };
    const t = setTimeout(buscar, paso.pestana ? 40 : 0);
    return () => {
      cancelado = true;
      clearTimeout(t);
    };
  }, [enRuta, i, paso.pestana, paso.destino, quieto, tamano]);

  // 4. Follow the element while the page scrolls, resizes or settles.
  useEffect(() => {
    let frame;
    let previo; // undefined: the first measure always counts, even "no element"
    const medir = () => {
      const r = objetivo?.isConnected ? objetivo.getBoundingClientRect() : null;
      const alto = r ? Math.min(r.height, recorte ?? Infinity) : 0;
      const clave = r ? `${r.top}|${r.left}|${r.width}|${alto}` : "";
      if (clave !== previo) {
        previo = clave;
        const nuevo = r ? { top: r.top, left: r.left, width: r.width, height: alto } : null;
        if (nuevo) ultimoRect.current = nuevo;
        setRect(nuevo);
      }
      frame = requestAnimationFrame(medir);
    };
    medir();
    return () => cancelAnimationFrame(frame);
  }, [objetivo, recorte]);

  useEffect(() => {
    let t;
    const onResize = () => {
      setMovil(esMovil());
      clearTimeout(t);
      t = setTimeout(() => setTamano((v) => v + 1), 250);
    };
    window.addEventListener("resize", onResize);
    return () => {
      clearTimeout(t);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  // 5. Place the text; while the next element is being looked for it stays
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
      if (k < 0 || k >= n || k === i) return;
      // «Atrás» to the entry below is the browser's back: both arrows then
      // follow the same line of steps.
      if (k === i - 1 && state?.debajo === k && pasoHistoria === i) {
        navigate(-1);
        return;
      }
      irAPaso(k);
      navigate(pasos[k].ruta || pathname, { state: { recorridoPaso: k, debajo: i } });
    },
    [i, n, pasos, pathname, state, pasoHistoria, navigate],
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
            : `flex ${amplio ? "w-[min(40rem,calc(100vw-2rem))]" : "w-[min(24rem,calc(100vw-2rem))]"} flex-col rounded-lg border border-surface-200`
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
          <div
            className="px-5 pt-1"
            style={{
              // Hidden, not removed: the box keeps the new text's size, so
              // it is placed for it while the next element is looked for.
              opacity: buscando ? 0 : 1,
              transition: quieto ? "none" : `opacity ${buscando ? 120 : 220}ms var(--ease-out, ease-out)`,
            }}
          >
            <h2 id={tituloId} className="m-0 text-base font-semibold leading-snug">
              {paso.titulo}
            </h2>
            <p id={textoId} className="m-0 mt-1.5 text-sm leading-6 text-charcoal-800">
              {paso.texto}
            </p>
          </div>
        )}

        <div className={amplio ? "flex items-center gap-3 px-4 pb-4 pt-3" : ""}>
        {/* Progress: one dot per step; each one jumps to its step. */}
        <ol className={`m-0 flex list-none flex-wrap items-center gap-0 py-0 ${amplio ? "px-0" : "mt-3 px-4"}`} aria-label="Pasos del recorrido">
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

        <div className={`flex items-center justify-between gap-2 ${amplio ? "ml-auto" : "px-5 pb-4 pt-2"}`}>
          <p className={`m-0 hidden items-center gap-1 text-xs text-muted ${amplio ? "" : "sm:flex"}`} aria-hidden="true">
            <kbd className="inline-flex h-5 w-5 items-center justify-center rounded border border-surface-200 bg-surface-50 font-sans leading-none">
              <PiArrowLeftBold className="h-3 w-3" />
            </kbd>
            <kbd className="inline-flex h-5 w-5 items-center justify-center rounded border border-surface-200 bg-surface-50 font-sans leading-none">
              <PiArrowRightBold className="h-3 w-3" />
            </kbd>
            <span className="ml-0.5 leading-5">para moverte</span>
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
