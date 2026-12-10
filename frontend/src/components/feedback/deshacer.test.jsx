// Phase F: «Deshacer» toasts. A held-back action runs when the toast ends (time
// out, closed, page closing) and never after «Deshacer». Cancelling a
// reservation waits behind one; validating a document can be taken back.
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { useToast } from "./ToastProvider.jsx";
import { cancelarConDeshacer } from "../../utils/cancelarReserva.js";
import { avisarValidado } from "../../utils/validarDocumento.js";
import { iniciarSesion, renderPagina, simularApi, terminarAviso } from "../../testUtils";

beforeEach(() => iniciarSesion({ id: 1, rol: "ADMINISTRADOR" }));

function Boton({ etiqueta, hacer }) {
  const toast = useToast();
  return <button type="button" onClick={() => hacer(toast)}>{etiqueta}</button>;
}

describe("toast with «Deshacer»", () => {
  afterEach(() => vi.useRealTimers());

  test("runs the action when the time is up; paused while the pointer is over it", () => {
    vi.useFakeTimers();
    const onFin = vi.fn();
    renderPagina(<Boton etiqueta="ir" hacer={(t) => t.conDeshacer("Se hará", { onDeshacer: vi.fn(), onFin })} />);
    fireEvent.click(screen.getByRole("button", { name: "ir" }));
    const aviso = screen.getByText("Se hará").closest(".toast");
    fireEvent.mouseEnter(aviso);
    act(() => vi.advanceTimersByTime(20000));
    expect(onFin).not.toHaveBeenCalled();
    fireEvent.mouseLeave(aviso);
    act(() => vi.advanceTimersByTime(8000));
    expect(onFin).toHaveBeenCalledWith({ alSalir: false });
    expect(screen.queryByText("Se hará")).toBeNull();
  });

  test("«Deshacer» runs the undo and never the action", () => {
    vi.useFakeTimers();
    const onFin = vi.fn();
    const onDeshacer = vi.fn();
    renderPagina(<Boton etiqueta="ir" hacer={(t) => t.conDeshacer("Se hará", { onDeshacer, onFin })} />);
    fireEvent.click(screen.getByRole("button", { name: "ir" }));
    fireEvent.click(screen.getByRole("button", { name: "Deshacer" }));
    act(() => vi.advanceTimersByTime(20000));
    expect(onDeshacer).toHaveBeenCalledTimes(1);
    expect(onFin).not.toHaveBeenCalled();
  });

  test("closing the page runs what is still waiting, marked as leaving", () => {
    const onFin = vi.fn();
    renderPagina(<Boton etiqueta="ir" hacer={(t) => t.conDeshacer("Se hará", { onDeshacer: vi.fn(), onFin })} />);
    fireEvent.click(screen.getByRole("button", { name: "ir" }));
    window.dispatchEvent(new Event("pagehide"));
    expect(onFin).toHaveBeenCalledWith({ alSalir: true });
  });

  test("other toasts never push one with «Deshacer» out", () => {
    const onFin = vi.fn();
    renderPagina(
      <Boton
        etiqueta="ir"
        hacer={(t) => {
          t.conDeshacer("Se hará", { onDeshacer: vi.fn(), onFin });
          for (let i = 0; i < 6; i++) t.info(`Aviso ${i}`);
        }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "ir" }));
    expect(screen.getByText("Se hará")).toBeInTheDocument();
    expect(onFin).not.toHaveBeenCalled();
  });
});

describe("cancelling a reservation", () => {
  test("nothing is sent until the toast ends; a second cancel of the same one waits", async () => {
    const { llamadas } = simularApi({ "POST /reservas/5/cancelar-admin": { message: "Reserva cancelada correctamente." } });
    const onHecho = vi.fn();
    const cancelar = (t) => cancelarConDeshacer(t, { idReserva: 5, via: "cancelar-admin", motivo: "Renuncia", alumno: "Ana", onHecho });
    renderPagina(<Boton etiqueta="cancelar" hacer={cancelar} />);
    fireEvent.click(screen.getByRole("button", { name: "cancelar" }));
    fireEvent.click(screen.getByRole("button", { name: "cancelar" }));
    expect(await screen.findByText("Esta reserva ya se está cancelando.")).toBeInTheDocument();
    expect(llamadas).toHaveLength(0);
    await terminarAviso("Reserva de Ana: se cancela en unos segundos.");
    expect(await screen.findByText("Reserva cancelada correctamente.")).toBeInTheDocument();
    expect(llamadas.map((l) => [l.path, l.body])).toEqual([["/reservas/5/cancelar-admin", { motivo: "Renuncia" }]]);
    expect(onHecho).toHaveBeenCalled();
  });

  test("when the page closes while waiting, it is sent with keepalive", () => {
    const { llamadas } = simularApi({ "POST /reservas/5/cancelar": {} });
    renderPagina(<Boton etiqueta="cancelar" hacer={(t) => cancelarConDeshacer(t, { idReserva: 5, motivo: "Ya no" })} />);
    fireEvent.click(screen.getByRole("button", { name: "cancelar" }));
    window.dispatchEvent(new Event("pagehide"));
    expect(llamadas).toHaveLength(1);
    expect(global.fetch.mock.calls[0][1].keepalive).toBe(true);
    expect(llamadas[0].body).toEqual({ motivo: "Ya no" });
  });
});

describe("validating a document", () => {
  test("«Deshacer» takes the validation back and reloads", async () => {
    const { llamadas } = simularApi({ "POST /documentos/50/retirar-validacion": { message: "Validación retirada: Anexo II vuelve a revisión." } });
    const onHecho = vi.fn();
    renderPagina(<Boton etiqueta="validado" hacer={(t) => avisarValidado(t, { idDocumento: 50, mensaje: "Documento validado correctamente.", onHecho })} />);
    fireEvent.click(screen.getByRole("button", { name: "validado" }));
    const aviso = screen.getByText("Documento validado correctamente.").closest(".toast");
    fireEvent.click(within(aviso).getByRole("button", { name: "Deshacer" }));
    expect(await screen.findByText("Validación retirada: Anexo II vuelve a revisión.")).toBeInTheDocument();
    expect(llamadas.map((l) => l.path)).toEqual(["/documentos/50/retirar-validacion"]);
    await waitFor(() => expect(onHecho).toHaveBeenCalled());
  });

  test("a refusal (something now rests on it) is shown as it comes", async () => {
    simularApi({
      "POST /documentos/50/retirar-validacion": { status: 409, body: { error: "La reserva ya se confirmó con este documento validado.", code: "RESERVA_CONFIRMADA" } },
    });
    renderPagina(<Boton etiqueta="validado" hacer={(t) => avisarValidado(t, { idDocumento: 50 })} />);
    fireEvent.click(screen.getByRole("button", { name: "validado" }));
    fireEvent.click(screen.getByRole("button", { name: "Deshacer" }));
    expect(await screen.findByText(/La reserva ya se confirmó con este documento validado\. Hemos actualizado/)).toBeInTheDocument();
  });
});
