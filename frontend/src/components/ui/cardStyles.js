// A card of a staff list (Alumnos, Empresas). Each item is its own card,
// with a small gap between them: the team prefers that to one panel.
export const cardClass =
  "mb-2 overflow-hidden rounded-lg border border-surface-200 bg-white shadow-card transition-[box-shadow,border-color] duration-200 ease-out hover:border-surface-300 hover:shadow-card-hover animate-rise-in";

// Rows in one panel, separated by lines (Documentos; Reservas has its own).
export const listPanelClass =
  "divide-y divide-surface-200 rounded-lg border border-surface-200 bg-white";

export const cardBodyClass =
  "border-t border-surface-200 px-4 py-5 animate-fade-in";

export const cardNameClass = "m-0 text-base font-semibold text-charcoal-950";

export const cardEspClass = "text-xs text-muted";

export const signedBadgeClass =
  "inline-flex items-center gap-1.5 rounded-md border border-transparent px-2.5 py-1 text-xs font-semibold";

// Section heading inside a card (sentence case), without its bottom margin,
// for rows that space it themselves.
export const sectionLabelBaseClass = "flex items-center gap-2 text-[0.9375rem] font-semibold text-charcoal-950";

export const sectionLabelClass = `mb-4 ${sectionLabelBaseClass}`;

export const empresaSlotClass =
  "flex flex-col gap-4 rounded-lg border border-surface-200 bg-white p-4";

export const empresaChipClass =
  "inline-flex cursor-help items-center gap-1 whitespace-nowrap rounded-md border border-surface-200 bg-surface-50 px-2.5 py-1 text-xs font-medium text-charcoal-700";

