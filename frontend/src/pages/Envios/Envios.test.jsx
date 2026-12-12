// Configuración › Envíos (migration 031): the record of automatic emails, the
// health line, filters in the address, and resending a failed one.
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import Envios, { etiquetaCorreo } from "./Envios.jsx";
import SaludCorreo, { haceCuanto, resumenSalud } from "./SaludCorreo.jsx";
import { iniciarSesion, renderPagina, simularApi } from "../../testUtils";

const envio = (extra) => ({
  id_envio: 1, clave_plantilla: "solicitud_alumno_validada", correo: "Solicitud de alumno validada",
  destinatario: "ana@example.test", asunto: "Tu solicitud está validada", estado: "ENVIADO", modo: "smtp",
  intentos: 1, error: null, reenviable: true, siguiente_intento: null, creado_en: "2026-12-10T08:00:00",
  enviado_en: "2026-12-10T08:00:01", id_envio_origen: null, reenviado_por: null, id_reenvio: null, ...extra,
});
const LISTA = {
  envios: [
    envio({ id_envio: 3, estado: "FALLIDO", destinatario: "ana@exmaple.test", error: "El servidor rechazó la dirección del destinatario. (550 User unknown)" }),
    envio({ id_envio: 2, estado: "PENDIENTE", intentos: 2, siguiente_intento: "2026-12-10T09:10:00", error: "No se pudo conectar con el servidor de correo." }),
    envio({ id_envio: 1 }),
    envio({ id_envio: 4, clave_plantilla: "restablecer_contrasena", correo: "Restablecer contraseña", estado: "FALLIDO", reenviable: false, error: "x" }),
  ],
  total: 4, pagina: 1, por_pagina: 50,
};
const SALUD = { modo: "smtp", ultimo_envio: new Date(Date.now() - 2 * 3600e3).toISOString(), enviados_24h: 3, fallidos_24h: 1, reintentando: 1, smtp: { ok: true }, alerta: null };

beforeEach(() => iniciarSesion({ id: 1, rol: "ADMINISTRADOR", nombre: "Admin" }));

test("each email shows what happened to it; only failed ones that can be resent offer «Reenviar»", async () => {
  simularApi({ "GET /envios-correo": LISTA, "GET /envios-correo/salud": SALUD, "GET /correos": { correos: [] } });
  renderPagina(<Envios />, { ruta: "/configuracion/envios" });
  const filas = await screen.findAllByRole("listitem");
  expect(filas).toHaveLength(4);
  expect(within(filas[0]).getByText("Fallido")).toBeInTheDocument();
  expect(within(filas[0]).getByText(/550 User unknown/)).toBeInTheDocument();
  expect(within(filas[0]).getByRole("button", { name: "Reenviar" })).toBeInTheDocument();
  expect(within(filas[1]).getByText("Reintentando")).toBeInTheDocument();
  expect(within(filas[1]).getByText(/2 intentos · próximo intento/)).toBeInTheDocument();
  expect(within(filas[1]).queryByRole("button", { name: "Reenviar" })).toBeNull();
  expect(within(filas[2]).getByText("Enviado")).toBeInTheDocument();
  expect(within(filas[3]).queryByRole("button", { name: "Reenviar" })).toBeNull();
  expect(within(filas[3]).getByText(/el enlace de contraseña es secreto/)).toBeInTheDocument();
  expect(screen.getByText(/Último correo enviado hace 2 h · 1 fallo en 24 h · 1 correo pendiente de reintento/)).toBeInTheDocument();
});

test("resend: the address can be corrected; the list reloads", async () => {
  const { llamadas } = simularApi({
    "GET /envios-correo": LISTA,
    "GET /envios-correo/salud": SALUD,
    "GET /correos": { correos: [] },
    "POST /envios-correo/:id/reenviar": { enviado: true, message: "Correo reenviado." },
  });
  renderPagina(<Envios />, { ruta: "/configuracion/envios" });
  const [fila] = await screen.findAllByRole("listitem");
  fireEvent.click(within(fila).getByRole("button", { name: "Reenviar" }));
  const dialogo = screen.getByRole("dialog", { name: "Reenviar el correo" });
  const campo = within(dialogo).getByLabelText("Enviar a");
  expect(campo).toHaveValue("ana@exmaple.test");
  fireEvent.change(campo, { target: { value: "ana@example.test" } });
  fireEvent.click(within(dialogo).getByRole("button", { name: "Reenviar" }));
  await waitFor(() => expect(llamadas.some((l) => l.path === "/envios-correo/3/reenviar")).toBe(true));
  expect(llamadas.find((l) => l.path === "/envios-correo/3/reenviar").body).toEqual({ destinatario: "ana@example.test" });
  expect(await screen.findByText("Correo reenviado.")).toBeInTheDocument();
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(llamadas.filter((l) => l.path === "/envios-correo").length).toBe(2);
});

