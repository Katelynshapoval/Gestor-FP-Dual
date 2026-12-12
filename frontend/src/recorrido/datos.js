// Sample data for the guided tour. Every name, ID number and address here is
// made up; nothing comes from the database. Each set answers the GET requests
// that its role's pages make (see respuesta.js). The shapes follow the API.

const CONV = { id_convocatoria: 7, nombre: "2026/2027", fecha_inicio: "2026-09-01", fecha_fin: "2027-08-31", activa: 1 };
const HOY = "2026-11-20T09:30:00.000Z";

const CICLOS = [
  { id_especialidad: 1, codigo: "DAM", nombre: "Desarrollo de Aplicaciones Multiplataforma", turno: "Diurno", activa: 1 },
  { id_especialidad: 2, codigo: "MEI", nombre: "Mecatrónica Industrial", turno: "Diurno", activa: 1 },
  { id_especialidad: 3, codigo: "AF", nombre: "Administración y Finanzas", turno: "Vespertino", activa: 1 },
];
const TRANSPORTES = [
  { id_transporte: 1, nombre: "BUS", nombre_mostrar: "Autobús urbano" },
  { id_transporte: 2, nombre: "TRANVIA", nombre_mostrar: "Tranvía" },
  { id_transporte: 3, nombre: "COCHE", nombre_mostrar: "Coche" },
];

const ALUMNOS = {
  lucia: { id_solicitud_alumno: 301, id_alumno: 41, nombre: "Lucía Pérez Gómez", dni: "00000000T", email: "lucia.perez@ejemplo.es", telalumno: "600000001", ciclo: CICLOS[0] },
  hugo: { id_solicitud_alumno: 302, id_alumno: 42, nombre: "Hugo Sanz Lara", dni: "00000001R", email: "hugo.sanz@ejemplo.es", telalumno: "600000002", ciclo: CICLOS[0] },
  irene: { id_solicitud_alumno: 303, id_alumno: 43, nombre: "Irene Gil Moreno", dni: "00000002W", email: "irene.gil@ejemplo.es", telalumno: "600000003", ciclo: CICLOS[1] },
};
const EMPRESAS = {
  ribera: { id_solicitud_empresa: 501, id_empresa: 21, empresa: "Talleres Ribera S.L.", cif: "B00000000", coordinador: "Elena Ribera Soto" },
  nube: { id_solicitud_empresa: 502, id_empresa: 22, empresa: "Nube Norte Software S.L.", cif: "B00000018", coordinador: "Daniel Ortiz Vela" },
};
const TUTOR = { id_empresa_tutor: 61, tutor_nombre: "Elena Ribera Soto", tutor_email: "elena@talleresribera.ejemplo", tutor_telefono: "976000001", tutor_activo: 1 };

const firma = (rol, estado, extra = {}) => ({
  rol,
  rol_label: { ALUMNO: "Alumno", EMPRESA: "Empresa", CENTRO: "Centro" }[rol],
  estado,
  estado_label: estado === "FIRMADO" ? "Firmado" : "Sin firmar",
  metodo: estado === "FIRMADO" ? "FIRMA_APP" : null,
  metodo_label: estado === "FIRMADO" ? "Firmado en la aplicación" : null,
  con_tutor: false,
  firmado_en: estado === "FIRMADO" ? HOY : null,
  retirable: false,
  ...extra,
});

const OPERATIVO = {
  PENDIENTE_SUBIDA: "Pendiente de subir",
  PENDIENTE_FIRMA: "Pendiente de firma",
  PENDIENTE_VALIDACION: "Pendiente de validar",
  VALIDADO: "Validado",
};
const CONTEXTO = { ALUMNO: "Alumno", EMPRESA: "Empresa", RESERVA: "Reserva" };

