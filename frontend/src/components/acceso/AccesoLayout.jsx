import { Link } from "react-router-dom";
import { PiArrowRightBold } from "react-icons/pi";
import { useConvocatoriaEstado } from "../../hooks/useConvocatoriaEstado.js";
import { formatFecha } from "../../utils/fechas.js";

// The sign-in pages (Acceder, the forced password change, recovering it).
// No card, no decoration: the form on the page, aligned like every other
// page, and beside it (below it on phones) the facts people come for — the
// application period with real dates and how many days are left, and where
// to apply. Plain typography and real numbers instead of slogans.

const DIA = 24 * 3600 * 1000;
const inicioDelDia = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const fecha = (s) => inicioDelDia(new Date(s));

function Plazo() {
  const estado = useConvocatoriaEstado();
  if (estado.status !== "ready") return null;
  const { abierta, activa, proxima } = estado.data;
  const hoy = inicioDelDia(new Date());

  if (abierta && activa) {
    const ini = fecha(activa.fecha_inicio);
    const fin = fecha(activa.fecha_fin);
    const quedan = Math.max(0, Math.round((fin - hoy) / DIA));
    const avance = Math.min(1, Math.max(0, (hoy - ini) / Math.max(DIA, fin - ini)));
    return (
      <section aria-labelledby="acceso-plazo">
        <h2 id="acceso-plazo" className="acceso-etiqueta">
          Convocatoria {activa.nombre}
        </h2>
        <p className="acceso-cifra">
          {quedan}
          <span> {quedan === 1 ? "día" : "días"}</span>
        </p>
        <p className="m-0 text-sm text-charcoal-800">
          {quedan === 0 ? "Hoy es el último día para presentar solicitudes." : "para presentar solicitudes."}
        </p>
        {/* Where we are in the period: start, today, end. */}
        <div className="mt-5" aria-hidden="true">
          <div className="relative h-1 rounded-full bg-surface-200">
            <div className="absolute inset-y-0 left-0 rounded-full bg-charcoal-900" style={{ width: `${avance * 100}%` }} />
          </div>
          <div className="mt-2 flex justify-between gap-3 text-xs tabular-nums text-muted">
            <span>{formatFecha(activa.fecha_inicio)}</span>
            <span>{formatFecha(activa.fecha_fin)}</span>
          </div>
        </div>
        <p className="sr-only">
          Plazo abierto del {formatFecha(activa.fecha_inicio)} al {formatFecha(activa.fecha_fin)}.
        </p>
      </section>
    );
  }

  const abre = proxima ? Math.max(0, Math.round((fecha(proxima.fecha_inicio) - hoy) / DIA)) : null;
  return (
    <section aria-labelledby="acceso-plazo">
      <h2 id="acceso-plazo" className="acceso-etiqueta">
        {proxima ? `Convocatoria ${proxima.nombre}` : "Plazo de solicitudes"}
      </h2>
      {proxima ? (
        <>
          <p className="acceso-cifra">
            {abre}
            <span> {abre === 1 ? "día" : "días"}</span>
          </p>
          <p className="m-0 text-sm text-charcoal-800">para que se abra el plazo, el {formatFecha(proxima.fecha_inicio)}.</p>
        </>
      ) : (
        <p className="m-0 text-sm text-charcoal-800">Cerrado. Todavía no hay fecha para la próxima convocatoria.</p>
      )}
    </section>
  );
}

const AccesoLayout = ({ children, conPlazo = true }) => (
  <div className="acceso">
    <div className="acceso-formulario">
      {children}
    </div>

    {conPlazo && (
      <aside className="acceso-lateral" aria-label="Plazo y solicitudes">
        <Plazo />
        <section aria-labelledby="acceso-solicitar" className="mt-9">
          <h2 id="acceso-solicitar" className="acceso-etiqueta">
            ¿Aún no has presentado tu solicitud?
          </h2>
          <ul className="m-0 list-none divide-y divide-surface-200 border-y border-surface-200 p-0">
            <li>
              <Link to="/addDualStudent" className="acceso-enlace group">
                <span>
                  <span className="block font-semibold text-charcoal-950">Soy alumno o alumna</span>
                  <span className="block text-xs text-muted">Datos, ciclo, CV y Anexo DGA</span>
                </span>
                <PiArrowRightBold aria-hidden="true" className="shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none" />
              </Link>
            </li>
            <li>
              <Link to="/addCompanyRequest" className="acceso-enlace group">
                <span>
                  <span className="block font-semibold text-charcoal-950">Soy una empresa</span>
                  <span className="block text-xs text-muted">Ciclos y plazas que ofrecéis</span>
                </span>
                <PiArrowRightBold aria-hidden="true" className="shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none" />
              </Link>
            </li>
          </ul>
        </section>
      </aside>
    )}
  </div>
);

export default AccesoLayout;
