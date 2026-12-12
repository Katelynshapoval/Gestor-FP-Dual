import { useEffect, useState } from "react";
import { PiAddressBookBold, PiCarBold, PiGraduationCapBold, PiUserBold } from "react-icons/pi";
import { publicJSON } from "../../utils/api.js";
import { dniNieValido, emailValido, esMenor, fechaNacimientoProblema, MENSAJE_TELEFONO, normalizarTelefono, nSSValido, telefonoValido } from "../../utils/formatValidation.js";
import { ErrorSummary, RadioField, SelectField, TextField } from "../../components/forms/StepForm.jsx";
import { EditGrid, EditSection, LockedField, W, focusFirstError } from "../../components/forms/EditDialog.jsx";

// Student data form, shown inside EditDialog like CompanyEditForm: Administración
// edits directly (AlumnoDatosActions) and the student sends it for review (MisDatos).
// The DNI/NIE is shown read-only: it is never editable.

export const ALUMNO_SECTIONS = [
  { id: "alu-ciclo", label: "Ciclo" },
  { id: "alu-personales", label: "Datos personales" },
  { id: "alu-contacto", label: "Contacto" },
  { id: "alu-otros", label: "Movilidad y otros" },
];

export const LABELS = {
  id_especialidad: "Ciclo",
  nombre: "Nombre y apellidos",
  fechaNacimiento: "Fecha de nacimiento",
  nacionalidad: "Nacionalidad",
  sexo: "Sexo",
  tutorLegal: "Tutor legal",
  dniTutorLegal: "DNI/NIE del tutor legal",
  email: "Email personal",
  emailColegio: "Email del centro",
  telalumno: "Teléfono",
  telfamilia: "Teléfono familiar",
  domicilio: "Domicilio",
  cp: "Código postal",
  localidad: "Localidad",
  carnetDeConducir: "Carnet de conducir",
  tieneCoche: "Vehículo",
  idiomasConocidos: "Idiomas",
  numeroSS: "Nº de la Seguridad Social",
  situacionLaboral: "Situación laboral",
};

const TEXT_FIELDS = [
  "nombre", "fechaNacimiento", "nacionalidad", "sexo", "tutorLegal", "dniTutorLegal",
  "email", "emailColegio", "telalumno", "telfamilia", "domicilio", "cp", "localidad",
  "idiomasConocidos", "numeroSS", "situacionLaboral",
];
const BOOL_FIELDS = ["carnetDeConducir", "tieneCoche"];
// Order on screen, to move to the first field with an error.
const ORDER = ["id_especialidad", ...TEXT_FIELDS, ...BOOL_FIELDS];
const REQUIRED = ["nombre", "email", "telalumno", "domicilio", "cp", "localidad"];
const SI_NO = [
  { value: "true", label: "Sí" },
  { value: "false", label: "No" },
];

export function datosToAlumnoForm(datos = {}) {
  const form = {};
  for (const k of TEXT_FIELDS) form[k] = datos[k] ?? "";
  for (const k of BOOL_FIELDS) form[k] = datos[k] == null ? "" : String(Boolean(datos[k]));
  form.id_especialidad = datos.id_especialidad ? String(datos.id_especialidad) : "";
  return form;
}

// Current data with a pending request's values on top (the student edits it in place).
export function applyPropuesta(datos, propuesta) {
  return datosToAlumnoForm({ ...datos, ...(propuesta || {}) });
}

// The request body for a form's values (also used for `esperado`, the values
// the form was opened with: see utils/edicion.js).
export function payload(form) {
  const body = {};
  for (const k of TEXT_FIELDS) body[k] = form[k].trim();
  // Phones travel as their 9 digits, whatever way they were typed.
  for (const k of ["telalumno", "telfamilia"]) if (body[k]) body[k] = normalizarTelefono(body[k]);
  for (const k of BOOL_FIELDS) body[k] = form[k] === "" ? null : form[k] === "true";
  if (form.id_especialidad) body.id_especialidad = Number(form.id_especialidad);
  return body;
}

// What the form checks before sending: the same rules as the server
// (backend/src/services/alumnoDatos.js) and the application form, so the
// person sees the problem next to the field instead of after saving.
export function erroresAlumno(form) {
  const errores = {};
  const t = (k) => String(form[k] ?? "").trim();
  for (const k of REQUIRED) if (!t(k)) errores[k] = "Este campo es obligatorio.";
  if (!form.id_especialidad) errores.id_especialidad = "Elige un ciclo.";
  if (t("email") && !emailValido(t("email"))) errores.email = "Escribe un email válido, por ejemplo nombre@gmail.com.";
  if (t("emailColegio") && !emailValido(t("emailColegio"))) errores.emailColegio = "Escribe un email válido.";
  if (t("telalumno") && !telefonoValido(t("telalumno"))) errores.telalumno = MENSAJE_TELEFONO;
  if (t("telfamilia") && !telefonoValido(t("telfamilia"))) errores.telfamilia = `${MENSAJE_TELEFONO} O déjalo vacío.`;
  if (t("cp") && !/^[0-9]{5}$/.test(t("cp"))) errores.cp = "Escribe las 5 cifras del código postal.";
  if (t("fechaNacimiento")) {
    const problema = fechaNacimientoProblema(t("fechaNacimiento"));
    if (problema) errores.fechaNacimiento = problema;
  }
  const ss = t("numeroSS").replace(/\s/g, "");
  if (ss && !(/^[0-9]{12}$/.test(ss) && nSSValido(ss))) errores.numeroSS = "Debe tener 12 cifras y ser un número válido.";
  if (esMenor(t("fechaNacimiento"))) {
    if (!t("tutorLegal")) errores.tutorLegal = "Si eres menor de edad, indica tu tutor o tutora legal.";
    const dt = t("dniTutorLegal").toUpperCase();
    if (!dt) errores.dniTutorLegal = "Este campo es obligatorio.";
    else if (!dniNieValido(dt)) errores.dniTutorLegal = "No es un DNI/NIE válido.";
  } else if (t("dniTutorLegal") && !dniNieValido(t("dniTutorLegal"))) {
    errores.dniTutorLegal = "No es un DNI/NIE válido.";
  }
  return errores;
}

