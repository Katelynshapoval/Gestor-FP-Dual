import { act, render, screen } from "@testing-library/react";
import AvisoConexion from "./AvisoConexion.jsx";
import { SERVIDOR_CAIDO_EVENT } from "../../utils/api.js";

describe("connection bar", () => {
  afterEach(() => vi.restoreAllMocks());

  test("hidden while all is well; says the server is down and comes back by itself", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("{}", { status: 200 }));
    render(<AvisoConexion />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    act(() => window.dispatchEvent(new Event(SERVIDOR_CAIDO_EVENT)));
    expect(screen.getByRole("status")).toHaveTextContent("El servidor no responde.");
    expect(screen.getByRole("status")).toHaveTextContent("Lo que estás haciendo no se pierde");

    await act(async () => screen.getByRole("button", { name: "Reintentar ahora" }).click());
    expect(fetchMock).toHaveBeenCalled();
    expect(await screen.findByText("Conexión recuperada. Ya puedes seguir.")).toBeInTheDocument();
  });

  test("offline", () => {
    render(<AvisoConexion />);
    act(() => window.dispatchEvent(new Event("offline")));
    expect(screen.getByRole("status")).toHaveTextContent("Sin conexión a internet.");
  });
});
