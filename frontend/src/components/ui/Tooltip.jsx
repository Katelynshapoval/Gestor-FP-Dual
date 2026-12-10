import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

// Small text bubble for icon-only indicators. Opens on hover, keyboard focus
// and tap (touch screens have no hover); Escape or scrolling closes it.
// The trigger carries the text as its accessible name, so the bubble itself
// is hidden from screen readers. It is portalled with fixed positioning so
// cards with overflow-hidden never clip it.
//
// Hover waits a moment before the first bubble opens, so passing the mouse
// over a row of icons does not flash them; once one has been open, the next
// opens at once and without animation (Emil Kowalski's tooltip rule).
// Focus and tap open immediately.
const HOVER_DELAY = 350;
const WARM_FOR = 400;
let lastClosed = 0;

export default function Tooltip({ text, children, className = "" }) {
  const triggerRef = useRef(null);
  const tipRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const [instant, setInstant] = useState(false);
  const timerRef = useRef(null);

  const show = (fromHover) => {
    clearTimeout(timerRef.current);
    const warm = Date.now() - lastClosed < WARM_FOR;
    if (!fromHover || warm) {
      setInstant(warm);
      setOpen(true);
      return;
    }
    timerRef.current = setTimeout(() => {
      setInstant(false);
      setOpen(true);
    }, HOVER_DELAY);
  };
  const hide = () => {
    clearTimeout(timerRef.current);
    setOpen((was) => {
      if (was) lastClosed = Date.now();
      return false;
    });
  };
  useEffect(() => () => clearTimeout(timerRef.current), []);

  useLayoutEffect(() => {
    if (!open || !triggerRef.current || !tipRef.current) return;
    const r = triggerRef.current.getBoundingClientRect();
    const w = tipRef.current.offsetWidth;
    const h = tipRef.current.offsetHeight;
    const left = Math.min(Math.max(r.left + r.width / 2 - w / 2, 8), window.innerWidth - w - 8);
    const above = r.top - h - 8 >= 8;
    // Grow out of the trigger: origin on the edge that faces it.
    const originX = r.left + r.width / 2 - left;
    setPos({ left, top: above ? r.top - h - 8 : r.bottom + 8, origin: `${originX}px ${above ? "100%" : "0%"}` });
  }, [open, text]);

  useEffect(() => {
    if (!open) return undefined;
    const close = hide;
    const onKey = (e) => e.key === "Escape" && close();
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    document.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <span
        ref={triggerRef}
        role="img"
        tabIndex={0}
        aria-label={text}
        className={`outline-none focus-visible:ring-2 focus-visible:ring-charcoal-900/25 ${className}`}
        onMouseEnter={() => show(true)}
        onMouseLeave={hide}
        onFocus={() => show(false)}
        onBlur={hide}
        onClick={(e) => {
          e.stopPropagation();
          show(false);
        }}
      >
        {children}
      </span>
      {open &&
        createPortal(
          <div
            ref={tipRef}
            aria-hidden="true"
            data-instant={instant || undefined}
            className="tooltip pointer-events-none fixed z-[60] max-w-[16rem] rounded-md bg-charcoal-900 px-2.5 py-1.5 text-xs font-medium leading-4 text-white shadow-shell"
            style={pos ? { left: pos.left, top: pos.top, transformOrigin: pos.origin } : { left: -9999, top: -9999 }}
          >
            {text}
          </div>,
          document.body,
        )}
    </>
  );
}
