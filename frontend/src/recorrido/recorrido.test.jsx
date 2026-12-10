// Guided tour (audit point 6): the real pages with sample data. While it runs
// nothing reaches the server: reads come from recorrido/datos.js and writes
// are refused. Who may take which tour, the guide's keys, and the one-time
// invitation.
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import App from "../App";
import { getJSON, postJSON } from "../utils/api.js";
import Invitacion from "./Invitacion.jsx";
import { empezarRecorrido, enRecorrido, terminarRecorrido } from "./estado.js";
import { NO_SE_GUARDA } from "./respuesta.js";
import { PASOS } from "./pasos.js";
import { iniciarSesion, renderPagina } from "../testUtils";

// jsdom lays nothing out: every element counts as visible.
const rects = Element.prototype.getClientRects;
beforeAll(() => {
  Element.prototype.getClientRects = () => [{ top: 0, left: 0, width: 10, height: 10 }];
  window.scrollTo = vi.fn();
});
afterAll(() => {
  Element.prototype.getClientRects = rects;
});

let servidor;
beforeEach(() => {
  sessionStorage.clear();
  servidor = vi.fn(async () => ({ ok: true, status: 200, headers: { get: () => "application/json" }, text: async () => "{}", json: async () => ({}) }));
  global.fetch = servidor;
});
afterEach(() => {
  act(() => {
    terminarRecorrido();
  });
});

function abrir(ruta, user) {
  iniciarSesion(user);
  window.history.pushState({}, "", ruta);
  return render(<App />);
}
async function paso(titulo) {
  await waitFor(() => expect(screen.getAllByRole("dialog").some((d) => within(d).queryByRole("heading", { name: titulo }))).toBe(true), { timeout: 6000 });
  return screen.getAllByRole("dialog").find((d) => within(d).queryByRole("heading", { name: titulo }));
}

test("student tour: every step on the real pages with sample data, and no request reaches the server", async () => {
  abrir("/recorrido/alumno", { id: 5, rol: "ALUMNO", nombre: "Ana Real" });
  const pasos = PASOS.alumno;
  for (let i = 0; i < pasos.length; i++) {
    const d = await paso(pasos[i].titulo);
    expect(d).toHaveTextContent(`Paso ${i + 1} de ${pasos.length}`);
    if (i === 1) expect(await screen.findByText("Firma el Anexo II de Talleres Ribera S.L.")).toBeInTheDocument();
    if (i < pasos.length - 1) fireEvent.click(within(d).getByRole("button", { name: "Siguiente" }));
  }
  expect(window.location.pathname).toBe("/mi-firma");
  // The sample user is shown, not the real one.
  expect(screen.getAllByText("Lucía Pérez Gómez").length).toBeGreaterThan(0);
  expect(screen.queryByText("Ana Real")).toBeNull();
  expect(servidor).not.toHaveBeenCalled();

  fireEvent.click(within(await paso("Ya lo tienes")).getByRole("button", { name: "Terminar recorrido" }));
  expect(enRecorrido()).toBe(false);
  await waitFor(() => expect(window.location.pathname).toBe("/studentMain"));
}, 60000);

test("during a tour reads come from the samples and every write is refused, with nothing sent", async () => {
  act(() => {
    empezarRecorrido("empresa", "/companyMain");
  });
  await expect(getJSON("/tutores/empresa")).resolves.toHaveLength(2);
  await expect(postJSON("/reservas", { id: 1 })).rejects.toThrow(NO_SE_GUARDA);
  await expect(getJSON("/algo/que/no/existe")).rejects.toMatchObject({ status: 404 });
  expect(servidor).not.toHaveBeenCalled();
});

test("the page cannot be used during the tour; ✕, Esc or «Salir del recorrido» go straight back, with no sample left", async () => {
  abrir("/recorrido/coordinacion", { id: 9, rol: "COORDINADOR", nombre: "Real" });
  const d = await paso("Recorrido con datos de ejemplo");
  fireEvent.keyDown(d, { key: "ArrowRight" });
  await paso("El panel");
  // The page under the guide is covered: there is no way to «Seguir mirando».
  expect(screen.queryByRole("button", { name: /Seguir mirando|Seguir la guía|Ver la guía/ })).toBeNull();
  fireEvent.keyDown(document.body, { key: "Escape" });
  expect(enRecorrido()).toBe(false);
  await waitFor(() => expect(window.location.pathname).toBe("/panel"));
  expect(screen.queryByRole("region", { name: "Recorrido guiado" })).toBeNull();
  expect(screen.queryByText("Marta Coordinación")).toBeNull();
  await waitFor(() => expect(servidor).toHaveBeenCalled()); // the real panel loads again
}, 30000);

