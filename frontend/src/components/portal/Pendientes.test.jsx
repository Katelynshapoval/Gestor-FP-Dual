import { fireEvent, render, screen } from "@testing-library/react";
import Pendientes from "./Pendientes.jsx";
import { progresoAlumno, progresoEmpresa } from "./progreso.js";

const estados = (pasos) => pasos.map((p) => `${p.label}:${p.estado}`);

test("student progress: the first step not done is the current one", () => {
  const sol = { estado_validacion: "VALIDADO" };
  expect(estados(progresoAlumno({ solicitud: sol, reservas: [] }))).toEqual([
    "Solicitud enviada:hecho",
    "Solicitud validada:hecho",
    "Reserva de una empresa:actual",
    "Anexo firmado:pendiente",
    "Plaza confirmada:pendiente",
  ]);
  const reservas = [{ estado_reserva: "PENDIENTE", documentos_resumen: { anexo: { estado_operativo: "VALIDADO" } } }];
  expect(estados(progresoAlumno({ solicitud: sol, reservas })).slice(3)).toEqual(["Anexo firmado:hecho", "Plaza confirmada:actual"]);
  expect(progresoAlumno({ solicitud: { estado_validacion: "RECHAZADO" }, reservas: [] })).toBeNull();
  expect(progresoAlumno({ solicitud: null, reservas: [] })).toBeNull();
});

test("company progress: only for the active convocatoria; cancelled reservations do not count", () => {
  const sol = { estado_validacion: "VALIDADO", convocatoria_activa: 1 };
  const reservations = [{ estado_reserva: "CONFIRMADA" }, { estado_reserva: "CANCELADA" }];
  expect(estados(progresoEmpresa({ solicitud: sol, reservations }))).toEqual([
    "Solicitud validada:hecho",
    "Alumnos reservados:hecho",
    "Anexos firmados:hecho",
    "Plazas confirmadas:hecho",
  ]);
  expect(progresoEmpresa({ solicitud: { ...sol, convocatoria_activa: 0 }, reservations })).toBeNull();
});

test("the card leads with the first task and its button; the rest are quiet rows; done items fold", () => {
  const firmar = vi.fn();
  render(
    <Pendientes
      items={[
        { key: "a", tone: "waiting", title: "El centro revisa tu solicitud." },
        { key: "b", tone: "action", title: "Firma el Anexo II.", action: { label: "Firmar el Anexo II", onClick: firmar } },
        { key: "c", tone: "done", title: "CV validado." },
      ]}
    />,
  );
  expect(screen.getByRole("status")).toHaveTextContent("1 cosa te espera.");
  fireEvent.click(screen.getByRole("button", { name: /Firmar el Anexo II/ }));
  expect(firmar).toHaveBeenCalled();
  expect(screen.getByText("El centro revisa tu solicitud.")).toBeInTheDocument();
  expect(screen.getByText("Hecho (1)")).toBeInTheDocument();
});

test("with only good news, it is the headline", () => {
  render(<Pendientes items={[{ key: "ok", tone: "done", title: "Tu plaza en ACME está confirmada." }]} />);
  expect(screen.getByText("Tu plaza en ACME está confirmada.")).toBeInTheDocument();
  expect(screen.queryByText(/^Hecho/)).toBeNull();
});
