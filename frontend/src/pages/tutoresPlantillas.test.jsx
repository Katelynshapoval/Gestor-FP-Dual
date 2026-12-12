// The company's tutors tab (add, edit, deactivate; the principal coordinator
// is never edited here) and the staff templates tab (DOCX only, the convenio
// warning and generating the missing convenios).
import { fireEvent, screen, within } from "@testing-library/react";
import TutoresEmpresa from "./CompanyView/TutoresEmpresa.jsx";
import Plantillas from "./AdminDocumentsView/Plantillas.jsx";
import { iniciarSesion, renderPagina, simularApi } from "../testUtils";

// ── Tutors ──────────────────────────────────────────────────────────────────

const TUTORES = [
  { id_empresa_tutor: 1, nombre: "Luis", email: "l@acme.test", telefono: "600", cargo: "Coordinador", activo: 1, es_coordinador: 1 },
  { id_empresa_tutor: 2, nombre: "Pepe", email: "p@acme.test", telefono: "611222333", cargo: "Tutor", dni: "", activo: 1, es_coordinador: 0 },
];

describe("tutors", () => {
  beforeEach(() => iniciarSesion({ id: 3, rol: "EMPRESA" }));

  test("the principal coordinator is shown but can only be changed through «Editar datos»", async () => {
    simularApi({ "GET /tutores/empresa": TUTORES });
    renderPagina(<TutoresEmpresa />);
    expect(await screen.findByText("Coordinador principal")).toBeInTheDocument();
    expect(screen.getByText(/Datos de la empresa › Editar datos/)).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /^Editar a/ })).toHaveLength(1, "only Pepe");
    expect(screen.getAllByRole("button", { name: "Desactivar" })).toHaveLength(1);
  });

  test("adding a tutor in a dialog: name, email, phone and DNI needed, each error under its field; a refusal is shown", async () => {
    let respuesta = { status: 409, body: { error: "Este contacto ya está registrado como tutor de la empresa." } };
    const { llamadas } = simularApi({ "GET /tutores/empresa": TUTORES, "POST /tutores/empresa": () => respuesta });
    renderPagina(<TutoresEmpresa />);
    fireEvent.click(await screen.findByRole("button", { name: "Añadir tutor" }));
    const dialogo = await screen.findByRole("dialog", { name: "Nuevo tutor" });
    const campo = (l) => within(dialogo).getByLabelText(l);
    const guardar = () => fireEvent.click(within(dialogo).getByRole("button", { name: "Añadir tutor" }));
    fireEvent.change(campo(/^Nombre/), { target: { value: "Eva" } });
    fireEvent.change(campo(/^Teléfono/), { target: { value: "622" } });
    guardar();
    expect(within(dialogo).getByText("El email es obligatorio.")).toBeInTheDocument();
    expect(within(dialogo).getByText(/9 cifras que empiece por 6, 7, 8 o 9/)).toBeInTheDocument();
    expect(campo(/^Email/)).toHaveFocus();
    expect(llamadas.some((l) => l.method === "POST")).toBe(false);
    fireEvent.change(campo(/^Teléfono/), { target: { value: "622 333 444" } });
    fireEvent.change(campo(/^DNI/), { target: { value: "12345678a" } });
    expect(campo(/^DNI/)).toHaveValue("12345678A");
    guardar();
    expect(within(dialogo).getByText(/No es un DNI\/NIE válido/)).toBeInTheDocument();
    fireEvent.change(campo(/^DNI/), { target: { value: "" } });
    fireEvent.change(campo(/^Email/), { target: { value: " Eva@Acme.test " } });
    guardar();
    expect(within(dialogo).getByText("El DNI/NIE es obligatorio: sale en el Anexo II.")).toBeInTheDocument();
    expect(campo(/^DNI/)).toHaveFocus();
    expect(llamadas.some((l) => l.method === "POST")).toBe(false);
    fireEvent.change(campo(/^DNI/), { target: { value: "12345678z" } });
    guardar();
    expect(await within(dialogo).findByRole("alert")).toHaveTextContent("Este contacto ya está registrado como tutor de la empresa.");
    respuesta = { id_empresa_tutor: 3 };
    guardar();
    expect(await screen.findByText("Tutor añadido.")).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "Nuevo tutor" })).toBeNull();
    expect(llamadas.filter((l) => l.method === "POST").at(-1).body).toMatchObject({ nombre: "Eva", email: "eva@acme.test", telefono: "622333444", dni: "12345678Z" });
    expect(llamadas.filter((l) => l.path === "/tutores/empresa" && l.method === "GET").length).toBe(2);
  });

  test("a repeated email from the server goes under the email field", async () => {
    simularApi({ "GET /tutores/empresa": TUTORES, "POST /tutores/empresa": { status: 409, body: { error: "Ya hay un tutor con ese email.", code: "EMAIL_REPETIDO" } } });
    renderPagina(<TutoresEmpresa />);
    fireEvent.click(await screen.findByRole("button", { name: "Añadir tutor" }));
    const dialogo = await screen.findByRole("dialog");
    fireEvent.change(within(dialogo).getByLabelText(/^Nombre/), { target: { value: "Eva" } });
    fireEvent.change(within(dialogo).getByLabelText(/^Email/), { target: { value: "eva@acme.test" } });
    fireEvent.change(within(dialogo).getByLabelText(/^Teléfono/), { target: { value: "622000000" } });
    fireEvent.change(within(dialogo).getByLabelText(/^DNI/), { target: { value: "12345678Z" } });
    fireEvent.click(within(dialogo).getByRole("button", { name: "Añadir tutor" }));
    expect(await within(dialogo).findByText("Ya hay un tutor con ese email.")).toBeInTheDocument();
    expect(within(dialogo).getByLabelText(/^Email/)).toHaveAttribute("aria-invalid", "true");
  });

  test("editing in a dialog sends the changed data; nothing to save without a change; a tutor without DNI must get one", async () => {
    const { llamadas } = simularApi({ "GET /tutores/empresa": TUTORES, "PATCH /tutores/2": {} });
    renderPagina(<TutoresEmpresa />);
    fireEvent.click(await screen.findByRole("button", { name: "Editar a Pepe" }));
    const dialogo = await screen.findByRole("dialog", { name: "Editar a Pepe" });
    expect(within(dialogo).getByRole("button", { name: "Guardar cambios" })).toBeDisabled();
    fireEvent.change(within(dialogo).getByDisplayValue("Tutor"), { target: { value: "Jefe de taller" } });
    fireEvent.click(within(dialogo).getByRole("button", { name: "Guardar cambios" }));
    expect(within(dialogo).getByText("El DNI/NIE es obligatorio: sale en el Anexo II.")).toBeInTheDocument();
    expect(llamadas.some((l) => l.method === "PATCH")).toBe(false);
    fireEvent.change(within(dialogo).getByLabelText(/^DNI/), { target: { value: "12345678Z" } });
    fireEvent.click(within(dialogo).getByRole("button", { name: "Guardar cambios" }));
    expect(await screen.findByText("Tutor actualizado.")).toBeInTheDocument();
    expect(llamadas.find((l) => l.method === "PATCH").body).toEqual({ nombre: "Pepe", dni: "12345678Z", email: "p@acme.test", telefono: "611222333", cargo: "Jefe de taller" });
  });

  test("a company asks the centre to make a tutor principal coordinator; while it waits, the badge shows and nobody else can be asked", async () => {
    let lista = TUTORES;
    const { llamadas } = simularApi({
      "GET /tutores/empresa": () => lista,
      "POST /tutores/2/coordinador": () => {
        lista = TUTORES.map((t) => (t.id_empresa_tutor === 2 ? { ...t, coordinador_pendiente: 1 } : t));
        return { status: 202, body: { message: "Petición enviada al centro. Cuando la apruebe, Pepe será el coordinador principal.", pendiente: true } };
      },
    });
    renderPagina(<TutoresEmpresa />);
    expect(screen.queryByRole("button", { name: "Hacer a Luis coordinador principal" })).toBeNull();
    fireEvent.click(await screen.findByRole("button", { name: "Hacer a Pepe coordinador principal" }));
    const dialogo = await screen.findByRole("dialog");
    expect(dialogo).toHaveTextContent("El centro tiene que aprobarlo");
    expect(dialogo).toHaveTextContent("Luis seguirá como tutor.");
    fireEvent.click(within(dialogo).getByRole("button", { name: "Enviar al centro" }));
    expect(await screen.findByText(/Cuando la apruebe, Pepe será el coordinador principal/)).toBeInTheDocument();
    expect(llamadas.some((l) => l.method === "POST" && l.path === "/tutores/2/coordinador")).toBe(true);
    expect(await screen.findByText("Coordinador principal: pendiente del centro")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /coordinador principal$/ })).toBeNull();
  });

  test("staff make a tutor principal coordinator at once", async () => {
    const { llamadas } = simularApi({
      "GET /tutores/empresa/100": TUTORES,
      "POST /tutores/2/coordinador": { message: "Pepe es ahora el coordinador principal.", pendiente: false },
    });
    renderPagina(<TutoresEmpresa idEmpresa={100} />);
    fireEvent.click(await screen.findByRole("button", { name: "Hacer a Pepe coordinador principal" }));
    const dialogo = await screen.findByRole("dialog");
    expect(dialogo).toHaveTextContent("Desde ahora recibirá los avisos");
    fireEvent.click(within(dialogo).getByRole("button", { name: "Hacer coordinador principal" }));
    expect(await screen.findByText("Pepe es ahora el coordinador principal.")).toBeInTheDocument();
    expect(llamadas.filter((l) => l.path === "/tutores/empresa/100").length).toBe(2);
  });

  test("deactivating asks first", async () => {
    const { llamadas } = simularApi({ "GET /tutores/empresa": TUTORES, "POST /tutores/2/desactivar": {} });
    renderPagina(<TutoresEmpresa />);
    fireEvent.click(await screen.findByRole("button", { name: "Desactivar" }));
    const dialogo = await screen.findByRole("dialog");
    expect(dialogo).toHaveTextContent("¿Desactivar a Pepe?");
    fireEvent.click(within(dialogo).getByRole("button", { name: "Desactivar" }));
    expect(await screen.findByText("Tutor desactivado.")).toBeInTheDocument();
    expect(llamadas.some((l) => l.path === "/tutores/2/desactivar")).toBe(true);
  });

  test("a tutor with students this year cannot be deactivated, and pressing it says why; an edit warns about its reservations", async () => {
    const { llamadas } = simularApi({ "GET /tutores/empresa": [TUTORES[0], { ...TUTORES[1], reservas_en_curso: 2, reservas_total: 3 }] });
    renderPagina(<TutoresEmpresa />);
    const boton = await screen.findByRole("button", { name: "Desactivar" });
    expect(screen.getByText(/Tutor de 2 alumnos este curso/)).toBeInTheDocument();
    fireEvent.click(boton);
    expect(screen.getByRole("alert")).toHaveTextContent("Todavía no se puede desactivar: es tutor de 2 alumnos este curso.");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(llamadas.some((l) => l.path.endsWith("/desactivar"))).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Entendido" }));
    expect(screen.queryByRole("alert")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Editar a Pepe" }));
    expect(within(await screen.findByRole("dialog")).getByText(/Tiene 3 reservas: el cambio se verá en todas/)).toBeInTheDocument();
  });

  test("an inactive tutor can be reactivated", async () => {
    const { llamadas } = simularApi({
      "GET /tutores/empresa": [TUTORES[0], { ...TUTORES[1], activo: 0 }],
      "POST /tutores/2/activar": {},
    });
    renderPagina(<TutoresEmpresa />);
    fireEvent.click(await screen.findByRole("button", { name: "Reactivar" }));
    expect(await screen.findByText("Tutor reactivado.")).toBeInTheDocument();
    expect(llamadas.some((l) => l.method === "POST" && l.path === "/tutores/2/activar")).toBe(true);
  });
});

