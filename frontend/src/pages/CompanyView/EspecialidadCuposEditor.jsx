import { useState } from "react";
import { PiCheckBold, PiPencilSimpleBold, PiPlusBold, PiXBold } from "react-icons/pi";
import { postJSON, putJSON } from "../../utils/api.js";
import { cicloLabel, countChanged, espId } from "../../utils/especialidades.js";
import CupoReductionDialog from "../../components/CupoReductionDialog.jsx";
import { useToast } from "../../components/feedback/ToastProvider.jsx";
import InlineNotice from "../../components/ui/InlineNotice.jsx";

// Company portal › Ciclos y plazas. One row per ciclo with its places and a
// pencil; «Añadir ciclo» in the header.
// Before the centre validates the application every change applies at once.
// Once validated (`validada`), lowering places still applies at once, but
// raising them or adding a ciclo becomes a request the centre reviews (the
// centre decides which students a company may see): the row then shows what
// was asked, and it can be withdrawn. Setting a ciclo to 0 places takes it
// out of the application (with a convenio, that means signing a new one). The request travels with the company's
// data changes (POST …/ampliacion replaces the whole list).

const n = (value) => Number(value) || 0;
const plazas = (v) => `${v} ${Number(v) === 1 ? "plaza" : "plazas"}`;

const iconBtn =
  "flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors duration-150 hover:bg-surface-100 hover:text-charcoal-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-charcoal-900/25 disabled:cursor-not-allowed disabled:opacity-40";

const Pendiente = ({ children }) => (
  <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-800">
    {children}
  </span>
);

