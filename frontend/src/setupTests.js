// Test setup (Vitest): DOM matchers such as toBeInTheDocument.
import "@testing-library/jest-dom";
import { configure } from "@testing-library/react";

// Pages and the signing dialog are fetched on demand (paginas.js). The first
// time, the test runner compiles them, which under a full parallel run can
// take more than findBy's default second.
configure({ asyncUtilTimeout: 4000 });

// Each test starts with an empty cache of GET answers (utils/api.js).
import { vaciarCache } from "./utils/api.js";
afterEach(() => vaciarCache());

// jsdom does not lay out pages, so it has no scrollIntoView; lists call it to
// keep the selected row visible.
if (!Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = function scrollIntoView() {};
}

// jsdom has no object URLs; the PDF viewer turns downloaded files into one.
if (!URL.createObjectURL) URL.createObjectURL = () => "blob:prueba";
if (!URL.revokeObjectURL) URL.revokeObjectURL = () => {};
