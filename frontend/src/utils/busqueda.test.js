import { coincide, trozosResaltados } from "./busqueda.js";

const RAUL = { nombre: "Raúl Martínez Lasierra", dni: "65623205L" };
const busca = (q, r = RAUL) => coincide(q, [r.nombre], [r.dni]);

test("names match at the start of a word, not in the middle", () => {
  expect(busca("d")).toBe(false);
  expect(busca("l")).toBe(true); // Lasierra
  expect(busca("mart")).toBe(true);
  expect(busca("tinez")).toBe(false);
});

test("accents and case are ignored, and every word must match", () => {
  expect(busca("RAUL martinez")).toBe(true);
  expect(busca("raul garcia")).toBe(false);
  expect(coincide("garcia", ["Ana García"])).toBe(true);
});

test("codes (DNI, CIF, email) match anywhere, ignoring separators", () => {
  expect(busca("5623")).toBe(true);
  expect(busca("65623205l")).toBe(true);
  expect(coincide("b-1234", ["Talleres"], ["B12345678"])).toBe(true);
  expect(coincide("garcia@", [], ["ana.garcia@zaragoza.es"])).toBe(true);
});

test("an empty query matches everything", () => {
  expect(busca("  ")).toBe(true);
});

test("the highlighted parts are the matched word starts, or anywhere in a code", () => {
  expect(trozosResaltados("Raúl Martínez", "mar")).toEqual([
    { texto: "Raúl ", marcado: false },
    { texto: "Mar", marcado: true },
    { texto: "tínez", marcado: false },
  ]);
  expect(trozosResaltados("Raúl", "raul")).toEqual([{ texto: "Raúl", marcado: true }]);
  expect(trozosResaltados("65623205L", "232", { esCodigo: true })).toEqual([
    { texto: "656", marcado: false },
    { texto: "232", marcado: true },
    { texto: "05L", marcado: false },
  ]);
  expect(trozosResaltados("Lasierra", "s")).toEqual([{ texto: "Lasierra", marcado: false }]);
});