const EspecialidadCuposEditor = ({
  titulo = "Ciclos y plazas",
  solicitudId,
  especialidades: todas = [],
  catalogo = [],
  onUpdated,
  canEdit = true,
  validada = false,
  peticion = [],
  avisoConvenio = null,
}) => {
  const toast = useToast();
  const [drafts, setDrafts] = useState({});
  const [editingId, setEditingId] = useState(null);
  const [adding, setAdding] = useState(false);
  const [newEspId, setNewEspId] = useState("");
  const [newCantidad, setNewCantidad] = useState("1");
  const [savingId, setSavingId] = useState(null);
  const [fieldError, setFieldError] = useState("");
  const [picker, setPicker] = useState(null);

  // 0 places = the ciclo was taken out: not a row any more, offered again under «Añadir ciclo».
  const especialidades = todas.filter((esp) => n(esp.cantidad_alumnos) > 0);
  const pedido = new Map(peticion.map((c) => [c.id_especialidad, c]));
  const nuevosPedidos = peticion.filter((c) => c.desde == null);
  const ownedIds = new Set([...especialidades.map(espId), ...nuevosPedidos.map((c) => c.id_especialidad)]);
  const missing = catalogo.filter((esp) => !ownedIds.has(espId(esp)));

  const valueFor = (esp) => drafts[esp.id_solicitud_empresa_especialidad] ?? String(pedido.get(espId(esp))?.cantidad ?? esp.cantidad_alumnos ?? 0);

  const stopEditing = (idOferta) => {
    setEditingId(null);
    setFieldError("");
    setDrafts((prev) => {
      const next = { ...prev };
      delete next[idOferta];
      return next;
    });
  };

  // The request is sent whole: what was already asked, with this change.
  const pedir = async (lista, mensaje) => {
    const data = await postJSON(`/solicitudes/empresa/${solicitudId}/ampliacion`, {
      ciclos: lista.map((c) => ({ id_especialidad: c.id_especialidad, cantidad: c.cantidad })),
    });
    toast.success(mensaje || data?.message || "Petición enviada al centro.");
    if (onUpdated) await onUpdated();
  };
  const sinCiclo = (id) => peticion.filter((c) => c.id_especialidad !== id);

  const save = async (esp, ids) => {
    const idOferta = esp.id_solicitud_empresa_especialidad;
    const raw = String(valueFor(esp) ?? "").trim();
    const cantidad = Number(raw);
    // An emptied field is not 0 places: Number("") would silently be 0.
    if (raw === "" || !Number.isInteger(cantidad) || cantidad < 0) {
      setFieldError("Indica un número entero de plazas mayor o igual que 0.");
      return;
    }
    const actual = n(esp.cantidad_alumnos);
    setSavingId(idOferta);
    setFieldError("");
    try {
      if (validada && cantidad > actual) {
        await pedir([...sinCiclo(espId(esp)), { id_especialidad: espId(esp), cantidad }], `Petición enviada: ${cicloLabel(esp)}, de ${actual} a ${plazas(cantidad)}. El centro la revisará.`);
        stopEditing(idOferta);
        return;
      }
      if (cantidad < n(esp.plazas_confirmadas)) {
        setFieldError(
          "No se puede reducir el número de plazas por debajo de los alumnos ya confirmados. Cancela o reasigna primero las reservas confirmadas desde administración.",
        );
        return;
      }
      // Going back to the current number (or below) also drops a request for more.
      if (pedido.has(espId(esp))) await pedir(sinCiclo(espId(esp)), "Petición de más plazas retirada.");
      if (cantidad === actual) {
        stopEditing(idOferta);
        return;
      }
      const data = await putJSON(`/solicitudes/empresa/${solicitudId}/especialidades/${idOferta}/cantidad`, {
        cantidad,
        confirmar_cancelaciones: Boolean(ids),
        ids_reservas_cancelar: ids || [],
      });
      setPicker(null);
      stopEditing(idOferta);
      if (data.canceladas?.length) {
        const detail = data.canceladas.map((c) => `#${c.id_reserva} ${c.alumno || ""}`.trim()).join(", ");
        toast.warning(`${data.message} ${detail ? `(${detail})` : ""}`.trim());
      } else {
        toast.success(data.message || "Número de plazas actualizado.");
      }
      if (onUpdated) await onUpdated();
    } catch (err) {
      if (err.status === 409 && err.body?.requires_selection) {
        setPicker({
          esp,
          desde: err.body.cantidad_actual,
          hasta: err.body.cantidad_nueva,
          pendientes: err.body.pendientes || [],
          requiredCount: err.body.cancelar_pendientes,
        });
      } else {
        toast.error(err.message || "Error al actualizar las plazas.");
      }
    } finally {
      setSavingId(null);
    }
  };

  const closeAdd = () => {
    setAdding(false);
    setNewEspId("");
    setNewCantidad("1");
    setFieldError("");
  };

  const add = async () => {
    const id = Number(newEspId);
    const raw = String(newCantidad).trim();
    const cantidad = Number(raw);
    const esp = missing.find((e) => espId(e) === id);
    if (!esp) {
      setFieldError("Selecciona un ciclo que aún no esté en la solicitud.");
      return;
    }
    if (raw === "" || !Number.isInteger(cantidad) || cantidad < 1) {
      setFieldError("Indica al menos un alumno para añadir el ciclo.");
      return;
    }
    setSavingId("new");
    setFieldError("");
    try {
      if (validada) {
        await pedir([...peticion, { id_especialidad: id, cantidad }], `Petición enviada: ${cicloLabel(esp)} con ${plazas(cantidad)}. El centro la revisará.`);
      } else {
        const data = await postJSON(`/solicitudes/empresa/${solicitudId}/especialidades`, { id_especialidad: id, cantidad });
        toast.success(data?.convenio_renovado ? data.message : "Ciclo añadido correctamente.");
        if (onUpdated) await onUpdated();
      }
      closeAdd();
    } catch (err) {
      toast.error(err.message || "Error al añadir el ciclo.");
    } finally {
      setSavingId(null);
    }
  };

  const retirar = async (c) => {
    setSavingId(`retirar-${c.id_especialidad}`);
    try {
      await pedir(sinCiclo(c.id_especialidad), c.desde == null ? `Petición de ${c.nombre} retirada.` : "Petición de más plazas retirada.");
    } catch (err) {
      toast.error(err.message || "No se pudo retirar la petición.");
    } finally {
      setSavingId(null);
    }
  };

  if (!especialidades.length && !missing.length && !nuevosPedidos.length) {
    return <p className="text-muted text-sm">Sin datos</p>;
  }

  const BotonRetirar = ({ c }) => (
    <button
      type="button"
      className={iconBtn}
      disabled={Boolean(savingId)}
      onClick={() => retirar(c)}
      aria-label={`Retirar la petición de ${c.nombre}`}
      title="Retirar la petición"
    >
      <PiXBold aria-hidden="true" className="h-4 w-4" />
    </button>
  );

  return (
    <div>
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <h2 className="form-section-title mb-0">{titulo}</h2>
        {canEdit && missing.length > 0 && !adding && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAdding(true)}>
            <PiPlusBold aria-hidden="true" className="h-3.5 w-3.5" />
            Añadir ciclo
          </button>
        )}
      </div>
      {canEdit && (
        <p className="field-hint mb-3">
          {validada
            ? "Bajar plazas se aplica al momento (con 0 se quita el ciclo). Subirlas o añadir un ciclo se envía al centro, que lo revisa."
            : "Los cambios se aplican al momento. Con 0 plazas se quita el ciclo."}
        </p>
      )}
      <InlineNotice tone="error">{fieldError}</InlineNotice>

      <ul className="m-0 list-none divide-y divide-surface-200 rounded-lg border border-surface-200 p-0">
        {especialidades.map((esp) => {
          const idOferta = esp.id_solicitud_empresa_especialidad;
          const editing = editingId === idOferta;
          const saving = savingId === idOferta;
          const current = valueFor(esp);
          const changed = countChanged(current, pedido.get(espId(esp))?.cantidad ?? esp.cantidad_alumnos);
          const p = pedido.get(espId(esp));
          return (
            <li key={idOferta || esp.id_especialidad} className="flex min-h-14 flex-wrap items-center justify-between gap-x-3 gap-y-2 px-3 py-2">
              <span className="min-w-0 flex-[1_1_14rem]">
                <span className="block break-words text-sm text-charcoal-900">{cicloLabel(esp)}</span>
                <span className="block text-xs text-muted">
                  Ocupadas {n(esp.plazas_ocupadas)} · Confirmadas {n(esp.plazas_confirmadas)} · Disponibles {n(esp.plazas_disponibles)}
                </span>
              </span>
              {editing ? (
                <span className="flex shrink-0 items-center gap-1">
                  <input
                    type="number"
                    min="0"
                    step="1"
                    aria-label={`Plazas de ${cicloLabel(esp)}`}
                    className="input w-16 px-2 py-1 text-sm"
                    value={current}
                    disabled={saving}
                    autoFocus
                    onChange={(ev) => setDrafts((prev) => ({ ...prev, [idOferta]: ev.target.value }))}
                    onKeyDown={(ev) => {
                      if (ev.key === "Enter" && changed) save(esp);
                      if (ev.key === "Escape") stopEditing(idOferta);
                    }}
                  />
                  <button
                    type="button"
                    className={iconBtn}
                    disabled={saving || !changed}
                    onClick={() => save(esp)}
                    aria-label={validada && n(current) > n(esp.cantidad_alumnos) ? `Pedir plazas de ${cicloLabel(esp)}` : `Guardar plazas de ${cicloLabel(esp)}`}
                    title={validada && n(current) > n(esp.cantidad_alumnos) ? "Pedir al centro" : "Guardar"}
                  >
                    <PiCheckBold aria-hidden="true" className="h-4 w-4" />
                  </button>
                  <button type="button" className={iconBtn} disabled={saving} onClick={() => stopEditing(idOferta)} aria-label="Cancelar" title="Cancelar">
                    <PiXBold aria-hidden="true" className="h-4 w-4" />
                  </button>
                </span>
              ) : (
                <span className="flex shrink-0 flex-wrap items-center justify-end gap-x-2 gap-y-1">
                  <span className="text-sm text-muted">{plazas(esp.cantidad_alumnos)}</span>
                  {p && <Pendiente>Pedidas {p.cantidad} · pendiente del centro</Pendiente>}
                  {canEdit && idOferta && (
                    <button
                      type="button"
                      className={iconBtn}
                      onClick={() => setEditingId(idOferta)}
                      aria-label={`Cambiar plazas de ${cicloLabel(esp)}`}
                      title="Cambiar plazas"
                    >
                      <PiPencilSimpleBold aria-hidden="true" className="h-[18px] w-[18px]" />
                    </button>
                  )}
                  {canEdit && p && <BotonRetirar c={p} />}
                </span>
              )}
              {editing && n(current) === 0 && String(current).trim() !== "" && (
                <p role="note" className="m-0 basis-full text-xs leading-5 text-amber-900">
                  Con 0 plazas el ciclo se quita de la solicitud.
                  {avisoConvenio ? " Como cambian los ciclos, tendréis que firmar un convenio nuevo." : ""}
                </p>
              )}
            </li>
          );
        })}
        {nuevosPedidos.map((c) => (
          <li key={`pedido-${c.id_especialidad}`} className="flex min-h-14 flex-wrap items-center justify-between gap-x-3 gap-y-2 bg-blue-50/40 px-3 py-2">
            <span className="min-w-0 flex-[1_1_14rem] break-words text-sm text-charcoal-900">{c.nombre}</span>
            <span className="flex shrink-0 flex-wrap items-center justify-end gap-x-2 gap-y-1">
              <span className="text-sm text-muted">{plazas(c.cantidad)}</span>
              <Pendiente>Ciclo nuevo · pendiente del centro</Pendiente>
              {canEdit && <BotonRetirar c={c} />}
            </span>
          </li>
        ))}
      </ul>

      {adding && (
        <>
          {avisoConvenio && (
            <p className="m-0 mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-900">{avisoConvenio}</p>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg border border-dashed border-surface-300 bg-surface-50 p-2">
            <select
              className="select-input min-w-0 flex-[1_1_14rem] py-1.5 text-sm"
              aria-label="Ciclo a añadir"
              value={newEspId}
              disabled={savingId === "new"}
              autoFocus
              onChange={(e) => setNewEspId(e.target.value)}
            >
              <option value="">Selecciona un ciclo</option>
              {missing.map((esp) => (
                <option key={espId(esp)} value={espId(esp)}>
                  {cicloLabel(esp)}
                </option>
              ))}
            </select>
            <input
              type="number"
              min="1"
              step="1"
              aria-label="Número de plazas"
              title="Número de plazas"
              className="input w-20 py-1.5 text-sm"
              value={newCantidad}
              disabled={savingId === "new"}
              onChange={(e) => setNewCantidad(e.target.value)}
            />
            <span className="flex gap-1">
              <button
                type="button"
                className={iconBtn}
                disabled={savingId === "new" || !newEspId}
                onClick={add}
                aria-label={validada ? "Pedir el ciclo al centro" : "Añadir ciclo"}
                title={validada ? "Pedir al centro" : "Añadir"}
              >
                <PiCheckBold aria-hidden="true" className="h-4 w-4" />
              </button>
              <button type="button" className={iconBtn} disabled={savingId === "new"} onClick={closeAdd} aria-label="Cancelar" title="Cancelar">
                <PiXBold aria-hidden="true" className="h-4 w-4" />
              </button>
            </span>
          </div>
        </>
      )}

      <CupoReductionDialog
        open={Boolean(picker)}
        desde={picker?.desde}
        hasta={picker?.hasta}
        pendientes={picker?.pendientes || []}
        requiredCount={picker?.requiredCount || 0}
        busy={Boolean(savingId)}
        onCancel={() => setPicker(null)}
        onConfirm={(ids) => save(picker.esp, ids)}
      />
    </div>
  );
};

export default EspecialidadCuposEditor;
