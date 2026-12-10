import { describe, expect, test } from "vitest";
import { agruparDocumentos, tipoDe } from "./MisDocumentos.jsx";

const doc = (clave, extra = {}) => ({ clave, nombre: clave, estado_operativo: "PENDIENTE_SUBIDA", ...extra });

describe("company documents grouped", () => {
  test("whose turn each document is", () => {
    expect(tipoDe(doc("A", { requiere_accion_actual: true }))).toBe("tuyo");
    expect(tipoDe(doc("A", { estado_operativo: "VALIDADO" }))).toBe("hecho");
    expect(tipoDe(doc("A", { estado_operativo: "PENDIENTE_VALIDACION" }))).toBe("espera");
  });

  test("company documents apart; one group per reservation, those needing the company first", () => {
    const { empresa, reservas } = agruparDocumentos([
      doc("CONVENIO", { estado_operativo: "VALIDADO" }),
      doc("ANEXO_XIV", { requiere_accion_actual: true }),
      doc("ANEXO_II", { id_reserva: 1, alumno: "Ana", estado_operativo: "VALIDADO" }),
      doc("ANEXO_II", { id_reserva: 2, alumno: "Zoe", estado_operativo: "VALIDADO" }),
      doc("CALENDARIO", { id_reserva: 2, alumno: "Zoe", requiere_accion_actual: true }),
    ]);
    expect(empresa.map((d) => d.clave)).toEqual(["ANEXO_XIV", "CONVENIO"]);
    expect(reservas.map((g) => g.alumno)).toEqual(["Zoe", "Ana"]);
    expect(reservas[0].docs.map((d) => d.clave)).toEqual(["CALENDARIO", "ANEXO_II"]);
  });
});
