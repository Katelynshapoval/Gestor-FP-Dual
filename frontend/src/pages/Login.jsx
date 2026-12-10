import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useUser } from '../context/UserContext';
import { useToast } from "../components/feedback/ToastProvider.jsx";
import { PiArrowRightBold, PiBuildingsBold, PiEyeBold, PiEyeSlashBold, PiStudentBold } from "react-icons/pi";
import { CSRF_HEADERS, fetchLoose } from "../utils/api.js";
import AccesoLayout from "../components/acceso/AccesoLayout.jsx";

// Redirects the user to their role's home page after a successful login
function redirectByRole(rol, navigate) {
  if (rol === "EMPRESA") navigate("/companyMain");
  else if (rol === "ALUMNO") navigate("/studentMain");
  else navigate("/panel");
}

const Login = () => {
  const { setUser, sessionNotice, clearSessionNotice } = useUser();
  const navigate = useNavigate();
  const toast = useToast();

  const [username, setUsername] = useState("");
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
      redirectByRole(data.user.rol, navigate);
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
        redirectByRole(me.rol, navigate);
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
      <AccesoLayout>
          <h1>Cambiar contraseña</h1>
          <p className="subtitle">Es tu primera vez: elige una contraseña nueva antes de continuar.</p>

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
    <AccesoLayout>
      <h1>Acceder</h1>
      <p className="subtitle">Entra para ver tu solicitud, tus reservas y tus documentos.</p>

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
            aria-describedby="login-usuario-ayuda"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            className="input"
          />
          {/* Who uses what, right where it is needed. */}
          <p id="login-usuario-ayuda" className="m-0 text-xs text-muted">
            Personal del centro: tu correo · Empresas: el CIF · Alumnos: el DNI/NIE
          </p>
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

      {/* For people who arrive here before applying. */}
      <div className="mt-7 border-t border-surface-200 pt-5">
        <p className="m-0 text-sm font-semibold text-charcoal-900">¿Aún no has presentado tu solicitud?</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link to="/addDualStudent" className="btn btn-secondary btn-sm">
            <PiStudentBold aria-hidden="true" /> Soy alumno o alumna
          </Link>
          <Link to="/addCompanyRequest" className="btn btn-secondary btn-sm">
            <PiBuildingsBold aria-hidden="true" /> Soy una empresa
          </Link>
        </div>
        <p className="mb-0 mt-4 text-xs text-muted">
          ¿Dudas?{" "}
          <Link to="/ayuda" className="font-medium text-charcoal-950 underline underline-offset-2">
            Consulta la ayuda
          </Link>
        </p>
      </div>
    </AccesoLayout>
  );
};

export default Login;


