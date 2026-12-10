// Authenticated HTTP utilities. The session token lives in an HttpOnly cookie
// set by the backend at login: page scripts never read it, and the browser
// sends it with every same-origin request. localStorage keeps only who is
// logged in and until when (for the menus and the expiry warning), never the
// token. Every request carries CSRF_HEADERS: the backend refuses a write sent
// with the session cookie but without it.
//
// Errors (WF-16, WF-17): every failure throws an Error with
//   err.status  HTTP status (0 when the server could not be reached)
//   err.code    the backend's stable `code` when it sends one, otherwise a
//               generic one: NETWORK, UNAUTHORIZED, FORBIDDEN, NOT_FOUND,
//               CONFLICT, VALIDATION, SERVER
//   err.body    the parsed response body
// Callers decide by status/code, never by parsing the message.
//
// A 401 on a request made during a session means the session is no longer
// valid: the app is told once (SESSION_EXPIRED_EVENT) and UserContext clears
// the session and sends the user to the login page.

import { enRecorrido, suscribirRecorrido } from "../recorrido/estado.js";
import { respuestaRecorrido } from "../recorrido/respuesta.js";

// Every request of the app goes through here. During the guided tour nothing
// reaches the server: reads come from sample data and writes are refused.
export const pedir = (url, options) => (enRecorrido() ? respuestaRecorrido(url, options) : fetch(url, options));

export const SESSION_EXPIRED_EVENT = "fpdual:session-expired";

// The server could not be reached, or a proxy answered that it is down
// (502/503/504): the connection bar (AvisoConexion) shows and retries.
export const SERVIDOR_CAIDO_EVENT = "fpdual:servidor-caido";
const avisarServidorCaido = () => window.dispatchEvent(new Event(SERVIDOR_CAIDO_EVENT));

// Must match CSRF_VALUE in backend/src/middleware/auth.js.
export const CSRF_HEADERS = Object.freeze({ "X-Requested-With": "fpdual" });

const STORAGE_KEY = "user";

export function readStoredSession() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return null;
    const parsed = JSON.parse(saved);
    if (!parsed?.data?.rol || !(parsed.expires > Date.now())) return null;
    return parsed;
  } catch {
    return null;
  }
}

function authHeaders(extra = {}) {
  return { ...CSRF_HEADERS, ...extra };
}

// ── Cache of GET answers (speed, phase C) ───────────────────────────────────
// - Identical GETs in flight share one request.
// - The last answer of every GET is kept in memory, so a page opened again
//   can show it at once (datosGuardados) while it reloads in the background.
// - Catalogues that hardly ever change (CATALOGOS) are answered from memory
//   for the rest of the session; any other answer only while it is under
//   RECIENTE_MS old (the start-up prefetch of paginas.js, a double request).
// - Any write (POST, PUT, PATCH, DELETE), done or refused, empties it, and so do
//   logging in, logging out and an expired session: nothing of one user is
//   ever shown to another, and nobody sees data from before their own change.
// Only in memory: closing the tab forgets it.
const CATALOGOS = /^\/(especialidades|tiposContrato|transportes|tipos-documento)(\?|$)/;
const RECIENTE_MS = 2000;
const guardadas = new Map(); // url → { data, at }
const enVuelo = new Map();
let generacion = 0;

const copia = (data) => (typeof structuredClone === "function" ? structuredClone(data) : JSON.parse(JSON.stringify(data)));

const esEscritura = (options) => !["GET", "HEAD"].includes(String(options?.method || "GET").toUpperCase());

export function vaciarCache() {
  guardadas.clear();
  enVuelo.clear();
  generacion += 1;
}

// The last answer of this GET (a copy), or undefined.
export function datosGuardados(url) {
  return guardadas.has(url) ? copia(guardadas.get(url).data) : undefined;
}

if (typeof window !== "undefined") window.addEventListener(SESSION_EXPIRED_EVENT, vaciarCache);
// Starting or leaving the tour: nothing cached belongs to the other world.
suscribirRecorrido(vaciarCache);

// Ends the session on the server too (clears the cookie). Never fails.
export async function closeServerSession() {
  vaciarCache();
  try {
    if (!enRecorrido()) await fetch("/auth/logout", { method: "POST", headers: { ...CSRF_HEADERS } });
  } catch {
    // Offline: the cookie expires on its own.
  }
}

async function readResponseBody(response) {
  const text = await response.text().catch(() => "");
  if (!text) return {};
  try {
    const parsed = JSON.parse(text);
    if (parsed && typeof parsed === "object") return parsed;
    return { error: String(parsed) };
  } catch {
    return { error: text };
  }
}

const GENERIC_CODE = { 400: "VALIDATION", 401: "UNAUTHORIZED", 403: "FORBIDDEN", 404: "NOT_FOUND", 409: "CONFLICT", 429: "TOO_MANY_ATTEMPTS" };

function messageFromBody(body, status) {
  const raw = body?.error || body?.message;
  if (typeof raw === "string" && raw.trim() && !/^\s*</.test(raw)) return raw.trim();
  if (status === 403) return "No tienes permiso para realizar esta acción.";
  if (status >= 500) return "Error del servidor. Inténtalo de nuevo en unos minutos.";
  return `Error ${status} en la petición.`;
}

