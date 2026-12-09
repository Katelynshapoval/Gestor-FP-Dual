import { screen } from "@testing-library/react";
import AdjuntosCorreo from "./AdjuntosCorreo.jsx";
import { iniciarSesion, renderPagina, simularApi } from "../../testUtils.jsx";

const correo = (extra = {}) => ({
  clave: "convenio_disponible",
  version: 3,
  adjuntos: [{ id: 9, tipo: "ARCHIVO", nombre: "guia.pdf", tamano: 2048 }],
  adjuntos_fijos: [{ documento: "CONVENIO", nombre: "Convenio", plantilla_activa: { version: 2 } }],
  limites: { max_archivos: 5, max_bytes: 5 * 1024 * 1024 },
  ...extra,
});

describe("AdjuntosCorreo", () => {
  beforeEach(() => {
    iniciarSesion({ rol: "ADMINISTRADOR", nombre: "Admin" });
    simularApi({});
  });

  it("the email's own document is fixed; uploaded PDFs can be removed; there is no switch", () => {
    renderPagina(<AdjuntosCorreo correo={correo()} onCambio={() => {}} />);
    expect(screen.getByText("Convenio")).toBeInTheDocument();
    expect(screen.getByText(/Siempre se adjunta/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Quitar Convenio/ })).toBeNull();
    expect(screen.getByRole("button", { name: "Quitar guia.pdf" })).toBeInTheDocument();
    expect(screen.queryByRole("switch")).toBeNull();
    expect(screen.queryByText(/Adjuntar Convenio|Documento de la solicitud/)).toBeNull();
    expect(screen.getByRole("button", { name: /Añadir un PDF/ })).toBeEnabled();
  });

  it("warns when the fixed document has no active template", () => {
    renderPagina(
      <AdjuntosCorreo
        correo={correo({ adjuntos_fijos: [{ documento: "CONVENIO", nombre: "Convenio", plantilla_activa: null }] })}
        onCambio={() => {}}
      />,
    );
    expect(screen.getByText(/No hay ninguna plantilla activa de «Convenio»/)).toBeInTheDocument();
  });

  it("an email with no document of its own only offers uploads", () => {
    renderPagina(<AdjuntosCorreo correo={correo({ adjuntos: [], adjuntos_fijos: [] })} onCambio={() => {}} />);
    expect(screen.queryByText(/Siempre se adjunta/)).toBeNull();
    expect(screen.getByText(/Puedes añadir PDF propios: se envían igual a todos/)).toBeInTheDocument();
  });
});
