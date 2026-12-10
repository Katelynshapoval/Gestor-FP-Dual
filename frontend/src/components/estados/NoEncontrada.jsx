import { Link, useNavigate } from "react-router-dom";
import { useUser } from "../../context/UserContext";
import { homeForRole } from "../../navigation.js";
import EstadoPagina from "./EstadoPagina.jsx";

// Any address the app does not know (a mistyped or old link).
export default function NoEncontrada() {
  const navigate = useNavigate();
  const { user } = useUser();
  const inicio = user ? homeForRole(user.rol) : "/";
  return (
    <EstadoPagina
      codigo="404"
      titulo="Esta página no existe"
      acciones={
        <>
          <Link to={inicio} className="btn btn-primary">
            {user ? "Ir a mi inicio" : "Ir al inicio"}
          </Link>
          {window.history.length > 1 && (
            <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>
              Volver
            </button>
          )}
        </>
      }
    >
      Puede que el enlace esté mal escrito o sea antiguo. Si lo has abierto desde un correo del centro, cópialo entero en la barra de direcciones.
    </EstadoPagina>
  );
}
