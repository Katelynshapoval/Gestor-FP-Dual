// Answers a request during the guided tour without reaching the server:
// GETs from the sample data of the tour's role, every write refused.
import { recorridoActual, RECORRIDOS } from "./estado.js";

export const NO_SE_GUARDA = "En el recorrido no se guarda nada: son datos de ejemplo.";
export const NO_DISPONIBLE = "Esto no se puede abrir en el recorrido: son datos de ejemplo.";

const copia = (data) => JSON.parse(JSON.stringify(data));

function respuesta(status, body) {
  const texto = JSON.stringify(body);
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (h) => (String(h).toLowerCase() === "content-type" ? "application/json" : null) },
    json: async () => copia(body),
    text: async () => texto,
    blob: async () => new Blob([texto], { type: "application/json" }),
  };
}

// Same contract as fetch(url, options), for utils/api.js and utils/firma.js.
export async function respuestaRecorrido(url, options = {}) {
  const metodo = String(options.method || "GET").toUpperCase();
  if (!["GET", "HEAD"].includes(metodo)) return respuesta(423, { error: NO_SE_GUARDA, code: "RECORRIDO" });
  const rol = RECORRIDOS[recorridoActual()?.id]?.rol;
  // The sample data download only when a tour runs.
  const { DATOS } = await import("./datos.js");
  const datos = DATOS[rol] || {};
  const ruta = String(url).replace(/^https?:\/\/[^/]+/, "").split("?")[0];
  return ruta in datos ? respuesta(200, datos[ruta]) : respuesta(404, { error: NO_DISPONIBLE, code: "RECORRIDO" });
}
