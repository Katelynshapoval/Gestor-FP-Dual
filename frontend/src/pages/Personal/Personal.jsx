import { useEffect, useId, useState } from "react";
import { useUser } from "../../context/UserContext";
import { getJSON, patchJSON, postJSON } from "../../utils/api";
import { SeccionIntro } from "../Configuracion/Configuracion.jsx";
import StatusBadge from "../../components/ui/StatusBadge";
import ResetPasswordButton from "../../components/ResetPasswordButton.jsx";
import { useConfirm } from "../../components/feedback/ToastProvider.jsx";
import LongText from "../../components/ui/LongText.jsx";
import { SkeletonRows } from "../../components/ui/Loading.jsx";
import Modal from "../../components/ui/Modal.jsx";
import InlineNotice from "../../components/ui/InlineNotice.jsx";
import { SelectField, TextField } from "../../components/forms/StepForm.jsx";
import { emailValido, normalizarEmail } from "../../utils/formatValidation.js";

const VISIBLE_MS = 2 * 60 * 1000;
const ROL_LABEL = {
  ADMINISTRADOR: "Administrador",
  COORDINADOR: "Coordinador",
};
const VACIO = { nombre: "", email: "", rol: "COORDINADOR" };
const ROLES = [
  { value: "COORDINADOR", label: "Coordinador" },
  { value: "ADMINISTRADOR", label: "Administrador" },
];

// The same checks as the server (backend/src/services/personalService.js).
export function erroresCuenta(v) {
  const e = {};
  if (!v.nombre.trim()) e.nombre = "Escribe el nombre de la persona.";
  if (!v.email.trim()) e.email = "Escribe su email: ahí recibirá los avisos.";
  else if (!emailValido(v.email)) e.email = "Escribe un email válido, por ejemplo nombre@zaragoza.salesianos.edu.";
  return e;
}

// The server's refusal goes next to the field it is about.
function errorDelServidor(err) {
  if (err?.code === "EMAIL_DUPLICADO" || err?.code === "EMAIL_INVALIDO") return { email: err.message };
  return null;
}

function CamposCuenta({ prefijo, valores, onChange, errores, rolBloqueado = false }) {
  const set = (name, value) => onChange({ ...valores, [name]: value });
  return (
    <div className="grid gap-x-4 gap-y-1 md:grid-cols-3">
      <TextField idPrefix={prefijo} name="nombre" label="Nombre" value={valores.nombre} onChange={set} error={errores.nombre}
        required maxLength={100} autoComplete="off" placeholder="María López García" />
      <TextField idPrefix={prefijo} name="email" label="Email" type="email" value={valores.email} onChange={set} error={errores.email}
        required maxLength={100} autoComplete="off" spellCheck={false} placeholder="maria.lopez@zaragoza.salesianos.edu" />
      <SelectField idPrefix={prefijo} name="rol" label="Rol" value={valores.rol} onChange={set} options={ROLES}
        placeholder={false} disabled={rolBloqueado} hint={rolBloqueado ? "No puedes cambiar tu propio rol." : undefined} />
    </div>
  );
}

