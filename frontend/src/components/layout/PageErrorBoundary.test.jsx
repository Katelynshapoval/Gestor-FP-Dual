import { render, screen } from "@testing-library/react";
import PageErrorBoundary from "./PageErrorBoundary.jsx";

const Rota = () => {
  throw new Error("datos inesperados");
};

describe("PageErrorBoundary", () => {
  beforeEach(() => vi.spyOn(console, "error").mockImplementation(() => {}));
  afterEach(() => vi.restoreAllMocks());

  it("shows a way out instead of a blank window when a page fails", () => {
    render(
      <PageErrorBoundary resetKey="/alumnos">
        <Rota />
      </PageErrorBoundary>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("No se ha podido mostrar esta página");
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Volver a cargar" })).toBeInTheDocument();
    // A reference the user can quote to the centre, also written to the console.
    expect(screen.getByText(/^\d{8}-\d{4}-[0-9A-Z]{1,4}$/)).toBeInTheDocument();
  });

  it("clears the error when the user moves to another page", () => {
    const { rerender } = render(
      <PageErrorBoundary resetKey="/alumnos">
        <Rota />
      </PageErrorBoundary>,
    );
    rerender(
      <PageErrorBoundary resetKey="/empresas">
        <p>Empresas</p>
      </PageErrorBoundary>,
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByText("Empresas")).toBeInTheDocument();
  });
});