test("filters go to the server and to the address", async () => {
  const { llamadas } = simularApi({
    "GET /envios-correo": { ...LISTA, envios: [], total: 0 },
    "GET /envios-correo/salud": SALUD,
    "GET /correos": { correos: [{ clave: "solicitud_alumno_validada", nombre: "Solicitud de alumno validada" }] },
  });
  renderPagina(<Envios />, { ruta: "/configuracion/envios" });
  expect(await screen.findByText("Todavía no se ha enviado ningún correo.")).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Estado"), { target: { value: "FALLIDO" } });
  await waitFor(() => expect(llamadas.some((l) => l.url.includes("/envios-correo?estado=FALLIDO"))).toBe(true));
  expect(screen.getByTestId("ruta")).toHaveTextContent("estado=FALLIDO");
  expect(await screen.findByText("Ningún envío coincide con los filtros.")).toBeInTheDocument();
});

test("health: a red alert when sending is broken, a link from the Panel", () => {
  const { rerender } = renderPagina(
    <SaludCorreo salud={{ ...SALUD, alerta: "Los tres últimos intentos de envío han fallado." }} enlace />,
  );
  expect(screen.getByRole("alert")).toHaveTextContent("El envío de correos tiene un problema. Los tres últimos intentos de envío han fallado.");
  expect(screen.getByRole("link", { name: "Ver envíos" })).toHaveAttribute("href", "/configuracion/envios");
  rerender(<SaludCorreo salud={{ ...SALUD, modo: "log", fallidos_24h: 0, reintentando: 0 }} />);
  expect(screen.getByRole("status")).toHaveTextContent("modo de registro");
});

test("on the Panel the line only shows when something needs attention", () => {
  const bien = { ...SALUD, alerta: null, fallidos_24h: 0, reintentando: 0 };
  const { rerender } = renderPagina(<SaludCorreo salud={bien} soloProblemas />);
  expect(screen.queryByRole("status")).toBeNull();
  rerender(<SaludCorreo salud={{ ...bien, fallidos_24h: 1 }} soloProblemas />);
  expect(screen.getByRole("status")).toHaveTextContent("1 fallo en 24 h");
  rerender(<SaludCorreo salud={{ ...bien, alerta: "El servidor de correo no responde." }} soloProblemas />);
  expect(screen.getByRole("alert")).toBeInTheDocument();
});

test("time and summary texts", () => {
  expect(etiquetaCorreo({ grupo: "SOLICITUD_EMPRESA", nombre: "Solicitud recibida" })).toBe("Empresa · Solicitud recibida");
  expect(etiquetaCorreo({ grupo: "GENERAL", nombre: "Pie" })).toBe("Pie");
  const ahora = Date.parse("2026-12-10T10:00:00");
  expect(haceCuanto("2026-12-10T09:59:40", ahora)).toBe("hace un momento");
  expect(haceCuanto("2026-12-10T09:15:00", ahora)).toBe("hace 45 min");
  expect(haceCuanto("2026-12-07T10:00:00", ahora)).toBe("hace 3 días");
  expect(resumenSalud({ ultimo_envio: null, fallidos_24h: 0, reintentando: 0 })).toBe("Todavía no se ha enviado ningún correo · 0 fallos en 24 h");
});

test("«Ver correo» opens the email as it went out, in a frame without scripts", async () => {
  simularApi({
    "GET /envios-correo": LISTA,
    "GET /envios-correo/salud": SALUD,
    "GET /correos": { correos: [] },
    "GET /envios-correo/:id": {
      id_envio: 1, destinatario: "ana@example.test", estado: "ENVIADO", creado_en: "2026-12-10T08:00:00",
      enviado_en: "2026-12-10T08:00:01", asunto: "Tu solicitud está validada",
      html: "<p>Hola Ana</p>", adjuntos: ["Convenio.pdf"], aproximado: false,
    },
  });
  renderPagina(<Envios />, { ruta: "/configuracion/envios" });
  const filas = await screen.findAllByRole("listitem");
  fireEvent.click(within(filas[2]).getByRole("button", { name: "Ver correo" }));
  const dialogo = await screen.findByRole("dialog", { name: "Solicitud de alumno validada" });
  expect(await within(dialogo).findByText("Tu solicitud está validada")).toBeInTheDocument();
  expect(within(dialogo).getByText("Convenio.pdf")).toBeInTheDocument();
  const frame = within(dialogo).getByTitle(/Contenido del correo/);
  expect(frame.getAttribute("sandbox")).not.toMatch(/allow-scripts/);
  expect(frame.getAttribute("srcdoc")).toContain("<p>Hola Ana</p>");
});

test("a password reset email cannot be shown, and says why", async () => {
  simularApi({
    "GET /envios-correo": LISTA,
    "GET /envios-correo/salud": SALUD,
    "GET /correos": { correos: [] },
    "GET /envios-correo/:id": { id_envio: 4, html: null, adjuntos: [], aviso: "Este correo no se guarda porque lleva un enlace personal para cambiar la contraseña." },
  });
  renderPagina(<Envios />, { ruta: "/configuracion/envios" });
  const filas = await screen.findAllByRole("listitem");
  fireEvent.click(within(filas[3]).getByRole("button", { name: "Ver correo" }));
  const dialogo = await screen.findByRole("dialog");
  expect(await within(dialogo).findByText(/enlace personal para cambiar la contraseña/)).toBeInTheDocument();
  expect(within(dialogo).queryByTitle(/Contenido del correo/)).toBeNull();
});
