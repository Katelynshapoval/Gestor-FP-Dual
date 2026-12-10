import { useState } from "react";
import { PiCheckBold, PiCopyBold } from "react-icons/pi";
import LongText from "./LongText.jsx";

// Read-only data as a description list (D.2): rows separated by hairlines,
// the label on the left and the value on the right (stacked on phones). It
// must not look like an editable input, nor float on the page.
//
//   <DataList>
//     <ReadField label="CIF" value="B50123454" copiar />
//   </DataList>

export const DataList = ({ children, className = "" }) => (
  <dl className={`m-0 divide-y divide-surface-200 border-y border-surface-200 ${className}`}>{children}</dl>
);

function Copiar({ texto, label }) {
  const [hecho, setHecho] = useState(false);
  if (typeof navigator === "undefined" || !navigator.clipboard) return null;
  return (
    <button
      type="button"
      onClick={() =>
        navigator.clipboard.writeText(String(texto)).then(() => {
          setHecho(true);
          setTimeout(() => setHecho(false), 1500);
        })
      }
      aria-label={hecho ? `${label} copiado` : `Copiar ${label.toLowerCase()}`}
      title={hecho ? "Copiado" : "Copiar"}
      className="-my-0.5 ml-2 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md align-middle text-charcoal-500 outline-none transition-colors hover:bg-surface-100 hover:text-charcoal-950 focus-visible:ring-2 focus-visible:ring-charcoal-900/25"
    >
      {hecho ? <PiCheckBold aria-hidden="true" className="h-4 w-4 text-green-700" /> : <PiCopyBold aria-hidden="true" className="h-4 w-4" />}
    </button>
  );
}

const ReadField = ({ label, value, copiar = false, className = "" }) => {
  const vacio = !(value === 0 || value);
  return (
    <div className={`grid min-w-0 gap-0.5 py-3 sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)] sm:gap-6 ${className}`}>
      <dt className="min-w-0 break-words text-sm text-muted">{label}</dt>
      <dd className="m-0 flex min-w-0 items-start text-sm font-medium text-charcoal-950">
        {vacio ? (
          <span className="font-normal text-muted">Sin indicar</span>
        ) : (
          <>
            <span className="min-w-0 break-words pt-px">
              <LongText>{value}</LongText>
            </span>
            {copiar && typeof value !== "object" && <Copiar texto={value} label={label} />}
          </>
        )}
      </dd>
    </div>
  );
};

export default ReadField;
