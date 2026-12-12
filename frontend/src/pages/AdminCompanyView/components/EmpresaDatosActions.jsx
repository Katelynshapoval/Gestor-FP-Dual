import { useEffect, useState } from "react";
import { esConflicto, getJSON, mensajeConflicto, postJSON, putJSON } from "../../../utils/api.js";
import { avisoDatosCambiados, fusionarConActual } from "../../../utils/edicion.js";
import CompanyEditForm, {
  COMPANY_SECTIONS,
  datosToForm,
} from "../../CompanyView/CompanyEditForm.jsx";
import { useToast } from "../../../components/feedback/ToastProvider.jsx";
import { rechazoConDeshacer, useEsperando } from "../../../utils/diferido.js";
import EditDialog, { countChanges } from "../../../components/forms/EditDialog.jsx";
import CambioPendiente from "../../../components/CambioPendiente.jsx";

const EmpresaDatosActions = ({
  empresa,
  transports = [],
  onUpdated,
  editSignal = 0,
  onEditHandled,
  onEditingChange,
  mostrarPendiente = true,
}) => {
  const toast = useToast();
  const id = empresa.id_solicitud_empresa;
  const [cambio, setCambio] = useState(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(null);
  const [inicial, setInicial] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [conflict, setConflict] = useState(null);
  // A rejection waiting behind its «Deshacer» toast.
  const rechazoEnEspera = useEsperando(cambio?.pending ? `cambio-empresa:${cambio.pending.id_cambio}` : null);

  const loadCambio = async () => {
    try {
      const data = await getJSON(`/solicitudes/empresa/${id}/cambios`);
      setCambio(data);
    } catch {
      setCambio({ pending: null, ultimo: null });
    }
  };

  useEffect(() => {
    if (empresa.cambio_pendiente && mostrarPendiente) loadCambio();
    else setCambio({ pending: null, ultimo: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, empresa.cambio_pendiente, empresa.id_cambio_pendiente, mostrarPendiente]);

  const pending = cambio?.pending;

  const startEdit = async () => {
    setConflict(null);

    try {
      const datos = await getJSON(`/solicitudes/empresa/${id}/datos`);
      const f = datosToForm(datos);
      setInicial(f);
      setForm(f);
      setEditing(true);

      if (onEditingChange) {
        onEditingChange(true);
      }
    } catch (err) {
      toast.error(err.message || "No se pudieron cargar los datos.");
    }
  };

  useEffect(() => {
    if (!editSignal) return;

    startEdit();

    if (onEditHandled) {
      onEditHandled();
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editSignal]);

  const handleDirectSave = async (body) => {
    if (submitting) return;
    setSubmitting(true);
    try {
      // esperado: the values the form was opened with (see utils/edicion.js).
      await putJSON(`/solicitudes/empresa/${id}/datos`, { ...body, esperado: inicial });
      setEditing(false);
      setForm(null);
      if (onEditingChange) {
        onEditingChange(false);
      }
      toast.success("Datos actualizados.");
      if (onUpdated) onUpdated();
      await loadCambio();
    } catch (err) {
      if (err.code === "DATOS_CAMBIADOS") {
        // Another admin saved meanwhile: show their values, keep this user's edits.
        toast.warning(avisoDatosCambiados(err));
        try {
          const actual = datosToForm(await getJSON(`/solicitudes/empresa/${id}/datos`));
          setForm((prev) => fusionarConActual(prev, inicial, actual));
          setInicial(actual);
        } catch {
          // The warning is enough; the next save is compared again.
        }
        if (onUpdated) onUpdated();
      } else {
        toast.error(err.message || "Error al guardar.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const aprobar = async (confirmar = false) => {
    if (!pending || submitting) return;
    setSubmitting(true);
    try {
      await postJSON(
        `/solicitudes/empresa/${id}/cambios/${pending.id_cambio}/aprobar`,
        {
          confirmar_conflicto: confirmar,
        },
      );
      setConflict(null);
      toast.success("Cambios aprobados y aplicados.");
      if (onUpdated) onUpdated();
      await loadCambio();
    } catch (err) {
      if (err.status === 409 && err.body?.requires_confirm) {
        setConflict(err.body);
      } else if (esConflicto(err)) {
        // Another admin resolved it meanwhile.
        setConflict(null);
        toast.warning(mensajeConflicto(err));
        if (onUpdated) onUpdated();
        await loadCambio();
      } else {
        toast.error(err.message || "Error al aprobar.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Sent once the «Deshacer» toast ends (utils/diferido.js).
  const rechazar = (motivo) => {
    if (!pending) return;
    rechazoConDeshacer(toast, {
      clave: `cambio-empresa:${pending.id_cambio}`,
      url: `/solicitudes/empresa/${id}/cambios/${pending.id_cambio}/rechazar`,
      motivo,
      que: `Petición de cambio de ${empresa.razonSocial || empresa.empresa || "la empresa"}`,
      deshecho: "Rechazo deshecho: la petición de cambio sigue pendiente.",
      onHecho: async () => {
        setConflict(null);
        onUpdated?.();
        await loadCambio();
      },
    });
  };

  return (
    <div className="space-y-4">
      {mostrarPendiente && pending && (
        <CambioPendiente
          titulo="La empresa ha solicitado cambios"
          diff={pending.diff}
          conflicto={conflict}
          explicacion="Los datos vigentes han cambiado desde que la empresa envió la solicitud. Si apruebas, se aplicarán los valores solicitados sobre los datos actuales."
          enEspera={rechazoEnEspera}
          submitting={submitting}
          onAprobar={aprobar}
          onRechazar={rechazar}
          rechazoDescripcion={`La empresa recibirá el motivo por correo y sus datos seguirán como están.`}
        />
      )}

      <EditDialog
        open={editing && Boolean(form)}
        onClose={() => {
          setEditing(false);
          setForm(null);
          if (onEditingChange) onEditingChange(false);
        }}
        subject={empresa.empresa}
        mode="direct"
        sections={COMPANY_SECTIONS}
        formId={`editar-empresa-${id}`}
        submitLabel="Guardar cambios"
        submitting={submitting}
        changes={countChanges(inicial, form)}
      >
        {editing && form && (
          <CompanyEditForm
            key={`admin-${id}`}
            formId={`editar-empresa-${id}`}
            values={form}
            onChange={setForm}
            allowCif
            transports={transports}
            onSubmit={handleDirectSave}
          />
        )}
      </EditDialog>
    </div>
  );
};

export default EmpresaDatosActions;
