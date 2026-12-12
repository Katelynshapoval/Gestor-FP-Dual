import { useState } from "react";
import { PiBriefcaseBold, PiBuildingsBold, PiGavelBold, PiIdentificationCardBold, PiMapPinBold } from "react-icons/pi";
import TransportSelector from "../AddCompanyRequest/TransportSelector.jsx";
import { ErrorSummary, TextField } from "../../components/forms/StepForm.jsx";
import { cifValido, dniNieValido, emailValido, MENSAJE_TELEFONO, normalizarTelefono, telefonoValido } from "../../utils/formatValidation.js";
import {
  EditGrid,
  EditSection,
  LockedField,
  SwitchField,
  W,
  focusFirstError,
} from "../../components/forms/EditDialog.jsx";

// Company data form, shown inside EditDialog: Administración edits directly
// (EmpresaDatosActions) and the company sends it for review (portal MisDatos).
// Only Administración can change the CIF (it is the portal login).

export const COMPANY_SECTIONS = [
  { id: "emp-empresa", label: "Empresa" },
  { id: "emp-fiscal", label: "Domicilio fiscal" },
  { id: "emp-trabajo", label: "Lugar de trabajo" },
  { id: "emp-legal", label: "Responsable legal" },
  { id: "emp-coord", label: "Coordinador" },
  { id: "emp-puesto", label: "Puesto y transporte" },
];

export const emptyCompanyForm = () => ({
  empresa: "",
  cif: "",
  telefonoEmpresa: "",
  emailEmpresa: "",
  web: "",
  observaciones: "",
  domicilioLegal: "",
  cpLegal: "",
  provinciaLegal: "",
  localidadLegal: "",
  municipioLegal: "",
  telefonoLegal: "",
  emailLegal: "",
  domicilioTrabajo: "",
  cpTrabajo: "",
  provinciaTrabajo: "",
  localidadTrabajo: "",
  municipioTrabajo: "",
  telefonoTrabajo: "",
  emailTrabajo: "",
  dniRepresentante: "",
  nombreRepresentante: "",
  emailRepresentante: "",
  telefonoRepresentante: "",
  cargoRepresentante: "",
  dniCoordinador: "",
  nombreCoordinador: "",
  emailCoordinador: "",
  telefonoCoordinador: "",
  cargoCoordinador: "",
  descripcion_puesto: "",
  transportes: [],
});

export function datosToForm(datos) {
  const base = emptyCompanyForm();
  if (!datos) return base;
  Object.keys(base).forEach((key) => {
    if (key === "transportes") {
      base.transportes = (datos.transportes || []).map((t) =>
        Number(typeof t === "object" ? t.id_transporte : t)
      ).filter((n) => Number.isInteger(n) && n > 0);
    } else if (datos[key] != null) {
      base[key] = String(datos[key]);
    }
  });
  return base;
}

export function applyProposed(datos, proposed) {
  const form = datosToForm(datos);
  if (!proposed) return form;
  Object.keys(proposed).forEach((key) => {
    if (key === "transportes") form.transportes = proposed[key] || [];
    else if (key in form) form[key] = proposed[key] ?? "";
  });
  return form;
}

// Required on save, as on the server (backend/src/services/empresaDatos.js
// REQUIRED_MERGED).
const REQUIRED = [
  "empresa", "domicilioLegal", "cpLegal", "provinciaLegal", "localidadLegal",
  "dniRepresentante", "nombreRepresentante", "emailRepresentante", "telefonoRepresentante",
  "dniCoordinador", "nombreCoordinador", "emailCoordinador", "telefonoCoordinador",
  "descripcion_puesto",
];
const ORDER = Object.keys(emptyCompanyForm());
// Names in the error list at the top (the same as the server's).
const RESUMEN = {
  empresa: "Razón social", cif: "CIF", telefonoEmpresa: "Teléfono de la empresa", emailEmpresa: "Email de la empresa", web: "Web",
  domicilioLegal: "Dirección fiscal", cpLegal: "Código postal fiscal", provinciaLegal: "Provincia fiscal", localidadLegal: "Localidad fiscal",
  telefonoLegal: "Teléfono fiscal", emailLegal: "Email fiscal",
  domicilioTrabajo: "Dirección de trabajo", cpTrabajo: "Código postal de trabajo", provinciaTrabajo: "Provincia de trabajo",
  localidadTrabajo: "Localidad de trabajo", telefonoTrabajo: "Teléfono de trabajo", emailTrabajo: "Email de trabajo",
  dniRepresentante: "DNI del responsable legal", nombreRepresentante: "Nombre del responsable legal",
  emailRepresentante: "Email del responsable legal", telefonoRepresentante: "Teléfono del responsable legal",
  dniCoordinador: "DNI del coordinador", nombreCoordinador: "Nombre del coordinador", emailCoordinador: "Email del coordinador",
  telefonoCoordinador: "Teléfono del coordinador", descripcion_puesto: "Descripción del puesto",
};