let siguienteDoc = 900;
function doc({ clave, nombre, ambito, estado, alumno, empresa, reserva, firmas = [], accionDe = [], ...extra }) {
  const validado = estado === "VALIDADO";
  return {
    clave,
    nombre,
    ambito,
    contexto: ambito,
    contexto_label: CONTEXTO[ambito],
    generado: ambito === "RESERVA",
    id_documento: estado === "PENDIENTE_SUBIDA" ? null : (siguienteDoc += 1),
    estado_workflow: estado,
    estado_workflow_label: OPERATIVO[estado],
    estado_operativo: estado,
    estado_operativo_label: OPERATIVO[estado],
    estado_validacion: validado ? "VALIDADO" : "PENDIENTE",
    estado_validacion_label: validado ? "Validado" : "Pendiente de validar",
    motivo: null,
    accion_pendiente: null,
    accion_pendiente_de: accionDe,
    // As the API derives it: the viewer's turn when they can sign or upload.
    requiere_accion_actual: Boolean(extra.puede_firmar || extra.puede_subir),
    falta_plantilla: false,
    responsable: ambito === "EMPRESA" ? "EMPRESA" : ambito === "ALUMNO" ? "ALUMNO" : "CENTRO",
    responsable_label: ambito === "EMPRESA" ? "Empresa" : ambito === "ALUMNO" ? "Alumno" : "Centro",
    puede_ver: estado !== "PENDIENTE_SUBIDA",
    puede_subir: false,
    puede_reemplazar: false,
    puede_revisar: false,
    puede_firmar: false,
    puede_generar: false,
    puede_regenerar: false,
    puede_retirar_validacion: false,
    puede_retirar_firma: false,
    firmas,
    origen_documento: ambito === "RESERVA" ? "GENERADO" : "SUBIDO",
    origen_label: ambito === "RESERVA" ? "Generado por la aplicación" : "Subido",
    id_usuario_origen: 1,
    origen_nombre: alumno?.nombre || empresa?.empresa || "Centro",
    origen_rol: ambito === "EMPRESA" ? "EMPRESA" : ambito === "ALUMNO" ? "ALUMNO" : "COORDINADOR",
    origen_rol_label: ambito === "EMPRESA" ? "Empresa" : ambito === "ALUMNO" ? "Alumno" : "Coordinación",
    subido_por: alumno?.nombre || empresa?.empresa || "Centro",
    fecha: HOY,
    id_plantilla: null,
    plantilla_nombre: null,
    plantilla_version: null,
    requerido_para_validar: ambito !== "RESERVA",
    requerido: true,
    personalizado: false,
    retirado: false,
    id_solicitud_alumno: alumno?.id_solicitud_alumno ?? null,
    id_solicitud_empresa: empresa?.id_solicitud_empresa ?? null,
    id_reserva: reserva ?? null,
    convocatoria: CONV.nombre,
    alumno: alumno?.nombre ?? null,
    dni: alumno?.dni ?? null,
    empresa: empresa?.empresa ?? null,
    cif: empresa?.cif ?? null,
    especialidad: alumno?.ciclo.nombre ?? null,
    tipo_contrato: reserva ? "Contrato de formación en alternancia" : null,
    id_alumno: alumno?.id_alumno ?? null,
    id_empresa: empresa?.id_empresa ?? null,
    id_especialidad: alumno?.ciclo.id_especialidad ?? null,
    id_convocatoria: CONV.id_convocatoria,
    legacy: false,
    ...extra,
  };
}

const resumen = (anexo, calendario = "PENDIENTE_SUBIDA") => ({
  anexo: anexo && {
    clave: "ANEXO_II",
    id_documento: 950,
    estado_operativo: anexo.estado,
    estado_operativo_label: OPERATIVO[anexo.estado],
    firmas_pendientes: anexo.firmas || [],
    pendiente_de: anexo.de || [],
  },
  calendario: {
    clave: "CALENDARIO",
    id_documento: null,
    estado_operativo: calendario,
    estado_operativo_label: OPERATIVO[calendario],
    firmas_pendientes: [],
    pendiente_de: ["EMPRESA"],
  },
});

