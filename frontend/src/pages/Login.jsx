import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useUser } from '../context/UserContext';
import { useToast } from "../components/feedback/ToastProvider.jsx";
import { PiArrowRightBold, PiEyeBold, PiEyeSlashBold } from "react-icons/pi";
import { CSRF_HEADERS, fetchLoose } from "../utils/api.js";
import AccesoLayout, { fechaDeHoy, saludo } from "../components/acceso/AccesoLayout.jsx";

// After signing in: back to the page that asked for it (an expired session,
// a link from an email), otherwise the role's home page.
function redirectByRole(rol, navigate, desde) {
  if (desde && desde.startsWith("/") && !desde.startsWith("//") && desde !== "/login") return navigate(desde, { replace: true });
  if (rol === "EMPRESA") navigate("/companyMain");
  else if (rol === "ALUMNO") navigate("/studentMain");
  else navigate("/panel");
}

const Login = () => {
  const { setUser, sessionNotice, clearSessionNotice } = useUser();
  const navigate = useNavigate();
  const desde = useLocation().state?.desde;
  const toast = useToast();

  const [username, setUsername] = useState("");
  const [perfil, setPerfil] = useState(perfilGuardado);
  const elegido = PERFILES.find((p) => p.id === perfil) || PERFILES[0];
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [verPassword, setVerPassword] = useState(false);

  // Tracks the mandatory password-change flow triggered on first login
  const [mustChangePassword, setMustChangePassword] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    clearSessionNotice();
    setLoading(true);
    try {
      const { res, data } = await fetchLoose("/auth/login", {
        method: "POST",
        headers: { ...CSRF_HEADERS, "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      if (!res.ok) throw new Error(data.error || (res.status === 401 ? "Credenciales incorrectas" : "No se pudo iniciar sesión."));

      if (data.user.must_change_password) {
        // The session is stored only after the new password is set; the
        // backend also blocks every other route until then. The session
        // cookie set by the login authorises the password change.
        setMustChangePassword(true);
        return;
      }

      setUser({ ...data.user, expira: data.expira });
      redirectByRole(data.user.rol, navigate, desde);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setError(null);

    if (newPassword !== confirmPassword) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    if (newPassword.length < 8) {
      setError("La contraseña debe tener al menos 8 caracteres.");
      return;
    }

    setLoading(true);
    try {
      const { res, data } = await fetchLoose("/auth/changePassword", {
        method: "POST",
        headers: {
          ...CSRF_HEADERS,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ currentPassword: password, newPassword }),
      });
      if (!res.ok) throw new Error(data.error || "Error al cambiar contraseña");
      // The server has replaced the session cookie: the old one no longer works.
      const meRes = await fetch("/auth/me", { headers: { ...CSRF_HEADERS } });
      if (meRes.ok) {
        const me = await meRes.json();
        setPassword("");
        setUser({ ...me, expira: data.expira, must_change_password: false });
        toast.success("Contraseña actualizada.");
        redirectByRole(me.rol, navigate, desde);
      } else {
        throw new Error("Contraseña actualizada. Inicia sesión de nuevo.");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (mustChangePassword) {
    return (
      <AccesoLayout
        conPlazo={false}
        titulo="Cambiar contraseña"
        subtitulo="Debes establecer una nueva contraseña antes de continuar."
      >

          <form onSubmit={handleChangePassword} className="space-y-4">
            <div className="space-y-1">
              <label htmlFor="nueva-password" className="text-sm font-semibold text-charcoal-800">
                Nueva contraseña
              </label>
              <input
                id="nueva-password"
                autoComplete="new-password"
                minLength={8}
                type="password"
                placeholder="Nueva contraseña"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                className="input"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="confirmar-password" className="text-sm font-semibold text-charcoal-800">
                Confirmar contraseña
              </label>
              <input
                id="confirmar-password"
                autoComplete="new-password"
                type="password"
                placeholder="Repite la contraseña"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                className="input"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary w-full"
              aria-busy={loading}
            >
              {loading ? "Guardando…" : "Establecer contraseña"}
            </button>

            {error && <div className="login-error" role="alert">{error}</div>}
          </form>
      </AccesoLayout>
    );
  }

  return (
    <AccesoLayout antetitulo={fechaDeHoy()} titulo={saludo()} subtitulo="Entra en tu portal de FP Dual.">

      {sessionNotice && (
        <p role="status" className="mb-5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {sessionNotice}
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <EntroComo
          valor={elegido.id}
          onChange={(id) => {
            setPerfil(id);
            try { localStorage.setItem(CLAVE_PERFIL, id); } catch { /* private mode */ }
          }}
        />

        <div className="space-y-1">
          <label htmlFor="login-usuario" className="text-sm font-semibold text-charcoal-800">
            {elegido.etiqueta}
          </label>
          <input
            id="login-usuario"
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            inputMode={elegido.id === "centro" ? "email" : "text"}
            placeholder={elegido.ejemplo}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            className="input"
          />
        </div>

        <div className="space-y-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <label htmlFor="login-password" className="text-sm font-semibold text-charcoal-800">
              Contraseña
            </label>
            <Link to="/recuperar-contrasena" className="text-xs font-medium text-charcoal-700 underline decoration-charcoal-300 underline-offset-2 hover:text-charcoal-950 hover:decoration-charcoal-950">
              ¿Has olvidado tu contraseña?
            </Link>
          </div>
          <div className="relative">
            <input
              id="login-password"
              type={verPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="input pr-11"
            />
            <button
              type="button"
              onClick={() => setVerPassword((v) => !v)}
              aria-label={verPassword ? "Ocultar la contraseña" : "Mostrar la contraseña"}
              aria-pressed={verPassword}
              className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-charcoal-500 outline-none transition-colors hover:text-charcoal-950 focus-visible:ring-2 focus-visible:ring-charcoal-900/25"
            >
              {verPassword ? <PiEyeSlashBold aria-hidden="true" className="h-[18px] w-[18px]" /> : <PiEyeBold aria-hidden="true" className="h-[18px] w-[18px]" />}
            </button>
          </div>
        </div>

        <button type="submit" disabled={loading} className="btn btn-primary group w-full" aria-busy={loading}>
          {loading ? (
            "Verificando…"
          ) : (
            <>
              Entrar
              <PiArrowRightBold aria-hidden="true" className="transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none" />
            </>
          )}
        </button>

        {error && <div className="login-error" role="alert">{error}</div>}
      </form>

    </AccesoLayout>
  );
};

// Which username each person uses is the most common sign-in mistake: the
// switch only changes the field's label and example (the server accepts any).
const PERFILES = [
  { id: "alumno", nombre: "Alumnado", etiqueta: "DNI o NIE", ejemplo: "12345678Z" },
  { id: "empresa", nombre: "Empresa", etiqueta: "CIF de la empresa", ejemplo: "B12345678" },
  { id: "centro", nombre: "Centro", etiqueta: "Correo del centro", ejemplo: "nombre@zaragoza.salesianos.edu" },
];
const CLAVE_PERFIL = "acceso_perfil";
function perfilGuardado() {
  try {
    return localStorage.getItem(CLAVE_PERFIL) || "alumno";
  } catch {
    return "alumno";
  }
}

function EntroComo({ valor, onChange }) {
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className="mb-1.5 text-sm font-semibold text-charcoal-800">Entro como</legend>
      <div className="grid grid-cols-3 gap-1 rounded-lg bg-surface-100 p-1">
        {PERFILES.map((p) => (
          <label
            key={p.id}
            className={`flex min-h-9 cursor-pointer items-center justify-center rounded-md px-2 text-[13px] font-medium transition-colors duration-150 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-charcoal-900/25 ${
              valor === p.id ? "bg-white text-charcoal-950 shadow-sm" : "text-charcoal-600 hover:text-charcoal-950"
            }`}
          >
            <input type="radio" name="entro-como" value={p.id} checked={valor === p.id} onChange={() => onChange(p.id)} className="sr-only" />
            {p.nombre}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default Login;


