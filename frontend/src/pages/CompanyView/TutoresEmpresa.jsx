import { useCallback, useEffect, useId, useState } from "react";
import { getJSON, patchJSON, postJSON } from "../../utils/api.js";
import { useConfirm, useToast } from "../../components/feedback/ToastProvider.jsx";
import { SkeletonRows } from "../../components/ui/Loading.jsx";
import { PiEnvelopeSimpleBold, PiIdentificationCardBold, PiPhoneBold } from "react-icons/pi";
import { dniNieValido, emailValido, MENSAJE_TELEFONO, normalizarEmail, normalizarTelefono, telefonoLegible, telefonoValido } from "../../utils/formatValidation.js";
import Modal from "../../components/ui/Modal.jsx";
import { TextField } from "../../components/forms/StepForm.jsx";

const emptyForm = () => ({
  nombre: "",
  dni: "",
  email: "",
  telefono: "",
  cargo: "TUTOR EMPRESA",
});

// What is wrong with the form, field by field (the server checks the same).
function validar(form, tutores, exceptoId = null) {
  const e = {};
  if (!form.nombre.trim()) e.nombre = "El nombre es obligatorio.";
  const email = normalizarEmail(form.email);
  if (!email) e.email = "El email es obligatorio.";
  else if (!emailValido(email)) e.email = "No es un email válido (ej.: nombre@empresa.com).";
  else if (tutores.some((t) => t.id_empresa_tutor !== exceptoId && String(t.email || "").toLowerCase() === email)) {
    e.email = "Ya hay un tutor de esta empresa con ese email.";
  }
  if (!form.telefono.trim()) e.telefono = "El teléfono es obligatorio.";
  else if (!telefonoValido(form.telefono)) e.telefono = MENSAJE_TELEFONO;
  const dni = form.dni.trim().toUpperCase();
  if (!dni) e.dni = "El DNI/NIE es obligatorio: sale en el Anexo II.";
  else if (!dniNieValido(dni)) e.dni = "No es un DNI/NIE válido (8 números y letra, o X/Y/Z, 7 números y letra).";
  else if (tutores.some((t) => t.id_empresa_tutor !== exceptoId && String(t.dni || "").toUpperCase() === dni)) {
    e.dni = "Ya hay un tutor de esta empresa con ese DNI/NIE.";
  }
  return e;
}

const ORDEN = ["nombre", "cargo", "email", "telefono", "dni"];

