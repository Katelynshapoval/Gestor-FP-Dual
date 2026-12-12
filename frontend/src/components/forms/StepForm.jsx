import { formatBytes, formatearTelefono, MAX_PDF_BYTES, normalizarTelefono, problemaPdf } from "../../utils/formatValidation.js";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { PiCheckBold, PiFileArrowUpBold, PiWarningCircleBold } from "react-icons/pi";

// Building blocks for the public multi-step forms (Phase 4, D.3):
// - every field has a visible label, a required marker, an optional hint and
//   an inline error, all wired with aria-describedby / aria-invalid;
// - "Siguiente" checks only the current step, lists its errors at the top
//   (ErrorSummary) and moves focus to the first one;
// - the step heading receives focus when the step changes, so screen readers
//   announce where the user is;
// - values live in one object, so moving back and forth never loses them.

export function useStepForm({ steps, initialValues, validateStep }) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [step, setStep] = useState(0);
  // Which way the last step change went: "next" or "back" (directional slide).
  const [dir, setDir] = useState(null);
  const [dirty, setDirty] = useState(false);
  const headingRef = useRef(null);
  const firstRender = useRef(true);

  const set = useCallback((name, value) => {
    setValues((v) => ({ ...v, [name]: value }));
    setDirty(true);
    setErrors((e) => (e[name] ? { ...e, [name]: undefined } : e));
  }, []);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  const check = (index) => {
    const found = validateStep(steps[index].id, values) || {};
    const clean = Object.fromEntries(Object.entries(found).filter(([, msg]) => msg));
    setErrors(clean);
    return clean;
  };

  const next = () => {
    const found = check(step);
    if (Object.keys(found).length) {
      // Focus the summary so the list of problems is read first.
      requestAnimationFrame(() => document.getElementById("form-error-summary")?.focus());
      return false;
    }
    setDir("next");
    setStep((s) => Math.min(s + 1, steps.length - 1));
    return true;
  };

  const back = () => {
    setErrors({});
    setDir("back");
    setStep((s) => Math.max(s - 1, 0));
  };

  // Jump back from the review step to correct something.
  const goTo = (index) => {
    if (index < step) {
      setErrors({});
      setDir("back");
      setStep(index);
    }
  };

  // Before submitting, every step is checked; the first invalid one is opened.
  const validateAll = () => {
    for (let i = 0; i < steps.length; i += 1) {
      const found = Object.fromEntries(
        Object.entries(validateStep(steps[i].id, values) || {}).filter(([, m]) => m),
      );
      if (Object.keys(found).length) {
        setDir(i < step ? "back" : "next");
        setStep(i);
        setErrors(found);
        return false;
      }
    }
    return true;
  };

  const reset = () => {
    setValues(initialValues);
    setErrors({});
    setStep(0);
    setDirty(false);
  };

  // Continue a saved draft (useBorrador): the saved values over the initial
  // ones, at the saved step, or at the first earlier step that is no longer
  // complete (files and passwords are never saved, so that step comes back).
  const restore = (saved, savedStep = 0) => {
    const merged = { ...initialValues, ...saved };
    let target = Math.min(Math.max(Number(savedStep) || 0, 0), steps.length - 1);
    for (let i = 0; i < target; i += 1) {
      const found = Object.values(validateStep(steps[i].id, merged) || {}).filter(Boolean);
      if (found.length) {
        target = i;
        break;
      }
    }
    setValues(merged);
    setErrors({});
    setDir(null);
    setStep(target);
    setDirty(true);
  };

  return { values, set, errors, step, dir, steps, next, back, goTo, validateAll, reset, restore, dirty, setDirty, headingRef };
}

// Drafts of the public application forms (phase F). What has been typed is
// kept in this browser (localStorage) for 7 days, so the form can be finished
// later on the same device. Never saved: the fields in `omitir` (files, the
// signature, passwords). On opening the form with a draft the person chooses
// to continue it or start again; sending the form deletes it.
const DIAS_BORRADOR = 7;
const claveBorrador = (clave) => `fpdual_borrador_${clave}`;