test("the ✕ of the guide leaves the tour", async () => {
  abrir("/recorrido/alumno", { id: 5, rol: "ALUMNO", nombre: "Real" });
  const d = await paso("Recorrido con datos de ejemplo");
  fireEvent.click(within(d).getByRole("button", { name: "Salir del recorrido" }));
  expect(enRecorrido()).toBe(false);
  await waitFor(() => expect(screen.queryByRole("region", { name: "Recorrido guiado" })).toBeNull());
  expect(screen.queryAllByRole("dialog").some((x) => /Paso \d/.test(x.textContent))).toBe(false);
}, 30000);

test("the browser's back and forward arrows move between steps; back from the first step leaves the tour", async () => {
  window.history.pushState({}, "", "/studentMain");
  abrir("/recorrido/alumno", { id: 5, rol: "ALUMNO", nombre: "Ana Real" });
  const [p1, p2, p3] = PASOS.alumno;
  let d = await paso(p1.titulo);
  fireEvent.click(within(d).getByRole("button", { name: "Siguiente" }));
  d = await paso(p2.titulo);
  fireEvent.click(within(d).getByRole("button", { name: "Siguiente" }));
  await paso(p3.titulo);

  act(() => window.history.back());
  await paso(p2.titulo);
  act(() => window.history.forward());
  await paso(p3.titulo);
  act(() => window.history.back());
  await paso(p2.titulo);
  act(() => window.history.back());
  await paso(p1.titulo);
  expect(enRecorrido()).toBe(true);

  act(() => window.history.back());
  await waitFor(() => expect(enRecorrido()).toBe(false));
  // The band is gone (the home page's own invitation card may show).
  await waitFor(() => expect(screen.queryByText(/datos de ejemplo; no se guarda nada/)).toBeNull());
  expect(screen.queryAllByRole("dialog").some((x) => /Paso \d/.test(x.textContent))).toBe(false);
  expect(window.location.pathname).toBe("/studentMain");
}, 30000);

test("jump to any step: from the dots, or from the list of steps with the page each is on; arrows move", async () => {
  abrir("/recorrido/empresa", { id: 7, rol: "EMPRESA", nombre: "Real" });
  let d = await paso("Recorrido con datos de ejemplo");
  fireEvent.click(within(d).getByRole("button", { name: "Paso 5: Reservas" }));
  d = await paso("Reservas");
  expect(within(d).getByRole("button", { name: "Paso 5: Reservas" })).toHaveAttribute("aria-current", "step");
  expect(within(d).getByText("Paso 5 de 9")).toBeInTheDocument();

  fireEvent.click(within(d).getByRole("button", { name: /Paso 5 de 9/ }));
  const lista = within(d).getByRole("list", { name: "Todos los pasos" });
  expect(within(lista).getByRole("button", { name: /Alumnos disponibles/ })).toHaveTextContent("Alumnos disponibles");
  fireEvent.click(within(lista).getByRole("button", { name: /Alumnos disponibles/ }));
  await paso("Alumnos disponibles");
  await waitFor(() => expect(window.location.pathname).toBe("/alumnos"));

  fireEvent.keyDown(document.body, { key: "ArrowLeft" });
  await paso("Documentos");
  await waitFor(() => expect(window.location.pathname).toBe("/companyMain"));
  fireEvent.keyDown(document.body, { key: "ArrowRight" });
  await paso("Alumnos disponibles");
}, 30000);

test("each role takes its own tour; administrators choose any", async () => {
  const { unmount } = abrir("/recorrido/empresa", { id: 9, rol: "COORDINADOR", nombre: "Real" });
  await paso("Recorrido con datos de ejemplo");
  expect(screen.getByRole("region", { name: "Recorrido guiado" })).toHaveTextContent("Recorrido · Coordinación");
  unmount();
  act(() => {
    terminarRecorrido();
  });

  abrir("/recorrido", { id: 1, rol: "ADMINISTRADOR", nombre: "Real" });
  expect(await screen.findByRole("heading", { name: "Recorrido guiado" })).toBeInTheDocument();
  for (const t of ["Alumno", "Empresa", "Coordinación", "Administración"]) {
    expect(screen.getByRole("link", { name: `Ver el recorrido de ${t}` })).toBeInTheDocument();
  }
  fireEvent.click(screen.getByRole("link", { name: "Ver el recorrido de Empresa" }));
  await paso("Recorrido con datos de ejemplo");
  expect(screen.getByRole("region", { name: "Recorrido guiado" })).toHaveTextContent("Recorrido · Empresa");
}, 30000);

test("the invitation shows once: «Ahora no» puts it away for good", () => {
  iniciarSesion({ id: 7, rol: "EMPRESA", nombre: "ACME" });
  const { unmount } = renderPagina(<Invitacion />);
  expect(screen.getByRole("link", { name: "Hacer el recorrido" })).toHaveAttribute("href", "/recorrido/empresa");
  fireEvent.click(screen.getByRole("button", { name: "No mostrar más esta invitación" }));
  expect(screen.queryByRole("region", { name: "Recorrido guiado" })).toBeNull();
  unmount();
  renderPagina(<Invitacion />);
  expect(screen.queryByText(/Es tu primera vez/)).toBeNull();
});
