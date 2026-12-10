import { lazy } from "react";
import { getJSON, readStoredSession } from "./utils/api.js";

// Each page is its own download (code splitting): the first visit fetches only
// the layout and the page it opens. `precargar(ruta)` fetches a page's code
// before it is needed (the menu calls it on hover and focus, and for the
// user's whole menu once the browser is idle), so changing page still feels
// instant.

const CARGAS = {
  "/addDualStudent": () => import("./pages/AddDualStudent"),
  "/addCompanyRequest": () => import("./pages/AddCompanyRequest"),
  "/ayuda": () => import("./pages/Ayuda/Ayuda.jsx"),
  "/panel": () => import("./pages/Panel/Panel.jsx"),
  "/alumnos": () => import("./pages/LinkStudents"),
  "/empresas": () => import("./pages/AdminCompanyView/AdminCompanyView.jsx"),
  "/reservas": () => import("./pages/Reservas/Reservas.jsx"),
  "/documentos": () => import("./pages/AdminDocumentsView"),
  "/configuracion": () => import("./pages/Configuracion/Configuracion.jsx"),
  "/configuracion/convocatorias": () => import("./pages/Convocatorias/Convocatorias.jsx"),
  "/configuracion/ciclos": () => import("./pages/Ciclos/Ciclos.jsx"),
  "/configuracion/personal": () => import("./pages/Personal/Personal.jsx"),
  "/configuracion/correos": () => import("./pages/Correos/Correos.jsx"),
  "/configuracion/envios": () => import("./pages/Envios/Envios.jsx"),
  "/configuracion/documentos": () => import("./pages/TiposDocumento/TiposDocumento.jsx"),
  "/configuracion/firma": () => import("./pages/Configuracion/FirmaCentro.jsx"),
  "/companyMain": () => import("./pages/CompanyView/"),
  "/studentMain": () => import("./pages/StudentMain"),
  "/cambiarPassword": () => import("./pages/CambiarPassword.jsx"),
  "/mi-firma": () => import("./pages/MiFirma.jsx"),
  "/firma-movil": () => import("./pages/FirmaMovil.jsx"),
  "/recuperar-contrasena": () => import("./pages/RecuperarPassword.jsx"),
};

// After a new version is deployed, a tab opened before it asks for page files
// that no longer exist: reload once to get the new version. A flag in
// sessionStorage stops a loop if the server itself is failing.
const RECARGA = "fpdual.recargaVersion";
function recargarUnaVez() {
  try {
    const ultima = Number(sessionStorage.getItem(RECARGA)) || 0;
    if (Date.now() - ultima < 60_000) return false;
    sessionStorage.setItem(RECARGA, String(Date.now()));
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}

// The same promise for every caller: a page is fetched once.
const enCurso = new Map();
function cargar(ruta) {
  if (!enCurso.has(ruta)) {
    const p = CARGAS[ruta]().catch((err) => {
      enCurso.delete(ruta); // a failed download can be tried again
      throw err;
    });
    enCurso.set(ruta, p);
  }
  return enCurso.get(ruta);
}

export function precargar(ruta) {
  const base = String(ruta || "").split(/[?#]/)[0];
  if (!CARGAS[base]) return;
  cargar(base).catch(() => {});
}

// Pages for the router. `exportar` names a non-default export.
export function pagina(ruta, exportar = "default") {
  return lazy(() =>
    cargar(ruta).then(
      (m) => ({ default: m[exportar] }),
      (err) => {
        // Opening the page failed: maybe a new version. Reload once; if that
        // already happened, the page's error screen shows.
        if (typeof window !== "undefined" && navigator.onLine !== false && recargarUnaVez()) return new Promise(() => {});
        throw err;
      },
    ),
  );
}

// The first answers each page asks for, by role: on a full page load they are
// requested together with the page's code instead of after it (getJSON shares
// the request when the page asks for the same address).
const DATOS = {
  "/panel": (rol) => (rol === "ADMINISTRADOR" ? ["/panel/resumen", "/envios-correo/salud"] : ["/panel/resumen"]),
  "/reservas": () => ["/reservas"],
  "/alumnos": (rol) => (rol === "EMPRESA" ? [] : ["/solicitudes/alumno?include=full"]),
  "/empresas": () => ["/solicitudes/empresa/todas", "/reservas", "/transportes", "/especialidades"],
  "/companyMain": () => ["/solicitudes/empresa/mia?incluir_anteriores=1", "/reservas/empresa", "/documentos/empresa"],
  "/studentMain": () => ["/reservas/alumno", "/documentos/alumno/mios"],
};

// Called once when the app starts: the page being opened and its data.
export function arrancar(ubicacion = typeof window !== "undefined" ? window.location : null) {
  if (!ubicacion) return;
  const ruta = ubicacion.pathname;
  precargar(ruta);
  const rol = readStoredSession()?.data?.rol;
  // Only the plain address: filters in the query string change the request.
  if (!rol || !DATOS[ruta] || ubicacion.search) return;
  for (const url of DATOS[ruta](rol)) getJSON(url).catch(() => {});
}

// Once the browser has nothing better to do, fetch the pages of this menu.
export function precargarEnReposo(rutas) {
  const lanzar = () => rutas.forEach(precargar);
  if (typeof window === "undefined") return () => {};
  if ("requestIdleCallback" in window) {
    const id = window.requestIdleCallback(lanzar, { timeout: 4000 });
    return () => window.cancelIdleCallback(id);
  }
  const t = window.setTimeout(lanzar, 2000);
  return () => window.clearTimeout(t);
}
