import { PiBuildingsBold, PiChalkboardTeacherBold, PiStudentBold } from "react-icons/pi";
import { useConvocatoriaEstado } from "../../hooks/useConvocatoriaEstado.js";
import { formatFecha } from "../../utils/fechas.js";

// The sign-in pages (Acceder, cambiar la contraseña al entrar, recuperarla):
// one card with the school's identity on a dark panel and the form beside it.
// On phones the panel shrinks to a short band above the form, so the fields
// stay within reach of the first screen.

const PERFILES = [
  { Icon: PiStudentBold, quien: "Alumnos", que: "Sigue tu solicitud y tus reservas, y firma tus documentos." },
  { Icon: PiBuildingsBold, quien: "Empresas", que: "Elige alumnos, añade tutores y firma el convenio y los anexos." },
  { Icon: PiChalkboardTeacherBold, quien: "Centro", que: "Valida solicitudes y documentos de toda la convocatoria." },
];

// The application period, as a small chip: open (green dot) or closed (grey).
// Nothing while it loads or if it cannot be checked: it is extra information.
function Plazo() {
  const estado = useConvocatoriaEstado();
  if (estado.status !== "ready") return null;
  const { abierta, activa, proxima } = estado.data;
  const texto = abierta
    ? `Plazo abierto · convocatoria ${activa.nombre}, hasta el ${formatFecha(activa.fecha_fin)}`
    : proxima
      ? `Plazo cerrado · la convocatoria ${proxima.nombre} abre el ${formatFecha(proxima.fecha_inicio)}`
      : "Plazo de solicitudes cerrado";
  return (
    <p className="acceso-plazo">
      <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${abierta ? "bg-green-400" : "bg-charcoal-400"}`} />
      {texto}
    </p>
  );
}

const AccesoLayout = ({ children }) => (
  <div className="acceso">
    <div className="acceso-tarjeta">
      <aside className="acceso-marca" aria-label="Gestor FP Dual · Salesianos Zaragoza">
        <div className="hidden items-center gap-3 lg:flex">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white">
            <img src="/logo-96.png" alt="" width={28} height={28} />
          </span>
          <span className="min-w-0 text-sm leading-tight">
            <span className="block font-semibold text-white">Salesianos Zaragoza</span>
            <span className="block text-charcoal-300">FP Dual Intensiva</span>
          </span>
        </div>

        <p className="acceso-lema">
          Tu FP Dual,
          <br />
          en un solo sitio.
        </p>

        <ul className="acceso-perfiles">
          {PERFILES.map(({ Icon, quien, que }) => (
            <li key={quien} className="flex gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white">
                <Icon aria-hidden="true" className="h-[18px] w-[18px]" />
              </span>
              <span className="min-w-0 text-sm leading-5">
                <span className="block font-semibold text-white">{quien}</span>
                <span className="block text-charcoal-300">{que}</span>
              </span>
            </li>
          ))}
        </ul>

        <Plazo />
      </aside>

      <div className="acceso-formulario">{children}</div>
    </div>
  </div>
);

export default AccesoLayout;
