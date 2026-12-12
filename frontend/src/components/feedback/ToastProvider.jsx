import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { PiXBold } from "react-icons/pi";
import Modal from "../ui/Modal.jsx";

const FeedbackContext = createContext(null);

const DURATION = {
  success: 5000,
  info: 5000,
  warning: 7000,
  error: 7000,
};

const TOAST_CLASS = {
  success: "border-green-200 bg-green-50 text-green-800",
  error: "border-red-200 bg-red-50 text-red-800",
  warning: "border-amber-200 bg-amber-50 text-amber-900",
  info: "border-surface-200 bg-white text-charcoal-900",
};

function ToastCard({ toast, onDismiss }) {
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return undefined;
    const timer = setTimeout(() => onDismiss(toast.id), toast.duration);
    return () => clearTimeout(timer);
  }, [paused, toast.id, toast.duration, onDismiss]);

  const assertive = toast.type === "error" || toast.type === "warning";

  return (
    <div
      role={assertive ? "alert" : "status"}
      className={`pointer-events-auto flex items-start gap-3 rounded-lg border px-4 py-3 text-sm shadow-card toast ${TOAST_CLASS[toast.type] || TOAST_CLASS.info}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <p className="min-w-0 flex-1 leading-5">{toast.message}</p>
      {toast.accion && (
        <button
          type="button"
          className="-my-1 shrink-0 cursor-pointer rounded-md px-2 py-1 font-semibold underline underline-offset-2 outline-none hover:bg-black/5 focus-visible:ring-2 focus-visible:ring-charcoal-900/25"
          onClick={() => onDismiss(toast.id, "accion")}
        >
          {toast.accion.label}
        </button>
      )}
      <button
        type="button"
        className="-m-2.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-md opacity-60 outline-none transition-opacity duration-150 hover:opacity-100 focus-visible:ring-2 focus-visible:ring-charcoal-900/25"
        onClick={() => onDismiss(toast.id)}
        aria-label="Cerrar aviso"
      >
        <PiXBold aria-hidden="true" className="h-4 w-4" />
      </button>
    </div>
  );
}

// Built on the shared Modal: focus trap, Escape, stacking above other dialogs.
function ConfirmDialog({ dialog, onResolve }) {
  const cancelRef = useRef(null);
  const danger = dialog.tone === "danger";

  return (
    <Modal
      open
      onClose={() => onResolve(false)}
      title={dialog.title}
      size="sm"
      initialFocusRef={cancelRef}
      footer={
        <>
          <button ref={cancelRef} type="button" className="btn btn-secondary btn-sm" onClick={() => onResolve(false)}>
            {dialog.cancelLabel}
          </button>
          <button
            type="button"
            className={`btn btn-sm ${danger ? "btn-danger btn-danger-fill" : "btn-primary"}`}
            onClick={() => onResolve(true)}
          >
            {dialog.confirmLabel}
          </button>
        </>
      }
    >
      <p className="text-sm leading-6 text-charcoal-800">{dialog.message}</p>
    </Modal>
  );
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [dialog, setDialog] = useState(null);
  const idRef = useRef(0);
  const dialogRef = useRef(null);
  const queueRef = useRef([]);

  // Toasts with «Deshacer» (conDeshacer): what to run when the toast ends
  // without the button (time out, closed, the page closing), or with it.
  const conAccionRef = useRef(new Map());

  const dismiss = useCallback((id, como = "fin") => {
    const pendiente = conAccionRef.current.get(id);
    if (pendiente) {
      conAccionRef.current.delete(id);
      if (como === "accion") pendiente.accion.onClick();
      else pendiente.onFin?.({ alSalir: false });
    }
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const push = useCallback((type, message, { accion = null, onFin = null, duracion = null } = {}) => {
    const text = String(message || "").trim();
    if (!text) return;
    const id = ++idRef.current;
    if (accion) conAccionRef.current.set(id, { accion, onFin });
    setToasts((prev) => {
      if (!accion && prev.some((toast) => toast.type === type && toast.message === text)) return prev;
      const next = [...prev, { id, type, message: text, accion, duration: duracion || DURATION[type] || 5000 }];
      // Only plain toasts make room: one with «Deshacer» stays until it ends.
      const sobran = next.length - 4;
      if (sobran <= 0) return next;
      const fuera = new Set(next.filter((t) => !t.accion).slice(0, sobran).map((t) => t.id));
      return next.filter((t) => !fuera.has(t.id));
    });
  }, []);

  // Closing or leaving the page ends every «Deshacer» toast: its action runs
  // (with keepalive requests, see utils/api.js enviarAlSalir).
  useEffect(() => {
    const pendientes = conAccionRef.current;
    const alSalir = () => {
      for (const [id, p] of pendientes) {
        pendientes.delete(id);
        p.onFin?.({ alSalir: true });
      }
    };
    window.addEventListener("pagehide", alSalir);
    return () => {
      window.removeEventListener("pagehide", alSalir);
      alSalir();
    };
  }, []);

  const toast = useMemo(
    () => ({
      success: (message) => push("success", message),
      error: (message) => push("error", message),
      warning: (message) => push("warning", message),
      info: (message) => push("info", message),
      // A success toast with «Deshacer» (8 s, paused while the pointer is over it).
      conDeshacer: (message, { onDeshacer, onFin, duracion = 8000 }) =>
        push("success", message, { accion: { label: "Deshacer", onClick: onDeshacer }, onFin, duracion }),
    }),
    [push],
  );

  const showNextDialog = useCallback(() => {
    const next = queueRef.current.shift() || null;
    dialogRef.current = next;
    setDialog(next);
  }, []);

  const confirm = useCallback(
    (options) =>
      new Promise((resolve) => {
        queueRef.current.push({
          title: options?.title || "Confirmar",
          message: options?.message || "",
          confirmLabel: options?.confirmLabel || "Confirmar",
          cancelLabel: options?.cancelLabel || "Cancelar",
          tone: options?.tone || "danger",
          resolve,
        });
        if (!dialogRef.current) showNextDialog();
      }),
    [showNextDialog],
  );

  const resolveDialog = useCallback(
    (accepted) => {
      const current = dialogRef.current;
      if (current) current.resolve(accepted);
      dialogRef.current = null;
      showNextDialog();
    },
    [showNextDialog],
  );

  return (
    <FeedbackContext.Provider value={{ toast, confirm }}>
      {children}
      <div
        className="pointer-events-none fixed top-20 left-1/2 z-[300] flex w-[min(38rem,calc(100vw-2rem))] -translate-x-1/2 flex-col gap-2"
        role="region"
        aria-label="Notificaciones"
      >
        {toasts.map((item) => (
          <ToastCard key={item.id} toast={item} onDismiss={dismiss} />
        ))}
      </div>
      {dialog && <ConfirmDialog dialog={dialog} onResolve={resolveDialog} />}
    </FeedbackContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(FeedbackContext);
  if (!ctx) throw new Error("useToast debe usarse dentro de ToastProvider");
  return ctx.toast;
}

export function useConfirm() {
  const ctx = useContext(FeedbackContext);
  if (!ctx) throw new Error("useConfirm debe usarse dentro de ToastProvider");
  return ctx.confirm;
}
