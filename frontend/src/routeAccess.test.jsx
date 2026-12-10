// Which page each role reaches at every address of the app (App.js routes and
// RequireRole). Pages are replaced by placeholders, so no request is made.
// Visitors are sent to the login; a logged-in user on a page that is not for
// their role sees «No tienes acceso»; an unknown address shows the 404 page.
import { render, screen } from "@testing-library/react";
import App from "./App";

vi.mock("./components/layout/PageLayout.jsx", async () => {
  const { Outlet } = await import("react-router-dom");
  const { Suspense } = await import("react");
  // Pages are fetched on demand (paginas.js): the real layout waits for them too.
  return { default: () => <Suspense fallback={null}><Outlet /></Suspense> };
});
// vi.mock factories are hoisted above the imports, so the helper is too.
const { pagina } = vi.hoisted(() => ({
  pagina: (nombre) => ({ default: () => <p>PAGINA:{nombre}</p> }),
}));
vi.mock("./pages/Home/Home.jsx", () => pagina("Home"));
vi.mock("./pages/Login", () => pagina("Login"));
vi.mock("./pages/AddDualStudent", () => pagina("AddDualStudent"));
vi.mock("./pages/AddCompanyRequest", () => pagina("AddCompanyRequest"));
vi.mock("./pages/LinkStudents", () => pagina("LinkStudents"));
vi.mock("./pages/CompanyView/", () => pagina("CompanyView"));
vi.mock("./pages/AdminCompanyView/AdminCompanyView.jsx", () => pagina("AdminCompanyView"));
vi.mock("./pages/Convocatorias/Convocatorias.jsx", () => pagina("Convocatorias"));
vi.mock("./pages/Personal/Personal.jsx", () => pagina("Personal"));
vi.mock("./pages/Correos/Correos.jsx", () => pagina("Correos"));
vi.mock("./pages/StudentMain", () => pagina("StudentMain"));
vi.mock("./pages/AdminDocumentsView", () => pagina("AdminDocumentsView"));
vi.mock("./pages/Panel/Panel.jsx", () => pagina("Panel"));
vi.mock("./pages/Reservas/Reservas.jsx", () => pagina("Reservas"));
vi.mock("./pages/CambiarPassword.jsx", () => pagina("CambiarPassword"));
vi.mock("./pages/Ayuda/Ayuda.jsx", () => pagina("Ayuda"));
vi.mock("./pages/RecuperarPassword.jsx", () => ({
  RecuperarPassword: () => <p>PAGINA:RecuperarPassword</p>,
  RestablecerPassword: () => <p>PAGINA:RestablecerPassword</p>,
}));

function como(rol) {
  localStorage.clear();
  if (rol) {
    localStorage.setItem("user", JSON.stringify({ data: { id: 1, rol, token: "t" }, expires: Date.now() + 3600_000 }));
  }
}

async function abrir(ruta, rol) {
  como(rol);
  window.history.pushState({}, "", ruta);
  const { unmount } = render(<App />);
  const texto = (await screen.findByText(/^PAGINA:|^No tienes acceso|^Esta página no existe/)).textContent;
  const pagina = texto.startsWith("PAGINA:") ? texto.replace("PAGINA:", "") : texto.startsWith("No tienes") ? "SinAcceso" : "NoEncontrada";
  const destino = window.location.pathname;
  unmount();
  return { pagina, destino };
}

const ROLES = [null, "ADMINISTRADOR", "COORDINADOR", "EMPRESA", "ALUMNO"];

