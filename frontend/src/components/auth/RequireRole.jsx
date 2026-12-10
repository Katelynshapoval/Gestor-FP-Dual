import { Navigate, useLocation } from "react-router-dom";
import { useUser } from "../../context/UserContext";
import SinAcceso from "../estados/SinAcceso.jsx";

// Hiding a menu item is not security (the API checks too). A visitor goes to
// the login, which brings them back here afterwards; a signed-in user whose
// role cannot see the page gets «No tienes acceso».
function RequireRole({ roles, children }) {
  const { user } = useUser();
  const { pathname, search } = useLocation();

  if (!user) return <Navigate to="/login" replace state={{ desde: pathname + search }} />;
  if (roles?.length && !roles.includes(user.rol)) return <SinAcceso />;
  return children;
}

export default RequireRole;