function EditarCuenta({ persona, propia, onClose, onGuardada }) {
  const formId = useId();
  const [valores, setValores] = useState(() => ({ nombre: persona.nombre_mostrar, email: persona.email, rol: persona.rol }));
  const [errores, setErrores] = useState({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const cambiado =
    valores.nombre.trim() !== persona.nombre_mostrar ||
    normalizarEmail(valores.email) !== normalizarEmail(persona.email) ||
    valores.rol !== persona.rol;

  const guardar = async (event) => {
    event.preventDefault();
    const e = erroresCuenta(valores);
    setErrores(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    setError("");
    try {
      await patchJSON(`/usuarios/personal/${persona.id_usuario}`, { ...valores, nombre: valores.nombre.trim(), email: normalizarEmail(valores.email) });
      setSaving(false);
      onGuardada();
    } catch (err) {
      setSaving(false);
      const campo = errorDelServidor(err);
      if (campo) setErrores(campo);
      else setError(err.message || "No se ha podido guardar la cuenta.");
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      busy={saving}
      size="lg"
      title={`Editar la cuenta de ${persona.nombre_mostrar}`}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </button>
          <button type="submit" form={formId} className="btn btn-primary" disabled={saving || !cambiado}>
            {saving ? "Guardando…" : "Guardar cambios"}
          </button>
        </>
      }
    >
      <form id={formId} noValidate onSubmit={guardar}>
        <CamposCuenta
          prefijo="editar-cuenta"
          valores={valores}
          onChange={(v) => {
            setValores(v);
            setErrores({});
          }}
          errores={errores}
          rolBloqueado={propia}
        />
        <InlineNotice>{error}</InlineNotice>
      </form>
    </Modal>
  );
}

function ClaveTemporal({ password, onHide }) {
  if (!password) return null;
  return (
    <p
      className="mt-4 break-words rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-charcoal-800"
      role="status"
    >
      Contraseña temporal de{" "}
      <strong>
        <LongText>{password.nombre}</LongText>
      </strong>
      : <strong className="break-all font-mono">{password.valor}</strong>.
      Cópiala ahora: se ocultará en 2 minutos y habrá que cambiarla al entrar.
      <button
        type="button"
        className="btn btn-ghost btn-sm ml-2"
        onClick={onHide}
      >
        Ocultar
      </button>
    </p>
  );
}

export default function Personal() {
  const { user } = useUser();
  const confirm = useConfirm();
  const [personal, setPersonal] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState(VACIO);
  const [errores, setErrores] = useState({});
  const [saving, setSaving] = useState(false);
  const [clave, setClave] = useState(null);
  const [editando, setEditando] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const cargar = async () => {
    try {
      setError("");
      const data = await getJSON("/usuarios/personal");
      setPersonal(data);
    } catch (err) {
      setError(err.message || "No se ha podido cargar el personal.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargar();
  }, []);

  useEffect(() => {
    if (!clave) return undefined;
    const t = setTimeout(() => setClave(null), VISIBLE_MS);
    return () => clearTimeout(t);
  }, [clave]);

  const crear = async (e) => {
    e.preventDefault();
    const encontrados = erroresCuenta(form);
    setErrores(encontrados);
    if (Object.keys(encontrados).length) {
      document.getElementById(`alta-cuenta-${Object.keys(encontrados)[0]}`)?.focus();
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await postJSON("/usuarios/personal", { ...form, nombre: form.nombre.trim(), email: normalizarEmail(form.email) });
      setForm(VACIO);
      setClave({ nombre: res.usuario.nombre_mostrar, valor: res.newPassword });
      await cargar();
    } catch (err) {
      const campo = errorDelServidor(err);
      if (campo) setErrores(campo);
      else setError(err.message || "No se ha podido dar de alta la cuenta.");
    } finally {
      setSaving(false);
    }
  };

  const cambiarEstado = async (persona, baja) => {
    const ok = await confirm({
      title: baja ? "Dar de baja" : "Reactivar cuenta",
      message: baja
        ? `La cuenta de ${persona.nombre_mostrar} dejará de poder entrar. Si tiene la sesión abierta, se cerrará en la siguiente acción.`
        : `La cuenta de ${persona.nombre_mostrar} volverá a poder entrar.`,
      confirmLabel: baja ? "Dar de baja" : "Reactivar",
      tone: baja ? "danger" : "primary",
    });
    if (!ok) return;
    setBusyId(persona.id_usuario);
    setError("");
    try {
      await postJSON(`/usuarios/personal/${persona.id_usuario}/${baja ? "baja" : "reactivar"}`, {});
      await cargar();
    } catch (err) {
      setError(err.message || (baja ? "No se ha podido dar de baja." : "No se ha podido reactivar."));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <SeccionIntro>
        Da de alta a administradores y coordinadores. La contraseña temporal se muestra una sola vez y hay que cambiarla
        al entrar.
      </SeccionIntro>

      {error && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
          {error}
        </div>
      )}

      <div className="form-card">
        <div className="form-section-title">Nueva cuenta</div>
        <form noValidate onSubmit={crear} autoComplete="off">
          <CamposCuenta
            prefijo="alta-cuenta"
            valores={form}
            onChange={(v) => {
              setForm(v);
              if (Object.keys(errores).length) setErrores({});
            }}
            errores={errores}
          />
          <button type="submit" disabled={saving} className="btn btn-primary mt-2 shadow-none">
            {saving ? "Dando de alta…" : "Dar de alta"}
          </button>
        </form>
        <ClaveTemporal password={clave} onHide={() => setClave(null)} />
      </div>

      <div className="overflow-hidden rounded-lg border border-surface-200 bg-white shadow-card">
        <div className="border-b border-surface-200 px-6 py-5">
          <div className="form-section-title mb-0">Cuentas</div>
        </div>
        {loading ? (
          <SkeletonRows count={3} label="Cargando cuentas…" />
        ) : personal.length === 0 ? (
          <p className="px-6 py-8 text-sm text-muted">No hay cuentas de personal.</p>
        ) : (
          <div className="divide-y divide-surface-200">
            {personal.map((persona) => {
              const propia = Number(persona.id_usuario) === Number(user?.id);
              return (
                <div key={persona.id_usuario} className="flex flex-col gap-3 px-6 py-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0">
                    <p className="break-words font-semibold text-charcoal-900">
                      <LongText>{persona.nombre_mostrar}</LongText>
                      {propia && <span className="ml-2 text-xs font-normal text-muted">(tú)</span>}
                    </p>
                    <p className="break-words text-sm text-muted">
                      <LongText>{persona.email}</LongText>
                    </p>
                    {persona.must_change_password && <p className="text-xs text-amber-700">Debe cambiar la contraseña al entrar.</p>}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge variant="neutral">{ROL_LABEL[persona.rol] || persona.rol}</StatusBadge>
                    {persona.activo ? <StatusBadge variant="success">Activa</StatusBadge> : <StatusBadge variant="neutral">De baja</StatusBadge>}
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setEditando(persona)}
                      aria-label={`Editar la cuenta de ${persona.nombre_mostrar}`}
                    >
                      Editar
                    </button>
                    {persona.activo ? (
                      !propia && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={busyId === persona.id_usuario}
                          onClick={() => cambiarEstado(persona, true)}
                        >
                          Dar de baja
                        </button>
                      )
                    ) : (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={busyId === persona.id_usuario}
                        onClick={() => cambiarEstado(persona, false)}
                      >
                        Reactivar
                      </button>
                    )}
                    <ResetPasswordButton idUsuario={persona.id_usuario} nombre={persona.nombre_mostrar} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {editando && (
        <EditarCuenta
          persona={editando}
          propia={Number(editando.id_usuario) === Number(user?.id)}
          onClose={() => setEditando(null)}
          onGuardada={async () => {
            setEditando(null);
            await cargar();
          }}
        />
      )}
    </div>
  );
}
