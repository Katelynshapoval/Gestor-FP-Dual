import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, test } from "vitest";
import { TextField } from "./StepForm.jsx";

function Campo({ inicial = "" }) {
  const [valor, setValor] = useState(inicial);
  return <TextField name="telefono" label="Teléfono" type="tel" value={valor} onChange={(_, v) => setValor(v)} />;
}

const escribir = (texto) => fireEvent.change(screen.getByLabelText("Teléfono"), { target: { value: texto } });

describe("phone field", () => {
  test("a fixed +34 in front, digits only, grouped in threes as it is typed", () => {
    render(<Campo />);
    expect(screen.getByText("+34")).toBeInTheDocument();
    const campo = screen.getByLabelText("Teléfono");
    expect(campo).toHaveAttribute("inputmode", "numeric");
    escribir("6001");
    expect(campo).toHaveValue("600 1");
    escribir("600abc123456");
    expect(campo).toHaveValue("600 123 456");
  });

  test("a pasted +34 or 0034 goes; a tenth digit is not taken", () => {
    render(<Campo />);
    const campo = screen.getByLabelText("Teléfono");
    escribir("+34 634-89-71-39");
    expect(campo).toHaveValue("634 897 139");
    escribir("0034 976 30 63 00");
    expect(campo).toHaveValue("976 306 300");
    escribir("976 306 3001");
    expect(campo).toHaveValue("976 306 300");
  });

  test("a saved value is shown grouped", () => {
    render(<Campo inicial="649751505" />);
    expect(screen.getByLabelText("Teléfono")).toHaveValue("649 751 505");
  });
});
