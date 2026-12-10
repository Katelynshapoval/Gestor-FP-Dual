// Guided tour ("Recorrido", audit point 6): while it runs, the app shows the
// real pages as a sample user of the tour's role, every read is answered from
// sample data (datos.js) and nothing is sent to the server (utils/api.js).
// The state lives in sessionStorage, so a reload keeps the tour going and
// closing the tab ends it.

const CLAVE = "fpdual_recorrido";

export const RECORRIDOS = Object.freeze({
  alumno: { rol: "ALUMNO", titulo: "Alumno", usuario: "Lucía Pérez Gómez" },
  empresa: { rol: "EMPRESA", titulo: "Empresa", usuario: "Talleres Ribera S.L." },
  coordinacion: { rol: "COORDINADOR", titulo: "Coordinación", usuario: "Marta Coordinación" },
  administracion: { rol: "ADMINISTRADOR", titulo: "Administración", usuario: "Javier Administración" },
});

// The tour that shows a role's own work.
export const recorridoDeRol = (rol) => Object.keys(RECORRIDOS).find((k) => RECORRIDOS[k].rol === rol) || null;

function leer() {
  try {
    const guardado = JSON.parse(sessionStorage.getItem(CLAVE) || "null");
    return guardado && RECORRIDOS[guardado.id] ? guardado : null;
  } catch {
    return null;
  }
}

let actual = typeof window === "undefined" ? null : leer();
const avisar = new Set();

function guardar(nuevo) {
  actual = nuevo;
  try {
    if (nuevo) sessionStorage.setItem(CLAVE, JSON.stringify(nuevo));
    else sessionStorage.removeItem(CLAVE);
  } catch {
    /* private mode: it lasts until the page is reloaded */
  }
  avisar.forEach((fn) => fn());
}

// { id, paso, guia (popover shown), volverA }
export const recorridoActual = () => actual;
export const enRecorrido = () => Boolean(actual);
export const suscribirRecorrido = (fn) => {
  avisar.add(fn);
  return () => avisar.delete(fn);
};

// One object per tour, so pages that depend on the user do not reload.
const USUARIOS = Object.fromEntries(
  Object.entries(RECORRIDOS).map(([id, r]) => [id, Object.freeze({ id: -1, nombre: r.usuario, rol: r.rol, recorrido: true })]),
);
export const usuarioDeRecorrido = (id) => USUARIOS[id] || null;

export const empezarRecorrido = (id, volverA = "/") => guardar({ id, paso: 0, guia: true, volverA });
export const irAPaso = (paso) => actual && guardar({ ...actual, paso, guia: true });
export const mostrarGuia = (guia) => actual && guardar({ ...actual, guia });
export function terminarRecorrido() {
  const volverA = actual?.volverA || "/";
  guardar(null);
  return volverA;
}