// One reservation as each API returns it.
function reserva(id, estado, a, e, { anexo = null, tipo = true } = {}) {
  return {
    id_reserva: id,
    estado_reserva: estado,
    motivo: null,
    id_tipo_contrato: tipo ? 1 : null,
    tipo_contrato: tipo ? "Contrato de formación en alternancia" : null,
    tipo_contrato_otro: null,
    tipo_contrato_clave: tipo ? "ALTERNANCIA" : null,
    id_solicitud_empresa: e.id_solicitud_empresa,
    id_convocatoria_empresa: CONV.id_convocatoria,
    id_solicitud_alumno: a.id_solicitud_alumno,
    idalumno: a.id_alumno,
    alumno: a.nombre,
    dni_alumno: a.dni,
    email_alumno: a.email,
    telalumno: a.telalumno,
    carnetDeConducir: 1,
    tieneCoche: 0,
    codigo_especialidad: a.ciclo.codigo,
    especialidad: a.ciclo.nombre,
    turno: a.ciclo.turno,
    id_empresa: e.id_empresa,
    idempresa: e.id_empresa,
    empresa: e.empresa,
    plazas_ofertadas: 2,
    email_coordinador: "coordinacion@ejemplo.es",
    convocatoria: CONV.nombre,
    convocatoria_activa: 1,
    ...(estado === "CONFIRMADA" || anexo ? TUTOR : { id_empresa_tutor: null, tutor_nombre: null, tutor_email: null, tutor_telefono: null, tutor_activo: null }),
    id_documento_reserva: anexo ? 950 : null,
    estado_documento: anexo ? anexo.estado : null,
    documentos_resumen: resumen(anexo),
  };
}

// ── Student ────────────────────────────────────────────────────────────────

const L = ALUMNOS.lucia;
const R = EMPRESAS.ribera;
const anexoLucia = { estado: "PENDIENTE_FIRMA", firmas: ["ALUMNO"], de: ["ALUMNO"] };

const docAnexoLucia = (rol) =>
  doc({
    clave: "ANEXO_II",
    nombre: "Anexo II",
    ambito: "RESERVA",
    estado: "PENDIENTE_FIRMA",
    alumno: L,
    empresa: R,
    reserva: 801,
    id_documento: 950,
    accionDe: ["ALUMNO"],
    puede_firmar: rol === "ALUMNO",
    firmas: [firma("EMPRESA", "FIRMADO"), firma("ALUMNO", "SIN_FIRMAR")],
  });

const datosAlumno = {
  nombre: L.nombre, domicilio: "Calle Ejemplo 1, 2.º B", cp: "50001", localidad: "Zaragoza", telalumno: L.telalumno, telfamilia: "600000009",
  email: L.email, emailColegio: "lucia.perez@centro.ejemplo", nacionalidad: "Española", fechaNacimiento: "2005-03-14", sexo: "M",
  carnetDeConducir: 1, tieneCoche: 0, numeroSS: "500000000000", situacionLaboral: "Desempleada", idiomasConocidos: "Inglés B2",
  tutorLegal: null, dniTutorLegal: null, id_especialidad: L.ciclo.id_especialidad,
};

const ALUMNO = {
  "/solicitudes/alumno/mia": {
    id_solicitud_alumno: L.id_solicitud_alumno, id_alumno: L.id_alumno, id_convocatoria: CONV.id_convocatoria, fecha_solicitud: "2026-09-15",
    motivo: null, estado_validacion: "VALIDADO", nombre: L.nombre, dni: L.dni, email: L.email, telalumno: L.telalumno,
    domicilio: datosAlumno.domicilio, cp: "50001", localidad: "Zaragoza", id_especialidad: 1, codigo_especialidad: "DAM",
    especialidad: L.ciclo.nombre, turno: "Diurno", convocatoria: CONV.nombre, activa: 1,
  },
  "/solicitudes/alumno/mia/datos": { id_solicitud_alumno: 301, dni: L.dni, editable: true, motivo_no_editable: null, datos: datosAlumno, pending: null, ultimo: null },
  "/reservas/alumno": [reserva(801, "PENDIENTE", L, R, { anexo: anexoLucia })],
  "/documentos/alumno/mios": {
    items: [
      doc({ clave: "CV", nombre: "Currículum", ambito: "ALUMNO", estado: "VALIDADO", alumno: L }),
      doc({ clave: "ANEXO_DGA", nombre: "Anexo DGA", ambito: "ALUMNO", estado: "VALIDADO", alumno: L }),
      docAnexoLucia("ALUMNO"),
    ],
  },
  "/documentos/pendientes-firma": { items: [{ ...docAnexoLucia("ALUMNO"), marcas: {} }] },
  "/firmas/mia": { titular: "USUARIO", firma: null, puede_cambiar: true, requiere_tutor: false, tutor_nombre: null, firma_tutor: null },
};

// ── Company ────────────────────────────────────────────────────────────────

