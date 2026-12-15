import { bloquearScroll } from "./bloquearScroll.js";

const html = () => document.documentElement.style;

afterEach(() => {
  html().overflow = "";
  html().scrollbarGutter = "";
  document.body.style.overflow = "";
});

test("locks <html>, never <body>, and keeps the scrollbar's space", () => {
  const soltar = bloquearScroll();
  expect(html().overflow).toBe("hidden");
  expect(html().scrollbarGutter).toBe("stable");
  expect(document.body.style.overflow).toBe("");
  soltar();
  expect(html().overflow).toBe("");
  expect(html().scrollbarGutter).toBe("");
});

test("nested locks: the page scrolls again only when the last one is released", () => {
  const menu = bloquearScroll();
  const dialogo = bloquearScroll();
  dialogo();
  expect(html().overflow).toBe("hidden");
  dialogo();
  expect(html().overflow).toBe("hidden");
  menu();
  expect(html().overflow).toBe("");
});
