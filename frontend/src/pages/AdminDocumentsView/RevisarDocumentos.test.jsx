// «Revisar uno a uno»: the documents waiting for validation one after another,
// a decision moving on to the next, undo putting it back, and the summary.
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import Seguimiento from "./Seguimiento.jsx";
import { iniciarSesion, renderPagina, simularApi, terminarAviso } from "../../testUtils";

const doc = (id, extra) => ({
  clave: "CV", nombre: "CV", contexto: "solicitud_alumno", id_documento: id, id_solicitud_alumno: 40 + id,
  alumno: `Alumno ${id}`, especialidad: "Joyería", convocatoria: "2026/2027", estado_operativo: "PENDIENTE_VALIDACION",
  estado_operativo_label: "Pendiente de validar", accion_pendiente_de: ["CENTRO"], firmas: [], puede_ver: true,
  puede_revisar: true, ...extra,
});
const pagina = (items, porRevisar = items.length) => ({
  items,
  pagination: { page: 1, pageSize: 50, totalItems: items.length, totalPages: items.length ? 1 : 0 },
  summary: { total: items.length, porRevisar },
  filtros: { convocatorias: [], documentos: [], estados: [], acciones: [] },
});

beforeEach(() => iniciarSesion({ id: 1, rol: "ADMINISTRADOR" }));

const abrir = async () => {
  fireEvent.click(await screen.findByRole("button", { name: "Revisar uno a uno" }));
  return screen.findByRole("dialog", { name: "Revisar documentos" });
};

test("the bar says how many wait; the queue asks only for those, with the list's filters", async () => {
  const { llamadas } = simularApi({
    "GET /documentos/seguimiento": pagina([doc(1), doc(2), doc(3, { puede_revisar: false })], 2),
    "GET /documentos/:id/descargar": {},
  });
  renderPagina(<Seguimiento />, { ruta: "/?empresa=ACME" });
  expect(await screen.findByText("2 documentos esperan tu validación.")).toBeInTheDocument();
  const dialogo = await abrir();
  expect(await within(dialogo).findByText("1 de 2")).toBeInTheDocument();
  const cola = llamadas.filter((l) => l.path === "/documentos/seguimiento").map((l) => new URL(l.url, "http://x").searchParams).at(-1);
  expect(cola.get("estado")).toBe("PENDIENTE_VALIDACION");
  expect(cola.get("empresa")).toBe("ACME");
  expect(cola.get("pageSize")).toBe("50");
  expect(within(dialogo).getByText("Alumno 1")).toBeInTheDocument();
});

test("validating moves to the next; undo puts it back; the end shows a summary", async () => {
  const { llamadas } = simularApi({
    "GET /documentos/seguimiento": pagina([doc(1), doc(2)]),
    "GET /documentos/:id/descargar": {},
    "POST /documentos/:id/validar": { message: "ok" },
    "POST /documentos/:id/rechazar": { message: "ok" },
  });
  renderPagina(<Seguimiento />);
  const dialogo = await abrir();
  await within(dialogo).findByText("Alumno 1");

  fireEvent.click(within(dialogo).getByRole("button", { name: "Validar" }));
  expect(await within(dialogo).findByText("Alumno 2")).toBeInTheDocument();
  expect(within(dialogo).getByText("1 por decidir de 2")).toBeInTheDocument();

  // Undo from the notice: Alumno 1 is to decide again, nothing was sent.
  fireEvent.click(screen.getByRole("button", { name: "Deshacer" }));
  await waitFor(() => expect(within(dialogo).getByText("2 por decidir de 2")).toBeInTheDocument());
  expect(llamadas.some((l) => l.method === "POST")).toBe(false);

  // Reject with a suggested reason (R opens the box), then validate the other one.
  fireEvent.keyDown(document.body, { key: "r" });
  fireEvent.click(within(dialogo).getByRole("button", { name: "No se lee bien" }));
  expect(within(dialogo).getByLabelText("Motivo del rechazo")).toHaveValue("No se lee bien.");
  fireEvent.click(within(dialogo).getByRole("button", { name: "Rechazar documento" }));
  expect(await within(dialogo).findByText("Alumno 1")).toBeInTheDocument();
  fireEvent.keyDown(document.body, { key: "v" });

  expect(await within(dialogo).findByText("Revisión terminada")).toBeInTheDocument();
  expect(within(dialogo).getByText("validado").nextSibling).toHaveTextContent("1");
  expect(within(dialogo).getByText("rechazado").nextSibling).toHaveTextContent("1");

  // Each decision is sent when its notice ends.
  await terminarAviso("Documento «CV» rechazado correctamente.");
  await waitFor(() => expect(llamadas.some((l) => l.path === "/documentos/2/rechazar" && l.body.motivo === "No se lee bien.")).toBe(true));
});

test("arrows move without deciding; nothing to review says so", async () => {
  simularApi({ "GET /documentos/seguimiento": pagina([doc(1), doc(2)]), "GET /documentos/:id/descargar": {} });
  renderPagina(<Seguimiento />);
  const dialogo = await abrir();
  await within(dialogo).findByText("Alumno 1");
  fireEvent.keyDown(document.body, { key: "ArrowRight" });
  expect(await within(dialogo).findByText("Alumno 2")).toBeInTheDocument();
  fireEvent.click(within(dialogo).getByRole("button", { name: "Documento anterior" }));
  expect(await within(dialogo).findByText("Alumno 1")).toBeInTheDocument();
  fireEvent.click(within(dialogo).getByRole("button", { name: "Saltar por ahora" }));
  expect(await within(dialogo).findByText("Alumno 2")).toBeInTheDocument();
  expect(within(dialogo).getByText("2 por decidir de 2")).toBeInTheDocument();
});

test("no bar when nothing waits for this reviewer", async () => {
  simularApi({ "GET /documentos/seguimiento": pagina([doc(1, { puede_revisar: false })], 0) });
  renderPagina(<Seguimiento />);
  expect(await screen.findByText("Alumno 1", { exact: false })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Revisar uno a uno" })).not.toBeInTheDocument();
});

test("the same bar shows what waits for the centre's signature, signing first", async () => {
  simularApi({
    "GET /documentos/seguimiento": pagina([doc(1), doc(2), doc(3)]),
    "GET /documentos/pendientes-firma": { items: [{ id_documento: 7 }, { id_documento: 8 }] },
  });
  renderPagina(<Seguimiento />);
  expect(await screen.findByText("2 documentos esperan tu firma y 3 tu validación.")).toBeInTheDocument();
  const firmar = screen.getByRole("button", { name: "Firmar 2 documentos" });
  const revisar = screen.getByRole("button", { name: "Revisar uno a uno" });
  expect(firmar.compareDocumentPosition(revisar) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});

test("with nothing to validate, the bar is only about signing", async () => {
  simularApi({
    "GET /documentos/seguimiento": pagina([doc(1, { puede_revisar: false })], 0),
    "GET /documentos/pendientes-firma": { items: [{ id_documento: 7 }] },
  });
  renderPagina(<Seguimiento />);
  expect(await screen.findByText("1 documento espera tu firma.")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Firmar 1 documento" })).toHaveClass("btn-primary");
  expect(screen.queryByRole("button", { name: "Revisar uno a uno" })).not.toBeInTheDocument();
});
