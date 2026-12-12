import { useEffect, useId, useState } from 'react';
import { getJSON, postJSON, putJSON } from '../../utils/api';
import { SeccionIntro } from '../Configuracion/Configuracion.jsx';
import StatusBadge from '../../components/ui/StatusBadge';
import { useConfirm, useToast } from '../../components/feedback/ToastProvider.jsx';
import { formatFecha as formatDate } from '../../utils/fechas.js';
import { SkeletonRows } from '../../components/ui/Loading.jsx';
import InlineNotice from '../../components/ui/InlineNotice.jsx';
import Modal from '../../components/ui/Modal.jsx';
import { TextField } from '../../components/forms/StepForm.jsx';

const VACIO = { nombre: '', fecha_inicio: '', fecha_fin: '' };
const soloFecha = (f) => (typeof f === 'string' ? f.split('T')[0] : f || '');

// Today as YYYY-MM-DD in local time (the dates have no time zone).
function hoyIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const esFutura = (c) => soloFecha(c.fecha_inicio) > hoyIso();

// The same checks the server makes, plus a year that makes sense (a typed
// 2207 or 20277 is a slip), so mistakes show up before sending, under
// their field.
export function erroresConvocatoria(form, { activa = false, hoy = hoyIso() } = {}) {
  const e = {};
  const anio = Number(hoy.slice(0, 4));
  const fechaMal = (f) => {
    if (!f) return 'Indica la fecha.';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f)) return 'Escribe una fecha completa.';
    const a = Number(f.slice(0, 4));
    if (a < anio - 2 || a > anio + 5) return `Revisa el año: ${a}.`;
    return null;
  };
  if (!form.nombre.trim()) e.nombre = 'Escribe un nombre, por ejemplo 2027/2028.';
  const ini = fechaMal(form.fecha_inicio);
  const fin = fechaMal(form.fecha_fin);
  if (ini) e.fecha_inicio = ini;
  if (fin) e.fecha_fin = fin;
  if (!ini && !fin && form.fecha_inicio > form.fecha_fin) e.fecha_fin = 'Tiene que ser posterior a la fecha de inicio.';
  if (!e.fecha_inicio && !e.fecha_fin && activa) {
    if (form.fecha_inicio > hoy) e.fecha_inicio = 'La convocatoria activa ya ha empezado: la fecha no puede ser posterior a hoy.';
    else if (form.fecha_fin < hoy) e.fecha_fin = 'La convocatoria activa tiene que seguir abierta hoy.';
  }
  return e;
}

const MAX_FECHA = '9999-12-31';

function CamposConvocatoria({ prefijo, valores, onChange, errores, activa = false }) {
  const set = (name, value) => onChange({ ...valores, [name]: value });
  const hoy = hoyIso();
  return (
    <div className="grid gap-x-4 gap-y-1 md:grid-cols-3">
      <TextField idPrefix={prefijo} name="nombre" label="Nombre" value={valores.nombre} onChange={set} error={errores.nombre}
        required maxLength={50} placeholder="2027/2028" autoComplete="off" />
      <TextField idPrefix={prefijo} name="fecha_inicio" label="Fecha de inicio" type="date" value={valores.fecha_inicio} onChange={set}
        error={errores.fecha_inicio} required max={activa ? hoy : MAX_FECHA} />
      <TextField idPrefix={prefijo} name="fecha_fin" label="Fecha de fin" type="date" value={valores.fecha_fin} onChange={set}
        error={errores.fecha_fin} required min={activa ? hoy : valores.fecha_inicio || undefined} max={MAX_FECHA} />
    </div>
  );
}

