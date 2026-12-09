// Conflict helpers: 409 detection and message, and reloading a stale edit form.
import { esConflicto, mensajeConflicto } from "./api.js";
import { avisoDatosCambiados, fusionarConActual } from "./edicion.js";

test("esConflicto: only a 409", () => {
  expect(esConflicto({ status: 409 })).toBe(true);
  expect(esConflicto({ status: 400 })).toBe(false);
  expect(esConflicto(null)).toBe(false);
});

test("mensajeConflicto: the backend's message, then what the screen did", () => {
  expect(mensajeConflicto(new Error("Ya no quedan plazas libres en esta oferta."))).toBe(
    "Ya no quedan plazas libres en esta oferta. Hemos actualizado la información.",
  );
  expect(mensajeConflicto({})).toBe("Estos datos acaban de cambiar. Hemos actualizado la información.");
});

test("fusionarConActual: current values, keeping only what this user edited", () => {
  const inicial = { email: "a@x.es", tel: "600", transportes: [1] };
  const form = { email: "a@x.es", tel: "611", transportes: [1, 2] };
  const actual = { email: "b@x.es", tel: "600", transportes: [1] };
  expect(fusionarConActual(form, inicial, actual)).toEqual({ email: "b@x.es", tel: "611", transportes: [1, 2] });
});

test("avisoDatosCambiados: lists the fields both people changed", () => {
  const err = { message: "Otra persona ha cambiado estos datos.", body: { conflictos: [{ field: "cp", label: "Código postal" }, { field: "web" }] } };
  expect(avisoDatosCambiados(err)).toBe("Otra persona ha cambiado estos datos. Campos: Código postal, web.");
  expect(avisoDatosCambiados({ message: "X." })).toBe("X.");
});
