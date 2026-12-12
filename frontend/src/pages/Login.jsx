import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useUser } from '../context/UserContext';
import { useToast } from "../components/feedback/ToastProvider.jsx";
import { PiArrowRightBold, PiCheckBold, PiEyeBold, PiEyeSlashBold } from "react-icons/pi";
import { AvisoBloqMayus, useBloqMayus } from "../hooks/useBloqMayus.jsx";
import { CSRF_HEADERS, fetchLoose } from "../utils/api.js";
import AccesoLayout, { fechaDeHoy, saludo } from "../components/acceso/AccesoLayout.jsx";
import { homeForRole, puedeAbrir } from "../navigation.js";

// After signing in: back to the page that asked for it (an expired session,
// a link from an email) when this account can open it, otherwise the role's
// home page. A page left by the previous account (a student signs out and a
// company signs in) is not this one's, so it goes home instead of to
// «No tienes acceso».
export function destinoTrasAcceso(rol, desde) {
  const valido = typeof desde === "string" && desde.startsWith("/") && !desde.startsWith("//") && desde !== "/login";
  return valido && puedeAbrir(rol, desde) ? desde : homeForRole(rol);
}

function redirectByRole(rol, navigate, desde) {
  navigate(destinoTrasAcceso(rol, desde), { replace: true });
}

const Login = () => {
  const { setUser, sessionNotice, clearSessionNotice } = useUser();
  const navigate = useNavigate();
  const desde = useLocation().state?.desde;
  const toast = useToast();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [verPassword, setVerPassword] = useState(false);
  const mayus = useBloqMayus();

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
                {...mayus.handlers}
                aria-describedby="cambio-password-mayus"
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
                {...mayus.handlers}
                aria-describedby="cambio-password-mayus"
                required
                className="input"
              />
              <AvisoBloqMayus id="cambio-password-mayus" activo={mayus.activo} />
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
        <div className="space-y-1">
          <label htmlFor="login-usuario" className="text-sm font-semibold text-charcoal-800">
            Usuario
          </label>
          <input
            id="login-usuario"
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="DNI/NIE, CIF o correo"
            aria-describedby="login-usuario-ayuda"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            className="input"
          />
          <QueUsuario valor={username} />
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
              {...mayus.handlers}
              aria-describedby="login-password-mayus"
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
          <AvisoBloqMayus id="login-password-mayus" activo={mayus.activo} />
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

// Which username each person uses is the most common sign-in mistake. One
// quiet line under the field; as the person types, the kind it looks like is
// marked (only a hint: the server accepts any of them and decides).
const USUARIOS = [
  { id: "alumno", quien: "Alumnos", que: "DNI/NIE", re: /^(\d{8}|[XYZ]\d{7})[A-Z]$/i },
  { id: "empresa", quien: "Empresas", que: "CIF", re: /^[ABCDEFGHJNPQRSUVW]\d{7}[0-9A-J]$/i },
  { id: "centro", quien: "Centro", que: "correo", re: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
];

function QueUsuario({ valor }) {
  const limpio = valor.trim().replace(/[\s-]/g, "");
  const reconocido = USUARIOS.find((u) => (u.id === "centro" ? u.re.test(valor.trim()) : u.re.test(limpio)))?.id || null;
  return (
    <p id="login-usuario-ayuda" className="m-0 flex flex-wrap gap-x-2.5 gap-y-0.5 pt-0.5 text-xs leading-5 text-muted">
      {USUARIOS.map((u) => (
        <span key={u.id} className={`inline-flex items-center gap-1 transition-colors duration-150 ${reconocido === u.id ? "text-green-800" : ""}`}>
          {reconocido === u.id && <PiCheckBold aria-hidden="true" className="h-3 w-3" />}
          <span className={`font-semibold ${reconocido === u.id ? "" : "text-charcoal-700"}`}>{u.quien}:</span> {u.que}
        </span>
      ))}
    </p>
  );
}

export default Login;


