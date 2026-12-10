// Start-up prefetch (paginas.js): the page being opened downloads its data
// together with its code, only for a signed-in user and the plain address.
import { arrancar } from "./paginas.js";
import { simularApi } from "./testUtils";

const sesion = (rol) =>
  localStorage.setItem("user", JSON.stringify({ data: { id: 1, rol }, expires: Date.now() + 3600_000 }));

afterEach(() => localStorage.clear());

test("an administrator opening the Panel asks for its figures and the email health at once", () => {
  sesion("ADMINISTRADOR");
  const { llamadas } = simularApi({ "GET /panel/resumen": {}, "GET /envios-correo/salud": {} });
  arrancar({ pathname: "/panel", search: "" });
  expect(llamadas.map((l) => l.path)).toEqual(["/panel/resumen", "/envios-correo/salud"]);
});

test("a coordinator does not ask for the email health; a company on /alumnos asks for nothing extra", () => {
  sesion("COORDINADOR");
  let { llamadas } = simularApi({ "GET /panel/resumen": {} });
  arrancar({ pathname: "/panel", search: "" });
  expect(llamadas.map((l) => l.path)).toEqual(["/panel/resumen"]);
  sesion("EMPRESA");
  ({ llamadas } = simularApi({}));
  arrancar({ pathname: "/alumnos", search: "" });
  expect(llamadas).toHaveLength(0);
});

test("nothing without a session, or with filters in the address", () => {
  const { llamadas } = simularApi({ "GET /reservas": [] });
  arrancar({ pathname: "/reservas", search: "" });
  sesion("ADMINISTRADOR");
  arrancar({ pathname: "/reservas", search: "?estado=PENDIENTE" });
  expect(llamadas).toHaveLength(0);
});
