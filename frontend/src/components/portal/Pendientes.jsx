import { PiArrowRightBold, PiCheckBold } from "react-icons/pi";

// «Tus próximos pasos» at the top of the company and student portals: one
// calm card instead of a stack of amber boxes.
//   1. The next step: the first thing the viewer must do, in a sentence, with
//      its one button (or, with nothing to do, what they are waiting for).
//   2. Where they are: a short progress line (`progreso`), if the portal has one.
//   3. The rest as quiet rows: an amber dot when it is the viewer's turn, a
//      blue one when it waits on others. Finished items fold under «Hecho».
// Items are built by each portal from the data it already loads.
// `progreso`: [{ label, estado: "hecho" | "actual" | "pendiente" }].
//   tone: "action" (you must do something) · "waiting" (someone else acts)
//         "info" · "done"

const DOT = { action: "bg-amber-500", waiting: "bg-blue-500", info: "bg-charcoal-300" };
const TAG = { action: "Te toca", waiting: "En espera" };

// The steps of the process: done (check), current (ink ring), still to come.
function Progreso({ pasos }) {
  return (
    <ol className="m-0 grid list-none gap-x-2 gap-y-3 p-0 sm:auto-cols-fr sm:grid-flow-col" aria-label="Cómo va tu proceso">
      {pasos.map((p, i) => (
        <li key={p.label} className="flex min-w-0 items-center gap-2.5 sm:flex-col sm:items-start sm:gap-2">
          <span className="flex w-full items-center gap-2 max-sm:w-auto">
            <span
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                p.estado === "hecho"
                  ? "border-charcoal-900 bg-charcoal-900 text-white"
                  : p.estado === "actual"
                    ? "border-charcoal-900 bg-white"
                    : "border-surface-300 bg-white"
              }`}
            >
              {p.estado === "hecho" && <PiCheckBold aria-hidden="true" className="h-3 w-3" />}
            </span>
            {i < pasos.length - 1 && (
              <span aria-hidden="true" className={`hidden h-0.5 flex-1 rounded-full sm:block ${p.estado === "hecho" ? "bg-charcoal-900" : "bg-surface-200"}`} />
            )}
          </span>
          <span
            className={`min-w-0 text-sm leading-5 ${
              p.estado === "actual" ? "font-semibold text-charcoal-950" : p.estado === "hecho" ? "text-charcoal-800" : "text-muted"
            }`}
          >
            <span className="sr-only">{p.estado === "hecho" ? "Hecho: " : p.estado === "actual" ? "Ahora: " : "Después: "}</span>
            {p.label}
          </span>
        </li>
      ))}
    </ol>
  );
}

const Pendientes = ({ items, progreso = null, titulo = "Tus próximos pasos" }) => {
  const acciones = items.filter((i) => i.tone === "action");
  const hechos = items.filter((i) => i.tone === "done");
  const resto = items.filter((i) => i.tone !== "done");
  // The headline: the first thing to do; otherwise the first thing pending;
  // otherwise the good news (e.g. «Tu plaza … está confirmada»).
  const principal = acciones[0] || resto[0] || hechos[0] || null;
  const filas = resto.filter((i) => i !== principal);
  const hechosPlegados = hechos.filter((i) => i !== principal);

  return (
    <section aria-labelledby="pendientes-titulo" className="mb-6 rounded-lg border border-surface-200 bg-white">
      <div className="px-5 py-5 sm:px-6">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="pendientes-titulo" className="m-0 text-sm font-semibold text-charcoal-700">
            {titulo}
          </h2>
          <p className="m-0 text-sm text-muted" role="status">
            {acciones.length === 0
              ? "No tienes nada que hacer ahora mismo."
              : acciones.length === 1
                ? "1 cosa te espera."
                : `${acciones.length} cosas te esperan.`}
          </p>
        </div>

        {principal ? (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="m-0 text-lg font-semibold leading-snug text-charcoal-950">
                {principal.tone === "done" && <PiCheckBold aria-hidden="true" className="mr-2 inline text-green-700" />}
                {TAG[principal.tone] && <span className="sr-only">{TAG[principal.tone]}: </span>}
                {principal.title}
              </p>
              {principal.text && <p className="m-0 mt-1 text-sm leading-6 text-charcoal-800">{principal.text}</p>}
            </div>
            {principal.action && (
              <button
                type="button"
                className={`btn ${principal.tone === "action" ? "btn-primary" : "btn-secondary"} w-fit shrink-0`}
                onClick={principal.action.onClick}
              >
                {principal.action.label}
                <PiArrowRightBold aria-hidden="true" />
              </button>
            )}
          </div>
        ) : (
          <p className="m-0 text-lg font-semibold text-charcoal-950">Todo al día.</p>
        )}
      </div>

      {progreso?.length > 0 && (
        <div className="border-t border-surface-200 px-5 py-4 sm:px-6">
          <Progreso pasos={progreso} />
        </div>
      )}

      {filas.length > 0 && (
        <ul className="m-0 list-none divide-y divide-surface-200 border-t border-surface-200 p-0">
          {filas.map((item) => (
            <li key={item.key} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-5 py-3 sm:flex-nowrap sm:px-6">
              <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${DOT[item.tone] || DOT.info}`} />
              <div className="min-w-0 flex-1">
                <p className="m-0 text-sm font-medium text-charcoal-950">
                  {TAG[item.tone] && <span className="sr-only">{TAG[item.tone]}: </span>}
                  {item.title}
                </p>
                {item.text && <p className="m-0 mt-0.5 text-sm leading-6 text-muted">{item.text}</p>}
              </div>
              {item.action && (
                <button
                  type="button"
                  className="ml-5 shrink-0 text-sm font-semibold text-charcoal-950 underline decoration-charcoal-300 underline-offset-2 hover:decoration-charcoal-950 sm:ml-0"
                  onClick={item.action.onClick}
                >
                  {item.action.label}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {hechosPlegados.length > 0 && (
        <details className="border-t border-surface-200 px-5 py-3 text-sm sm:px-6">
          <summary className="cursor-pointer font-medium text-charcoal-700">Hecho ({hechosPlegados.length})</summary>
          <ul className="m-0 mt-2 list-none space-y-1.5 p-0">
            {hechosPlegados.map((item) => (
              <li key={item.key} className="flex items-start gap-2 text-charcoal-800">
                <PiCheckBold aria-hidden="true" className="mt-1 shrink-0 text-green-700" />
                {item.title}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
};

export default Pendientes;
