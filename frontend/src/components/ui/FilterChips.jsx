import { PiCheckCircleBold, PiHourglassMediumBold, PiXCircleBold, PiPenNibBold } from "react-icons/pi";
import { signedBadgeClass } from "./cardStyles";

// Tone and icon per kind of count, so every page's chips read the same way.
export const CHIP = Object.freeze({
  ok: { tone: "bg-green-500/10 text-green-800", Icon: PiCheckCircleBold },
  wait: { tone: "bg-amber-100 text-amber-800", Icon: PiHourglassMediumBold },
  info: { tone: "bg-blue-50 text-blue-700", Icon: PiPenNibBold },
  bad: { tone: "bg-red-500/10 text-red-800", Icon: PiXCircleBold },
  none: { tone: "bg-surface-100 text-charcoal-700", Icon: PiXCircleBold },
  // Waiting, but not for you: grey, with the hourglass.
  others: { tone: "bg-surface-100 text-charcoal-700", Icon: PiHourglassMediumBold },
});

export const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

// Header counts that double as filters: each chip toggles its filter, and
// clicking the active one clears it. chips: [{ key, value, kind, text }].
export default function FilterChips({ chips, filters, onFilter }) {
  if (!chips.length) return null;
  return (
    <div className="flex flex-wrap gap-2 text-xs lg:justify-end">
      {chips.map(({ key, value, kind, text }) => {
        const { tone, Icon } = CHIP[kind] || CHIP.none;
        const on = filters[key] === value;
        return (
          <button
            key={`${key}-${value}`}
            type="button"
            aria-pressed={on}
            title={on ? "Quitar este filtro" : "Filtrar la lista"}
            onClick={() => onFilter(key, on ? "" : value)}
            className={`${signedBadgeClass} ${tone} cursor-pointer transition-shadow hover:ring-1 hover:ring-current focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-charcoal-900/25 ${
              on ? "ring-2 ring-current" : ""
            }`}
          >
            <Icon aria-hidden="true" /> {text}
          </button>
        );
      })}
    </div>
  );
}