function EditarConvocatoria({ convocatoria: c, onClose, onGuardada }) {
  const formId = useId();
  const toast = useToast();
  const activa = Boolean(c.activa);
  const inicial = { nombre: c.nombre, fecha_inicio: soloFecha(c.fecha_inicio), fecha_fin: soloFecha(c.fecha_fin) };
  const [valores, setValores] = useState(inicial);
  const [errores, setErrores] = useState({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const cambiado = Object.keys(inicial).some((k) => String(valores[k]).trim() !== String(inicial[k]));

  const guardar = async (event) => {
    event.preventDefault();
    const e = erroresConvocatoria(valores, { activa });
    setErrores(e);
    if (Object.keys(e).length) {
      document.getElementById(`editar-convocatoria-${Object.keys(e)[0]}`)?.focus();
      return;
    }
    setSaving(true);
    setError('');
    try {
      await putJSON(`/convocatorias/${c.id_convocatoria}`, { ...valores, nombre: valores.nombre.trim() });
      setSaving(false);
      toast.success('Convocatoria actualizada.');
      onGuardada();
    } catch (err) {
      setSaving(false);
      setError(err.message || 'No se ha podido actualizar la convocatoria.');
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      busy={saving}
      size="lg"
      title={`Editar la convocatoria ${c.nombre}`}
      description={activa ? 'Es la convocatoria activa: puedes corregir su nombre y sus fechas, pero tiene que seguir abierta hoy.' : undefined}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </button>
          <button type="submit" form={formId} className="btn btn-primary" disabled={saving || !cambiado}>
            {saving ? 'Guardando…' : 'Guardar cambios'}
          </button>
        </>
      }
    >
      <form id={formId} noValidate onSubmit={guardar}>
        <CamposConvocatoria
          prefijo="editar-convocatoria"
          valores={valores}
          onChange={(v) => {
            setValores(v);
            setErrores({});
            setError('');
          }}
          errores={errores}
          activa={activa}
        />
        <InlineNotice tone="error">{error}</InlineNotice>
      </form>
    </Modal>
  );
}

export default function Convocatorias() {
  const toast = useToast();
  const confirm = useConfirm();
  const [convocatorias, setConvocatorias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [form, setForm] = useState(VACIO);
  const [errores, setErrores] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [editando, setEditando] = useState(null);

  const cargar = async () => {
    try {
      setLoadError('');
      setConvocatorias(await getJSON('/convocatorias'));
    } catch (err) {
      setLoadError(err.message || 'No se han podido cargar las convocatorias.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargar();
  }, []);

  const crear = async (e) => {
    e.preventDefault();
    const encontrados = erroresConvocatoria(form);
    setErrores(encontrados);
    if (Object.keys(encontrados).length) {
      document.getElementById(`nueva-convocatoria-${Object.keys(encontrados)[0]}`)?.focus();
      return;
    }
    const hoy = hoyIso();
    if (form.fecha_inicio <= hoy && form.fecha_fin >= hoy) {
      const ok = await confirm({
        title: 'Se abrirá al momento',
        message: `«${form.nombre.trim()}» incluye el día de hoy, así que pasará a ser la convocatoria activa en cuanto la crees. Las solicitudes nuevas irán a ella.`,
        confirmLabel: 'Crear y abrir',
        tone: 'primary',
      });
      if (!ok) return;
    }
    setSaving(true);
    setFormError('');
    try {
      await postJSON('/convocatorias', { ...form, nombre: form.nombre.trim() });
      toast.success(`Convocatoria ${form.nombre.trim()} creada.`);
      setForm(VACIO);
      await cargar();
    } catch (err) {
      setFormError(err.message || 'No se ha podido crear la convocatoria.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <SeccionIntro>
        Crea nuevas convocatorias y define el periodo en que están abiertas. La
        activa se determina automáticamente por fechas.
      </SeccionIntro>

      <div className="form-card">
        <div className="form-section-title">Nueva convocatoria</div>
        <form onSubmit={crear} noValidate>
          <CamposConvocatoria
            prefijo="nueva-convocatoria"
            valores={form}
            onChange={(v) => {
              setForm(v);
              setErrores({});
              setFormError('');
            }}
            errores={errores}
          />
          <InlineNotice tone="error">{formError}</InlineNotice>
          <button type="submit" disabled={saving} className="btn btn-primary mt-2 shadow-none">
            {saving ? 'Creando…' : 'Crear convocatoria'}
          </button>
        </form>
      </div>

      <div className="overflow-hidden rounded-lg border border-surface-200 bg-white shadow-card">
        <div className="border-b border-surface-200 px-6 py-5">
          <div className="form-section-title mb-0">Convocatorias registradas</div>
        </div>
        {loading ? (
          <SkeletonRows count={3} label="Cargando convocatorias…" />
        ) : loadError ? (
          <div className="px-6 py-6">
            <InlineNotice tone="error">{loadError}</InlineNotice>
            <button type="button" className="btn btn-secondary btn-sm mt-3" onClick={cargar}>
              Reintentar
            </button>
          </div>
        ) : convocatorias.length === 0 ? (
          <p className="px-6 py-8 text-sm text-muted">Todavía no hay convocatorias. Crea la primera arriba.</p>
        ) : (
          <div className="divide-y divide-surface-200">
            {convocatorias.map((c) => {
              const editable = Boolean(c.activa) || esFutura(c);
              return (
                <div key={c.id_convocatoria} className="px-6 py-4">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="font-semibold text-charcoal-900">{c.nombre}</p>
                        <p className="text-sm text-muted">
                          {formatDate(c.fecha_inicio)} — {formatDate(c.fecha_fin)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {c.activa ? (
                          <StatusBadge variant="success" className="w-20 justify-center">Activa</StatusBadge>
                        ) : esFutura(c) ? (
                          <StatusBadge variant="info" className="w-20 justify-center">Próxima</StatusBadge>
                        ) : (
                          <StatusBadge variant="neutral" className="w-20 justify-center">Cerrada</StatusBadge>
                        )}
                        {editable ? (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setEditando(c)}
                            aria-label={`Editar la convocatoria ${c.nombre}`}
                          >
                            Editar
                          </button>
                        ) : (
                          // Keeps the status badges in one column on every row.
                          <span aria-hidden="true" className="hidden w-[3.6rem] sm:block" />
                        )}
                      </div>
                    </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {editando && (
        <EditarConvocatoria
          convocatoria={editando}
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
