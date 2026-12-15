// Stops the page behind a dialog, menu or the guided tour from scrolling.
//
// The lock goes on <html>, never on <body>: the stylesheet gives <html> its
// own overflow, so `body { overflow: hidden }` turned the body into a scroll
// box of its own and the sticky header and sidebar scrolled away with the page
// (the page "jumped up" whenever a dialog opened). The scrollbar's space is
// kept, so nothing shifts sideways either.
//
// Locks nest (a dialog over the menu or the tour): the page scrolls again when
// the last one is released. Returns the function that releases this lock.
let abiertos = 0;
let antes = null;

export function bloquearScroll() {
  const html = document.documentElement;
  if (abiertos === 0) {
    antes = [html.style.overflow, html.style.scrollbarGutter];
    html.style.scrollbarGutter = "stable";
    html.style.overflow = "hidden";
  }
  abiertos += 1;
  let soltado = false;
  return () => {
    if (soltado) return;
    soltado = true;
    abiertos -= 1;
    if (abiertos === 0 && antes) {
      [html.style.overflow, html.style.scrollbarGutter] = antes;
      antes = null;
    }
  };
}