// ruta → page, and the roles allowed in (null = anyone, even without login).
const RUTAS = [
  ["/", "Home", null],
  ["/login", "Login", null],
  ["/recuperar-contrasena", "RecuperarPassword", null],
  ["/restablecer-contrasena", "RestablecerPassword", null],
  ["/addDualStudent", "AddDualStudent", null],
  ["/addCompanyRequest", "AddCompanyRequest", null],
  ["/ayuda", "Ayuda", null],
  ["/panel", "Panel", ["ADMINISTRADOR", "COORDINADOR"]],
  ["/alumnos", "LinkStudents", ["ADMINISTRADOR", "COORDINADOR", "EMPRESA"]],
  ["/empresas", "AdminCompanyView", ["ADMINISTRADOR", "COORDINADOR"]],
  ["/reservas", "Reservas", ["ADMINISTRADOR", "COORDINADOR"]],
  ["/documentos", "AdminDocumentsView", ["ADMINISTRADOR", "COORDINADOR"]],
  ["/configuracion/convocatorias", "Convocatorias", ["ADMINISTRADOR"]],
  ["/configuracion/personal", "Personal", ["ADMINISTRADOR"]],
  ["/configuracion/correos", "Correos", ["ADMINISTRADOR"]],
  ["/companyMain", "CompanyView", ["EMPRESA"]],
  ["/studentMain", "StudentMain", ["ALUMNO"]],
  ["/cambiarPassword", "CambiarPassword", ["ADMINISTRADOR", "COORDINADOR", "EMPRESA", "ALUMNO"]],
];

const CASOS = RUTAS.flatMap(([ruta, page, roles]) => ROLES.map((rol) => {
  let esperada;
  if (!roles || (rol && roles.includes(rol))) esperada = page;
  else if (!rol) esperada = "Login";
  else esperada = "SinAcceso";
  return [ruta, rol || "visitante", esperada];
}));

describe("access to every page", () => {
  afterAll(() => localStorage.clear());

  test.each(CASOS)("%s as %s → %s", async (ruta, rol, esperada) => {
    expect((await abrir(ruta, rol === "visitante" ? null : rol)).pagina).toBe(esperada);
  });

  test("an expired session counts as a visitor", async () => {
    localStorage.setItem("user", JSON.stringify({ data: { id: 1, rol: "ADMINISTRADOR", token: "t" }, expires: Date.now() - 1 }));
    window.history.pushState({}, "", "/configuracion/correos");
    const { unmount } = render(<App />);
    expect((await screen.findByText(/^PAGINA:/)).textContent).toBe("PAGINA:Login");
    unmount();
  });

  test("old addresses keep working, with their query string", async () => {
    expect(await abrir("/linkStudents?x=1", "COORDINADOR")).toEqual({ pagina: "LinkStudents", destino: "/alumnos" });
    expect(window.location.search).toBe("?x=1");
    expect((await abrir("/companiesView", "ADMINISTRADOR")).destino).toBe("/empresas");
    expect((await abrir("/documentsView", "ADMINISTRADOR")).destino).toBe("/documentos");
    expect(await abrir("/convocatorias", "ADMINISTRADOR")).toEqual({ pagina: "Convocatorias", destino: "/configuracion/convocatorias" });
    expect((await abrir("/personal", "ADMINISTRADOR")).destino).toBe("/configuracion/personal");
    expect(await abrir("/correos?clave=x", "ADMINISTRADOR")).toEqual({ pagina: "Correos", destino: "/configuracion/correos" });
    expect(window.location.search).toBe("?clave=x");
    expect(await abrir("/convocatorias", "COORDINADOR")).toEqual({ pagina: "SinAcceso", destino: "/configuracion/convocatorias" });
  });

  test("Configuración opens its first tab; an unknown tab goes back to it", async () => {
    expect(await abrir("/configuracion", "ADMINISTRADOR")).toEqual({ pagina: "Convocatorias", destino: "/configuracion/convocatorias" });
    expect(await abrir("/configuracion/otra", "ADMINISTRADOR")).toEqual({ pagina: "Convocatorias", destino: "/configuracion/convocatorias" });
    expect((await abrir("/configuracion", "COORDINADOR")).pagina).toBe("SinAcceso");
  });

  test("an unknown address shows «Esta página no existe» and keeps the address", async () => {
    expect(await abrir("/no-existe", null)).toEqual({ pagina: "NoEncontrada", destino: "/no-existe" });
    expect(await abrir("/panel/otra", "ADMINISTRADOR")).toEqual({ pagina: "NoEncontrada", destino: "/panel/otra" });
  });
});
