import { useState } from "react";
import { PiArrowFatUpBold } from "react-icons/pi";

// Caps Lock while typing a password is the most common reason a right
// password is refused. The handlers go on the password input; `aviso`
// renders under it while the key is on (and only while the field is in use).
export function useBloqMayus() {
  const [activo, setActivo] = useState(false);
  const leer = (e) => {
    if (typeof e.getModifierState === "function") setActivo(e.getModifierState("CapsLock"));
  };
  return {
    activo,
    handlers: { onKeyDown: leer, onKeyUp: leer, onBlur: () => setActivo(false) },
  };
}

export function AvisoBloqMayus({ activo, id }) {
  return (
    <p id={id} role="status" className="m-0 min-h-0 text-xs font-medium text-amber-800">
      {activo && (
        <span className="mt-1.5 inline-flex items-center gap-1.5">
          <PiArrowFatUpBold aria-hidden="true" className="h-3.5 w-3.5" />
          Bloq Mayús está activado.
        </span>
      )}
    </p>
  );
}
