// The steps of each guided tour. Each step opens `ruta` (and, if given, the
// tab `pestana` of that page), then points at the first visible element that
// matches `destino`. With no `destino`, or when it is not on screen (a phone
// hides the side menu), the text shows on its own in the middle.

const TABPANEL = '[role="tabpanel"]';
const PENDIENTES = '[aria-labelledby="pendientes-titulo"]';
const PESTANAS = '[role="tablist"]';
// On a phone the side menu is hidden: the button that opens it instead.
const AYUDA = '#menu-lateral a[href="/ayuda"], button[aria-controls="menu-movil"]';

const bienvenida = (que) => ({
  titulo: "Recorrido con datos de ejemplo",
  texto: `Te enseñamos ${que} en unos pasos. Los datos son inventados: nada de lo que pulses se guarda ni envía correos. Avanza con «Siguiente» o las flechas, salta a un paso con «Paso 1 de…» y sal cuando quieras con ✕.`,
});

const final = {
  titulo: "Ya lo tienes",
  texto: "Al terminar vuelves a tu página de siempre. El recorrido está en el menú («Recorrido guiado») y el manual completo en «Ayuda».",
  destino: AYUDA,
};

const ALUMNO = [
  { ruta: "/studentMain", ...bienvenida("tu portal") },
  {
    ruta: "/studentMain",
    destino: PENDIENTES,
    titulo: "Lo que te toca",
    texto: "En qué punto está tu proceso y qué te toca ahora. El botón te lleva directo: aquí, a firmar el Anexo II.",
  },
  {
    ruta: "/studentMain",
    destino: PESTANAS,
    titulo: "Tres apartados",
    texto: "Tus datos, tus reservas y tus documentos. El número de cada pestaña indica cuántas cosas esperan.",
  },
  {
    ruta: "/studentMain",
    pestana: "Mis reservas",
    destino: TABPANEL,
    titulo: "Tu reserva",
    texto: "La empresa que te ha reservado, tu tutor en ella y el estado. Cuando el centro la confirma, te llega un correo.",
  },
  {
    ruta: "/studentMain",
    pestana: "Mis documentos",
    destino: TABPANEL,
    titulo: "Subir y firmar",
    texto: "Aquí subes tu CV y el Anexo DGA en PDF, y firmas los documentos del contrato con «Firmar».",
  },
  {
    ruta: "/mi-firma",
    destino: '[data-tour="firma"]',
    titulo: "Tu firma",
    texto: "La creas una vez (con el dedo, el ratón o el móvil) y se pone sola en cada documento que firmes.",
  },
  final,
];

const EMPRESA = [
  { ruta: "/companyMain", ...bienvenida("el portal de tu empresa") },
  {
    ruta: "/companyMain",
    destino: PENDIENTES,
    titulo: "Lo que os toca",
    texto: "En qué punto está vuestra solicitud y lo siguiente que hay que hacer. El botón lleva directo a ello.",
  },
  {
    ruta: "/companyMain",
    destino: PESTANAS,
    titulo: "Vuestros apartados",
    texto: "Datos y plazas, tutores, reservas y documentos. Los cambios de datos los revisa el centro antes de aplicarse.",
  },
  {
    ruta: "/companyMain",
    pestana: "Tutores",
    destino: TABPANEL,
    titulo: "Tutores",
    texto: "Quienes acompañan a los alumnos en la empresa. Cada reserva lleva un tutor; podéis añadir más cuando queráis.",
  },
  {
    ruta: "/companyMain",
    pestana: "Reservas",
    destino: TABPANEL,
    titulo: "Reservas",
    texto: "Cada alumno reservado y lo que le falta. Las etiquetas dicen quién tiene que actuar; «Ver y gestionar» abre la reserva.",
  },
  {
    ruta: "/companyMain",
    pestana: "Documentos",
    destino: TABPANEL,
    titulo: "Documentos",
    texto: "El convenio y los documentos de cada reserva. Lo que os toca subir o firmar aparece marcado.",
  },
  {
    ruta: "/alumnos",
    destino: '[data-tour="lista"]',
    titulo: "Alumnos disponibles",
    texto: "Los alumnos de vuestros ciclos. Abrid la ficha para ver el CV y reservad mientras queden plazas.",
  },
  {
    ruta: "/mi-firma",
    destino: '[data-tour="firma"]',
    titulo: "Vuestra firma",
    texto: "Se crea una vez y se pone sola en el convenio y en los documentos de cada reserva.",
  },
  final,
];

const CENTRO = [
  { ruta: "/panel", ...bienvenida("cómo se gestiona el programa") },
  {
    ruta: "/panel",
    destino: 'section[aria-labelledby="panel-solicitudes"]',
    titulo: "El panel",
    texto: "Lo que espera al centro. Cada tarjeta abre su lista ya filtrada.",
  },
  {
    ruta: "/panel",
    destino: 'section[aria-labelledby="panel-reservas"]',
    titulo: "Reservas por etapas",
    texto: "Las reservas según lo que les falta: tipo de contrato, firmas, documentos o la confirmación.",
  },
  {
    ruta: "/alumnos",
    destino: '[data-tour="lista"]',
    titulo: "Alumnos",
    texto: "Cada solicitud con sus documentos. Valida el CV y el Anexo DGA y después la solicitud. Validar o rechazar se puede deshacer desde el aviso que aparece.",
  },
  {
    ruta: "/empresas",
    destino: '[data-tour="lista"]',
    titulo: "Empresas",
    texto: "Cada empresa con su convenio y sus plazas. Queda validada al validar su convenio firmado.",
  },
  {
    ruta: "/reservas",
    destino: '[data-tour="lista"]',
    titulo: "Reservas",
    texto: "Todas las reservas, agrupadas por lo que les falta. Abre una para confirmarla, cancelarla o ver sus documentos.",
  },
  {
    ruta: "/documentos",
    destino: '[data-tour="lista"]',
    titulo: "Documentos",
    texto: "Todos los documentos, con filtros. «Te toca: validar» marca lo que espera al centro.",
  },
];

const ADMINISTRACION = [
  ...CENTRO,
  {
    ruta: "/configuracion/convocatorias",
    destino: PESTANAS,
    titulo: "Configuración",
    texto: "Solo Administración: convocatorias, ciclos, personal, correos, tipos de documento y la firma del centro.",
  },
  final,
];

export const PASOS = {
  alumno: ALUMNO,
  empresa: EMPRESA,
  coordinacion: [...CENTRO, final],
  administracion: ADMINISTRACION,
};