const H = ALUMNOS.hugo;
const ofertaRibera = [
  { id_solicitud_empresa_especialidad: 701, id_especialidad: 1, cantidad_alumnos: 2, codigo: "DAM", nombre: CICLOS[0].nombre, turno: "Diurno", plazas_disponibles: 0, plazas_ocupadas: 2, plazas_confirmadas: 1, plazas_pendientes: 1 },
  { id_solicitud_empresa_especialidad: 702, id_especialidad: 2, cantidad_alumnos: 1, codigo: "MEI", nombre: CICLOS[1].nombre, turno: "Diurno", plazas_disponibles: 1, plazas_ocupadas: 0, plazas_confirmadas: 0, plazas_pendientes: 0 },
];
const solicitudRibera = {
  id_solicitud_empresa: R.id_solicitud_empresa, id_empresa: R.id_empresa, id_convocatoria: CONV.id_convocatoria, fecha_solicitud: "2026-09-10",
  descripcion_puesto: "Apoyo al equipo de desarrollo y al mantenimiento de líneas automatizadas.", motivo: null, estado_validacion: "VALIDADO",
  empresa: R.empresa, cif: R.cif, convocatoria: CONV.nombre, convocatoria_activa: true, renovacion_convenio: null, tiene_convenio: true,
  convenio_heredado_de: null, convenio_vigente: { convocatoria: CONV.nombre, ciclos: [{ id: 1, nombre: CICLOS[0].nombre }, { id: 2, nombre: CICLOS[1].nombre }] },
};
const direccion = { domicilio: "Polígono Ejemplo, nave 4", cp: "50014", provincia: "Zaragoza", localidad: "Zaragoza", municipio: "Zaragoza" };
const fichaRibera = {
  ...solicitudRibera,
  id_representante_legal: 1, id_coordinador_empresa: 2, id_domicilio_legal: 1, id_domicilio_trabajo: 2, transportes_conocidos: true,
  web: "talleresribera.ejemplo", observaciones: "", emailEmpresa: "info@talleresribera.ejemplo", telefonoEmpresa: "976000000",
  domicilioLegal: direccion.domicilio, cpLegal: direccion.cp, provinciaLegal: direccion.provincia, localidadLegal: direccion.localidad, municipioLegal: direccion.municipio,
  telefonoLegal: "976000000", emailLegal: "info@talleresribera.ejemplo",
  domicilioTrabajo: direccion.domicilio, cpTrabajo: direccion.cp, provinciaTrabajo: direccion.provincia, localidadTrabajo: direccion.localidad, municipioTrabajo: direccion.municipio,
  telefonoTrabajo: "976000000", emailTrabajo: "info@talleresribera.ejemplo",
  dniRepresentante: "00000003A", nombreRepresentante: "Andrés Ribera Gil", emailRepresentante: "andres@talleresribera.ejemplo", telefonoRepresentante: "976000002", cargoRepresentante: "Gerente",
  dniCoordinador: "00000004G", nombreCoordinador: R.coordinador, emailCoordinador: TUTOR.tutor_email, telefonoCoordinador: TUTOR.tutor_telefono, cargoCoordinador: "Jefa de taller",
  transportes: TRANSPORTES.slice(0, 2), razonSocial: R.empresa, telEmpresa: "976000000", dirRazSocial: direccion.domicilio, municipio: "Zaragoza", provincia: "Zaragoza",
  cpRazSoc: "50014", responsableLegal: "Andrés Ribera Gil", dniRl: "00000003A", cargo: "Gerente",
  coordinador_nombre: R.coordinador, coordinador_email: TUTOR.tutor_email, coordinador_telefono: TUTOR.tutor_telefono,
  representante_nombre: "Andrés Ribera Gil", representante_email: "andres@talleresribera.ejemplo", representante_telefono: "976000002", representante_dni: "00000003A", representante_cargo: "Gerente",
  domicilio_legal: direccion.domicilio, cp_legal: "50014", provincia_legal: "Zaragoza", localidad_legal: "Zaragoza", domicilio_trabajo: direccion.domicilio,
  direccionLugarTrabajo: direccion.domicilio, descripcionPuesto: solicitudRibera.descripcion_puesto,
  especialidades: ofertaRibera.map(({ id_solicitud_empresa_especialidad, id_especialidad, cantidad_alumnos, codigo, nombre, turno }) => ({ id_solicitud_empresa_especialidad, id_especialidad, cantidad_alumnos, codigo, nombre, turno })),
};

