import { parsear, serializar, simplificar } from "./plantillaArbol";

const vuelta = (t) => serializar(parsear(t).nodos);

test("every kind of text comes back exactly as it was", () => {
  for (const t of [
    "",
    "Hola {{alumno}}.",
    "Hola{{#nombre}} {{nombre}}{{/nombre}},",
    "Puedes verlo{{#enlace_portal}}: {{enlace_portal}}{{/enlace_portal}}.",
    "{{#convenio_adjunto}}Adjunto.{{/convenio_adjunto}}{{^convenio_adjunto}}En el portal.{{/convenio_adjunto}}",
    "{{^motivo}}Sin motivo.{{/motivo}}",
    "{{#a}}uno {{#b}}dos{{/b}}{{^b}}tres{{/b}}\n\ncuatro{{/a}}",
    "**negrita** y [enlace](https://x.es)",
  ]) {
    expect(parsear(t).ok).toBe(true);
    expect(vuelta(t)).toBe(t);
  }
});

test("a value with words around it is a condition like any other", () => {
  expect(parsear("x{{#enlace}}: {{enlace}}{{/enlace}}").nodos[1]).toMatchObject({ t: "si", name: "enlace" });
  expect(parsear("{{#a}}x{{/a}}{{^a}}y{{/a}}").nodos[0]).toMatchObject({ t: "si", si: [{ s: "x" }], sino: [{ s: "y" }] });
});

test("values that are always there lose their «si hay», keeping the words", () => {
  const siempre = (n) => n === "enlace_portal";
  expect(simplificar("Portal FP Dual{{#enlace_portal}}: {{enlace_portal}}{{/enlace_portal}}.", siempre)).toBe(
    "Portal FP Dual: {{enlace_portal}}.",
  );
  expect(simplificar("{{#enlace_portal}}A{{/enlace_portal}}{{^enlace_portal}}B{{/enlace_portal}}", siempre)).toBe("A");
  expect(simplificar("{{#motivo}}Motivo: {{motivo}}{{/motivo}}", siempre)).toBe("{{#motivo}}Motivo: {{motivo}}{{/motivo}}");
  expect(simplificar("{{#motivo}}en {{#enlace_portal}}{{enlace_portal}}{{/enlace_portal}}{{/motivo}}", siempre)).toBe(
    "{{#motivo}}en {{enlace_portal}}{{/motivo}}",
  );
  expect(simplificar("{{#a}}abierto", siempre)).toBe("{{#a}}abierto");
});

test("an unclosed or crossed condition cannot be drawn: the page keeps the plain field", () => {
  expect(parsear("{{#a}}abierto").ok).toBe(false);
  expect(parsear("{{#a}}{{#b}}x{{/a}}{{/b}}").ok).toBe(false);
  expect(parsear("cerrado{{/a}}").ok).toBe(false);
});
