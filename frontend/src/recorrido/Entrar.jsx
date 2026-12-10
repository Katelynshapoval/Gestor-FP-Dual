import { useEffect } from "react";
import { Link, Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import { useUser } from "../context/UserContext";
import PageHeader from "../components/ui/PageHeader.jsx";
import { homeForRole } from "../navigation.js";
import { PASOS } from "./pasos.js";
import { empezarRecorrido, recorridoDeRol, RECORRIDOS } from "./estado.js";

const DESCRIPCION = {
  alumno: "El portal del alumno: lo que le toca, su reserva, sus documentos y su firma.",
  empresa: "El portal de una empresa: plazas, tutores, reservas, documentos y alumnos disponibles.",
  coordinacion: "El trabajo del centro: panel, alumnos, empresas, reservas y documentos.",
  administracion: "Lo mismo que Coordinación, más la configuración del programa.",
};

// /recorrido/<id> starts a tour; /recorrido lets administrators choose one
// (everyone else goes straight to their own). Anyone may take their own
// role's tour; administrators may take any.
export default function Entrar() {
  const { id } = useParams();
  const { usuarioReal } = useUser();
  const navigate = useNavigate();
  const { state } = useLocation();
  const rol = usuarioReal?.rol;
  const admin = rol === "ADMINISTRADOR";
  const propio = recorridoDeRol(rol);
  const permitido = Boolean(id && RECORRIDOS[id] && (admin || id === propio));

  useEffect(() => {
    if (!permitido) return;
    empezarRecorrido(id, state?.desde || homeForRole(rol));
    navigate(PASOS[id][0].ruta, { replace: true, state: { recorridoPaso: 0 } });
  }, [permitido, id, rol, state, navigate]);

  if (!usuarioReal) return <Navigate to="/login" replace />;
  if (permitido) return null;
  if (id || !admin) return <Navigate to={propio ? `/recorrido/${propio}` : "/"} replace />;

  return (
    <div className="page-container">
      <PageHeader title="Recorrido guiado" subtitle="Elige qué recorrido ver. Usa datos de ejemplo: nada de lo que pulses se guarda." />
      <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2">
        {Object.entries(RECORRIDOS).map(([clave, r]) => (
          <li key={clave} className="flex flex-col rounded-lg border border-surface-200 bg-white p-5">
            <h2 className="m-0 text-base font-semibold text-charcoal-950">{r.titulo}</h2>
            <p className="m-0 mt-1 flex-1 text-sm text-muted">{DESCRIPCION[clave]}</p>
            <Link to={`/recorrido/${clave}`} state={state} className="btn btn-secondary btn-sm mt-4 self-start">
              Ver el recorrido de {r.titulo}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