const disponible = (a, extra = {}) => ({
  id_solicitud_alumno: a.id_solicitud_alumno, idalumno: a.id_alumno, nombre: a.nombre, dni: a.dni, email: a.email, telalumno: a.telalumno,
  carnetDeConducir: 1, tieneCoche: 0, id_especialidad: a.ciclo.id_especialidad, codigo_especialidad: a.ciclo.codigo, especialidad: a.ciclo.nombre,
  turno: a.ciclo.turno, convocatoria: CONV.nombre, mi_reserva_id: null,
  documentos: [doc({ clave: "CV", nombre: "Currículum", ambito: "ALUMNO", estado: "VALIDADO", alumno: a })],
  ...extra,
});

const EMPRESA = {
  "/solicitudes/empresa/mia": { ...solicitudRibera, convocatoria_abierta: { id_convocatoria: 7, nombre: CONV.nombre }, puede_reaplicar: false },
  [`/solicitudes/empresa/${R.id_solicitud_empresa}`]: fichaRibera,
  [`/solicitudes/empresa/${R.id_solicitud_empresa}/especialidades`]: ofertaRibera,
  [`/solicitudes/empresa/${R.id_solicitud_empresa}/cambios`]: { pending: null, ultimo: null },
  [`/solicitudes/empresa/${R.id_solicitud_empresa}/documentos`]: [],
  "/reservas/empresa": [reserva(801, "PENDIENTE", L, R, { anexo: { estado: "PENDIENTE_FIRMA", firmas: ["ALUMNO"], de: ["ALUMNO"] } }), reserva(802, "PENDIENTE", H, R, { tipo: false })],
  "/documentos/empresa": {
    items: [
      doc({ clave: "CONVENIO", nombre: "Convenio", ambito: "EMPRESA", estado: "VALIDADO", empresa: R, firmas: [firma("EMPRESA", "FIRMADO"), firma("CENTRO", "FIRMADO")] }),
      docAnexoLucia("EMPRESA"),
      doc({ clave: "CALENDARIO", nombre: "Calendario", ambito: "RESERVA", estado: "PENDIENTE_SUBIDA", alumno: L, empresa: R, reserva: 801, accionDe: ["EMPRESA"], puede_subir: true }),
    ],
  },
  "/documentos/pendientes-firma": { items: [] },
  "/tutores/empresa": [
    { id_empresa_tutor: 61, nombre: R.coordinador, cargo: "Jefa de taller", email: TUTOR.tutor_email, telefono: TUTOR.tutor_telefono, dni: "00000004G", activo: 1, es_coordinador: true, reservas_en_curso: 1, reservas_total: 1 },
    { id_empresa_tutor: 62, nombre: "Pablo Núñez Ruiz", cargo: "Técnico de automatización", email: "pablo@talleresribera.ejemplo", telefono: "976000003", dni: "00000005M", activo: 1, es_coordinador: false, reservas_en_curso: 0, reservas_total: 0 },
  ],
  "/cupos/empresa": ofertaRibera.map((o) => ({
    id_solicitud_empresa_especialidad: o.id_solicitud_empresa_especialidad, id_solicitud_empresa: R.id_solicitud_empresa, id_especialidad: o.id_especialidad,
    codigo_especialidad: o.codigo, especialidad: o.nombre, turno: o.turno, plazas_ofertadas: o.cantidad_alumnos, plazas_ocupadas: o.plazas_ocupadas,
    plazas_confirmadas: o.plazas_confirmadas, plazas_pendientes: o.plazas_pendientes, plazas_disponibles: String(o.plazas_disponibles),
  })),
  "/alumnos/disponibles": [disponible(ALUMNOS.irene), disponible(H, { mi_reserva_id: 802 })],
  "/firmas/mia": { titular: "USUARIO", firma: null, puede_cambiar: true, requiere_tutor: false, tutor_nombre: null, firma_tutor: null },
};

// ── Centre staff ───────────────────────────────────────────────────────────

