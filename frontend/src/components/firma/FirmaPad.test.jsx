// The hint «Firma aquí…» leaves as soon as a stroke starts (not when the
// finger lifts), and comes back when the pad is cleared.
import { act, fireEvent, render, screen } from "@testing-library/react";
import FirmaPad from "./FirmaPad.jsx";

const pads = [];
vi.mock("signature_pad", () => ({
  default: class {
    constructor() {
      this.oyentes = {};
      this.vacio = true;
      pads.push(this);
    }
    addEventListener(evento, fn) {
      this.oyentes[evento] = fn;
    }
    emitir(evento) {
      this.oyentes[evento]?.();
    }
    isEmpty() {
      return this.vacio;
    }
    toData() {
      return this.vacio ? [] : [[{ x: 1, y: 1 }]];
    }
    fromData(datos) {
      this.vacio = !datos.length;
    }
    clear() {
      this.vacio = true;
    }
    off() {}
  },
}));

const pista = () => screen.getByText("Firma aquí con el dedo, un lápiz o el ratón");

test("the hint hides when drawing starts and returns when the pad is cleared", () => {
  render(<FirmaPad />);
  const pad = pads.at(-1);
  expect(pista()).toHaveClass("opacity-100");

  act(() => pad.emitir("beginStroke"));
  expect(pista()).toHaveClass("opacity-0");

  pad.vacio = false;
  act(() => pad.emitir("endStroke"));
  expect(pista()).toHaveClass("opacity-0");

  fireEvent.click(screen.getByRole("button", { name: /Borrar/ }));
  expect(pista()).toHaveClass("opacity-100");
});

test("a touch that leaves no ink brings the hint back", () => {
  render(<FirmaPad />);
  const pad = pads.at(-1);
  act(() => pad.emitir("beginStroke"));
  act(() => pad.emitir("endStroke"));
  expect(pista()).toHaveClass("opacity-100");
});
