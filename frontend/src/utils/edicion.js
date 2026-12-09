// Edit forms that may stay open while someone else saves the same record.
//
// The backend applies only the fields this form changed, compared with
// `esperado` (the values the form was opened with), and answers 409
// DATOS_CAMBIADOS when another person changed one of those same fields.
// The form is then reloaded with the current values, keeping what this user
// typed, so they can check it and save again.

const igual = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

// Current values, with the fields this user edited (form ≠ inicial) kept.
export function fusionarConActual(form, inicial, actual) {
  const out = { ...actual };
  for (const k of Object.keys(form || {})) {
    if (!igual(form[k], inicial?.[k])) out[k] = form[k];
  }
  return out;
}

// "… Campos: Email, Teléfono." from the 409 body.
export function avisoDatosCambiados(err) {
  const campos = (err?.body?.conflictos || []).map((c) => c.label || c.field).filter(Boolean);
  const base = String(err?.message || "Otra persona ha cambiado estos datos mientras los editabas.").trim();
  return campos.length ? `${base} Campos: ${campos.join(", ")}.` : base;
}
