// `espacio`: the gap below the header — "normal" (default), "corto" (tabs
// follow) or "ninguno" (the parent spaces it, e.g. with space-y).
const ESPACIO = { normal: "mb-7", corto: "mb-5", ninguno: "mb-0" };

// No eyebrow above the title: the menu already says where you are.
const PageHeader = ({ title, subtitle, meta, actions, espacio = "normal", className = "" }) => (
  <div className={`${ESPACIO[espacio] || ESPACIO.normal} flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between ${className}`}>
    {/* The title keeps a readable width; a long row of actions (the count
        chips) wraps onto more lines instead of squeezing it. */}
    <div className="min-w-0 lg:min-w-[20rem] lg:flex-1">
      <h1 className="page-title">{title}</h1>
      {subtitle && <p className="page-subtitle mb-0">{subtitle}</p>}
      {meta && <div className="mt-3 flex flex-wrap gap-2">{meta}</div>}
    </div>
    {actions && <div className="flex min-w-0 max-w-full flex-wrap gap-2 lg:justify-end">{actions}</div>}
  </div>
);

export default PageHeader;
