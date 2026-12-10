// A row of a staff list (Alumnos, Empresas). Rows sit in one panel
// (listPanelClass) separated by lines; an open row is tinted.
export const cardClass = "bg-white transition-colors duration-150 ease-out first:rounded-t-lg last:rounded-b-lg";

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