describe("tutors in the staff company card", () => {
  beforeEach(() => iniciarSesion({ id: 1, rol: "ADMINISTRADOR" }));

  test("uses the company's id; the coordinator can be switched off but not edited", async () => {
    const { llamadas } = simularApi({
      "GET /tutores/empresa/100": TUTORES,
      "POST /tutores/empresa/100": { id_empresa_tutor: 3 },
      "POST /tutores/1/desactivar": {},
    });
    renderPagina(<TutoresEmpresa idEmpresa={100} />);
    expect(await screen.findByText(/se cambian en «Información» con el lápiz \(editar/)).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /^Editar a/ })).toHaveLength(1, "only Pepe");
    expect(screen.getAllByRole("button", { name: "Desactivar" })).toHaveLength(2, "the coordinator too");

    fireEvent.click(screen.getByRole("button", { name: "Añadir tutor" }));
    const dialogo = await screen.findByRole("dialog");
    fireEvent.change(within(dialogo).getByLabelText(/^Nombre/), { target: { value: "Eva" } });
    fireEvent.change(within(dialogo).getByLabelText(/^Email/), { target: { value: "eva@acme.test" } });
    fireEvent.change(within(dialogo).getByLabelText(/^Teléfono/), { target: { value: "622000000" } });
    fireEvent.change(within(dialogo).getByLabelText(/^DNI/), { target: { value: "12345678Z" } });
    fireEvent.click(within(dialogo).getByRole("button", { name: "Añadir tutor" }));
    expect(await screen.findByText("Tutor añadido.")).toBeInTheDocument();
    expect(llamadas.some((l) => l.method === "POST" && l.path === "/tutores/empresa/100")).toBe(true);
    expect(llamadas.some((l) => l.path === "/tutores/empresa")).toBe(false);
  });
});