// What the form checks before sending. Formats are checked on the fields that
// changed (the server does the same): an old value saved before these rules
// never blocks an unrelated edit.
export function erroresEmpresa(body, inicial = {}, { allowCif = false } = {}) {
  const e = {};
  const t = (k) => String(body[k] ?? "").trim();
  for (const k of REQUIRED) if (!t(k)) e[k] = "Este campo es obligatorio.";
  if (allowCif) {
    const cif = t("cif").toUpperCase();
    if (!cif) e.cif = "Este campo es obligatorio.";
    else if (cif !== String(inicial.cif ?? "").trim().toUpperCase() && !cifValido(cif)) e.cif = "No es un CIF válido (letra, 7 cifras y control).";
  }
  for (const k of Object.keys(body)) {
    if (e[k] || k === "transportes" || k === "cif") continue;
    const v = t(k);
    if (!v || v === String(inicial[k] ?? "").trim()) continue;
    if (k.startsWith("telefono") && normalizarTelefono(v) === normalizarTelefono(inicial[k])) continue;
    if (k.startsWith("email") && !emailValido(v)) e[k] = "Escribe un email válido, por ejemplo nombre@empresa.es.";
    else if (k.startsWith("telefono") && !telefonoValido(v)) e[k] = MENSAJE_TELEFONO;
    else if (k.startsWith("cp") && !/^[0-9]{5}$/.test(v)) e[k] = "Escribe las 5 cifras del código postal.";
    else if (k.startsWith("dni") && !dniNieValido(v)) e[k] = "No es un DNI/NIE válido.";
    else if (k === "web" && !/^(https?:\/\/)?[^\s/.]+(\.[^\s/.]+)+(\/\S*)?$/i.test(v)) e[k] = "Escribe una dirección web válida, por ejemplo www.empresa.es.";
  }
  return e;
}

const addressesMatch = (values) =>
  values.domicilioTrabajo === values.domicilioLegal &&
  values.cpTrabajo === values.cpLegal &&
  values.provinciaTrabajo === values.provinciaLegal &&
  values.localidadTrabajo === values.localidadLegal;