const I = ALUMNOS.irene;
const N = EMPRESAS.nube;
const solicitudAlumno = (a, estado, docs) => ({
  id_solicitud_alumno: a.id_solicitud_alumno, id_alumno: a.id_alumno, id_convocatoria: 7, fecha_solicitud: "2026-09-15", motivo: null,
  estado_validacion: estado, nombre: a.nombre, dni: a.dni, email: a.email, telalumno: a.telalumno, carnetDeConducir: 1, tieneCoche: 0,
  idiomasConocidos: "Inglés B1", id_especialidad: a.ciclo.id_especialidad, codigo_especialidad: a.ciclo.codigo, especialidad: a.ciclo.nombre,
  turno: a.ciclo.turno, convocatoria: CONV.nombre, convocatoria_activa: 1, tiene_cuenta: 1, id_usuario: a.id_alumno + 100, cuenta_activa: 1,
  id_cambio_pendiente: null, motivo_baja: null, fecha_baja: null, documentos: docs,
});
const docsAlumno = (a, estado, rol) => [
  doc({ clave: "CV", nombre: "Currículum", ambito: "ALUMNO", estado, alumno: a, accionDe: estado === "PENDIENTE_VALIDACION" ? ["CENTRO"] : [], puede_revisar: estado === "PENDIENTE_VALIDACION" && Boolean(rol) }),
  doc({ clave: "ANEXO_DGA", nombre: "Anexo DGA", ambito: "ALUMNO", estado, alumno: a, accionDe: estado === "PENDIENTE_VALIDACION" ? ["CENTRO"] : [], puede_revisar: estado === "PENDIENTE_VALIDACION" && Boolean(rol) }),
];
const empresaListada = (e, estado, ciclos, extra = {}) => ({
  id_solicitud_empresa: e.id_solicitud_empresa, id_empresa: e.id_empresa, fecha_solicitud: "2026-09-10",
  descripcion_puesto: "Puesto de ejemplo para el recorrido.", motivo: "", transportes_conocidos: true, estado_validacion: estado,
  razonSocial: e.empresa, cif: e.cif, telEmpresa: "976000000", id_convocatoria: 7, convocatoria: CONV.nombre, convocatoria_activa: true,
  nombreCoordinador: e.coordinador, emailCoordinador: "coordinacion@empresa.ejemplo", telefonoCoordinador: "976000001",
  responsableLegal: "Representante de ejemplo", dniRl: "00000003A", cargo: "Gerente", dirRazSocial: direccion.domicilio, provincia: "Zaragoza",
  municipio: "Zaragoza", cpRazSoc: "50014", direccionLugarTrabajo: direccion.domicilio, id_usuario: e.id_empresa + 200, cuenta_activa: 1,
  username: e.cif, motivo_baja: null, fecha_baja: null, empresa: e.empresa, idAuxEmpresa: e.id_empresa, fechaPeticion: "2026-09-10",
  especialidades: ciclos, transportes: TRANSPORTES.slice(0, 2).map(({ id_transporte, nombre }) => ({ id_transporte, nombre })),
  tieneConvenio: estado === "VALIDADO" ? 1 : 0, convenio_validado: estado === "VALIDADO" ? 1 : 0,
  convenio_estado: estado === "VALIDADO" ? "VALIDADO" : "PENDIENTE", convenio_motivo: "", id_documento_convenio: estado === "VALIDADO" ? 960 : null,
  cambio_pendiente: 0, id_cambio_pendiente: null, fecha_cambio_pendiente: null, renovacion_convenio: null, convenio_heredado_de: null,
  ...extra,
});
const RESERVAS_CENTRO = [
  reserva(801, "PENDIENTE", L, R, { anexo: anexoLucia }),
  reserva(802, "PENDIENTE", H, R, { tipo: false }),
  reserva(803, "PENDIENTE", I, N, { tipo: false }),
];
const seguimiento = [
  doc({ clave: "CV", nombre: "Currículum", ambito: "ALUMNO", estado: "PENDIENTE_VALIDACION", alumno: I, accionDe: ["CENTRO"], puede_revisar: true }),
  doc({ clave: "CONVENIO", nombre: "Convenio", ambito: "EMPRESA", estado: "PENDIENTE_VALIDACION", empresa: N, accionDe: ["CENTRO"], puede_revisar: true, firmas: [firma("EMPRESA", "FIRMADO"), firma("CENTRO", "SIN_FIRMAR")] }),
  docAnexoLucia("COORDINADOR"),
];
const opciones = (lista, valor, etiqueta) => lista.map((x) => ({ value: String(valor(x)), label: etiqueta(x) }));

