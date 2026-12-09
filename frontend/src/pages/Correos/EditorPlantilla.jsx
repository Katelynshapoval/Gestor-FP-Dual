import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { PiPlusBold, PiTrashBold } from "react-icons/pi";
import { parsear, serializar, tokenVar } from "./plantillaArbol";

// Visual editor for an email text. Values appear as named tags (atomic: one
// Backspace removes the whole tag) and text that depends on an optional value
// as an amber tag «Si hay …»; clicking it edits that text in a small panel.
// The stored text keeps its format (plantillaArbol.js); the tags are only how
// it is drawn. Variables are inserted with the chips (at the caret) or dragged
// from them onto the text.

export const MIME_VARIABLE = "application/x-fpdual-variable";
// Just {{x}}: what a drop on the subject inserts.
export const MIME_VARIABLE_SIMPLE = "application/x-fpdual-variable-simple";

const PILDORA =
  "mx-px inline-flex cursor-default select-none items-baseline gap-1 rounded-md border px-1.5 align-baseline text-[0.8125rem] font-semibold leading-6";
const PILDORA_TONO = {
  ok: "border-sky-200 bg-sky-50 text-sky-900",
  desconocida: "border-red-300 bg-red-50 text-red-700",
};
const TEXTO =
  "min-h-7 whitespace-pre-wrap break-words font-body text-[0.9375rem] leading-7 text-charcoal-950 outline-none";

const minus = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const llevaVariable = (e) => [...e.dataTransfer.types].includes(MIME_VARIABLE);

// ── One editable run of text and tags ───────────────────────────────────────

function crearPildora(n, etiquetas) {
  const span = document.createElement("span");
  span.contentEditable = "false";
  span.dataset.token = tokenVar(n);
  const etiqueta = etiquetas.get(n.name);
  span.className = `${PILDORA} ${PILDORA_TONO[etiqueta ? "ok" : "desconocida"]}`;
  span.append(document.createTextNode(etiqueta || n.name));
  span.title = etiqueta ? `Se sustituye por: ${etiqueta}` : `«${n.name}» no existe en este correo`;
  return span;
}

