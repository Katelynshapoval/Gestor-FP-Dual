import { useConfirm } from "../feedback/ToastProvider.jsx";

// Phase F: closing a dialog with unsaved input asks first (Escape, the overlay,
// the close button and «Cancelar» alike). Returns the function to pass as the
// dialog's onClose. `cambios` is true while something typed would be lost.
export default function useCerrarConCambios(cambios, onClose) {
  const confirm = useConfirm();
  return async () => {
    if (cambios) {
      const ok = await confirm({
        title: "Descartar cambios",
        message: "Hay cambios sin guardar. Si cierras, se perderán.",
        confirmLabel: "Descartar",
        cancelLabel: "Seguir editando",
      });
      if (!ok) return;
    }
    onClose?.();
  };
}
