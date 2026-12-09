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
    expect(screen.getByRole("alert")).toHaveTextContent("No se ha podido mostrar esta página.");
    expect(screen.getByRole("button", { name: "Volver a cargar" })).toBeInTheDocument();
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
