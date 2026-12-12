import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { fetchLoose } from "../utils/api.js";
import { useToast } from "../components/feedback/ToastProvider.jsx";
import AccesoLayout from "../components/acceso/AccesoLayout.jsx";
import { AvisoBloqMayus, useBloqMayus } from "../hooks/useBloqMayus.jsx";

const inputCls = "input";
const labelCls = "text-sm font-semibold text-charcoal-800";

async function post(url, body) {
  const { res, data } = await fetchLoose(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(data.error || "No se pudo completar la solicitud.");
  return data;
}

// Same look as the login page.
const Card = ({ title, subtitle, children }) => (
  <AccesoLayout conPlazo={false} titulo={title} subtitulo={subtitle}>
    {children}
  </AccesoLayout>
);

// «¿Has olvidado tu contraseña?»: asks for the user and sends a link by email.
// The server refuses the request when that account does not exist.
export function RecuperarPassword() {
  const [username, setUsername] = useState("");
  const [enviado, setEnviado] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = await post("/auth/forgotPassword", { username: username.trim() });
      setEnviado(data.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card title="Recuperar contraseña" subtitle="Te enviaremos un enlace para elegir una contraseña nueva.">
      {enviado ? (
        <div className="mt-5 space-y-4 text-left">
          <p role="status" className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-900">
            {enviado}
          </p>
          <Link to="/login" className="btn btn-secondary w-full">
            Volver a Acceder
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-5 space-y-4 text-left">
          <div className="space-y-1">
            <label htmlFor="recuperar-usuario" className={labelCls}>
              Usuario
            </label>
            <input
              id="recuperar-usuario"
              type="text"
              autoComplete="username"
              placeholder="Correo, CIF o DNI/NIE"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              className={inputCls}
            />
            <p className="m-0 pt-1 text-xs leading-5 text-muted">
              Alumnos: el enlace llega al email personal de la solicitud. Empresas: al email del coordinador principal.
            </p>
          </div>
          <button type="submit" disabled={loading} className="btn btn-primary w-full" aria-busy={loading}>
            {loading ? "Enviando…" : "Enviar enlace"}
          </button>
          {error && (
            <div className="login-error" role="alert">
              {error}
            </div>
          )}
          <p className="m-0 text-sm">
            <Link to="/login" className="text-muted underline">
              Volver a Acceder
            </Link>
            <span className="mx-2 text-muted">·</span>
            <Link to="/ayuda" className="text-muted underline">
              Ayuda
            </Link>
          </p>
        </form>
      )}
    </Card>
  );
}

// Page opened from the email link: choose the new password.
export function RestablecerPassword() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const navigate = useNavigate();
  const toast = useToast();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const mayus = useBloqMayus();
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    if (newPassword.length < 8) return setError("La contraseña debe tener al menos 8 caracteres.");
    if (newPassword !== confirmPassword) return setError("Las contraseñas no coinciden.");
    setLoading(true);
    try {
      const data = await post("/auth/resetPassword", { token, newPassword });
      toast.success(data.message || "Contraseña actualizada.");
      navigate("/login");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <Card title="Enlace no válido" subtitle="Falta el código del enlace.">
        <Link to="/recuperar-contrasena" className="btn btn-primary mt-5 w-full">
          Pedir un enlace nuevo
        </Link>
      </Card>
    );
  }

  return (
    <Card title="Nueva contraseña" subtitle="Elige la contraseña con la que entrarás al portal.">
      <form onSubmit={submit} className="mt-5 space-y-4 text-left">
        <div className="space-y-1">
          <label htmlFor="restablecer-nueva" className={labelCls}>
            Nueva contraseña
          </label>
          <input
            id="restablecer-nueva"
            type="password"
            autoComplete="new-password"
            minLength={8}
            placeholder="Mínimo 8 caracteres"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            {...mayus.handlers}
            aria-describedby="restablecer-mayus"
            required
            className={inputCls}
          />
        </div>
        <div className="space-y-1">
          <label htmlFor="restablecer-confirmar" className={labelCls}>
            Confirmar contraseña
          </label>
          <input
            id="restablecer-confirmar"
            type="password"
            autoComplete="new-password"
            placeholder="Repite la contraseña"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            {...mayus.handlers}
            aria-describedby="restablecer-mayus"
            required
            className={inputCls}
          />
          <AvisoBloqMayus id="restablecer-mayus" activo={mayus.activo} />
        </div>
        <button type="submit" disabled={loading} className="btn btn-primary w-full" aria-busy={loading}>
          {loading ? "Guardando…" : "Guardar contraseña"}
        </button>
        {error && (
          <div className="login-error" role="alert">
            {error}{" "}
            {/caducado|usado|válido/.test(error) && (
              <Link to="/recuperar-contrasena" className="font-semibold underline">
                Pedir un enlace nuevo
              </Link>
            )}
          </div>
        )}
      </form>
    </Card>
  );
}