const CompanyEditForm = ({ formId, values, onChange, allowCif = false, transports = [], onSubmit }) => {
  const [sameWork, setSameWork] = useState(() => addressesMatch(values));
  const [errores, setErrores] = useState({});
  // The values the form opened with: formats are checked only where they change.
  const [inicial] = useState(values);
  const set = (key, value) => {
    onChange({ ...values, [key]: value });
    if (errores[key]) setErrores((e) => ({ ...e, [key]: undefined }));
  };

  const handleSameWork = (checked) => {
    setSameWork(checked);
    if (!checked) return;
    onChange({
      ...values,
      domicilioTrabajo: values.domicilioLegal,
      cpTrabajo: values.cpLegal,
      provinciaTrabajo: values.provinciaLegal,
      localidadTrabajo: values.localidadLegal,
      municipioTrabajo: values.municipioLegal,
      telefonoTrabajo: values.telefonoLegal,
      emailTrabajo: values.emailLegal,
    });
  };

  const payload = () => {
    const body = { ...values };
    if (!allowCif) delete body.cif;
    if (sameWork) {
      body.domicilioTrabajo = body.domicilioLegal;
      body.cpTrabajo = body.cpLegal;
      body.provinciaTrabajo = body.provinciaLegal;
      body.localidadTrabajo = body.localidadLegal;
      body.municipioTrabajo = body.municipioLegal;
      body.telefonoTrabajo = body.telefonoLegal;
      body.emailTrabajo = body.emailLegal;
    }
    // Phones travel as their 9 digits, whatever way they were typed.
    for (const k of Object.keys(body)) if (k.startsWith("telefono") && body[k]) body[k] = normalizarTelefono(body[k]);
    return body;
  };

  const submit = (event) => {
    event.preventDefault();
    const body = payload();
    const e = erroresEmpresa(body, inicial, { allowCif });
    // With «mismo lugar» the work address is the fiscal one: show its errors there.
    if (sameWork) {
      for (const k of Object.keys(e)) if (k.endsWith("Trabajo")) delete e[k];
    }
    setErrores(e);
    if (Object.keys(e).length) focusFirstError(e, ORDER);
    else onSubmit(body);
  };

  const field = (name, label) => ({
    name,
    label,
    value: values[name],
    onChange: set,
    error: errores[name],
    required: REQUIRED.includes(name),
  });

  // Dirección · CP / Municipio · Localidad / Provincia · Teléfono / Email
  const address = (suffix) => (
    <EditGrid>
      <TextField {...field(`domicilio${suffix}`, "Dirección")} maxLength={255} className={W.full} />
      <TextField {...field(`cp${suffix}`, "Código postal")} inputMode="numeric" maxLength={10} className={W.half} />
      <TextField {...field(`municipio${suffix}`, "Municipio")} maxLength={100} className={W.half} />
      <TextField {...field(`localidad${suffix}`, "Localidad")} maxLength={100} className={W.half} />
      <TextField {...field(`provincia${suffix}`, "Provincia")} maxLength={50} className={W.half} />
      <TextField {...field(`telefono${suffix}`, "Teléfono")} type="tel" className={W.half} />
      <TextField {...field(`email${suffix}`, "Email")} type="email" maxLength={100} className={W.half} />
    </EditGrid>
  );

  // Nombre · DNI / Cargo · Teléfono / Email
  const person = (suffix) => (
    <EditGrid>
      <TextField {...field(`nombre${suffix}`, "Nombre y apellidos")} maxLength={100} className={W.full} />
      <TextField
        {...field(`dni${suffix}`, "DNI / NIE")}
        onChange={(n, v) => set(n, v.toUpperCase())}
        maxLength={15}
        className={W.half}
      />
      <TextField {...field(`cargo${suffix}`, "Cargo")} maxLength={100} className={W.half} />
      <TextField {...field(`telefono${suffix}`, "Teléfono")} type="tel" className={W.half} />
      <TextField {...field(`email${suffix}`, "Email")} type="email" maxLength={100} className={W.half} />
    </EditGrid>
  );

  return (
    <form id={formId} noValidate onSubmit={submit}>
      <ErrorSummary errors={errores} labels={RESUMEN} accion="guardar" />
      <EditSection id="emp-empresa" icon={PiBuildingsBold} title="Empresa" description="Datos generales y de contacto.">
        <EditGrid>
          <TextField {...field("empresa", "Razón social")} required maxLength={100} className={W.full} />
          {allowCif ? (
            <TextField
              {...field("cif", "CIF")}
              required
              onChange={(n, v) => set(n, v.toUpperCase())}
              maxLength={12}
              hint="Es el identificador de acceso al portal."
              className={W.half}
            />
          ) : (
            <LockedField label="CIF" value={values.cif} hint="El CIF no se puede modificar." className={W.half} />
          )}
          <TextField {...field("web", "Web")} maxLength={150} placeholder="https://" className={W.half} />
          <TextField {...field("telefonoEmpresa", "Teléfono")} type="tel" className={W.half} />
          <TextField {...field("emailEmpresa", "Email")} type="email" maxLength={100} className={W.half} />
          <TextField {...field("observaciones", "Observaciones")} maxLength={255} className={W.full} />
        </EditGrid>
      </EditSection>

      <EditSection id="emp-fiscal" icon={PiMapPinBold} title="Domicilio fiscal" description="El que figura en el convenio.">
        {address("Legal")}
      </EditSection>

      <EditSection id="emp-trabajo" icon={PiMapPinBold} title="Lugar de trabajo" description="Donde el alumno hará las prácticas.">
        <SwitchField
          id="emp-mismo-domicilio"
          label="Coincide con el domicilio fiscal"
          description="Desactívalo si el alumno trabajará en otra dirección."
          checked={sameWork}
          onChange={handleSameWork}
        />
        {!sameWork && <div className="mt-4">{address("Trabajo")}</div>}
      </EditSection>

      <EditSection id="emp-legal" icon={PiGavelBold} title="Responsable legal" description="Persona que firma el convenio.">
        {person("Representante")}
      </EditSection>

      <EditSection
        id="emp-coord"
        icon={PiIdentificationCardBold}
        title="Coordinador principal"
        description="Contacto del acceso al portal. Los tutores de alumnos se gestionan aparte."
      >
        {person("Coordinador")}
      </EditSection>

      <EditSection id="emp-puesto" icon={PiBriefcaseBold} title="Puesto y transporte" description="Qué hará el alumno y cómo puede llegar.">
        <EditGrid>
          <div className={`field ${W.full}`}>
            <label htmlFor="campo-descripcion_puesto">Descripción del puesto</label>
            <textarea
              id="campo-descripcion_puesto"
              className="textarea text-sm"
              value={values.descripcion_puesto}
              onChange={(e) => set("descripcion_puesto", e.target.value)}
              maxLength={2000}
            />
            <p className="mb-0 mt-1 text-right text-xs text-muted">{values.descripcion_puesto.length} / 2000</p>
          </div>
          <TransportSelector
            className={W.full}
            dataTransports={transports}
            metodosTransporte={values.transportes}
            onToggle={(id) => {
              const n = Number(id);
              const next = values.transportes.includes(n)
                ? values.transportes.filter((t) => t !== n)
                : [...values.transportes, n];
              set("transportes", next);
            }}
          />
        </EditGrid>
      </EditSection>
    </form>
  );
};

export default CompanyEditForm;