export function apiError({ url, status, body = {}, message }) {
  const err = new Error(message || messageFromBody(body, status));
  err.status = status;
  err.code = body.code || GENERIC_CODE[status] || (status >= 500 ? "SERVER" : "ERROR");
  err.body = body;
  err.url = url;
  return err;
}

// 409: the record changed since this screen loaded it (another user, another
// tab, a double click). The backend's message says what happened; the caller
// shows it and reloads the data instead of treating it as a failure.
export const esConflicto = (err) => err?.status === 409;

// Message for a conflict, ending with what the screen did about it.
export const mensajeConflicto = (err) =>
  `${String(err?.message || "Estos datos acaban de cambiar.").replace(/\s+$/, "")} Hemos actualizado la información.`;

// Login and password endpoints answer 401 for wrong credentials: that is not an expired session.
const AUTH_FORM_URLS = ["/auth/login", "/auth/changePassword"];

function notifyUnauthorized(url, inSession, body) {
  if (!inSession || AUTH_FORM_URLS.some((u) => url.startsWith(u))) return;
  window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT, { detail: { code: body?.code || "UNAUTHORIZED", message: body?.error } }));
}

async function send(url, options = {}) {
  const inSession = Boolean(readStoredSession());
  let response;
  try {
    response = await pedir(url, options);
  } catch {
    avisarServidorCaido();
    throw apiError({
      url,
      status: 0,
      body: { code: "NETWORK" },
      message: "No se pudo conectar con el servidor. Comprueba la conexión e inténtalo de nuevo.",
    });
  }
  // Any write that reached the server, done or refused (a 409 says the data
  // changed meanwhile), empties the cache: the reload that follows is fresh.
  if (esEscritura(options)) vaciarCache();
  if (!response.ok) {
    if ([502, 503, 504].includes(response.status)) avisarServidorCaido();
    const body = await readResponseBody(response);
    if (response.status === 401) notifyUnauthorized(url, inSession, body);
    throw apiError({ url, status: response.status, body });
  }
  return response;
}

// For the login-type pages that read the status themselves: a fetch that never
// throws the browser's English errors ("Failed to fetch", "Unexpected token…").
// Resolves { res, data }; rejects with a Spanish message when the server is
// unreachable.
export async function fetchLoose(url, options) {
  let res;
  try {
    res = await pedir(url, options);
    if (esEscritura(options)) vaciarCache(); // a login starts with nothing cached
  } catch {
    throw apiError({ url, status: 0, body: { code: "NETWORK" }, message: "No se pudo conectar con el servidor. Comprueba la conexión e inténtalo de nuevo." });
  }
  const data = await readResponseBody(res);
  if (!res.ok && typeof data.error === "string" && /^\s*</.test(data.error)) {
    // An HTML error page from a proxy: not something to show the user.
    data.error = res.status >= 500 ? "Error del servidor. Inténtalo de nuevo en unos minutos." : "";
  }
  return { res, data };
}

async function requestJSON(url, options) {
  const response = await send(url, options);
  return readResponseBody(response);
}

// Authenticated GET that returns parsed JSON (see the cache above).
export function getJSON(url) {
  const g = guardadas.get(url);
  if (g && (CATALOGOS.test(url) || Date.now() - g.at < RECIENTE_MS)) return Promise.resolve(copia(g.data));
  if (enVuelo.has(url)) return enVuelo.get(url).then(copia);
  const gen = generacion;
  const p = requestJSON(url, { headers: authHeaders() })
    .then((data) => {
      // An answer that started before a write or a logout is not kept.
      if (gen === generacion) guardadas.set(url, { data: copia(data), at: Date.now() });
      return data;
    })
    .finally(() => {
      if (enVuelo.get(url) === p) enVuelo.delete(url);
    });
  enVuelo.set(url, p);
  return p.then(copia);
}

// Authenticated GET that returns a Blob (used for PDF downloads)
export const getBlob = async (url) => {
  const response = await send(url, { headers: authHeaders() });
  return response.blob();
};

// Authenticated POST or PUT with a JSON body
export const postJSON = (url, body, method = "POST") =>
  requestJSON(url, {
    method,
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(body),
  });

export const putJSON = (url, body) => postJSON(url, body, "PUT");

// A POST sent while the page is closing (a held-back action whose «Deshacer»
// toast was still open): keepalive lets it finish after the page is gone. No
// answer is read.
export function enviarAlSalir(url, body) {
  vaciarCache();
  try {
    pedir(url, {
      method: "POST",
      keepalive: true,
      headers: authHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify(body),
    }).catch(() => {});
  } catch {
    // Nothing else can be done while the page closes.
  }
}

export const patchJSON = (url, body) => postJSON(url, body, "PATCH");

// Authenticated POST with FormData (multipart file upload)
export const postForm = (url, formData) =>
  requestJSON(url, {
    method: "POST",
    headers: authHeaders(),
    body: formData,
  });

// Public JSON request (no session needed) with the same error handling.
export const publicJSON = (url, options = {}) =>
  requestJSON(url, {
    ...options,
    headers: { ...CSRF_HEADERS, ...(options.body ? { "Content-Type": "application/json" } : {}), ...(options.headers || {}) },
  });
