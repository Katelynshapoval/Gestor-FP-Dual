import { Link } from "react-router-dom";
import { useConvocatoriaEstado } from "../../hooks/useConvocatoriaEstado.js";

// The sign-in pages (Acceder, the forced password change, recovering it): one
// column. A dark band continues the top bar and carries the title in white;
// the white form card overlaps its lower edge; under the card, one quiet line
// with the application period.
//
//   <AccesoLayout antetitulo="Miércoles, 10 de diciembre" titulo="Buenos días" subtitulo="…">
//     <form>…</form>
//   </AccesoLayout>

const DIA = 24 * 3600 * 1000;
const inicioDelDia = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const dias = (n) => `${n} ${n === 1 ? "día" : "días"}`;

export function saludo(hora = new Date().getHours()) {
  if (hora >= 6 && hora < 14) return "Buenos días";
  if (hora >= 14 && hora < 21) return "Buenas tardes";
  return "Buenas noches";
}

// «Miércoles, 10 de diciembre»
export function fechaDeHoy(d = new Date()) {
  const t = new Intl.DateTimeFormat("es-ES", { weekday: "long", day: "numeric", month: "long" }).format(d);
  return t.charAt(0).toUpperCase() + t.slice(1);
}

// One quiet line: «Solicitudes abiertas · quedan 264 días · Ayuda».
// Nothing while it loads or if it cannot be checked: it is extra information.
function Plazo() {
  const estado = useConvocatoriaEstado();
  if (estado.status !== "ready") return null;
  const { abierta, activa, proxima } = estado.data;
  const hoy = inicioDelDia(new Date());
  let texto = null;
  if (abierta && activa) {
    const quedan = Math.max(0, Math.round((inicioDelDia(new Date(activa.fecha_fin)) - hoy) / DIA));
    texto = `Solicitudes abiertas · ${quedan === 0 ? "hoy es el último día" : `quedan ${dias(quedan)}`}`;
  } else if (proxima) {
    const faltan = Math.max(0, Math.round((inicioDelDia(new Date(proxima.fecha_inicio)) - hoy) / DIA));
    texto = `Solicitudes cerradas · abren en ${dias(faltan)}`;
  }
  if (!texto) return null;
  return (
    <p className="acceso-plazo">
      {texto} · <Link to="/ayuda">Ayuda</Link>
    </p>
  );
}

const AccesoLayout = ({ antetitulo, titulo, subtitulo, children, conPlazo = true }) => (
  <div className="acceso">
    <div className="acceso-banda">
      <div className="acceso-ancho">
        {antetitulo && <p className="acceso-antetitulo">{antetitulo}</p>}
        <h1>{titulo}</h1>
        {subtitulo && <p className="acceso-subtitulo">{subtitulo}</p>}
      </div>
    </div>
    <div className="acceso-ancho acceso-cuerpo">
      <div className="acceso-caja">{children}</div>
      {conPlazo && <Plazo />}
    </div>
  </div>
);

export default AccesoLayout;
