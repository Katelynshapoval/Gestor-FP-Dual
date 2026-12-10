// One place for the menu of each role, the page titles and each role's home
// page (D.1). Hiding an entry is not security: RequireRole and the backend
// decide access.
import { PiBuildingsBold, PiClipboardTextBold, PiFileTextBold, PiGearSixBold, PiHouseSimpleBold, PiQuestionBold, PiSignInBold, PiSquaresFourBold, PiStudentBold, PiUsersBold } from "react-icons/pi";

export const STAFF = ["ADMINISTRADOR", "COORDINADOR"];
export const isStaff = (user) => STAFF.includes(user?.rol);

const PUBLIC_NAV = [
  { to: "/", label: "Inicio", Icon: PiHouseSimpleBold, end: true },
  { to: "/addDualStudent", label: "Solicitud de alumno", Icon: PiStudentBold },
  { to: "/addCompanyRequest", label: "Solicitud de empresa", Icon: PiBuildingsBold },
  { to: "/login", label: "Acceder", Icon: PiSignInBold },
  { to: "/ayuda", label: "Ayuda", Icon: PiQuestionBold },
];

const STAFF_NAV = [
  { to: "/panel", label: "Panel", Icon: PiSquaresFourBold },
  { to: "/alumnos", label: "Alumnos", Icon: PiStudentBold },
  { to: "/empresas", label: "Empresas", Icon: PiBuildingsBold },
  { to: "/reservas", label: "Reservas", Icon: PiClipboardTextBold },
  { to: "/documentos", label: "Documentos", Icon: PiFileTextBold },
  { to: "/configuracion", label: "Configuración", Icon: PiGearSixBold, roles: ["ADMINISTRADOR"] },
  { to: "/ayuda", label: "Ayuda", Icon: PiQuestionBold },
];

const EMPRESA_NAV = [
  { to: "/companyMain", label: "Mi empresa", Icon: PiBuildingsBold },
  { to: "/alumnos", label: "Alumnos disponibles", Icon: PiUsersBold },
  { to: "/ayuda", label: "Ayuda", Icon: PiQuestionBold },
];

const ALUMNO_NAV = [
  { to: "/studentMain", label: "Mi proceso Dual", Icon: PiStudentBold },
  { to: "/ayuda", label: "Ayuda", Icon: PiQuestionBold },
];

export function navForUser(user) {
  if (!user) return PUBLIC_NAV;
  if (isStaff(user)) {
    return STAFF_NAV.filter((item) => !item.roles || item.roles.includes(user.rol));
  }
  if (user.rol === "EMPRESA") return EMPRESA_NAV;
  if (user.rol === "ALUMNO") return ALUMNO_NAV;
  return [];
}

export function homeForRole(rol) {
  if (rol === "ALUMNO") return "/studentMain";
  if (rol === "EMPRESA") return "/companyMain";
  if (STAFF.includes(rol)) return "/panel";
  return "/";
}

// A nav entry is active on its own path and on its sub-paths.
export function isActivePath(pathname, item) {
  if (item.end || item.to === "/") return pathname === item.to;
  return pathname === item.to || pathname.startsWith(`${item.to}/`);
}

// Document titles (WCAG 2.4.2); the role decides the wording of shared paths.
const TITLES = {
  "/": "Inicio",
  "/login": "Acceder",
  "/recuperar-contrasena": "Recuperar contraseña",
  "/restablecer-contrasena": "Nueva contraseña",
  "/addDualStudent": "Solicitud de alumno",
  "/addCompanyRequest": "Solicitud de empresa",
  "/panel": "Panel",
  "/empresas": "Empresas",
  "/reservas": "Reservas",
  "/documentos": "Documentos",
  "/configuracion": "Configuración",
  "/configuracion/convocatorias": "Convocatorias · Configuración",
  "/configuracion/ciclos": "Ciclos · Configuración",
  "/configuracion/personal": "Personal · Configuración",
  "/configuracion/correos": "Correos · Configuración",
  "/configuracion/documentos": "Documentos · Configuración",
  "/ayuda": "Ayuda",
  "/recorrido": "Recorrido guiado",
  "/companyMain": "Mi empresa",
  "/studentMain": "Mi proceso Dual",
  "/cambiarPassword": "Cambiar contraseña",
  "/mi-firma": "Mi firma",
  "/configuracion/firma": "Firma del centro · Configuración",
};

export function pageTitle(pathname, user) {
  if (pathname === "/alumnos") return user?.rol === "EMPRESA" ? "Alumnos disponibles" : "Alumnos";
  return TITLES[pathname] || "FP Dual";
}
