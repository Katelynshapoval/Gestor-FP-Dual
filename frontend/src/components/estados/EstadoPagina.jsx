import { useState } from "react";
import { PiCheckBold, PiCopyBold } from "react-icons/pi";

// One layout for every "something is not right" page (404, no access, a
// crash): a large quiet code that settles in digit by digit over a short red
// rule (the one moment of motion, none with reduced motion), a clear title,
// one sentence, a main and a second action, and, when there is one, a
// reference to quote to the centre with a button to copy it.
// Plain <a>/<button> props so it also works outside the router (root crash).

export function referenciaError(d = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  const azar = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}-${azar}`;
}

function Referencia({ valor }) {
  const [copiada, setCopiada] = useState(false);
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(valor);
      setCopiada(true);
      setTimeout(() => setCopiada(false), 2000);
    } catch {
      /* No clipboard (old browser, no permission): the text is still selectable. */
    }
  };
  return (
    <p className="estado-pagina-ref">
      <span>
        Referencia del error: <span className="select-all font-mono text-charcoal-800">{valor}</span>
      </span>
      {typeof navigator !== "undefined" && navigator.clipboard && (
        <button type="button" className="estado-pagina-copiar" onClick={copiar} aria-live="polite">
          {copiada ? <PiCheckBold aria-hidden="true" /> : <PiCopyBold aria-hidden="true" />}
          {copiada ? "Copiada" : "Copiar"}
        </button>
      )}
    </p>
  );
}

export default function EstadoPagina({ codigo, titulo, children, acciones, referencia, role }) {
  return (
    <div className="estado-pagina" role={role}>
      {codigo && (
        <p className="estado-pagina-codigo" aria-hidden="true">
          {[...codigo].map((c, i) => (
            // eslint-disable-next-line react/no-array-index-key
            <span key={i} style={{ "--i": i }}>
              {c}
            </span>
          ))}
        </p>
      )}
      <div className="estado-pagina-cuerpo">
        <h1 className="estado-pagina-titulo">{titulo}</h1>
        <div className="estado-pagina-texto">{children}</div>
        {acciones && <div className="estado-pagina-acciones">{acciones}</div>}
        {referencia && <Referencia valor={referencia} />}
      </div>
    </div>
  );
}
