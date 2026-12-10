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

  fireEvent.click(within(await paso("Ya lo tienes")).getByRole("button", { name: "Terminar" }));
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

test("Esc closes the guide and keeps the samples; the band brings it back; «Salir del recorrido» returns to where it started", async () => {
  abrir("/recorrido/coordinacion", { id: 9, rol: "COORDINADOR", nombre: "Real" });
  const d = await paso("Recorrido con datos de ejemplo");
  fireEvent.keyDown(d, { key: "ArrowRight" });
  const d2 = await paso("El panel");
  fireEvent.keyDown(d2, { key: "Escape" });
  await waitFor(() => expect(screen.queryAllByRole("dialog").some((x) => /Paso \d/.test(x.textContent))).toBe(false));
  const banda = screen.getByRole("region", { name: "Recorrido guiado" });
  fireEvent.click(within(banda).getByRole("button", { name: "Ver la guía" }));
  expect(await paso("El panel")).toBeInTheDocument();
  fireEvent.keyDown(await paso("El panel"), { key: "Escape" });
  fireEvent.click(within(banda).getByRole("button", { name: "Salir del recorrido" }));
  expect(enRecorrido()).toBe(false);
  await waitFor(() => expect(window.location.pathname).toBe("/panel"));
  await waitFor(() => expect(servidor).toHaveBeenCalled()); // the real panel loads again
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
