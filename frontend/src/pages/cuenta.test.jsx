// Account pages: login (per role, forced password change, errors, session
// notice), forgotten password, reset from the email link and voluntary change.
import { fireEvent, screen, waitFor } from "@testing-library/react";
import Login, { destinoTrasAcceso } from "./Login";
import { RecuperarPassword, RestablecerPassword } from "./RecuperarPassword.jsx";
import CambiarPassword from "./CambiarPassword.jsx";
import { iniciarSesion, renderPagina, simularApi } from "../testUtils";

const escribir = (label, valor) => fireEvent.change(screen.getByLabelText(label), { target: { value: valor } });
const ruta = () => screen.getByTestId("ruta").textContent;
// The sign-in pages also read the application period (a GET); the checks
// below are about what is sent.
const envios = (llamadas) => llamadas.filter((l) => l.method !== "GET");

beforeEach(() => iniciarSesion(null));

function entrar(usuario = "  ana@centro.test ", password = "secreta123") {
  escribir("Usuario", usuario);
  escribir("Contraseña", password);
  fireEvent.click(screen.getByRole("button", { name: "Entrar" }));
}

const EXPIRA = Date.now() + 8 * 3600_000;

describe("login", () => {
  test.each([
    ["COORDINADOR", "/panel"],
    ["ADMINISTRADOR", "/panel"],
    ["EMPRESA", "/companyMain"],
    ["ALUMNO", "/studentMain"],
  ])("%s goes to %s and the session is stored", async (rol, destino) => {
    const { llamadas } = simularApi({ "POST /auth/login": { expira: EXPIRA, user: { id: 1, rol, nombre: "X" } } });
    renderPagina(<Login />, { ruta: "/login", patron: "/login" });
    entrar();
    await waitFor(() => expect(ruta()).toBe(destino));
    expect(envios(llamadas)[0].body).toEqual({ username: "ana@centro.test", password: "secreta123" });
    const guardada = JSON.parse(localStorage.getItem("user"));
    expect(guardada.data).toMatchObject({ rol });
    // The token lives only in the HttpOnly cookie: page storage never has it.
    expect(guardada.data.token).toBeUndefined();
    expect(guardada.expires).toBe(EXPIRA);
    expect(envios(llamadas)[0].headers["X-Requested-With"]).toBe("fpdual");
  });

  test("back to the page that asked for the login only if this account can open it", () => {
    // A student signed out on /studentMain, then a company signs in: its own home.
    expect(destinoTrasAcceso("EMPRESA", "/studentMain")).toBe("/companyMain");
    expect(destinoTrasAcceso("ALUMNO", "/companyMain?tab=documentos")).toBe("/studentMain");
    expect(destinoTrasAcceso("COORDINADOR", "/configuracion/envios")).toBe("/panel");
    expect(destinoTrasAcceso("EMPRESA", "/mi-firma")).toBe("/mi-firma");
    // An expired session or an email link to one's own page still returns there.
    expect(destinoTrasAcceso("ADMINISTRADOR", "/reservas?id=4")).toBe("/reservas?id=4");
    expect(destinoTrasAcceso("EMPRESA", "/alumnos/12")).toBe("/alumnos/12");
    expect(destinoTrasAcceso("ALUMNO", "/ayuda")).toBe("/ayuda");
    for (const raro of ["//evil.test", "https://evil.test", "/login", undefined, 5]) {
      expect(destinoTrasAcceso("ALUMNO", raro)).toBe("/studentMain");
    }
  });

  test("wrong credentials show the server's message and keep the user on the page", async () => {
    simularApi({ "POST /auth/login": { status: 401, body: { error: "Credenciales incorrectas." } } });
    renderPagina(<Login />, { ruta: "/login", patron: "/login" });
    entrar();
    expect(await screen.findByRole("alert")).toHaveTextContent("Credenciales incorrectas.");
    expect(ruta()).toBe("/login");
    expect(localStorage.getItem("user")).toBeNull();
  });

  test("a temporary password forces a new one before entering, and the session starts only then", async () => {
    const { llamadas } = simularApi({
      "POST /auth/login": { expira: EXPIRA, user: { id: 1, rol: "EMPRESA", must_change_password: true } },
      "POST /auth/changePassword": { expira: EXPIRA + 1 },
      "GET /auth/me": { id: 1, rol: "EMPRESA", nombre: "ACME" },
    });
    renderPagina(<Login />, { ruta: "/login", patron: "/login" });
    entrar("B12345674", "temporal1");
    expect(await screen.findByRole("heading", { name: "Cambiar contraseña" })).toBeInTheDocument();
    expect(localStorage.getItem("user")).toBeNull();

    escribir("Nueva contraseña", "nueva-clave");
    escribir("Confirmar contraseña", "otra-clave");
    fireEvent.click(screen.getByRole("button", { name: "Establecer contraseña" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("no coinciden");

    escribir("Nueva contraseña", "corta");
    escribir("Confirmar contraseña", "corta");
    fireEvent.click(screen.getByRole("button", { name: "Establecer contraseña" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("8 caracteres");

    escribir("Nueva contraseña", "nueva-clave");
    escribir("Confirmar contraseña", "nueva-clave");
    fireEvent.click(screen.getByRole("button", { name: "Establecer contraseña" }));
    await waitFor(() => expect(ruta()).toBe("/companyMain"));
    const cambio = llamadas.find((l) => l.path === "/auth/changePassword");
    // Authorised by the cookie the login set; only the CSRF header is added.
    expect(cambio.headers.Authorization).toBeUndefined();
    expect(cambio.headers["X-Requested-With"]).toBe("fpdual");
    expect(cambio.body).toEqual({ currentPassword: "temporal1", newPassword: "nueva-clave" });
    expect(llamadas.find((l) => l.path === "/auth/me").headers.Authorization).toBeUndefined();
    const guardada = JSON.parse(localStorage.getItem("user"));
    expect(guardada.data).toMatchObject({ rol: "EMPRESA", must_change_password: false });
    expect(guardada.data.token).toBeUndefined();
    expect(guardada.expires).toBe(EXPIRA + 1);
  });

  test("a failed forced change shows the error", async () => {
    simularApi({
      "POST /auth/login": { expira: EXPIRA, user: { id: 1, rol: "ALUMNO", must_change_password: true } },
      "POST /auth/changePassword": { status: 400, body: { error: "Contraseña débil." } },
    });
    renderPagina(<Login />, { ruta: "/login", patron: "/login" });
    entrar("12345678Z", "temporal1");
    await screen.findByRole("heading", { name: "Cambiar contraseña" });
    escribir("Nueva contraseña", "nueva-clave");
    escribir("Confirmar contraseña", "nueva-clave");
    fireEvent.click(screen.getByRole("button", { name: "Establecer contraseña" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Contraseña débil.");
  });
});

describe("caps lock", () => {
  test("typing a password with Caps Lock on says so under the field, until it is off or the field is left", async () => {
    simularApi({});
    renderPagina(<Login />, { ruta: "/login", patron: "/login" });
    const campo = screen.getByLabelText("Contraseña");
    fireEvent.keyDown(campo, { key: "A", modifierCapsLock: true });
    expect(screen.getByText("Bloq Mayús está activado.")).toBeInTheDocument();
    expect(campo.getAttribute("aria-describedby")).toContain("login-password-mayus");
    fireEvent.keyUp(campo, { key: "a", modifierCapsLock: false });
    expect(screen.queryByText("Bloq Mayús está activado.")).toBeNull();
    fireEvent.keyDown(campo, { key: "A", modifierCapsLock: true });
    fireEvent.blur(campo);
    expect(screen.queryByText("Bloq Mayús está activado.")).toBeNull();
  });
});

describe("which username to use", () => {
  test("the hint under the field marks the kind the typed username looks like", () => {
    simularApi({});
    renderPagina(<Login />, { ruta: "/login", patron: "/login" });
    const ayuda = document.getElementById("login-usuario-ayuda");
    expect(ayuda).toHaveTextContent("Alumnos: DNI/NIE");
    expect(ayuda).toHaveTextContent("Empresas: CIF");
    expect(ayuda).toHaveTextContent("Centro: correo");
    const campo = screen.getByLabelText("Usuario");
    expect(campo).toHaveAttribute("aria-describedby", "login-usuario-ayuda");
    const marcado = () => [...ayuda.querySelectorAll(".text-green-800")].map((e) => e.textContent);
    expect(marcado()).toEqual([]);
    fireEvent.change(campo, { target: { value: "x1234567l" } });
    expect(marcado()).toEqual(["Alumnos: DNI/NIE"]);
    fireEvent.change(campo, { target: { value: "B-12345678" } });
    expect(marcado()).toEqual(["Empresas: CIF"]);
    fireEvent.change(campo, { target: { value: "ana@zaragoza.salesianos.edu" } });
    expect(marcado()).toEqual(["Centro: correo"]);
  });
});

describe("forgotten password", () => {
  test("sends the user and shows the server's message", async () => {
    const { llamadas } = simularApi({ "POST /auth/forgotPassword": { message: "Si la cuenta existe, te enviaremos un enlace." } });
    renderPagina(<RecuperarPassword />);
    escribir("Usuario", " 12345678Z ");
    fireEvent.click(screen.getByRole("button", { name: "Enviar enlace" }));
    expect(await screen.findByRole("status")).toHaveTextContent("te enviaremos un enlace");
    expect(envios(llamadas)[0].body).toEqual({ username: "12345678Z" });
  });

  test("an error is shown and the form stays", async () => {
    simularApi({ "POST /auth/forgotPassword": { status: 429, body: { error: "Demasiadas peticiones." } } });
    renderPagina(<RecuperarPassword />);
    escribir("Usuario", "x");
    fireEvent.click(screen.getByRole("button", { name: "Enviar enlace" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Demasiadas peticiones.");
  });
});

describe("reset from the email link", () => {
  test("without a code the link is invalid", () => {
    simularApi();
    renderPagina(<RestablecerPassword />, { ruta: "/restablecer-contrasena" });
    expect(screen.getByRole("heading", { name: "Enlace no válido" })).toBeInTheDocument();
  });

  test("checks length and match locally, then sends the code and goes to login", async () => {
    const { llamadas } = simularApi({ "POST /auth/resetPassword": { message: "Contraseña actualizada." } });
    renderPagina(<RestablecerPassword />, { ruta: "/restablecer-contrasena?token=abc", patron: "/restablecer-contrasena" });
    escribir("Nueva contraseña", "corta");
    escribir("Confirmar contraseña", "corta");
    fireEvent.click(screen.getByRole("button", { name: "Guardar contraseña" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("8 caracteres");
    escribir("Nueva contraseña", "nueva-clave");
    escribir("Confirmar contraseña", "nueva-otra");
    fireEvent.click(screen.getByRole("button", { name: "Guardar contraseña" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("no coinciden");
    expect(envios(llamadas)).toHaveLength(0);
    escribir("Confirmar contraseña", "nueva-clave");
    fireEvent.click(screen.getByRole("button", { name: "Guardar contraseña" }));
    await waitFor(() => expect(ruta()).toBe("/login"));
    expect(envios(llamadas)[0].body).toEqual({ token: "abc", newPassword: "nueva-clave" });
  });

  test("an expired code shows the server's message and offers a new link", async () => {
    simularApi({ "POST /auth/resetPassword": { status: 400, body: { error: "El enlace ha caducado." } } });
    renderPagina(<RestablecerPassword />, { ruta: "/restablecer-contrasena?token=abc", patron: "/restablecer-contrasena" });
    escribir("Nueva contraseña", "nueva-clave");
    escribir("Confirmar contraseña", "nueva-clave");
    fireEvent.click(screen.getByRole("button", { name: "Guardar contraseña" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("caducado");
    expect(screen.getByRole("link", { name: "Pedir un enlace nuevo" })).toHaveAttribute("href", "/recuperar-contrasena");
  });
});

describe("voluntary password change", () => {
  beforeEach(() => iniciarSesion({ id: 1, rol: "ADMINISTRADOR", nombre: "Admin" }));

  test("needs the current one, 8 characters and a match", async () => {
    const { llamadas } = simularApi();
    renderPagina(<CambiarPassword />);
    // The browser's own checks (`required`, `minLength`) stop a click on the
    // button; submitting the form directly reaches the app's checks behind them.
    const enviar = () =>
      fireEvent.submit(screen.getByRole("button", { name: /Cambiar contraseña|Guardar/ }).closest("form"));
    enviar();
    expect(await screen.findByText("Introduce tu contraseña actual.")).toBeInTheDocument();
    escribir("Contraseña actual", "vieja-clave");
    escribir("Nueva contraseña", "corta");
    enviar();
    expect(await screen.findByText(/al menos 8 caracteres/)).toBeInTheDocument();
    escribir("Nueva contraseña", "nueva-clave");
    escribir("Confirmar nueva contraseña", "nueva-otra");
    enviar();
    expect(await screen.findByText("Las contraseñas no coinciden.")).toBeInTheDocument();
    expect(llamadas).toHaveLength(0);
  });

  test("on success the session keeps the new expiry and the form is cleared", async () => {
    const { llamadas } = simularApi({ "POST /auth/changePassword": { expira: EXPIRA + 5 } });
    renderPagina(<CambiarPassword />);
    escribir("Contraseña actual", "vieja-clave");
    escribir("Nueva contraseña", "nueva-clave");
    escribir("Confirmar nueva contraseña", "nueva-clave");
    fireEvent.click(screen.getByRole("button", { name: /Cambiar contraseña|Guardar/ }));
    await waitFor(() => expect(JSON.parse(localStorage.getItem("user")).expires).toBe(EXPIRA + 5));
    expect(llamadas[0].headers.Authorization).toBeUndefined();
    expect(llamadas[0].headers["X-Requested-With"]).toBe("fpdual");
    expect(screen.getByLabelText("Contraseña actual")).toHaveValue("");
  });

  test("a wrong current password shows the server's error", async () => {
    simularApi({ "POST /auth/changePassword": { status: 400, body: { error: "La contraseña actual no es correcta." } } });
    renderPagina(<CambiarPassword />);
    escribir("Contraseña actual", "mala-clave");
    escribir("Nueva contraseña", "nueva-clave");
    escribir("Confirmar nueva contraseña", "nueva-clave");
    fireEvent.click(screen.getByRole("button", { name: /Cambiar contraseña|Guardar/ }));
    expect(await screen.findByText("La contraseña actual no es correcta.")).toBeInTheDocument();
  });
});