// ── Templates ───────────────────────────────────────────────────────────────

const TIPOS = [
  { clave: "CONVENIO", nombre: "Convenio", activa: null, versiones: [] },
  { clave: "ANEXO_II", nombre: "Anexo II", activa: { id_plantilla: 4, version: 2, nombre_archivo: "a2.docx" }, versiones: [{ id_plantilla: 4, version: 2, es_activa: true }] },
];

describe("templates", () => {
  beforeEach(() => iniciarSesion({ id: 1, rol: "ADMINISTRADOR" }));

  test("without a convenio template the waiting applications are counted", async () => {
    simularApi({ "GET /documentos/plantillas": { tipos: TIPOS, convenio: { plantilla_activa: false, solicitudes_sin_convenio: 3, convocatoria: "2026/2027" } } });
    renderPagina(<Plantillas />);
    expect(await screen.findByText(/3 solicitudes de empresa esperan su convenio en la convocatoria 2026\/2027/)).toBeInTheDocument();
    expect(screen.getByText("Sin plantilla")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reemplazar" })).toBeInTheDocument();
  });

  test("upload: a file is required and must be DOCX; then it is sent with its type", async () => {
    const { llamadas } = simularApi({
      "GET /documentos/plantillas": { tipos: TIPOS, convenio: { plantilla_activa: true, solicitudes_sin_convenio: 0 } },
      "POST /documentos/plantillas": { message: "Plantilla de Convenio actualizada." },
    });
    renderPagina(<Plantillas />);
    const subir = await screen.findByRole("button", { name: "Subir plantilla" });
    fireEvent.click(subir);
    expect(await screen.findByText("Selecciona un archivo DOCX.")).toBeInTheDocument();
    const input = screen.getByLabelText("Plantilla DOCX para Convenio");
    fireEvent.change(input, { target: { files: [new File(["x"], "convenio.pdf")] } });
    fireEvent.click(subir);
    expect(await screen.findByText("La plantilla tiene que ser un archivo DOCX.")).toBeInTheDocument();
    fireEvent.change(input, { target: { files: [new File(["PK"], "convenio.docx")] } });
    fireEvent.click(subir);
    expect(await screen.findByText("Plantilla de Convenio actualizada.")).toBeInTheDocument();
    const fd = llamadas.find((l) => l.method === "POST").body;
    expect(fd.get("clave")).toBe("CONVENIO");
    expect(fd.get("archivo").name).toBe("convenio.docx");
  });

  test("missing convenios are generated after confirming; failures are listed", async () => {
    const { llamadas } = simularApi({
      "GET /documentos/plantillas": { tipos: TIPOS, convenio: { plantilla_activa: true, solicitudes_sin_convenio: 2, convocatoria: "2026/2027" } },
      "POST /documentos/convenios/generar-pendientes": { message: "1 de 2 convenios generados.", fallidos: [{ id_solicitud_empresa: 11, empresa: "Beta", error: "Faltan datos" }] },
    });
    renderPagina(<Plantillas />);
    fireEvent.click(await screen.findByRole("button", { name: "Generar convenios pendientes" }));
    const dialogo = await screen.findByRole("dialog");
    expect(dialogo).toHaveTextContent("2 solicitudes de empresa");
    fireEvent.click(within(dialogo).getByRole("button", { name: "Generar" }));
    expect(await screen.findByText("Beta: Faltan datos", { exact: false })).toBeInTheDocument();
    expect(llamadas.some((l) => l.path === "/documentos/convenios/generar-pendientes")).toBe(true);
  });

  test("a load failure can be retried", async () => {
    let fallos = 1;
    simularApi({ "GET /documentos/plantillas": () => (fallos-- > 0 ? { status: 500, body: { error: "Caída" } } : { tipos: TIPOS, convenio: null }) });
    renderPagina(<Plantillas />);
    fireEvent.click(await screen.findByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("Anexo II")).toBeInTheDocument();
  });
});