const AlumnoEditForm = ({
  values,
  onChange,
  inicial,
  dni,
  errores = {},
  cicloBloqueado = false,
  cicloAviso = null,
  cicloActualNombre,
  formId,
  onSubmit,
}) => {
  const [especialidades, setEspecialidades] = useState([]);
  const [faltan, setFaltan] = useState({});
  const errors = { ...faltan, ...errores };
  const menor = esMenor(values.fechaNacimiento);

  useEffect(() => {
    let active = true;
    publicJSON("/especialidades")
      .then((list) => active && setEspecialidades(Array.isArray(list) ? list : []))
      .catch(() => active && setEspecialidades([]));
    return () => {
      active = false;
    };
  }, []);

  const set = (name, value) => {
    onChange({ ...values, [name]: value });
    if (faltan[name]) setFaltan((f) => ({ ...f, [name]: undefined }));
  };

  // The current ciclo stays selectable even if it has since been deactivated.
  const cicloOptions = especialidades.map((e) => ({
    value: String(e.id_especialidad),
    label: e.turno && e.turno !== "DIURNO" ? `${e.nombre} · ${e.turno}` : e.nombre,
  }));
  if (inicial?.id_especialidad && !cicloOptions.some((o) => o.value === inicial.id_especialidad)) {
    cicloOptions.unshift({ value: inicial.id_especialidad, label: cicloActualNombre || "Ciclo actual" });
  }

  const field = (name) => ({
    name,
    label: LABELS[name],
    value: values[name],
    onChange: set,
    error: errors[name],
    required: REQUIRED.includes(name),
  });

  // Server-side errors (after saving) also move to the first wrong field.
  useEffect(() => {
    if (Object.keys(errores).some((k) => errores[k])) focusFirstError(errores, ORDER);
  }, [errores]);

  const submit = (event) => {
    event.preventDefault();
    const e = erroresAlumno(values);
    setFaltan(e);
    if (Object.keys(e).length) focusFirstError(e, ORDER);
    else onSubmit(payload(values));
  };

  return (
    <form id={formId} noValidate onSubmit={submit}>
      {/* A long form: the list at the top says everything that is wrong. */}
      <ErrorSummary errors={errors} labels={LABELS} accion="guardar" />
      <EditSection id="alu-ciclo" icon={PiGraduationCapBold} title="Ciclo">
        <EditGrid>
          <SelectField
            {...field("id_especialidad")}
            required
            disabled={cicloBloqueado}
            options={cicloOptions}
            className={W.full}
          />
        </EditGrid>
        {cicloAviso}
      </EditSection>

      <EditSection id="alu-personales" icon={PiUserBold} title="Datos personales">
        <EditGrid>
          <TextField {...field("nombre")} maxLength={100} className={W.full} />
          <LockedField label="DNI / NIE" value={dni} hint="El DNI/NIE no se puede modificar." className={W.half} />
          <TextField {...field("fechaNacimiento")} type="date" className={W.half} />
          <TextField {...field("nacionalidad")} maxLength={50} className={W.half} />
          <SelectField
            {...field("sexo")}
            options={[
              { value: "Hombre", label: "Hombre" },
              { value: "Mujer", label: "Mujer" },
              ...(values.sexo && !["Hombre", "Mujer"].includes(values.sexo)
                ? [{ value: values.sexo, label: values.sexo }]
                : []),
            ]}
            className={W.half}
          />
          {/* Only for a minor: an adult signs alone, so there is nothing to ask. */}
          {menor && (
            <>
              <TextField {...field("tutorLegal")} required maxLength={100} className={W.half} />
              <TextField
                {...field("dniTutorLegal")}
                required
                maxLength={15}
                onChange={(n, v) => set(n, v.toUpperCase())}
                className={W.half}
              />
            </>
          )}
        </EditGrid>
      </EditSection>

      <EditSection id="alu-contacto" icon={PiAddressBookBold} title="Contacto" description="Dónde te escriben el centro y la empresa.">
        <EditGrid>
          <TextField {...field("email")} type="email" maxLength={100} className={W.half} />
          <TextField {...field("emailColegio")} type="email" maxLength={100} className={W.half} />
          <TextField {...field("telalumno")} type="tel" className={W.half} />
          <TextField {...field("telfamilia")} type="tel" className={W.half} />
          <TextField {...field("domicilio")} maxLength={255} className={W.full} />
          <TextField {...field("cp")} inputMode="numeric" maxLength={5} className={W.half} />
          <TextField {...field("localidad")} maxLength={100} className={W.half} />
        </EditGrid>
      </EditSection>

      <EditSection id="alu-otros" icon={PiCarBold} title="Movilidad y otros datos">
        <EditGrid>
          <RadioField {...field("carnetDeConducir")} options={SI_NO} variant="segmented" className={W.half} />
          <RadioField {...field("tieneCoche")} options={SI_NO} variant="segmented" className={W.half} />
          <TextField {...field("idiomasConocidos")} maxLength={255} placeholder="Ej.: Inglés B2" className={W.full} />
          <TextField {...field("numeroSS")} inputMode="numeric" maxLength={30} className={W.half} />
          <TextField {...field("situacionLaboral")} maxLength={30} className={W.half} />
        </EditGrid>
      </EditSection>
    </form>
  );
};

export default AlumnoEditForm;