const CENTRO = {
  "/panel/resumen": {
    convocatoria: { ...CONV, activa: true },
    convocatorias: [{ id_convocatoria: 7, nombre: CONV.nombre, activa: true }],
    contadores: {
      solicitudes_alumno_pendientes: 1, solicitudes_empresa_pendientes: 1, cambios_empresa_pendientes: 0, cambios_alumno_pendientes: 0,
      convenios_por_renovar: 0, documentos_accion_centro: 2,
      reservas: { pendientes: 2, sinTipo: 1, revisar: 0, listas: 1, firmas: 1, documento: 0 },
      convenio: { plantilla_activa: true, solicitudes_sin_convenio: 0 },
    },
  },
  "/envios-correo/salud": { modo: "SMTP", ultimo_envio: HOY, enviados_24h: 6, fallidos_24h: 0, reintentando: 0, smtp: { ok: true, error: null, comprobado_en: HOY }, alerta: null },
  "/solicitudes/alumno": [
    solicitudAlumno(I, "PENDIENTE", docsAlumno(I, "PENDIENTE_VALIDACION", true)),
    solicitudAlumno(L, "VALIDADO", docsAlumno(L, "VALIDADO")),
    solicitudAlumno(H, "VALIDADO", docsAlumno(H, "VALIDADO")),
  ],
  "/solicitudes/empresa/todas": [
    empresaListada(N, "PENDIENTE", [{ id_solicitud_empresa_especialidad: 711, id_especialidad: 2, nombre: CICLOS[1].nombre, codigo: "MEI", turno: "Diurno", cantidad_alumnos: 1 }], { convenio_estado: "PENDIENTE" }),
    empresaListada(R, "VALIDADO", fichaRibera.especialidades),
  ],
  "/reservas": RESERVAS_CENTRO,
  "/documentos/seguimiento": {
    items: seguimiento,
    pagination: { page: 1, pageSize: 10, totalItems: seguimiento.length, totalPages: 1 },
    summary: { total: seguimiento.length, pendientes: seguimiento.length, accionCentro: 2 },
    filtros: {
      convocatorias: [{ value: "7", label: CONV.nombre }],
      documentos: [{ value: "CV", label: "Currículum" }, { value: "CONVENIO", label: "Convenio" }, { value: "ANEXO_II", label: "Anexo II" }],
      alumnos: opciones([L, H, I], (a) => a.id_alumno, (a) => a.nombre),
      empresas: opciones([R, N], (e) => e.id_empresa, (e) => e.empresa),
      especialidades: opciones(CICLOS, (c) => c.id_especialidad, (c) => c.nombre),
      estados: [
        { value: "PENDIENTE_VALIDACION", label: "Pendiente de validar", count: 2 },
        { value: "PENDIENTE_FIRMA", label: "Pendiente de firma", count: 1 },
      ],
      contextos: [{ value: "ALUMNO", label: "Alumno" }, { value: "EMPRESA", label: "Empresa" }, { value: "RESERVA", label: "Reserva" }],
      acciones: [{ value: "CENTRO", label: "Centro" }, { value: "ALUMNO", label: "Alumno" }, { value: "EMPRESA", label: "Empresa" }],
    },
  },
  "/documentos/pendientes-firma": { items: [] },
  "/convocatorias": [
    { id_convocatoria: 7, nombre: CONV.nombre, fecha_inicio: CONV.fecha_inicio, fecha_fin: CONV.fecha_fin, activa: 1, activa_unica: null },
    { id_convocatoria: 6, nombre: "2025/2026", fecha_inicio: "2025-09-01", fecha_fin: "2026-08-31", activa: 0, activa_unica: null },
  ],
};

const COMUNES = {
  "/convocatorias/estado": { abierta: true, activa: { id_convocatoria: 7, nombre: CONV.nombre, fecha_inicio: CONV.fecha_inicio, fecha_fin: CONV.fecha_fin }, proxima: null },
  "/especialidades": CICLOS,
  "/transportes": TRANSPORTES,
};

// Which set each role reads.
export const DATOS = {
  ALUMNO: { ...COMUNES, ...ALUMNO },
  EMPRESA: { ...COMUNES, ...EMPRESA },
  COORDINADOR: { ...COMUNES, ...CENTRO },
  ADMINISTRADOR: { ...COMUNES, ...CENTRO },
};
