import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import TutorAssignSelect from "./TutorAssignSelect.jsx";
import { iniciarSesion, renderPagina, simularApi } from "../testUtils.jsx";

describe("TutorAssignSelect", () => {
  beforeEach(() => iniciarSesion({ rol: "EMPRESA", nombre: "ACME" }));

  it("a tutor deactivated meanwhile: warns, reloads the tutors and the reservation", async () => {
    let tutores = [{ id_empresa_tutor: 5, nombre: "Luis Gil" }];
    const api = simularApi({
      "GET /tutores/empresa/:id": () => tutores,
      "PATCH /reservas/:id/tutor": () => {
        tutores = [];
        return { status: 409, body: { error: "Este tutor se acaba de desactivar: elige otro.", code: "TUTOR_INACTIVO" } };
      },
    });
    const onAssigned = vi.fn();
    renderPagina(<TutorAssignSelect idReserva={3} idEmpresa={100} idEmpresaTutor={null} onAssigned={onAssigned} />);

    const select = await screen.findByLabelText("Tutor de empresa");
    await screen.findByRole("option", { name: "Luis Gil" });
    await userEvent.selectOptions(select, "5");

    expect(await screen.findByText(/Este tutor se acaba de desactivar: elige otro\. Hemos actualizado la información\./)).toBeInTheDocument();
    expect(onAssigned).toHaveBeenCalledWith(null);
    await waitFor(() => expect(screen.queryByRole("option", { name: "Luis Gil" })).not.toBeInTheDocument());
    expect(select).toHaveValue("");
    expect(api.llamadas.filter((c) => c.method === "GET").length).toBe(2);
  });
});
