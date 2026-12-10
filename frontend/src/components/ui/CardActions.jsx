import { PiCaretDownBold, PiPencilSimpleBold } from "react-icons/pi";

// The two buttons at the top right of a list card (Alumnos, Empresas):
// edit and show/hide details, identical in size and style so they read as a
// pair. Clicks do not reach the card header (which toggles the card too).
const BTN =
  "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-surface-200 bg-white text-muted outline-none transition-[border-color,color,background-color,transform] duration-150 ease-out active:scale-[0.94] motion-reduce:active:scale-100 sm:h-8 sm:w-8 hover:border-charcoal-300 hover:bg-surface-100 hover:text-charcoal-950 focus-visible:ring-2 focus-visible:ring-charcoal-900/25";

export default function CardActions({ nombre, expanded, onToggle, onEdit = null }) {
  const stop = (fn) => (e) => {
    e.stopPropagation();
    fn();
  };
  return (
    <div className="flex shrink-0 items-center gap-1.5">
      {onEdit && (
        <button type="button" title="Editar datos" aria-label={`Editar los datos de ${nombre}`} className={BTN} onClick={stop(onEdit)}>
          <PiPencilSimpleBold aria-hidden="true" className="h-4 w-4" />
        </button>
      )}
      <button
        type="button"
        aria-expanded={expanded}
        aria-label={`${expanded ? "Ocultar" : "Mostrar"} el detalle de ${nombre}`}
        title={expanded ? "Ocultar detalle" : "Mostrar detalle"}
        className={BTN}
        onClick={stop(onToggle)}
      >
        <PiCaretDownBold
          aria-hidden="true"
          className={`h-4 w-4 transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}
        />
      </button>
    </div>
  );
}

// Card header grid: name on the left, the actions always top right; the
// badges go beside the name from sm up, as wide as they need while the name
// keeps at least 15rem (long badges wrap instead of squeezing the name), and
// on their own row below it on phones. Give the name, badges and actions these classes.
export const cardHeaderGrid =
  "grid cursor-pointer select-none grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2 px-4 py-3 transition-colors duration-150 sm:grid-cols-[minmax(15rem,1fr)_minmax(0,max-content)_auto] sm:items-center sm:gap-x-4";
export const cardHeaderName = "min-w-0";
export const cardHeaderBadges =
  "col-span-2 row-start-2 flex min-w-0 flex-wrap items-center gap-1.5 sm:col-span-1 sm:col-start-2 sm:row-start-1 sm:justify-end";
export const cardHeaderActions = "col-start-2 row-start-1 sm:col-start-3";
