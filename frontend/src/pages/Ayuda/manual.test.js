import { manualHtml, parseManual, searchManual } from "./manual";

const MANUAL = `# Manual de usuario

_Versión del manual: 28/10/2026._

---

<a id="indice"></a>

## Índice

1. [Introducción](#introduccion)

<a id="introduccion"></a>

## 1. Introducción

FP Dual gestiona la **Formación Profesional Dual**.

<a id="recuperar"></a>

### Recuperar la contraseña

Pulsa «¿Has olvidado tu contraseña?». Ver [plazas](#plazas).

---

<a id="empresa"></a>

## 2. Manual de empresa

<a id="plazas"></a>

### Ciclos y plazas

Cada ciclo tiene un número de plazas.
`;

describe("parseManual", () => {
  const { intro, chapters } = parseManual(MANUAL);

  test("splits numbered chapters and leaves out the title and the index", () => {
    expect(chapters.map((c) => [c.number, c.title, c.id])).toEqual([
      ["1", "Introducción", "introduccion"],
      ["2", "Manual de empresa", "empresa"],
    ]);
    expect(intro).toContain("Versión del manual");
    expect(intro).not.toContain("# Manual de usuario");
  });

  test("knows which anchors each chapter holds", () => {
    expect([...chapters[0].ids]).toEqual(["introduccion", "recuperar"]);
    expect(chapters[0].sections).toEqual([{ id: "recuperar", title: "Recuperar la contraseña" }]);
    expect(chapters[0].markdown).not.toMatch(/---\s*$/);
  });

  test("puts anchor ids on the rendered headings", () => {
    expect(manualHtml(chapters[0].markdown)).toContain('<h3 id="recuperar">Recuperar la contraseña</h3>');
  });
});

describe("searchManual", () => {
  const { chapters } = parseManual(MANUAL);

  test("finds sections ignoring accents, title matches first", () => {
    const hits = searchManual(chapters, "contrasena");
    expect(hits[0]).toMatchObject({ id: "recuperar", chapter: "1. Introducción", title: "Recuperar la contraseña" });
    expect(hits[0].snippet).toContain("olvidado tu contraseña");
  });

  test("returns nothing for an empty query", () => {
    expect(searchManual(chapters, "  ")).toEqual([]);
  });
});

describe("Solo Administración", () => {
  const md = `<a id="staff"></a>

## 5. Personal

<a id="personal"></a>

### 5.3 Personal del centro — 🔒 Solo Administración

**Crear una convocatoria** — 🔒 Solo Administración
`;
  test("the index titles drop it; headings and text get a label instead of the emoji", () => {
    const [cap] = parseManual(md).chapters;
    expect(cap.sections).toEqual([{ id: "personal", title: "5.3 Personal del centro" }]);
    const html = manualHtml(cap.markdown);
    expect(html).not.toContain("🔒");
    expect(html).toContain('<h3 id="personal">5.3 Personal del centro <span class="solo-admin">Solo Administración</span></h3>');
    expect(html).toContain('<strong>Crear una convocatoria</strong> <span class="solo-admin">Solo Administración</span>');
  });
});

test("each table sits in its own scrolling frame, also inside a list", () => {
  const html = manualHtml("1. Paso:\n\n   | Perfil | Usuario |\n   | --- | --- |\n   | Alumno | DNI |\n");
  expect(html).toMatch(/<div class="manual-tabla"><table>[\s\S]*<\/table><\/div>/);
});
