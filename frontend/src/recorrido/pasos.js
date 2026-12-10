// The steps of each guided tour. Each step opens `ruta` (and, if given, the
// tab `pestana` of that page), then points at the first visible element that
// matches `destino`. With no `destino`, or when it is not on screen (a phone
// hides the side menu), the text shows on its own in the middle.

const TABPANEL = '[role="tabpanel"]';
const PENDIENTES = '[aria-labelledby="pendientes-titulo"]';
const PESTANAS = '[role="tablist"]';
const AYUDA = '#menu-lateral a[href="/ayuda"]';

const bienvenida = (que) => ({
  titulo: "Recorrido con datos de ejemplo",
  texto: `Te enseñamos ${que} en unos pasos. Las personas, empresas y documentos que verás son inventados y nada de lo que pulses se guarda ni envía correos. Puedes salir cuando quieras con «Salir del recorrido».`,
});

const final = {
  titulo: "Ya lo tienes",
  texto: "Puedes seguir mirando los datos de ejemplo o terminar. El recorrido está siempre en el menú, en «Recorrido guiado», y la ayuda completa en «Ayuda».",
  destino: AYUDA,
};

const ALUMNO = [
  { ruta: "/studentMain", ...bienvenida("tu portal") },
  {
    ruta: "/studentMain",
    destino: PENDIENTES,
    titulo: "Lo que te toca",
    texto: "Arriba ves en qué punto está tu proceso y qué tienes que hacer ahora. Cada aviso lleva a su sitio: aquí, firmar el Anexo II de tu reserva.",
  },
  {
    ruta: "/studentMain",
    destino: PESTANAS,
    titulo: "Tres apartados",
    texto: "«Mi solicitud» tiene tus datos; «Mis reservas», la empresa que te ha reservado; «Mis documentos», lo que hay que subir o firmar. El número indica cuántas cosas esperan.",
  },
  {
    ruta: "/studentMain",
    pestana: "Mis reservas",
    destino: TABPANEL,
    titulo: "Tu reserva",
    texto: "Cuando una empresa te reserva aparece aquí, con su estado, tu tutor en la empresa y los documentos del contrato. El centro la confirma y te avisa por correo.",
  },
  {
    ruta: "/studentMain",
    pestana: "Mis documentos",
    destino: TABPANEL,
    titulo: "Subir y firmar",
    texto: "Tu CV y el Anexo DGA se suben aquí en PDF. Los documentos del contrato se firman con «Firmar»; si te equivocas, puedes retirar tu firma mientras nadie más haya firmado después.",
  },
  {
    ruta: "/mi-firma",
    destino: '[data-tour="firma"]',
    titulo: "Tu firma",
    texto: "La creas una vez, con el dedo, el ratón o desde el móvil con un código QR, y se pone en cada documento que firmes.",
  },
  final,
];

const EMPRESA = [
  { ruta: "/companyMain", ...bienvenida("el portal de tu empresa") },
  {
    ruta: "/companyMain",
    destino: PENDIENTES,
    titulo: "Lo que os toca",
    texto: "Aquí veis en qué punto está vuestra solicitud y lo siguiente que hay que hacer: subir un documento, firmar o reservar alumnos.",
  },
  {
    ruta: "/companyMain",
    destino: PESTANAS,
    titulo: "Vuestros apartados",
    texto: "Datos de la empresa y plazas por ciclo, tutores, reservas y documentos. Los cambios de datos los revisa el centro antes de aplicarlos.",
  },
  {
    ruta: "/companyMain",
    pestana: "Tutores",
    destino: TABPANEL,
    titulo: "Tutores",
    texto: "Las personas que acompañan a los alumnos en la empresa. Al reservar a un alumno le asignáis uno; podéis añadir más o desactivar a quien ya no esté.",
  },
  {
    ruta: "/companyMain",
    pestana: "Reservas",
    destino: TABPANEL,
    titulo: "Reservas",
    texto: "Cada alumno reservado, con su estado: pendiente hasta que el centro la confirma. Desde aquí se elige el tipo de contrato y se ven los documentos de cada una.",
  },
  {
    ruta: "/companyMain",
    pestana: "Documentos",
    destino: TABPANEL,
    titulo: "Documentos",
    texto: "El convenio y los documentos de cada reserva. Lo que tenéis que subir o firmar se marca como pendiente para vosotros.",
  },
  {
    ruta: "/alumnos",
    destino: '[data-tour="lista"]',
    titulo: "Alumnos disponibles",
    texto: "Con la solicitud validada, aquí aparecen los alumnos de vuestros ciclos. Abrid su ficha para ver el CV y reservad mientras queden plazas.",
  },
  {
    ruta: "/mi-firma",
    destino: '[data-tour="firma"]',
    titulo: "Vuestra firma",
    texto: "Se crea una vez y se pone en el convenio y en los documentos de cada reserva al pulsar «Firmar».",
  },
  final,
];

const CENTRO = [
  { ruta: "/panel", ...bienvenida("cómo se gestiona el programa") },
  {
    ruta: "/panel",
    destino: 'section[aria-labelledby="panel-solicitudes"]',
    titulo: "El panel",
    texto: "Lo que espera al centro: solicitudes por revisar, cambios de datos y documentos por validar. Cada tarjeta lleva a la lista ya filtrada.",
  },
  {
    ruta: "/panel",
    destino: 'section[aria-labelledby="panel-reservas"]',
    titulo: "Reservas por etapas",
    texto: "Las reservas según lo que les falta: tipo de contrato, firmas, documentos o la confirmación del centro.",
  },
  {
    ruta: "/alumnos",
    destino: '[data-tour="lista"]',
    titulo: "Alumnos",
    texto: "Cada solicitud con sus documentos. Valida el CV y el Anexo DGA y después la solicitud; al rechazar se pide un motivo, y durante unos segundos puedes deshacerlo antes de que se envíe el correo.",
  },
  {
    ruta: "/empresas",
    destino: '[data-tour="lista"]',
    titulo: "Empresas",
    texto: "Las solicitudes de empresa, su convenio y sus plazas. Una empresa queda validada al validar su convenio firmado.",
  },
  {
    ruta: "/reservas",
    destino: '[data-tour="lista"]',
    titulo: "Reservas",
    texto: "Todas las reservas agrupadas por lo que les falta. Al abrir una ves sus documentos y puedes confirmarla, cancelarla o deshacer la confirmación.",
  },
  {
    ruta: "/documentos",
    destino: '[data-tour="lista"]',
    titulo: "Documentos",
    texto: "El seguimiento de todos los documentos, con filtros. «Te toca: validar» marca lo que espera al centro.",
  },
];

const ADMINISTRACION = [
  ...CENTRO,
  {
    ruta: "/configuracion/convocatorias",
    destino: PESTANAS,
    titulo: "Configuración",
    texto: "Solo Administración: convocatorias y plazos, ciclos, personal del centro, plantillas de correo, envíos, tipos de documento y la firma del centro.",
  },
  final,
];

export const PASOS = {
  alumno: ALUMNO,
  empresa: EMPRESA,
  coordinacion: [...CENTRO, final],
  administracion: ADMINISTRACION,
};