// Adding or editing a tutor: the same dialog and the same rules.
function TutorDialog({ tutor, tutores, url, metodo, onClose, onGuardado }) {
  const formId = useId();
  const nuevo = !tutor;
  const inicial = nuevo
    ? emptyForm()
    : { nombre: tutor.nombre || "", dni: tutor.dni || "", email: tutor.email || "", telefono: tutor.telefono || "", cargo: tutor.cargo || "" };
  const [form, setForm] = useState(inicial);
  const [errores, setErrores] = useState({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const cambiado = ORDEN.some((k) => form[k].trim() !== inicial[k]);
  const total = Number(tutor?.reservas_total) || 0;
  const set = (name, value) => {
    setForm((f) => ({ ...f, [name]: name === "dni" ? value.toUpperCase() : value }));
    setErrores((e) => (e[name] ? { ...e, [name]: undefined } : e));
    setError("");
  };

  const guardar = async (event) => {
    event.preventDefault();
    const e = validar(form, tutores, tutor?.id_empresa_tutor ?? null);
    setErrores(e);
    const primero = ORDEN.find((k) => e[k]);
    if (primero) {
      document.getElementById(`tutor-${primero}`)?.focus();
      return;
    }
    setSaving(true);
    try {
      await metodo(url, {
        nombre: form.nombre.trim(),
        dni: form.dni.trim().toUpperCase(),
        email: normalizarEmail(form.email),
        telefono: normalizarTelefono(form.telefono),
        cargo: form.cargo.trim(),
      });
      setSaving(false);
      onGuardado(nuevo ? "Tutor añadido." : "Tutor actualizado.");
    } catch (err) {
      setSaving(false);
      if (err.code === "EMAIL_REPETIDO") setErrores({ email: err.message });
      else if (err.code === "DNI_REPETIDO") setErrores({ dni: err.message });
      else setError(err.message || (nuevo ? "No se ha podido añadir el tutor." : "No se ha podido guardar el tutor."));
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      busy={saving}
      size="lg"
      title={nuevo ? "Nuevo tutor" : `Editar a ${tutor.nombre}`}
      description={nuevo ? "Podrás asignarlo a las reservas de vuestros alumnos." : undefined}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </button>
          <button type="submit" form={formId} className="btn btn-primary" disabled={saving || (!nuevo && !cambiado)}>
            {saving ? "Guardando…" : nuevo ? "Añadir tutor" : "Guardar cambios"}
          </button>
        </>
      }
    >
      {total > 0 && (
        <p className="mb-4 mt-0 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Tiene {total} {total === 1 ? "reserva" : "reservas"}: el cambio se verá en todas, también en las de otros cursos, y en los documentos que se generen desde ahora (los ya generados no cambian). Si es otra persona, añádela como tutor nuevo.
        </p>
      )}
      <form id={formId} noValidate onSubmit={guardar} className="grid gap-x-4 md:grid-cols-2">
        <TextField idPrefix="tutor" name="nombre" label="Nombre y apellidos" value={form.nombre} onChange={set} error={errores.nombre}
          required maxLength={100} placeholder="María López García" autoComplete="off" />
        <TextField idPrefix="tutor" name="cargo" label="Cargo" value={form.cargo} onChange={set} error={errores.cargo}
          maxLength={100} placeholder="Responsable de formación" autoComplete="off" />
        <TextField idPrefix="tutor" name="email" label="Email" type="email" value={form.email} onChange={set} error={errores.email}
          required maxLength={100} placeholder="maria@empresa.com" autoComplete="off" spellCheck={false} />
        <TextField idPrefix="tutor" name="telefono" label="Teléfono" type="tel" value={form.telefono} onChange={set} error={errores.telefono}
          required maxLength={20} placeholder="976 123 456" autoComplete="off" />
        <TextField idPrefix="tutor" name="dni" label="DNI / NIE" value={form.dni} onChange={set} error={errores.dni}
          required maxLength={15} placeholder="12345678Z" autoComplete="off" spellCheck={false} />
        {error && (
          <p className="m-0 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 md:col-span-2" role="alert">
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}

// The company's tutors. Without idEmpresa it is the company's own portal tab;
// with it, the same list inside the staff company card (Empresas › Tutores).
// The server enforces every rule; the buttons only avoid sending what it
// would refuse (the coordinator's data, deactivating a tutor in use).
const TutoresEmpresa = ({ idEmpresa = null }) => {
  const staff = idEmpresa != null;
  const base = staff ? `/tutores/empresa/${idEmpresa}` : "/tutores/empresa";
  const toast = useToast();
  const confirm = useConfirm();
  const [tutores, setTutores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  // null: no dialog; "nuevo": adding; a tutor: editing it.
  const [dialogo, setDialogo] = useState(null);
  // The tutor whose «Desactivar» was pressed while it still has students.
  const [porQueNo, setPorQueNo] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await getJSON(base);
      setTutores(Array.isArray(data) ? data : []);
      setLoadError("");
    } catch (err) {
      setTutores([]);
      setLoadError(err.message || "No se pudieron cargar los tutores.");
    } finally {
      setLoading(false);
    }
  }, [base]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDeactivate = async (t) => {
    const accepted = await confirm({
      title: "Desactivar tutor",
      message: `¿Desactivar a ${t.nombre}? No se podrá asignar a más alumnos; sigue en las reservas antiguas y se puede reactivar.`,
      confirmLabel: "Desactivar",
    });
    if (!accepted) return;
    setSubmitting(true);
    try {
      await postJSON(`/tutores/${t.id_empresa_tutor}/desactivar`, {});
      toast.success("Tutor desactivado.");
      await load();
    } catch (err) {
      toast.error(err.message || "Error al desactivar el tutor.");
      // Someone may have assigned the tutor meanwhile: show the current counts.
      await load();
    } finally {
      setSubmitting(false);
    }
  };

  // Staff change the principal coordinator at once; a company asks and the
  // centre approves it with its other pending changes.
  const handleCoordinador = async (t, actual) => {
    const sigue = actual ? ` ${actual} seguirá como tutor.` : "";
    const accepted = await confirm({
      title: `¿Hacer a ${t.nombre} coordinador principal?`,
      message: staff
        ? `Desde ahora recibirá los avisos del portal y su nombre aparecerá en la cuenta de la empresa.${sigue}`
        : `El centro tiene que aprobarlo. Cuando lo apruebe, recibirá los avisos del portal y su nombre aparecerá en la cuenta de la empresa.${sigue}`,
      confirmLabel: staff ? "Hacer coordinador principal" : "Enviar al centro",
      tone: "primary",
    });
    if (!accepted) return;
    setSubmitting(true);
    try {
      const data = await postJSON(`/tutores/${t.id_empresa_tutor}/coordinador`, {});
      toast.success(data?.message || (staff ? "Coordinador principal cambiado." : "Petición enviada al centro."));
      await load();
    } catch (err) {
      toast.error(err.message || "No se pudo cambiar el coordinador principal.");
      await load();
    } finally {
      setSubmitting(false);
    }
  };

  const handleActivate = async (t) => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await postJSON(`/tutores/${t.id_empresa_tutor}/activar`, {});
      toast.success("Tutor reactivado.");
      await load();
    } catch (err) {
      toast.error(err.message || "Error al reactivar el tutor.");
    } finally {
      setSubmitting(false);
    }
  };

  const activos = tutores.filter((t) => Number(t.activo) === 1).length;
  const coordinadorActual = tutores.find((t) => Number(t.es_coordinador) === 1)?.nombre || "";
  const hayPeticion = tutores.some((t) => Number(t.coordinador_pendiente) === 1);

  if (loading) {
    return (
      <div className="overflow-hidden rounded-lg border border-surface-200 bg-white shadow-card">
        <SkeletonRows count={3} label="Cargando tutores…" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {staff ? (
        // Inside the staff company card: a slim row like the Reservas tab's,
        // not a second boxed header.
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0 text-sm text-muted">
            {activos} en activo, {tutores.length} en total. Solo los activos se pueden asignar a una reserva.
          </p>
          <button type="button" className="btn btn-outline-brand btn-sm shrink-0" onClick={() => setDialogo("nuevo")}>
            Añadir tutor
          </button>
        </div>
      ) : (
        <div className="form-card flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <h2 className="form-section-title mb-1">Tutores</h2>
            <p className="text-sm text-muted">
              {activos} en activo, {tutores.length} en total. El acceso al portal sigue siendo el CIF. Para cambiar de coordinador principal, pulsa «Hacer coordinador principal» en otro tutor: el centro lo aprueba.
            </p>
          </div>
          <button type="button" className="btn btn-primary shrink-0" onClick={() => setDialogo("nuevo")}>
            Añadir tutor
          </button>
        </div>
      )}

      {loadError && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
          {loadError}
        </p>
      )}

      {tutores.length === 0 && !loadError ? (
        <div className="rounded-lg border border-surface-200 bg-white px-6 py-10 text-center shadow-card">
          <p className="text-sm text-muted">Todavía no hay tutores registrados.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {tutores.map((t) => {
            const activo = Number(t.activo) === 1;
            // The principal coordinator's data changes only through «Editar datos»
            // (reviewed by the centre; staff use the pencil on the card). Staff may
            // still switch its tutor entry on and off.
            const esCoordinador = Number(t.es_coordinador) === 1;
            const puedeEditar = !esCoordinador;
            const puedeActivar = !esCoordinador || staff;
            const enCurso = Number(t.reservas_en_curso) || 0;
            const pendiente = Number(t.coordinador_pendiente) === 1;
            // Only one request at a time: while one waits, the others wait too.
            const puedeAscender = activo && !esCoordinador && !pendiente && !(hayPeticion && !staff);

            return (
              <article
                key={t.id_empresa_tutor}
                className={`flex min-w-0 flex-col overflow-hidden rounded-lg border border-surface-200 shadow-card ${
                  activo ? "bg-white" : "bg-surface-50"
                }`}
              >
                <div className="flex-1 p-5">
                <div className="min-w-0">
                  <p className={`truncate text-base font-semibold ${activo ? "text-charcoal-950" : "text-muted"}`} title={t.nombre || undefined}>
                    {t.nombre}
                  </p>
                  {t.cargo && <p className="m-0 mt-0.5 truncate text-sm text-muted" title={t.cargo}>{t.cargo}</p>}
                  {(esCoordinador || !activo || pendiente) && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {esCoordinador && (
                        <span className="inline-flex rounded-full border border-charcoal-200 bg-charcoal-50 px-2 py-0.5 text-xs text-charcoal-800">
                          Coordinador principal
                        </span>
                      )}
                      {pendiente && (
                        <span className="inline-flex rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-xs text-blue-800">
                          Coordinador principal: pendiente del centro
                        </span>
                      )}
                      {!activo && (
                        <span className="inline-flex rounded-full border border-surface-300 bg-white px-2 py-0.5 text-xs text-muted">
                          Inactivo
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <ul className="m-0 mt-4 list-none space-y-1.5 p-0 text-sm text-charcoal-800">
                  {[
                    [PiEnvelopeSimpleBold, "Email", t.email, "Sin email"],
                    [PiPhoneBold, "Teléfono", t.telefono && telefonoLegible(t.telefono), "Sin teléfono"],
                    [PiIdentificationCardBold, "DNI/NIE", t.dni, "Sin DNI"],
                  ].map(([Icon, etiqueta, valor, vacio]) => (
                    <li key={etiqueta} className="flex min-w-0 items-center gap-2.5">
                      <Icon aria-hidden="true" className="h-4 w-4 shrink-0 text-charcoal-400" />
                      <span className="sr-only">{etiqueta}: </span>
                      <span className={`min-w-0 truncate ${valor ? "" : "text-muted"}`} title={valor || undefined}>{valor || vacio}</span>
                    </li>
                  ))}
                </ul>

                {(puedeEditar || puedeActivar || puedeAscender) && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {puedeEditar && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setDialogo(t)}
                        aria-label={`Editar a ${t.nombre}`}
                      >
                        Editar
                      </button>
                    )}
                    {puedeActivar && activo && (
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        // With students this course it cannot go yet: the click
                        // says why right here instead of a silent grey button.
                        onClick={() => (enCurso > 0 ? setPorQueNo(t.id_empresa_tutor) : handleDeactivate(t))}
                        disabled={submitting}
                        aria-describedby={porQueNo === t.id_empresa_tutor ? `tutor-${t.id_empresa_tutor}-no` : undefined}
                      >
                        Desactivar
                      </button>
                    )}
                    {puedeActivar && !activo && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleActivate(t)}
                        disabled={submitting}
                      >
                        Reactivar
                      </button>
                    )}
                    {puedeAscender && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleCoordinador(t, coordinadorActual)}
                        disabled={submitting}
                        aria-label={`Hacer a ${t.nombre} coordinador principal`}
                      >
                        Hacer coordinador principal
                      </button>
                    )}
                  </div>
                )}

                {activo && enCurso > 0 && porQueNo === t.id_empresa_tutor && (
                  <div
                    id={`tutor-${t.id_empresa_tutor}-no`}
                    role="alert"
                    className="mt-3 flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950"
                  >
                    <p className="m-0 min-w-0 flex-1">
                      <strong className="font-semibold">Todavía no se puede desactivar:</strong> es tutor de {enCurso}{" "}
                      {enCurso === 1 ? "alumno" : "alumnos"} este curso. Primero asígnales otro tutor desde cada reserva
                      («Reservas» › la reserva › Tutor).
                    </p>
                    <button type="button" className="shrink-0 text-xs font-semibold underline underline-offset-2" onClick={() => setPorQueNo(null)}>
                      Entendido
                    </button>
                  </div>
                )}
                </div>

                {((enCurso > 0 && porQueNo !== t.id_empresa_tutor) || esCoordinador) && (
                  <div className="space-y-0.5 border-t border-surface-200 bg-surface-50 px-5 py-2.5 text-xs leading-5 text-muted">
                    {enCurso > 0 && porQueNo !== t.id_empresa_tutor && (
                      <p className="m-0 font-medium text-charcoal-700">
                        Tutor de {enCurso} {enCurso === 1 ? "alumno" : "alumnos"} este curso.
                      </p>
                    )}
                    {esCoordinador && (
                      <p className="m-0">
                        {staff
                          ? "Sus datos se cambian en «Información» con el lápiz (editar datos de la empresa)."
                          : "Sus datos se cambian en «Datos de la empresa › Editar datos»; el centro revisa el cambio."}
                      </p>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {dialogo && (
        <TutorDialog
          tutor={dialogo === "nuevo" ? null : dialogo}
          tutores={tutores}
          url={dialogo === "nuevo" ? base : `/tutores/${dialogo.id_empresa_tutor}`}
          metodo={dialogo === "nuevo" ? postJSON : patchJSON}
          onClose={() => setDialogo(null)}
          onGuardado={async (mensaje) => {
            setDialogo(null);
            toast.success(mensaje);
            await load();
          }}
        />
      )}
    </div>
  );
};

export default TutoresEmpresa;