// Plain words of a piece of template, for the condition tag's preview.
function resumen(nodos, etiquetas) {
  return nodos
    .map((n) => {
      if (n.t === "text") return n.s;
      if (n.t === "var") return etiquetas.get(n.name) || n.name;
      return [n.si, n.sino].filter(Boolean).map((x) => resumen(x, etiquetas)).join(" / ");
    })
    .join("")
    .replace(/\*\*/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

// A condition reads as part of the email: its own text, with a small label
// in front saying when it appears. Click to edit it.
function crearCondicion(n, etiquetas) {
  const span = document.createElement("span");
  span.contentEditable = "false";
  span.dataset.token = serializar([n]);
  span.dataset.si = n.name;
  span.className =
    "cursor-pointer select-none rounded-md bg-amber-50 px-1 py-0.5 ring-1 ring-amber-200 [box-decoration-break:clone] hover:bg-amber-100/70 hover:ring-amber-400";
  const etiqueta = minus(etiquetas.get(n.name) || n.name);
  const marca = (texto) => {
    const s = document.createElement("span");
    s.className =
      "mr-1 rounded bg-amber-200/70 px-1 text-[0.6875rem] font-semibold uppercase tracking-wide text-amber-950 align-[0.1em]";
    s.textContent = texto;
    return s;
  };
  const texto = (nodos) => {
    const s = document.createElement("span");
    const t = resumen(nodos, etiquetas);
    s.className = t ? "text-charcoal-900" : "italic text-amber-900/70";
    s.textContent = t || "sin texto: pulsa para escribirlo";
    return s;
  };
  if (n.si) span.append(marca(`si hay ${etiqueta}`), texto(n.si));
  if (n.si && n.sino) span.append(document.createTextNode(" "));
  if (n.sino) span.append(marca(n.si ? "si no" : `si no hay ${etiqueta}`), texto(n.sino));
  span.title = "Este texto depende de los datos de cada correo. Pulsa para editarlo.";
  return span;
}

// **text** shows bold, with its asterisks faint (still there: deleting one
// removes the bold).
function textoConNegrita(el, texto, negrita) {
  let activa = negrita;
  for (const trozo of texto.split(/(\*\*)/)) {
    if (!trozo) continue;
    if (trozo === "**") {
      const m = document.createElement("span");
      m.className = "text-charcoal-300";
      m.textContent = trozo;
      el.append(m);
      activa = !activa;
    } else if (activa) {
      const b = document.createElement("strong");
      b.className = "font-semibold";
      b.textContent = trozo;
      el.append(b);
    } else el.append(document.createTextNode(trozo));
  }
  return activa;
}

function pintar(el, valor, etiquetas) {
  el.replaceChildren();
  let negrita = false;
  const r = parsear(valor);
  for (const n of r.ok ? r.nodos : [{ t: "text", s: valor }]) {
    if (n.t === "var") el.append(crearPildora(n, etiquetas));
    else if (n.t === "si") el.append(crearCondicion(n, etiquetas));
    else negrita = textoConNegrita(el, n.s, negrita);
  }
}

// The text a DOM fragment stands for: tags give back their token.
function leer(nodo) {
  let out = "";
  for (const c of nodo.childNodes) {
    if (c.nodeType === Node.TEXT_NODE) out += c.nodeValue;
    else if (c.dataset?.token) out += c.dataset.token;
    else if (c.nodeName === "BR") out += "\n";
    else out += (c.nodeName === "DIV" || c.nodeName === "P" ? "\n" : "") + leer(c);
  }
  return out.split(String.fromCharCode(0x200b)).join("");
}

function desplazamiento(el, contenedor, offset) {
  const r = document.createRange();
  r.setStart(el, 0);
  r.setEnd(contenedor, offset);
  const div = document.createElement("div");
  div.append(r.cloneContents());
  return leer(div).length;
}

function seleccionEn(el) {
  const sel = window.getSelection();
  if (!sel?.rangeCount) return null;
  const r = sel.getRangeAt(0);
  if (!el.contains(r.startContainer) || !el.contains(r.endContainer)) return null;
  return [desplazamiento(el, r.startContainer, r.startOffset), desplazamiento(el, r.endContainer, r.endOffset)];
}

function colocar(el, inicio, fin = inicio) {
  // Text inside bold wrappers counts; tags count as their token, atomically.
  const punto = (objetivo) => {
    let resto = objetivo;
    const recorrer = (padre) => {
      for (let i = 0; i < padre.childNodes.length; i += 1) {
        const c = padre.childNodes[i];
        if (c.nodeType === Node.TEXT_NODE) {
          if (resto <= c.nodeValue.length) return [c, resto];
          resto -= c.nodeValue.length;
        } else if (c.dataset?.token) {
          if (resto === 0) return [padre, i];
          if (resto <= c.dataset.token.length) return [padre, i + 1];
          resto -= c.dataset.token.length;
        } else {
          const r = recorrer(c);
          if (r) return r;
        }
      }
      return null;
    };
    return recorrer(el) || [el, el.childNodes.length];
  };
  const r = document.createRange();
  r.setStart(...punto(inicio));
  r.setEnd(...punto(fin));
  const sel = window.getSelection();
  sel.removeAllRanges();
  sel.addRange(r);
}

// Where in the run the pointer is; a drop on a tag goes right after it.
function puntoDeSoltar(el, e) {
  const pildora = e.target.closest?.("[data-token]");
  if (pildora && el.contains(pildora)) return [el, [...el.childNodes].indexOf(pildora) + 1];
  if (document.caretRangeFromPoint) {
    const r = document.caretRangeFromPoint(e.clientX, e.clientY);
    return r ? [r.startContainer, r.startOffset] : null;
  }
  const p = document.caretPositionFromPoint?.(e.clientX, e.clientY);
  return p ? [p.offsetNode, p.offset] : null;
}

// A panel under a tag. Closes on Escape or a click outside it (the variable
// chips do not count: they insert into the panel's own text).
function Panel({ etiqueta, posicion, ancho, onCerrar, cerrarConEnter = false, children }) {
  const caja = useRef(null);
  useEffect(() => {
    caja.current?.querySelector("input, [contenteditable]")?.focus();
    const fuera = (e) =>
      !caja.current?.contains(e.target) && !e.target.closest?.("[data-chip-variable]") && onCerrar();
    document.addEventListener("mousedown", fuera);
    return () => document.removeEventListener("mousedown", fuera);
  }, [onCerrar]);
  return (
    <div
      ref={caja}
      role="dialog"
      aria-label={etiqueta}
      className={`absolute z-20 mt-1 ${ancho} max-w-[calc(100vw-2rem)] rounded-lg border border-surface-200 bg-white p-3 shadow-lg`}
      style={posicion}
      onKeyDown={(e) => {
        if (e.key === "Escape" || (cerrarConEnter && e.key === "Enter")) {
          e.preventDefault();
          e.stopPropagation();
          onCerrar();
        }
      }}
    >
      {children}
      <div className="mt-2 flex justify-end">
        <button type="button" className="btn btn-secondary btn-sm" onClick={onCerrar}>
          Listo
        </button>
      </div>
    </div>
  );
}

// The two texts of a condition, each a small editor of its own (variables
// can be clicked or dragged in).
function EditorCondicion({ nodo, etiquetas, onActivar, onCambio, onQuitar }) {
  const etiqueta = minus(etiquetas.get(nodo.name) || nodo.name);
  const parte = (clave, titulo) => (
    <div className="mb-2">
      <div className="mb-1 flex items-center justify-between">
        <span className="text-xs font-semibold text-amber-900">{titulo}</span>
        {nodo.si && nodo.sino && (
          <button
            type="button"
            className="text-xs text-muted hover:text-red-700 hover:underline"
            onClick={() => onCambio({ ...nodo, [clave]: null })}
          >
            Quitar
          </button>
        )}
      </div>
      <div className="rounded-md border border-surface-200 px-2.5 py-1.5 focus-within:border-charcoal-500">
        <Linea
          valor={serializar(nodo[clave])}
          etiquetas={etiquetas}
          onActivar={onActivar}
          placeholder="Escribe el texto…"
          onChange={(texto) => {
            const r = parsear(texto);
            onCambio({ ...nodo, [clave]: r.ok ? r.nodos : [{ t: "text", s: texto }] });
          }}
        />
      </div>
    </div>
  );
  return (
    <>
      {nodo.si && parte("si", `Si hay ${etiqueta}:`)}
      {nodo.sino && parte("sino", `Si no hay ${etiqueta}:`)}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {!nodo.si || !nodo.sino ? (
          <button
            type="button"
            className="inline-flex items-center gap-1 text-xs font-medium text-amber-900 hover:underline"
            onClick={() => onCambio({ ...nodo, [nodo.si ? "sino" : "si"]: [] })}
          >
            <PiPlusBold aria-hidden="true" className="h-3 w-3" />
            {nodo.si ? `Texto para cuando no hay ${etiqueta}` : `Texto para cuando hay ${etiqueta}`}
          </button>
        ) : (
          <span />
        )}
        <button
          type="button"
          className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:underline"
          onClick={onQuitar}
        >
          <PiTrashBold aria-hidden="true" className="h-3 w-3" /> Quitar todo este texto
        </button>
      </div>
    </>
  );
}

const Linea = forwardRef(function Linea(
  { valor, onChange, etiquetas, unaLinea, onActivar, etiquetaId, describedBy, invalido, placeholder },
  ref,
) {
  const el = useRef(null);
  const marco = useRef(null);
  const ultimaSeleccion = useRef(null);
  const caretPendiente = useRef(null);
  const [soltando, setSoltando] = useState(false);
  const [edicion, setEdicion] = useState(null);

  // Repaint only when the value differs from what is on screen (another
  // change, not the user's own typing), so the caret never jumps.
  useLayoutEffect(() => {
    const div = el.current;
    if (leer(div) !== valor) pintar(div, valor, etiquetas);
    if (caretPendiente.current) {
      const [a, b] = caretPendiente.current;
      caretPendiente.current = null;
      div.focus();
      colocar(div, Math.min(a, valor.length), Math.min(b, valor.length));
    }
  }, [valor, etiquetas]);

  const emitir = (texto) => onChange(unaLinea ? texto.replace(/\r?\n/g, " ") : texto);
  const recordar = () => {
    ultimaSeleccion.current = seleccionEn(el.current) || ultimaSeleccion.current;
  };

  const api = {
    // Inserts `fragmento` over the selection (or the last one, or at the end).
    insertar(fragmento, posicion = null) {
      const [a, b] = posicion || seleccionEn(el.current) || ultimaSeleccion.current || [valor.length, valor.length];
      caretPendiente.current = [a + fragmento.length, a + fragmento.length];
      ultimaSeleccion.current = caretPendiente.current;
      emitir(valor.slice(0, a) + fragmento + valor.slice(b));
    },
    envolver(antes, despues, relleno) {
      const [a, b] = seleccionEn(el.current) || ultimaSeleccion.current || [valor.length, valor.length];
      const sel = valor.slice(a, b) || relleno;
      caretPendiente.current = [a + antes.length, a + antes.length + sel.length];
      emitir(valor.slice(0, a) + antes + sel + despues + valor.slice(b));
    },
  };
  useImperativeHandle(ref, () => api);

  // The tag being edited in a panel: where its token starts and the token
  // as it is now (it changes while the user edits).
  const abrir = (pildora) => {
    const i = [...el.current.childNodes].indexOf(pildora);
    const caja = pildora.getBoundingClientRect();
    const base = marco.current.getBoundingClientRect();
    const ancho = 448;
    setEdicion({
      inicio: desplazamiento(el.current, el.current, i),
      token: pildora.dataset.token,
      nodo: parsear(pildora.dataset.token).nodos[0],
      top: caja.bottom - base.top,
      left: Math.max(0, Math.min(caja.left - base.left, base.width - ancho)),
    });
  };
  // `nodo` null removes the tag.
  const reemplazar = (nodo) => {
    const token = nodo ? serializar([nodo]) : "";
    emitir(valor.slice(0, edicion.inicio) + token + valor.slice(edicion.inicio + edicion.token.length));
    setEdicion(nodo ? { ...edicion, nodo, token } : null);
  };
  const cerrar = () => setEdicion(null);

  return (
    <div ref={marco} className="relative">
      <div
        ref={el}
        role="textbox"
        aria-multiline={!unaLinea}
        aria-labelledby={etiquetaId}
        aria-describedby={describedBy}
        aria-invalid={invalido || undefined}
        data-placeholder={placeholder}
        contentEditable="plaintext-only"
        suppressContentEditableWarning
        spellCheck
        lang="es"
        className={`${TEXTO} -mx-1 rounded px-1 empty:before:pointer-events-none empty:before:text-charcoal-400 empty:before:content-[attr(data-placeholder)] ${
          soltando ? "bg-sky-50 ring-2 ring-sky-300" : ""
        }`}
        onFocus={() => onActivar(api)}
        onInput={() => emitir(leer(el.current))}
        onKeyUp={recordar}
        onMouseUp={recordar}
        onClick={(e) => {
          const pildora = e.target.closest?.("[data-si]");
          if (pildora && pildora.parentNode === el.current) abrir(pildora);
        }}
        onBlur={() => {
          recordar();
          ultimaSeleccion.current = ultimaSeleccion.current || [valor.length, valor.length];
          // Text typed or pasted as {{…}} becomes a tag once the user leaves.
          pintar(el.current, valor, etiquetas);
        }}
        onKeyDown={(e) => unaLinea && e.key === "Enter" && e.preventDefault()}
        onDragEnter={(e) => llevaVariable(e) && setSoltando(true)}
        onDragLeave={(e) => !el.current.contains(e.relatedTarget) && setSoltando(false)}
        onDragOver={(e) => {
          if (!llevaVariable(e)) return;
          e.preventDefault();
          e.dataTransfer.dropEffect = "copy";
        }}
        onDrop={(e) => {
          setSoltando(false);
          const fragmento = e.dataTransfer.getData(unaLinea ? MIME_VARIABLE_SIMPLE : MIME_VARIABLE);
          if (!fragmento) return;
          e.preventDefault();
          const punto = puntoDeSoltar(el.current, e);
          const a = punto && el.current.contains(punto[0]) ? desplazamiento(el.current, ...punto) : valor.length;
          onActivar(api);
          api.insertar(fragmento, [a, a]);
        }}
      />
      {edicion?.nodo.t === "si" && (
        <Panel
          etiqueta={`Texto que depende de ${minus(etiquetas.get(edicion.nodo.name) || edicion.nodo.name)}`}
          posicion={{ top: edicion.top, left: edicion.left }}
          ancho="w-[28rem]"
          onCerrar={cerrar}
        >
          <EditorCondicion
            nodo={edicion.nodo}
            etiquetas={etiquetas}
            onActivar={onActivar}
            onCambio={reemplazar}
            onQuitar={() => reemplazar(null)}
          />
        </Panel>
      )}
    </div>
  );
});

// ── The field ───────────────────────────────────────────────────────────────

// False when the text has a structure the visual editor cannot show (an
// unclosed condition): the caller falls back to the plain text field.
export function editorVisualPosible(texto) {
  return parsear(texto).ok;
}

const EditorPlantilla = forwardRef(function EditorPlantilla(
  { valor, onChange, variables, unaLinea = false, etiquetaId, describedBy, invalido = false, onFocus },
  ref,
) {
  const activo = useRef(null);
  // A stable Map per set of variables, so runs repaint only when they change.
  const clave = variables.map((v) => `${v.variable}:${v.etiqueta}`).join("|");
  const mapa = useRef({ clave: null, map: null });
  if (mapa.current.clave !== clave) {
    mapa.current = { clave, map: new Map(variables.map((v) => [v.variable, v.etiqueta])) };
  }

  const ctx = {
    etiquetas: mapa.current.map,
    etiquetaId,
    describedBy,
    invalido,
    onActivar: (api) => {
      activo.current = api;
      onFocus?.();
    },
  };

  useImperativeHandle(ref, () => ({
    insertar: (fragmento) => (activo.current ? activo.current.insertar(fragmento) : onChange(valor + fragmento)),
    envolver: (antes, despues, relleno) =>
      activo.current ? activo.current.envolver(antes, despues, relleno) : onChange(valor + antes + relleno + despues),
  }));

  const contenedor = `rounded-lg border bg-white px-3.5 py-3 transition-[border-color,box-shadow] duration-150 focus-within:ring-2 ${
    invalido
      ? "border-red-300 focus-within:border-red-500 focus-within:ring-red-500/15"
      : "border-surface-200 hover:border-surface-300 focus-within:border-charcoal-500 focus-within:ring-charcoal-400/25"
  }`;

  // A drop on the empty space around the text goes at the end.
  const soltarFuera = {
    onDragOver: (e) => llevaVariable(e) && e.preventDefault(),
    onDrop: (e) => {
      if (e.defaultPrevented) return;
      const fragmento = e.dataTransfer.getData(unaLinea ? MIME_VARIABLE_SIMPLE : MIME_VARIABLE);
      if (!fragmento) return;
      e.preventDefault();
      onFocus?.();
      onChange(valor + (unaLinea || !valor || valor.endsWith("\n") ? "" : "\n\n") + fragmento);
    },
  };

  if (unaLinea) {
    return (
      <div className={contenedor} {...soltarFuera}>
        <Linea
          valor={valor}
          onChange={onChange}
          etiquetas={ctx.etiquetas}
          onActivar={ctx.onActivar}
          etiquetaId={etiquetaId}
          describedBy={describedBy}
          invalido={invalido}
          unaLinea
          placeholder="Asunto del correo"
        />
      </div>
    );
  }
  return (
    <div className={`${contenedor} min-h-[16rem]`} {...soltarFuera}>
      <Linea
        valor={valor}
        onChange={onChange}
        etiquetas={ctx.etiquetas}
        onActivar={ctx.onActivar}
        etiquetaId={etiquetaId}
        describedBy={describedBy}
        invalido={invalido}
        placeholder="Escribe el texto del correo…"
      />
    </div>
  );
});

export default EditorPlantilla;