function leerBorrador(clave) {
  try {
    const raw = localStorage.getItem(claveBorrador(clave));
    if (!raw) return null;
    const data = JSON.parse(raw);
    const edad = Date.now() - new Date(data.guardadoEn).getTime();
    if (!data.valores || !(edad >= 0 && edad < DIAS_BORRADOR * 864e5)) {
      localStorage.removeItem(claveBorrador(clave));
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

function quitarBorrador(clave) {
  try {
    localStorage.removeItem(claveBorrador(clave));
  } catch {
    /* storage unavailable */
  }
}

export function useBorrador(clave, form, { omitir = [], activo = true } = {}) {
  const [pendiente, setPendiente] = useState(() => leerBorrador(clave));
  const [guardadoEn, setGuardadoEn] = useState(null);
  const omitirKey = omitir.join(",");

  // Save shortly after each change, once the person has chosen what to do
  // with an earlier draft (until then that draft must not be overwritten).
  useEffect(() => {
    if (!activo || pendiente || !form.dirty) return undefined;
    const t = setTimeout(() => {
      const fuera = new Set(omitirKey ? omitirKey.split(",") : []);
      const valores = Object.fromEntries(Object.entries(form.values).filter(([k]) => !fuera.has(k)));
      const ahora = new Date().toISOString();
      try {
        localStorage.setItem(claveBorrador(clave), JSON.stringify({ v: 1, guardadoEn: ahora, paso: form.step, valores }));
        setGuardadoEn(ahora);
      } catch {
        /* storage full or blocked: the form still works, without a draft */
      }
    }, 600);
    return () => clearTimeout(t);
  }, [activo, pendiente, form.dirty, form.values, form.step, clave, omitirKey]);

  return {
    pendiente,
    guardadoEn,
    // Something typed that the draft cannot keep (a file, the signature, a password).
    pierde: omitir.some((k) => {
      const v = form.values[k];
      return Array.isArray(v) ? v.length > 0 : Boolean(v);
    }),
    continuar: () => {
      form.restore(pendiente.valores, pendiente.paso);
      setGuardadoEn(pendiente.guardadoEn);
      setPendiente(null);
    },
    empezarDeCero: () => {
      quitarBorrador(clave);
      setPendiente(null);
    },
    borrar: () => {
      quitarBorrador(clave);
      setGuardadoEn(null);
      form.reset();
    },
    // After sending: the draft has done its job.
    limpiar: () => {
      quitarBorrador(clave);
      setGuardadoEn(null);
    },
  };
}

const fechaBorrador = (iso) =>
  new Date(iso).toLocaleString("es-ES", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

// The offer to continue (above the form) or the quiet "saved" line.
export function BorradorAviso({ borrador, que = "la solicitud" }) {
  if (borrador.pendiente) {
    return (
      <div role="status" className="mb-6 rounded-lg border border-surface-200 bg-surface-50 px-4 py-3 text-sm text-charcoal-800">
        <p className="m-0">
          <strong className="font-semibold">Tienes {que} a medias</strong>, guardada en este dispositivo el{" "}
          {fechaBorrador(borrador.pendiente.guardadoEn)}. Los archivos y la contraseña no se guardan: tendrás que añadirlos de nuevo.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="btn btn-primary btn-sm" onClick={borrador.continuar}>
            Continuar donde lo dejé
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={borrador.empezarDeCero}>
            Empezar de cero
          </button>
        </div>
      </div>
    );
  }
  if (!borrador.guardadoEn) return null;
  return (
    <p className="mb-5 text-xs leading-5 text-muted">
      Se guarda lo que escribes en este dispositivo durante 7 días (sin archivos ni contraseña), para que puedas terminar más tarde.
      En un ordenador compartido,{" "}
      <button type="button" className="font-semibold text-charcoal-800 underline underline-offset-2" onClick={borrador.borrar}>
        borra lo escrito
      </button>{" "}
      al terminar.
    </p>
  );
}

// Warns before closing or reloading the tab with unsent data.
export function useUnsavedWarning(active) {
  useEffect(() => {
    if (!active) return undefined;
    const onBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [active]);
}

// Room each step needs for its name: the longest word of any name (names wrap
// between words, a word never breaks) plus the button's side padding.
const ETIQUETA_HUECO = 12;

function palabraMasLarga(medidor, titulos) {
  let max = 0;
  for (const titulo of titulos) {
    for (const palabra of titulo.split(/\s+/)) {
      medidor.textContent = palabra;
      max = Math.max(max, medidor.offsetWidth);
    }
  }
  return max;
}

// True when every step's name fits in its share of the row. Measured again on
// every resize, so the names never overlap at any width of page or dialog.
function useCabenEtiquetas(titulos) {
  const listaRef = useRef(null);
  const medidorRef = useRef(null);
  const [caben, setCaben] = useState(false);
  const clave = titulos.join("|");

  useLayoutEffect(() => {
    const lista = listaRef.current;
    const medidor = medidorRef.current;
    if (!lista || !medidor) return undefined;
    const nombres = clave.split("|");
    const medir = () => {
      const palabra = palabraMasLarga(medidor, nombres);
      setCaben(palabra > 0 && lista.clientWidth / nombres.length >= palabra + ETIQUETA_HUECO);
    };
    medir();
    if (typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(medir);
    ro.observe(lista);
    return () => ro.disconnect();
  }, [clave]);

  return { caben, listaRef, medidorRef };
}

// Numbered circles joined by a line. The step names show under the circles
// only when they fit; otherwise the "Paso X de N" line names the current step.
export const Stepper = ({ steps, current, onGoTo }) => {
  const { caben, listaRef, medidorRef } = useCabenEtiquetas(steps.map((s) => s.title));
  return (
  <nav aria-label="Pasos del formulario" className="relative mb-8 border-b border-surface-200 pb-6">
    <span
      ref={medidorRef}
      aria-hidden="true"
      className="invisible absolute left-0 top-0 whitespace-nowrap text-xs font-semibold leading-4"
    />
    <p className={`mb-4 text-sm font-semibold text-charcoal-800${caben ? " sr-only" : ""}`}>
      Paso {current + 1} de {steps.length}: {steps[current].title}
    </p>
    <ol ref={listaRef} className="flex">
      {steps.map((s, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={s.id} className="relative flex min-w-0 flex-1 flex-col items-center">
            {i < steps.length - 1 && (
              <span
                aria-hidden="true"
                className={`absolute left-1/2 top-4 h-0.5 w-full -translate-y-1/2 ${done ? "bg-brand-600" : "bg-surface-200"}`}
              />
            )}
            <button
              type="button"
              onClick={() => onGoTo(i)}
              disabled={!done}
              aria-current={active ? "step" : undefined}
              aria-label={`Paso ${i + 1}: ${s.title}${done ? " (completado, volver a este paso)" : active ? " (actual)" : ""}`}
              className="group relative z-10 flex w-full min-w-0 flex-col items-center rounded-lg px-1 outline-none focus-visible:ring-2 focus-visible:ring-charcoal-900/25 disabled:cursor-default"
            >
              <span
                className={`flex h-8 w-8 items-center justify-center rounded-full border-2 text-sm font-semibold transition-colors duration-150 ${
                  done
                    ? "border-brand-600 bg-white text-charcoal-950 group-hover:bg-surface-100"
                    : active
                      ? "border-brand-600 bg-brand-600 text-white ring-4 ring-brand-100"
                      : "border-surface-300 bg-white text-muted"
                }`}
              >
                {done ? <PiCheckBold aria-hidden="true" className="h-4 w-4" /> : i + 1}
              </span>
              <span
                className={`mt-2 max-w-[8rem] text-center text-xs leading-4 ${caben ? "block" : "hidden"} ${
                  active ? "font-semibold text-charcoal-950" : done ? "text-charcoal-700 group-hover:underline" : "text-muted"
                }`}
              >
                {s.title}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  </nav>
  );
};

// `accion`: what the person is trying to do («continuar», «guardar»).
export const ErrorSummary = ({ errors, labels, accion = "continuar" }) => {
  const entries = Object.entries(errors).filter(([, m]) => m);
  if (!entries.length) return null;
  return (
    <div
      id="form-error-summary"
      tabIndex={-1}
      role="alert"
      className="shake mb-6 rounded-lg border border-red-200 bg-red-50 px-5 py-4 text-red-900 outline-none focus-visible:ring-2 focus-visible:ring-red-400"
    >
      <p className="m-0 font-semibold">
        {entries.length === 1 ? `Revisa este campo antes de ${accion}:` : `Revisa estos ${entries.length} campos antes de ${accion}:`}
      </p>
      <ul className="mb-0 mt-2 list-disc space-y-1 pl-5 text-sm">
        {entries.map(([name, msg]) => (
          <li key={name}>
            <a
              href={`#campo-${name}`}
              className="underline"
              onClick={(e) => {
                e.preventDefault();
                document.getElementById(`campo-${name}`)?.focus();
              }}
            >
              {labels?.[name] ? `${labels[name]}: ` : ""}
              {msg}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
};

const RequiredMark = () => (
  <>
    <span aria-hidden="true" className="ml-0.5 text-charcoal-950">
      *
    </span>
    <span className="sr-only"> (obligatorio)</span>
  </>
);

function describedBy(id, hint, error) {
  return [hint && `${id}-ayuda`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
}

// The hint goes under the control, so fields side by side keep their inputs aligned.
const FieldShell = ({ id, label, required, hint, error, children, className = "" }) => (
  <div className={`field ${className}`}>
    <label htmlFor={id}>
      {label}
      {required && <RequiredMark />}
    </label>
    {children}
    {hint && (
      <p id={`${id}-ayuda`} className="mb-0 mt-1.5 text-xs leading-5 text-muted">
        {hint}
      </p>
    )}
    {error && (
      <p id={`${id}-error`} className="mb-0 mt-1.5 flex items-start gap-1.5 text-sm font-medium text-red-700">
        <PiWarningCircleBold aria-hidden="true" className="mt-0.5" />
        {error}
      </p>
    )}
  </div>
);

// `idPrefix` tells apart two forms with the same field on one page.
// A Spanish phone: a fixed "+34" in front, digits only, shown in groups of
// three as it is typed ("634 897 139"). A pasted "+34 634-89-71-39" becomes
// the same; a tenth digit is not taken. The value handed to onChange is the
// formatted text; normalizarTelefono gives the 9 digits to save.
function TelefonoInput({ name, value, onChange, className, ...rest }) {
  const ref = useRef(null);
  const cursor = useRef(null);
  const mostrado = formatearTelefono(value);

  // After a change, the cursor stays after the same digit it followed.
  useLayoutEffect(() => {
    const el = ref.current;
    if (cursor.current == null || !el || document.activeElement !== el) return;
    let pos = 0;
    for (let vistos = 0; pos < mostrado.length && vistos < cursor.current; pos += 1) {
      if (/\d/.test(mostrado[pos])) vistos += 1;
    }
    el.setSelectionRange(pos, pos);
    cursor.current = null;
  });

  const cambiar = (e) => {
    const texto = e.target.value;
    const cifras = normalizarTelefono(texto);
    if (cifras.length > 9) return;
    const prefijo = texto.replace(/\D/g, "").length - cifras.length;
    const antes = texto.slice(0, e.target.selectionStart ?? texto.length).replace(/\D/g, "").length;
    cursor.current = Math.min(Math.max(antes - prefijo, 0), cifras.length);
    onChange(name, formatearTelefono(cifras));
  };

  return (
    <div className="relative">
      <span aria-hidden="true" className="input-prefijo">
        +34
      </span>
      <input
        ref={ref}
        name={name}
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        placeholder="600 123 456"
        className={`${className} pl-14 tabular-nums`}
        value={mostrado}
        onChange={cambiar}
        {...rest}
      />
    </div>
  );
}

export const TextField = ({ name, label, value, onChange, error, hint, required, className, type = "text", idPrefix = "campo", ...rest }) => {
  const id = `${idPrefix}-${name}`;
  if (type === "tel") {
    return (
      <FieldShell id={id} label={label} required={required} hint={hint} error={error} className={className}>
        <TelefonoInput
          id={id}
          name={name}
          value={value}
          onChange={onChange}
          className={`input ${error ? "border-red-400" : ""}`}
          aria-invalid={error ? true : undefined}
          aria-required={required || undefined}
          aria-describedby={describedBy(id, hint, error)}
          {...rest}
        />
      </FieldShell>
    );
  }
  return (
    <FieldShell id={id} label={label} required={required} hint={hint} error={error} className={className}>
      <input
        id={id}
        name={name}
        type={type}
        className={`input ${error ? "border-red-400" : ""}`}
        value={value}
        onChange={(e) => onChange(name, e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-required={required || undefined}
        aria-describedby={describedBy(id, hint, error)}
        // A date's year stays at four digits (browsers allow six).
        {...(type === "date" ? { max: "9999-12-31" } : {})}
        {...rest}
      />
    </FieldShell>
  );
};

export const SelectField = ({ name, label, value, onChange, error, hint, required, options, placeholder, className, disabled, idPrefix = "campo" }) => {
  const id = `${idPrefix}-${name}`;
  return (
    <FieldShell id={id} label={label} required={required} hint={hint} error={error} className={className}>
      <select
        id={id}
        name={name}
        className={`select-input ${error ? "border-red-400" : ""}`}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(name, e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-required={required || undefined}
        aria-describedby={describedBy(id, hint, error)}
      >
        {placeholder !== false && <option value="">{placeholder || "Selecciona una opción"}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
};

// variant="segmented" shows the options side by side as one control (Sí / No).
export const RadioField = ({ name, label, value, onChange, error, hint, required, options, variant, className = "" }) => {
  const id = `campo-${name}`;
  const groupId = useId();
  const segmented = variant === "segmented";
  return (
    <fieldset className={`field ${className}`} aria-describedby={describedBy(id, hint, error)} aria-invalid={error ? true : undefined}>
      <legend id={groupId} className="mb-2 block text-sm font-semibold text-charcoal-800">
        {label}
        {required && <RequiredMark />}
      </legend>
      {hint && (
        <p id={`${id}-ayuda`} className="-mt-1 mb-2 text-xs leading-5 text-muted">
          {hint}
        </p>
      )}
      <div className={segmented ? "segmented" : "radio-group"}>
        {options.map((o, i) => (
          <label
            key={o.value}
            className={segmented ? `segmented-option ${value === o.value ? "checked" : ""}` : "radio-option"}
          >
            <input
              id={i === 0 ? id : undefined}
              type="radio"
              name={name}
              value={o.value}
              checked={value === o.value}
              onChange={(e) => onChange(name, e.target.value)}
              className={segmented ? "sr-only" : undefined}
            />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
      {error && (
        <p id={`${id}-error`} className="mb-0 mt-1.5 flex items-start gap-1.5 text-sm font-medium text-red-700">
          <span aria-hidden="true">!</span>
          {error}
        </p>
      )}
    </fieldset>
  );
};

export const FileField = ({ name, label, file, onChange, error, hint, required, accept = ".pdf,application/pdf" }) => {
  const id = `campo-${name}`;
  // A wrong or too-large file is flagged as soon as it is picked, not at the end.
  const shown = error || problemaPdf(file);
  return (
    <FieldShell
      id={id}
      label={label}
      required={required}
      hint={hint || `PDF de hasta ${formatBytes(MAX_PDF_BYTES)}.`}
      error={shown}
    >
      <label className={`file-upload ${shown ? "border-red-400" : file ? "border-green-300 bg-green-50/40" : ""}`}>
        <PiFileArrowUpBold aria-hidden="true" className="file-upload-icon" />
        <span className="file-upload-text">
          {file ? (
            <>
              {file.name} <span className="text-muted">· {formatBytes(file.size)}</span>
            </>
          ) : (
            "Seleccionar archivo PDF…"
          )}
        </span>
        <input
          id={id}
          type="file"
          accept={accept}
          className="sr-only"
          onChange={(e) => onChange(name, e.target.files?.[0] || null)}
          aria-invalid={error ? true : undefined}
          aria-required={required || undefined}
          aria-describedby={describedBy(id, hint, error)}
        />
      </label>
    </FieldShell>
  );
};

export const StepHeading = ({ headingRef, title, description }) => (
  <div className="mb-6">
    <h2 ref={headingRef} tabIndex={-1} className="form-section-title mb-1 outline-none">
      {title}
    </h2>
    {description && <p className="m-0 text-sm leading-6 text-muted">{description}</p>}
  </div>
);

// Review step: one block per step, each with a "Modificar" button.
export const ReviewSection = ({ title, rows, onEdit }) => (
  <section className="rounded-lg border border-surface-200 bg-surface-50 p-4" aria-label={title}>
    <div className="mb-3 flex items-center justify-between gap-3">
      <h3 className="m-0 text-sm font-semibold text-charcoal-950">{title}</h3>
      <button type="button" className="btn btn-ghost btn-sm" onClick={onEdit}>
        Modificar<span className="sr-only"> {title}</span>
      </button>
    </div>
    <dl className="m-0 grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
      {rows
        .filter(([, v]) => v !== null && v !== undefined && v !== "")
        .map(([k, v]) => (
          <div key={k} className="min-w-0">
            <dt className="text-xs font-medium text-muted">{k}</dt>
            <dd className="m-0 break-words text-charcoal-900">{v}</dd>
          </div>
        ))}
    </dl>
  </section>
);

export const StepNav = ({ step, total, onBack, onNext, submitting, submitLabel, onSubmit }) => (
  <div className="mt-6 flex flex-col-reverse gap-3 border-t border-surface-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
    {step > 0 ? (
      <button type="button" className="btn btn-secondary" onClick={onBack} disabled={submitting}>
        ← Anterior
      </button>
    ) : (
      <span />
    )}
    {step < total - 1 ? (
      <button type="button" className="btn btn-primary" onClick={onNext}>
        Siguiente →
      </button>
    ) : (
      <button type="button" className="btn btn-primary" onClick={onSubmit} disabled={submitting} aria-busy={submitting}>
        {submitting ? "Enviando…" : submitLabel}
      </button>
    )}
  </div>
);

export const SubmitProgress = ({ submitting, text = "Enviando la solicitud. No cierres esta página." }) =>
  submitting ? (
    <p role="status" className="mt-4 rounded-lg border border-surface-200 bg-surface-50 px-4 py-3 text-sm text-charcoal-800">
      {text}
    </p>
  ) : null;
