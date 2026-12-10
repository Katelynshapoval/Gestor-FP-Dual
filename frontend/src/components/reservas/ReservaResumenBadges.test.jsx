import { render, screen } from "@testing-library/react";
import ReservaResumenBadges from "./ReservaResumenBadges.jsx";

// WF-15: badges show the documents' real state, not the reservation's.
test("a confirmed reservation whose annex is not validated does not show a validated annex", () => {
  render(
    <ReservaResumenBadges
      estado="CONFIRMADA"
      resumen={{
        anexo: { clave: "ANEXO_II", estado_operativo: "PENDIENTE_GENERACION", estado_operativo_label: "Pendiente de generar" },
        calendario: { clave: "CALENDARIO", estado_operativo: "PENDIENTE_SUBIDA", estado_operativo_label: "Pendiente de subir" },
      }}
    />,
  );
  expect(screen.getByText("Confirmada")).toBeInTheDocument();
  expect(screen.getByText("Anexo II: pendiente de generar")).toBeInTheDocument();
  expect(screen.getByText("Calendario: pendiente de subir")).toBeInTheDocument();
  expect(screen.queryByText(/validado/i)).not.toBeInTheDocument();
});

test("without a contract type the annex is reported as missing the type", () => {
  render(<ReservaResumenBadges estado="PENDIENTE" resumen={{ anexo: null, calendario: null }} />);
  expect(screen.getByText("Anexo: falta tipo de contrato")).toBeInTheDocument();
});

// Staff lists: only what is missing, in words, amber when the centre has to
// act and blue when it waits on the company or the student.
test("compact mode lists only the missing steps, coloured by whose turn it is", () => {
  const { rerender } = render(
    <ReservaResumenBadges
      compact
      estado="PENDIENTE"
      resumen={{
        anexo: null,
        calendario: { clave: "CALENDARIO", estado_operativo: "PENDIENTE_SUBIDA", estado_operativo_label: "Pendiente de subir" },
      }}
    />,
  );
  const pasos = screen.getAllByRole("listitem").map((li) => li.textContent);
  expect(pasos).toEqual(["Falta el tipo de contrato", "Calendario: falta la empresa"]);
  expect(screen.getByText("Falta el tipo de contrato").className).toMatch(/amber/);
  expect(screen.getByText("Calendario: falta la empresa").className).toMatch(/blue/);

  rerender(
    <ReservaResumenBadges
      compact
      estado="CONFIRMADA"
      resumen={{
        anexo: { clave: "ANEXO_II", estado_operativo: "PENDIENTE_FIRMA", firmas_pendientes: ["ALUMNO", "GESTOR"] },
        calendario: { clave: "CALENDARIO", estado_operativo: "VALIDADO" },
      }}
    />,
  );
  // The centre is among the signers: its turn. The validated calendar is not shown.
  expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual(["Anexo II: firmar"]);

  rerender(<ReservaResumenBadges compact estado="CONFIRMADA" resumen={{ anexo: { clave: "ANEXO_II", estado_operativo: "VALIDADO" }, calendario: { clave: "CALENDARIO", estado_operativo: "VALIDADO" } }} />);
  expect(screen.getByText("Al día")).toBeInTheDocument();
  rerender(<ReservaResumenBadges compact estado="CANCELADA" resumen={{ anexo: null, calendario: null }} />);
  expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual(["Cancelada"]);
});

test("a step waiting on others names who: the company's signature", () => {
  render(
    <ReservaResumenBadges
      compact
      estado="PENDIENTE"
      showEstado={false}
      resumen={{ anexo: { clave: "ANEXO_II", estado_operativo: "PENDIENTE_FIRMA", pendiente_de: ["EMPRESA", "ALUMNO"] }, calendario: null }}
    />,
  );
  expect(screen.getByText("Anexo II: falta la firma de la empresa y del alumno")).toBeInTheDocument();
});
