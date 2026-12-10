import { Link } from "react-router-dom";
import { useUser } from "../../context/UserContext";
import { homeForRole } from "../../navigation.js";
import EstadoPagina from "./EstadoPagina.jsx";

const ROL = { ADMINISTRADOR: "administración", COORDINADOR: "coordinación", EMPRESA: "empresa", ALUMNO: "alumno" };

// A signed-in user on a page that is not for their role (an old bookmark, a
// link meant for someone else). Hiding the menu item is not the protection:
// the API refuses too.
export default function SinAcceso() {
  const { user } = useUser();
  return (
    <EstadoPagina
      codigo="403"
      titulo="No tienes acceso a esta sección"
      acciones={
        <Link to={homeForRole(user?.rol)} className="btn btn-primary">
          Ir a mi inicio
        </Link>
      }
    >
      Has entrado con una cuenta de {ROL[user?.rol] || "otro perfil"}, que no puede ver esta página. Si crees que deberías,
      escribe al centro desde <Link to="/ayuda">Ayuda</Link> indicando la dirección que intentabas abrir.
    </EstadoPagina>
  );
}
