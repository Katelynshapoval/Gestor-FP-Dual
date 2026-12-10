import { Link } from "react-router-dom";
import { useConvocatoriaEstado } from "../../hooks/useConvocatoriaEstado.js";

// The sign-in pages (Acceder, the forced password change, recovering it): a
// classic centred box. What makes it ours is real, not decoration: the
// school's red as a thin band on top, its logo, a greeting that follows the
// time of day, and under the box one short line with the application period.

const DIA = 24 * 3600 * 1000;
const inicioDelDia = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const dias = (n) => `${n} ${n === 1 ? "día" : "días"}`;

export function saludo(hora = new Date().getHours()) {
  if (hora >= 6 && hora < 14) return "Buenos días";
  if (hora >= 14 && hora < 21) return "Buenas tardes";
  return "Buenas noches";
}

// One quiet line: «Solicitudes abiertas · quedan 264 días · Ayuda».
// Nothing while it loads or if it cannot be checked: it is extra information.
function Plazo() {
  const estado = useConvocatoriaEstado();
  if (estado.status !== "ready") return null;
  const { abierta, activa, proxima } = estado.data;
  const hoy = inicioDelDia(new Date());
  if (abierta && activa) {
    const quedan = Math.max(0, Math.round((inicioDelDia(new Date(activa.fecha_fin)) - hoy) / DIA));
    return (
      <p className="acceso-plazo">
        Solicitudes abiertas · {quedan === 0 ? "hoy es el último día" : `quedan ${dias(quedan)}`} ·{" "}
        <Link to="/ayuda">Ayuda</Link>
      </p>
    );
  }
  if (proxima) {
    const faltan = Math.max(0, Math.round((inicioDelDia(new Date(proxima.fecha_inicio)) - hoy) / DIA));
    return (
      <p className="acceso-plazo">
        Solicitudes cerradas · abren en {dias(faltan)}
      </p>
    );
  }
  return null;
}

const AccesoLayout = ({ children, conPlazo = true }) => (
  <div className="acceso">
    <div className="acceso-caja">
      <img className="acceso-logo" src="/logo-96.png" alt="" width={44} height={44} />
      {children}
    </div>
    {conPlazo && <Plazo />}
  </div>
);

export default AccesoLayout;
