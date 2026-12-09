// Direct edits from a form that may have been open for a while (staff editing a
// student's or a company's data). The form sends every field, so a plain
// "diff against the live row" would quietly put back the old value of a field
// that someone else corrected after the form was opened.
//
// With `esperado` (the values the form was loaded with) only the fields the
// user actually changed are applied. A field changed both here and by someone
// else since then is a conflict (409), unless both chose the same value.
// Without `esperado` (older clients) every field is applied, as before.
//
//   diff(base, propuesto)           → fields of propuesto that differ from base
//   conflictos(base, live, cambios) → [{ field, original, actual, solicitado }]
//                                     for the fields where live differs from base
function resolverEdicion({ esperado, propuesto, live, diff, conflictos }) {
  if (!esperado) return { aplicar: propuesto, conflictos: [] };
  const aplicar = diff(esperado, propuesto);
  const choques = conflictos(esperado, live, aplicar).filter(
    (c) => Object.keys(diff({ [c.field]: live[c.field] }, { [c.field]: aplicar[c.field] })).length > 0,
  );
  return { aplicar, conflictos: choques };
}

const MENSAJE_CONFLICTO =
  "Otra persona ha cambiado estos datos mientras los editabas. Revisa los valores actuales y vuelve a guardar.";

module.exports = { resolverEdicion, MENSAJE_CONFLICTO };
