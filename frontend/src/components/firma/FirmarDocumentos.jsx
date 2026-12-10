import { Suspense, createContext, lazy, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { PiPenNibBold } from "react-icons/pi";
import { getJSON } from "../../utils/api.js";
import { useUser } from "../../context/UserContext.jsx";

// The dialog (signature pad, QR code, PDF viewer) loads when first opened.
const FirmarDocumentosDialog = lazy(() => import("./FirmarDocumentosDialog.jsx"));

// "Firmar documentos" (docs/tecnica/logica-de-negocio/documentos-y-firmas.md § 4.3): every document the person
// can sign, one page at a time with arrows, their signature shown where it
// will go, and ONE button to sign them all. The single "Firmar" buttons of the
// app open this same dialog with one document.
//
//   const { abrirFirma } = useFirmarDocumentos();
//   abrirFirma({ ids: [12], onDone: refresh });   // ids optional: all pending
const Contexto = createContext({ abrirFirma: () => {}, version: 0 });
export const useFirmarDocumentos = () => useContext(Contexto);

// How many documents wait for the caller's signature. It refreshes after every
// signing anywhere in the app.
export function usePendientesFirma(activo = true) {
  const { version } = useFirmarDocumentos();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!activo) return undefined;
    let vivo = true;
    getJSON("/documentos/pendientes-firma")
      .then((data) => vivo && setN(Array.isArray(data?.items) ? data.items.length : 0))
      .catch(() => vivo && setN(0));
    return () => {
      vivo = false;
    };
  }, [activo, version]);
  return n;
}

export function FirmarDocumentosProvider({ children }) {
  const [peticion, setPeticion] = useState(null);
  const [version, setVersion] = useState(0);
  const abrirFirma = useCallback((opciones = {}) => setPeticion({ ...opciones, clave: Date.now() }), []);
  const valor = useMemo(() => ({ abrirFirma, version }), [abrirFirma, version]);
  return (
    <Contexto.Provider value={valor}>
      {children}
      {peticion && (
        <Suspense fallback={null}>
        <FirmarDocumentosDialog
          key={peticion.clave}
          ids={peticion.ids}
          onClose={() => setPeticion(null)}
          onFirmado={() => {
            setVersion((v) => v + 1);
            peticion.onDone?.();
          }}
        />
        </Suspense>
      )}
    </Contexto.Provider>
  );
}

// The button that opens it; hidden while there are fewer than `minimo`
// documents to sign (the portals show it from 2: one document is signed from
// «Tus próximos pasos»).
export function FirmarTodoBoton({ onDone, className = "btn btn-primary", children, minimo = 1 }) {
  const { user } = useUser();
  const { abrirFirma } = useFirmarDocumentos();
  const n = usePendientesFirma(Boolean(user));
  if (!n || n < minimo) return null;
  return (
    <button type="button" className={className} onClick={() => abrirFirma({ onDone })}>
      <PiPenNibBold aria-hidden="true" className="h-4 w-4" />
      {children || (n === 1 ? "Firmar 1 documento" : `Firmar ${n} documentos`)}
    </button>
  );
}
