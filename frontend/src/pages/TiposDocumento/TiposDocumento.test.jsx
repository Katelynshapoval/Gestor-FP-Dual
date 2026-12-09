// Configuración › Documentos: every document grouped by what it belongs to,
// read-only (each is tied to a step of the process), with its signers and
// template; missing templates flagged. Nothing to create or edit here.
import { screen, within } from "@testing-library/react";
import TiposDocumento from "./TiposDocumento.jsx";
import { firmantesTexto } from "./tiposDocumentoTextos.js";
import { iniciarSesion, renderPagina, simularApi } from "../../testUtils";

const tipo = (extra) => ({
  clave: "ANEXO_III", nombre: "Anexo III", ambito: "reserva", generado: true,
  firma_empresa: true, firma_centro: true, firma_alumno: true, requerido: true, familia_contrato: "beca",
  activo: true, es_sistema: true, documentos: 0, plantilla: null, ...extra,
});
const TIPOS = {
  tipos: [
    tipo({ clave: "CV", nombre: "CV", ambito: "solicitud_alumno", generado: false, firma_empresa: false, firma_centro: false, firma_alumno: false, familia_contrato: null }),
    tipo({ clave: "CONVENIO", nombre: "Convenio", ambito: "solicitud_empresa", firma_alumno: false, familia_contrato: null, plantilla: { version: 3 } }),
    tipo(),
    tipo({ clave: "VIEJO", nombre: "Anexo antiguo", activo: false }),
  ],
  ambitos: [],
};

beforeEach(() => iniciarSesion({ id: 1, rol: "ADMINISTRADOR", nombre: "Admin" }));

test("documents grouped by what they belong to, read-only, missing templates flagged", async () => {
  simularApi({ "GET /tipos-documento": TIPOS });
  renderPagina(<TiposDocumento />, { ruta: "/configuracion/documentos" });
  const reserva = await screen.findByRole("region", { name: "Reserva" });
  expect(within(reserva).getByText("Anexo III")).toBeInTheDocument();
  expect(within(reserva).getByText("Solo beca")).toBeInTheDocument();
  expect(within(reserva).getByText("Obligatorio")).toBeInTheDocument();
  expect(within(reserva).getByRole("link", { name: "Falta la plantilla" })).toHaveAttribute("href", "/documentos?vista=plantillas");
  expect(within(reserva).queryByText("Anexo antiguo")).toBeNull();

  const alumno = screen.getByRole("region", { name: "Solicitud del alumno" });
  expect(within(alumno).getByText("Se sube, no se genera")).toBeInTheDocument();
  const empresa = screen.getByRole("region", { name: "Solicitud de empresa" });
  expect(within(empresa).getByText(/Plantilla versión 3/)).toBeInTheDocument();
  expect(screen.getByText(/«Anexo III» no tiene plantilla/)).toBeInTheDocument();

  expect(screen.queryByText(/del sistema/i)).toBeNull();
  expect(screen.queryByRole("button", { name: /Nuevo documento|Editar|Desactivar/ })).toBeNull();
});

test("signer wording", () => {
  expect(firmantesTexto({})).toBe("Sin firmas");
  expect(firmantesTexto({ firma_centro: true })).toBe("Firma centro");
  expect(firmantesTexto({ firma_empresa: true, firma_centro: true, firma_alumno: true })).toBe("Firman empresa, centro y alumno");
});
